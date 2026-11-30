using WebYugi.Model;
using WebYugi.Model.Enums;

namespace WebYugi.Repositories;

public sealed record CardSearchCriteria(
    string? Search, CardType? Type, CardAttribute? Attribute, MonsterRace? MonsterRace,
    int? MinAttack, int? MaxAttack, int? MinDefense, int? MaxDefense,
    int? MinLevel, int? MaxLevel, string? Archetype, string? Rarity, string? Description);

public interface ICardRepository
{
    Task<IReadOnlyList<Card>> SearchAsync(CardSearchCriteria criteria, CancellationToken cancellationToken);
    Task<Card?> GetAsync(int cardId, bool tracking, CancellationToken cancellationToken);
    void Add(Card card);
    void Remove(Card card);
    Task SaveChangesAsync(CancellationToken cancellationToken);
}
