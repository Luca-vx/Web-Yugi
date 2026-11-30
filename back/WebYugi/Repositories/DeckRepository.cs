using Microsoft.EntityFrameworkCore;
using WebYugi.Infrastructure;
using WebYugi.Model;

namespace WebYugi.Repositories;

public sealed class DeckRepository(AppDbContext context) : IDeckRepository
{
    public async Task<IReadOnlyList<Deck>> GetOwnedDecksAsync(int userId, CancellationToken cancellationToken) =>
        await context.Decks.AsNoTracking()
            .Where(deck => deck.UserId == userId)
            .OrderBy(deck => deck.Name)
            .Include(deck => deck.DeckCards)
            .ThenInclude(deckCard => deckCard.Card)
            .ToListAsync(cancellationToken);

    public Task<Deck?> GetOwnedDeckWithCardsAsync(int deckId, int userId, CancellationToken cancellationToken) =>
        context.Decks.AsNoTracking()
            .Where(deck => deck.Id == deckId && deck.UserId == userId)
            .Include(deck => deck.DeckCards)
            .ThenInclude(deckCard => deckCard.Card)
            .FirstOrDefaultAsync(cancellationToken);

    public Task<Deck?> GetOwnedDeckAsync(int deckId, int userId, CancellationToken cancellationToken) =>
        context.Decks.FirstOrDefaultAsync(deck => deck.Id == deckId && deck.UserId == userId, cancellationToken);

    public Task<Deck?> LockOwnedDeckAsync(int deckId, int userId, CancellationToken cancellationToken) =>
        context.Decks.FromSqlInterpolated(
                $"SELECT * FROM decks WHERE \"Id\" = {deckId} AND \"UserId\" = {userId} FOR UPDATE")
            .AsNoTracking()
            .FirstOrDefaultAsync(cancellationToken);

    public Task<bool> CardExistsAsync(int cardId, CancellationToken cancellationToken) =>
        context.Cards.AnyAsync(card => card.Id == cardId, cancellationToken);

    public async Task<IReadOnlyList<DeckCard>> GetDeckCardsAsync(int deckId, CancellationToken cancellationToken) =>
        await context.DeckCards.Where(deckCard => deckCard.DeckId == deckId).ToListAsync(cancellationToken);

    public Task<DeckCard?> GetDeckCardAsync(int deckId, int cardId, CancellationToken cancellationToken) =>
        context.DeckCards.FirstOrDefaultAsync(deckCard =>
            deckCard.DeckId == deckId && deckCard.CardId == cardId,
            cancellationToken);

    public void Add(Deck deck) => context.Decks.Add(deck);
    public void Add(DeckCard deckCard) => context.DeckCards.Add(deckCard);
    public void Remove(Deck deck) => context.Decks.Remove(deck);
    public void Remove(DeckCard deckCard) => context.DeckCards.Remove(deckCard);

    public async Task SaveChangesAsync(CancellationToken cancellationToken) =>
        await context.SaveChangesAsync(cancellationToken);

    public async Task<T> ExecuteInTransactionAsync<T>(Func<Task<T>> operation, CancellationToken cancellationToken)
    {
        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        var result = await operation();
        await transaction.CommitAsync(cancellationToken);
        return result;
    }
}
