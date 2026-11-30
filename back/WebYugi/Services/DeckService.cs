using WebYugi.DTOs;
using WebYugi.Exceptions;
using WebYugi.Model;
using WebYugi.Repositories;

namespace WebYugi.Services;

public sealed record DeckCardCommand(int DeckId, int CardId, int UserId, int Quantity);

public sealed class DeckService(IDeckRepository repository, DeckValidationService validationService)
{
    public async Task<IReadOnlyList<DeckDto>> GetAllAsync(int userId, CancellationToken cancellationToken)
    {
        var decks = await repository.GetOwnedDecksAsync(userId, cancellationToken);
        return decks.Select(ToDto).ToArray();
    }

    public async Task<DeckDto> GetAsync(int deckId, int userId, CancellationToken cancellationToken)
    {
        var deck = await repository.GetOwnedDeckWithCardsAsync(deckId, userId, cancellationToken);
        return deck is null
            ? throw NotFound("Deck não encontrado.")
            : ToDto(deck);
    }

    public async Task<DeckDto> CreateAsync(int userId, string name, CancellationToken cancellationToken)
    {
        var normalizedName = NormalizeName(name);
        var deck = new Deck(userId, normalizedName);
        repository.Add(deck);
        await repository.SaveChangesAsync(cancellationToken);
        return ToDto(deck);
    }

    public async Task<DeckDto> RenameAsync(int deckId, int userId, string name, CancellationToken cancellationToken)
    {
        var deck = await repository.GetOwnedDeckAsync(deckId, userId, cancellationToken)
            ?? throw NotFound("Deck não encontrado.");
        deck.Name = NormalizeName(name);
        await repository.SaveChangesAsync(cancellationToken);
        return await GetAsync(deckId, userId, cancellationToken);
    }

    public async Task DeleteAsync(int deckId, int userId, CancellationToken cancellationToken)
    {
        var deck = await repository.GetOwnedDeckAsync(deckId, userId, cancellationToken)
            ?? throw NotFound("Deck não encontrado.");
        repository.Remove(deck);
        await repository.SaveChangesAsync(cancellationToken);
    }

    public async Task<DeckDto> AddCardAsync(DeckCardCommand command, CancellationToken cancellationToken)
    {
        if (command.Quantity is < 1 or > 3)
            throw Validation("Quantidade inválida.");

        await repository.ExecuteInTransactionAsync(async () =>
        {
            var deck = await repository.LockOwnedDeckAsync(command.DeckId, command.UserId, cancellationToken);
            if (deck is null) throw NotFound("Deck não encontrado.");
            if (!await repository.CardExistsAsync(command.CardId, cancellationToken))
                throw NotFound("Carta não encontrada no catálogo.");

            var entries = await repository.GetDeckCardsAsync(command.DeckId, cancellationToken);
            EnsureValidAddition(entries, command.CardId, command.Quantity);
            var entry = entries.FirstOrDefault(item => item.CardId == command.CardId);
            if (entry is null)
            {
                repository.Add(new DeckCard
                {
                    DeckId = command.DeckId,
                    CardId = command.CardId,
                    Quantity = command.Quantity,
                });
            }
            else
            {
                entry.Quantity += command.Quantity;
            }

            await repository.SaveChangesAsync(cancellationToken);
            return true;
        }, cancellationToken);

        return await GetAsync(command.DeckId, command.UserId, cancellationToken);
    }

    public async Task<DeckDto> UpdateCardQuantityAsync(DeckCardCommand command, CancellationToken cancellationToken)
    {
        await repository.ExecuteInTransactionAsync(async () =>
        {
            var deck = await repository.LockOwnedDeckAsync(command.DeckId, command.UserId, cancellationToken);
            if (deck is null) throw NotFound("Deck não encontrado.");

            var entry = await repository.GetDeckCardAsync(command.DeckId, command.CardId, cancellationToken)
                ?? throw NotFound("A carta não está no deck.");
            var entries = await repository.GetDeckCardsAsync(command.DeckId, cancellationToken);
            EnsureValidQuantityChange(entries, entry, command.Quantity);
            entry.Quantity = command.Quantity;
            await repository.SaveChangesAsync(cancellationToken);
            return true;
        }, cancellationToken);

        return await GetAsync(command.DeckId, command.UserId, cancellationToken);
    }

    public async Task<DeckDto> RemoveCardAsync(DeckCardCommand command, CancellationToken cancellationToken)
    {
        await repository.ExecuteInTransactionAsync(async () =>
        {
            var deck = await repository.LockOwnedDeckAsync(command.DeckId, command.UserId, cancellationToken);
            if (deck is null) throw NotFound("Deck não encontrado.");
            var entry = await repository.GetDeckCardAsync(command.DeckId, command.CardId, cancellationToken)
                ?? throw NotFound("A carta não está no deck.");
            repository.Remove(entry);
            await repository.SaveChangesAsync(cancellationToken);
            return true;
        }, cancellationToken);

        return await GetAsync(command.DeckId, command.UserId, cancellationToken);
    }

    private void EnsureValidAddition(IReadOnlyCollection<DeckCard> entries, int cardId, int quantity)
    {
        var result = validationService.ValidateAddition(entries, cardId, quantity);
        if (result.Error == DeckValidationError.DeckMaximumExceeded)
            throw new ApplicationErrorException(ApplicationErrorKind.Conflict, "O deck não pode ultrapassar 60 cartas.",
                new Dictionary<string, object?>
                {
                    ["cardCount"] = result.CardCount - quantity,
                    ["maximum"] = DeckValidationService.MaximumCards
                });
        if (result.Error == DeckValidationError.CardCopyMaximumExceeded)
            throw new ApplicationErrorException(ApplicationErrorKind.Conflict,
                $"Esta carta permite no máximo {result.MaximumCopies} cópias por deck.",
                new Dictionary<string, object?>
                {
                    ["currentCopies"] = result.CurrentCopies - quantity,
                    ["maximumCopies"] = result.MaximumCopies
                });
    }

    private void EnsureValidQuantityChange(IReadOnlyCollection<DeckCard> entries, DeckCard target, int quantity)
    {
        var result = validationService.ValidateQuantityChange(entries, target, quantity);
        if (result.Error == DeckValidationError.DeckMaximumExceeded)
            throw new ApplicationErrorException(ApplicationErrorKind.Conflict, "O deck não pode ultrapassar 60 cartas.",
                new Dictionary<string, object?>
                {
                    ["cardCount"] = result.CardCount,
                    ["maximum"] = DeckValidationService.MaximumCards
                });
        if (result.Error == DeckValidationError.CardCopyMaximumExceeded)
            throw new ApplicationErrorException(ApplicationErrorKind.Conflict,
                $"Esta carta permite no máximo {result.MaximumCopies} cópias por deck.",
                new Dictionary<string, object?>
                {
                    ["currentCopies"] = result.CurrentCopies,
                    ["maximumCopies"] = result.MaximumCopies
                });
    }

    private static string NormalizeName(string name)
    {
        var normalizedName = name.Trim();
        if (normalizedName.Length is < 1 or > 150)
            throw Validation("O nome do deck deve ter entre 1 e 150 caracteres.");
        return normalizedName;
    }

    private static DeckDto ToDto(Deck deck)
    {
        var cards = deck.DeckCards.Select(item => new DeckCardDto(
            item.CardId, item.Card.Name, item.Card.ImageUrl, item.Quantity)).ToArray();
        var count = cards.Sum(card => card.Quantity);
        return new DeckDto(deck.Id, deck.Name, deck.CreatedAt, count,
            DeckValidationService.MinimumCards, DeckValidationService.MaximumCards,
            DeckValidationService.IsValidCardCount(count), cards);
    }

    private static ApplicationErrorException Validation(string message) =>
        new(ApplicationErrorKind.Validation, message);

    private static ApplicationErrorException NotFound(string message) =>
        new(ApplicationErrorKind.NotFound, message);
}
