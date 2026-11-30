using WebYugi.Model;
using WebYugi.Services;
using Xunit;

namespace WebYugi.Tests;

public sealed class DeckValidationServiceTests
{
    private readonly DeckValidationService _service = new(new DefaultCardCopyLimitPolicy());

    [Theory]
    [InlineData(39, false)]
    [InlineData(40, true)]
    [InlineData(60, true)]
    [InlineData(61, false)]
    public void IsValidCardCount_UsesConfiguredDeckBounds(int cardCount, bool expected)
    {
        Assert.Equal(expected, DeckValidationService.IsValidCardCount(cardCount));
    }

    [Fact]
    public void ValidateAddition_RejectsMoreThanThreeCopiesInMainDeck()
    {
        var entries = new[]
        {
            new DeckCard { CardId = 7, Quantity = 3 }
        };

        var result = _service.ValidateAddition(entries, cardId: 7, quantity: 1);

        Assert.Equal(DeckValidationError.CardCopyMaximumExceeded, result.Error);
        Assert.Equal(4, result.CurrentCopies);
        Assert.Equal(3, result.MaximumCopies);
    }

    [Fact]
    public void ValidateAddition_RejectsMoreThanSixtyCards()
    {
        var entries = Enumerable.Range(1, 20)
            .Select(cardId => new DeckCard { CardId = cardId, Quantity = 3 })
            .ToArray();

        var result = _service.ValidateAddition(entries, cardId: 99, quantity: 1);

        Assert.Equal(DeckValidationError.DeckMaximumExceeded, result.Error);
        Assert.Equal(61, result.CardCount);
    }

    [Fact]
    public void ValidateQuantityChange_RejectsMoreThanThreeCopies()
    {
        var target = new DeckCard { CardId = 7, Quantity = 2 };
        var entries = new[] { target };

        var result = _service.ValidateQuantityChange(entries, target, quantity: 4);

        Assert.Equal(DeckValidationError.CardCopyMaximumExceeded, result.Error);
        Assert.Equal(4, result.CurrentCopies);
    }
}
