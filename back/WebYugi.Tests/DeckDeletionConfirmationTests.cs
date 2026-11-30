using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using WebYugi.Controllers;
using Xunit;

namespace WebYugi.Tests;

public sealed class DeckDeletionConfirmationTests
{
    [Fact]
    public async Task Delete_WithoutExplicitConfirmation_ReturnsBadRequest()
    {
        var controller = new DeckController(null!)
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity(
                        [new Claim(ClaimTypes.NameIdentifier, "12")], "test"))
                }
            }
        };

        var result = await controller.Delete(42);

        var badRequest = Assert.IsType<BadRequestObjectResult>(result);
        Assert.Equal("Confirme a exclusão do deck para continuar.",
            badRequest.Value!.GetType().GetProperty("message")!.GetValue(badRequest.Value));
    }
}
