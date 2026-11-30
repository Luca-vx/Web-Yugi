using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WebYugi.Services;

namespace WebYugi.Controllers;

[ApiController]
[Route("favorites")]
[Authorize]
public sealed class FavoritesController(FavoriteService favoriteService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List(CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        return Ok(await favoriteService.GetAllAsync(userId, cancellationToken));
    }

    [HttpPost("{cardId:int}")]
    public async Task<IActionResult> Add(int cardId, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        await favoriteService.AddAsync(userId, cardId, cancellationToken);
        return NoContent();
    }

    [HttpDelete("{cardId:int}")]
    public async Task<IActionResult> Remove(int cardId, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        await favoriteService.RemoveAsync(userId, cardId, cancellationToken);
        return NoContent();
    }

    private bool TryGetUserId(out int userId) =>
        int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId);
}
