using Microsoft.EntityFrameworkCore;
using WebYugi.Infrastructure;
using WebYugi.Model;

namespace WebYugi.Repositories;

public sealed class CardRepository(AppDbContext context) : ICardRepository
{
    public async Task<IReadOnlyList<Card>> SearchAsync(CardSearchCriteria criteria, CancellationToken cancellationToken)
    {
        var query = context.Cards.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(criteria.Search))
            query = query.Where(card => EF.Functions.ILike(card.Name, $"%{criteria.Search.Trim()}%"));
        if (criteria.Type.HasValue) query = query.Where(card => card.Type == criteria.Type.Value);
        if (criteria.Attribute.HasValue) query = query.Where(card => card.Attribute == criteria.Attribute.Value);
        if (criteria.MonsterRace.HasValue) query = query.Where(card => card.MonsterRace == criteria.MonsterRace.Value);
        if (criteria.MinAttack.HasValue) query = query.Where(card => card.Attack >= criteria.MinAttack.Value);
        if (criteria.MaxAttack.HasValue) query = query.Where(card => card.Attack <= criteria.MaxAttack.Value);
        if (criteria.MinDefense.HasValue) query = query.Where(card => card.Defense >= criteria.MinDefense.Value);
        if (criteria.MaxDefense.HasValue) query = query.Where(card => card.Defense <= criteria.MaxDefense.Value);
        if (criteria.MinLevel.HasValue) query = query.Where(card => card.Level >= criteria.MinLevel.Value);
        if (criteria.MaxLevel.HasValue) query = query.Where(card => card.Level <= criteria.MaxLevel.Value);
        if (!string.IsNullOrWhiteSpace(criteria.Archetype))
            query = query.Where(card => card.Archetype != null && EF.Functions.ILike(card.Archetype, $"%{criteria.Archetype.Trim()}%"));
        if (!string.IsNullOrWhiteSpace(criteria.Rarity))
            query = query.Where(card => card.Rarity != null && EF.Functions.ILike(card.Rarity, $"%{criteria.Rarity.Trim()}%"));
        if (!string.IsNullOrWhiteSpace(criteria.Description))
            query = query.Where(card => EF.Functions.ILike(card.Description, $"%{criteria.Description.Trim()}%"));

        return await query.OrderBy(card => card.Name).ToListAsync(cancellationToken);
    }

    public Task<Card?> GetAsync(int cardId, bool tracking, CancellationToken cancellationToken)
    {
        var query = tracking ? context.Cards : context.Cards.AsNoTracking();
        return query.FirstOrDefaultAsync(card => card.Id == cardId, cancellationToken);
    }

    public void Add(Card card) => context.Cards.Add(card);
    public void Remove(Card card) => context.Cards.Remove(card);

    public async Task SaveChangesAsync(CancellationToken cancellationToken) =>
        await context.SaveChangesAsync(cancellationToken);
}
