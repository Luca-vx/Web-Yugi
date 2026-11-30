using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WebYugi.DTOs;
using WebYugi.Repositories;
using WebYugi.Services;

namespace WebYugi.Controllers;

[ApiController]
[Route("cards")]
[Authorize]
public sealed class CardsController(CardCatalogService catalogService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] CardSearchRequest request, CancellationToken cancellationToken)
    {
        var criteria = new CardSearchCriteria(request.Search, request.Type, request.Attribute, request.MonsterRace,
            request.MinAttack, request.MaxAttack, request.MinDefense, request.MaxDefense,
            request.MinLevel, request.MaxLevel, request.Archetype, request.Rarity, request.Description);
        return Ok(await catalogService.SearchAsync(criteria, cancellationToken));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id, CancellationToken cancellationToken)
    {
        var card = await catalogService.GetAsync(id, cancellationToken);
        return card is null ? NotFound() : Ok(card);
    }

    [HttpPost]
    [Authorize(Policy = "AdminOnly")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public async Task<IActionResult> Create([FromForm] CardFormRequest request, CancellationToken cancellationToken)
    {
        var card = await catalogService.CreateAsync(request, cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = card.Id }, card);
    }

    [HttpPut("{id:int}")]
    [Authorize(Policy = "AdminOnly")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public async Task<IActionResult> Update(int id, [FromForm] CardFormRequest request, CancellationToken cancellationToken) =>
        Ok(await catalogService.UpdateAsync(id, request, cancellationToken));

    [HttpDelete("{id:int}")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        await catalogService.DeleteAsync(id, cancellationToken);
        return NoContent();
    }
}
