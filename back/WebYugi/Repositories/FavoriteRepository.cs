using Microsoft.EntityFrameworkCore;
using WebYugi.Infrastructure;
using WebYugi.Model;

namespace WebYugi.Repositories;

public sealed class FavoriteRepository(AppDbContext context) : IFavoriteRepository
{
    public async Task<IReadOnlyList<Card>> GetCardsAsync(int userId, CancellationToken cancellationToken) =>
        await context.UserFavoriteCards.AsNoTracking()
            .Where(favorite => favorite.UserId == userId)
            .Select(favorite => favorite.Card)
            .OrderBy(card => card.Name)
            .ToListAsync(cancellationToken);

    public Task<bool> CardExistsAsync(int cardId, CancellationToken cancellationToken) =>
        context.Cards.AnyAsync(card => card.Id == cardId, cancellationToken);

    public Task<UserFavoriteCard?> GetAsync(int userId, int cardId, CancellationToken cancellationToken) =>
        context.UserFavoriteCards.FirstOrDefaultAsync(
            favorite => favorite.UserId == userId && favorite.CardId == cardId,
            cancellationToken);

    public void Add(UserFavoriteCard favorite) => context.UserFavoriteCards.Add(favorite);
    public void Remove(UserFavoriteCard favorite) => context.UserFavoriteCards.Remove(favorite);

    public async Task SaveChangesAsync(CancellationToken cancellationToken) =>
        await context.SaveChangesAsync(cancellationToken);
}
