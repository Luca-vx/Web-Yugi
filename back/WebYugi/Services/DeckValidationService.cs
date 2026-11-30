using WebYugi.Model;

namespace WebYugi.Services;

public enum DeckValidationError
{
    None,
    DeckMaximumExceeded,
    CardCopyMaximumExceeded
}

public sealed record DeckValidationResult(
    DeckValidationError Error,
    int CardCount,
    int CurrentCopies,
    int MaximumCopies);

public sealed class DeckValidationService(ICardCopyLimitPolicy copyLimitPolicy)
{
    public const int MinimumCards = 40;
    public const int MaximumCards = 60;

    public DeckValidationResult ValidateAddition(IReadOnlyCollection<DeckCard> entries, int cardId, int quantity)
    {
        var cardCount = entries.Sum(entry => entry.Quantity) + quantity;
        var currentCopies = entries.Where(entry => entry.CardId == cardId).Sum(entry => entry.Quantity) + quantity;
        var maximumCopies = copyLimitPolicy.GetMaximumCopies(cardId);

        if (cardCount > MaximumCards)
            return new DeckValidationResult(DeckValidationError.DeckMaximumExceeded, cardCount, currentCopies, maximumCopies);
        if (currentCopies > maximumCopies)
            return new DeckValidationResult(DeckValidationError.CardCopyMaximumExceeded, cardCount, currentCopies, maximumCopies);

        return new DeckValidationResult(DeckValidationError.None, cardCount, currentCopies, maximumCopies);
    }

    public DeckValidationResult ValidateQuantityChange(
        IReadOnlyCollection<DeckCard> entries, DeckCard target, int quantity)
    {
        var cardCount = entries.Sum(entry => entry.Quantity) - target.Quantity + quantity;
        var currentCopies = entries.Where(entry => entry.CardId == target.CardId).Sum(entry => entry.Quantity) - target.Quantity + quantity;
        var maximumCopies = copyLimitPolicy.GetMaximumCopies(target.CardId);

        if (cardCount > MaximumCards)
            return new DeckValidationResult(DeckValidationError.DeckMaximumExceeded, cardCount, currentCopies, maximumCopies);
        if (currentCopies > maximumCopies)
            return new DeckValidationResult(DeckValidationError.CardCopyMaximumExceeded, cardCount, currentCopies, maximumCopies);

        return new DeckValidationResult(DeckValidationError.None, cardCount, currentCopies, maximumCopies);
    }

    public static bool IsValidCardCount(int cardCount) => cardCount is >= MinimumCards and <= MaximumCards;
}
