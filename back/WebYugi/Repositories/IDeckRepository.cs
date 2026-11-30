using WebYugi.Model;

namespace WebYugi.Repositories;

public interface IDeckRepository
{
    Task<IReadOnlyList<Deck>> GetOwnedDecksAsync(int userId, CancellationToken cancellationToken);
    Task<Deck?> GetOwnedDeckWithCardsAsync(int deckId, int userId, CancellationToken cancellationToken);
    Task<Deck?> GetOwnedDeckAsync(int deckId, int userId, CancellationToken cancellationToken);
    Task<Deck?> LockOwnedDeckAsync(int deckId, int userId, CancellationToken cancellationToken);
    Task<bool> CardExistsAsync(int cardId, CancellationToken cancellationToken);
    Task<IReadOnlyList<DeckCard>> GetDeckCardsAsync(int deckId, CancellationToken cancellationToken);
    Task<DeckCard?> GetDeckCardAsync(int deckId, int cardId, CancellationToken cancellationToken);
    void Add(Deck deck);
    void Add(DeckCard deckCard);
    void Remove(Deck deck);
    void Remove(DeckCard deckCard);
    Task SaveChangesAsync(CancellationToken cancellationToken);
    Task<T> ExecuteInTransactionAsync<T>(Func<Task<T>> operation, CancellationToken cancellationToken);
}
