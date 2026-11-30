using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using WebYugi.Repositories;

namespace WebYugi.Infrastructure;

public sealed class AdminOnlyRequirement : IAuthorizationRequirement;

public sealed class AdminOnlyHandler(IUserRepository users) : AuthorizationHandler<AdminOnlyRequirement>
{
    protected override async Task HandleRequirementAsync(AuthorizationHandlerContext context, AdminOnlyRequirement requirement)
    {
        if (!int.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId)) return;
        if (await users.IsAdminAsync(userId, CancellationToken.None)) context.Succeed(requirement);
    }
}
