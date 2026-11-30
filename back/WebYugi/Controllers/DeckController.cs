using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WebYugi.DTOs;
using WebYugi.Services;

namespace WebYugi.Controllers;

[ApiController]
[Route("decks")]
[Authorize]
public sealed class DeckController(DeckService deckService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<DeckDto>>> GetAll()
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        return Ok(await deckService.GetAllAsync(userId, HttpContext.RequestAborted));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<DeckDto>> Get(int id)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        return Ok(await deckService.GetAsync(id, userId, HttpContext.RequestAborted));
    }

    [HttpPost]
    public async Task<ActionResult<DeckDto>> Create([FromBody] CreateDeckRequest request)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var deck = await deckService.CreateAsync(userId, request.Name, HttpContext.RequestAborted);
        return CreatedAtAction(nameof(Get), new { id = deck.Id }, deck);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<DeckDto>> Rename(int id, [FromBody] UpdateDeckRequest request)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        return Ok(await deckService.RenameAsync(id, userId, request.Name, HttpContext.RequestAborted));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, [FromQuery] bool confirmed = false)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!confirmed)
            return BadRequest(new { message = "Confirme a exclusão do deck para continuar." });
        await deckService.DeleteAsync(id, userId, HttpContext.RequestAborted);
        return NoContent();
    }

    [HttpPatch("{deckId:int}/cards/{cardId:int}")]
    public async Task<ActionResult<DeckDto>> AddCard(int deckId, int cardId, [FromBody] AddDeckCardRequest? request)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var command = new DeckCardCommand(deckId, cardId, userId, request?.Quantity ?? 1);
        return Ok(await deckService.AddCardAsync(command, HttpContext.RequestAborted));
    }

    [HttpPut("{deckId:int}/cards/{cardId:int}")]
    public async Task<ActionResult<DeckDto>> UpdateCardQuantity(
        int deckId, int cardId, [FromBody] UpdateDeckCardQuantityRequest request)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var command = new DeckCardCommand(deckId, cardId, userId, request.Quantity);
        return Ok(await deckService.UpdateCardQuantityAsync(command, HttpContext.RequestAborted));
    }

    [HttpDelete("{deckId:int}/cards/{cardId:int}")]
    public async Task<ActionResult<DeckDto>> RemoveCard(int deckId, int cardId)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var command = new DeckCardCommand(deckId, cardId, userId, 0);
        return Ok(await deckService.RemoveCardAsync(command, HttpContext.RequestAborted));
    }

    private bool TryGetUserId(out int userId) =>
        int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId);
}
