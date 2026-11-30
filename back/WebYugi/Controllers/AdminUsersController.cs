using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WebYugi.DTOs;
using WebYugi.Services;

namespace WebYugi.Controllers;

[ApiController]
[Route("api/admin/users")]
[Authorize(Policy = "AdminOnly")]
public sealed class AdminUsersController(AdminUserService userService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<UserDto>>> List(
        [FromQuery] string? search, CancellationToken cancellationToken) =>
        Ok(await userService.ListAsync(search, cancellationToken));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<UserDto>> Get(int id, CancellationToken cancellationToken) =>
        Ok(await userService.GetAsync(id, cancellationToken));

    [HttpPut("{id:int}")]
    public async Task<ActionResult<UserDto>> Update(
        int id, [FromBody] UpdateUserRequest request, CancellationToken cancellationToken) =>
        Ok(await userService.UpdateAsync(new UpdateAdminUserCommand(id, request.Name, request.Email), cancellationToken));

    public sealed record UpdateUserRequest(string Name, string Email);
}
