using WebYugi.Model.Enums;

namespace WebYugi.DTOs;

public sealed class CardSearchRequest
{
    public string? Search { get; set; }
    public CardType? Type { get; set; }
    public CardAttribute? Attribute { get; set; }
    public MonsterRace? MonsterRace { get; set; }
    public int? MinAttack { get; set; }
    public int? MaxAttack { get; set; }
    public int? MinDefense { get; set; }
    public int? MaxDefense { get; set; }
    public int? MinLevel { get; set; }
    public int? MaxLevel { get; set; }
    public string? Archetype { get; set; }
    public string? Rarity { get; set; }
    public string? Description { get; set; }
}
