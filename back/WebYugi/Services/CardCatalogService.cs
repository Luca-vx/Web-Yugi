using Microsoft.EntityFrameworkCore;
using WebYugi.DTOs;
using WebYugi.Exceptions;
using WebYugi.Model;
using WebYugi.Repositories;

namespace WebYugi.Services;

public sealed class CardCatalogService(
    ICardRepository repository,
    ICardImageStorage images,
    ILogger<CardCatalogService> logger)
{
    public async Task<IReadOnlyList<CardDto>> SearchAsync(CardSearchCriteria criteria, CancellationToken cancellationToken)
    {
        var cards = await repository.SearchAsync(criteria, cancellationToken);
        return cards.Select(CardDto.FromEntity).ToArray();
    }

    public async Task<CardDto?> GetAsync(int cardId, CancellationToken cancellationToken)
    {
        var card = await repository.GetAsync(cardId, tracking: false, cancellationToken);
        return card is null ? null : CardDto.FromEntity(card);
    }

    public async Task<CardDto> CreateAsync(CardFormRequest request, CancellationToken cancellationToken)
    {
        ValidateEnums(request);
        var card = new Card();
        ApplyForm(card, request);
        try
        {
            if (request.Image is not null)
                card.ImageUrl = await images.SaveAsync(request.Image, cancellationToken);
        }
        catch (InvalidOperationException exception)
        {
            throw Validation(exception.Message);
        }

        try
        {
            repository.Add(card);
            await repository.SaveChangesAsync(cancellationToken);
            return CardDto.FromEntity(card);
        }
        catch
        {
            await TryDeleteImageAsync(card.ImageUrl);
            throw;
        }
    }

    public async Task<CardDto> UpdateAsync(int cardId, CardFormRequest request, CancellationToken cancellationToken)
    {
        ValidateEnums(request);
        var card = await repository.GetAsync(cardId, tracking: true, cancellationToken)
            ?? throw new ApplicationErrorException(ApplicationErrorKind.NotFound, "Carta não encontrada.");
        var previousImage = card.ImageUrl;
        string? replacementImage = null;
        ApplyForm(card, request);
        try
        {
            if (request.Image is not null)
                replacementImage = await images.SaveAsync(request.Image, cancellationToken);
        }
        catch (InvalidOperationException exception)
        {
            throw Validation(exception.Message);
        }

        try
        {
            if (replacementImage is not null)
                card.ImageUrl = replacementImage;
            await repository.SaveChangesAsync(cancellationToken);
        }
        catch
        {
            await TryDeleteImageAsync(replacementImage);
            throw;
        }

        if (replacementImage is not null)
            await TryDeleteImageAsync(previousImage);
        return CardDto.FromEntity(card);
    }

    public async Task DeleteAsync(int cardId, CancellationToken cancellationToken)
    {
        var card = await repository.GetAsync(cardId, tracking: true, cancellationToken)
            ?? throw new ApplicationErrorException(ApplicationErrorKind.NotFound, "Carta não encontrada.");
        repository.Remove(card);
        try
        {
            await repository.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            throw new ApplicationErrorException(ApplicationErrorKind.Conflict,
                "A carta não pode ser excluída porque está sendo usada em um deck.");
        }

        await TryDeleteImageAsync(card.ImageUrl);
    }

    private async Task TryDeleteImageAsync(string? imageUrl)
    {
        try
        {
            await images.DeleteAsync(imageUrl, CancellationToken.None);
        }
        catch (Exception exception)
        {
            logger.LogError(exception, "Could not remove card image {ImageUrl} from remote storage.", imageUrl);
        }
    }

    private static void ValidateEnums(CardFormRequest request)
    {
        if (!Enum.IsDefined(request.Type)
            || request.Attribute is { } attribute && !Enum.IsDefined(attribute)
            || request.MonsterRace is { } race && !Enum.IsDefined(race))
            throw Validation("Tipo, atributo ou raça inválida.");
    }

    private static void ApplyForm(Card card, CardFormRequest request)
    {
        card.Name = request.Name.Trim();
        card.Type = request.Type;
        card.Attribute = request.Attribute;
        card.MonsterRace = request.MonsterRace;
        card.Level = request.Level;
        card.Attack = request.Attack;
        card.Defense = request.Defense;
        card.Description = request.Description.Trim();
        card.Archetype = string.IsNullOrWhiteSpace(request.Archetype) ? null : request.Archetype.Trim();
        card.Rarity = string.IsNullOrWhiteSpace(request.Rarity) ? null : request.Rarity.Trim();
    }

    private static ApplicationErrorException Validation(string message) =>
        new(ApplicationErrorKind.Validation, message);
}
