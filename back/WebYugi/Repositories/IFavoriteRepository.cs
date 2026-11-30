using WebYugi.Model;

namespace WebYugi.Repositories;

public interface IFavoriteRepository
{
    Task<IReadOnlyList<Card>> GetCardsAsync(int userId, CancellationToken cancellationToken);
    Task<bool> CardExistsAsync(int cardId, CancellationToken cancellationToken);
    Task<UserFavoriteCard?> GetAsync(int userId, int cardId, CancellationToken cancellationToken);
    void Add(UserFavoriteCard favorite);
    void Remove(UserFavoriteCard favorite);
    Task SaveChangesAsync(CancellationToken cancellationToken);
}
