using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
using WebYugi.DTOs;
using WebYugi.Exceptions;
using WebYugi.Repositories;

namespace WebYugi.Services;

public sealed record UpdateAdminUserCommand(int UserId, string Name, string Email);

public sealed class AdminUserService(IAdminUserRepository repository)
{
    public async Task<IReadOnlyList<UserDto>> ListAsync(string? search, CancellationToken cancellationToken)
    {
        var users = await repository.SearchAsync(search, cancellationToken);
        return users.Select(ToDto).ToArray();
    }

    public async Task<UserDto> GetAsync(int userId, CancellationToken cancellationToken)
    {
        var user = await repository.GetAsync(userId, tracking: false, cancellationToken)
            ?? throw NotFound();
        return ToDto(user);
    }

    public async Task<UserDto> UpdateAsync(UpdateAdminUserCommand command, CancellationToken cancellationToken)
    {
        var name = command.Name.Trim();
        var email = command.Email.Trim().ToLowerInvariant();
        if (name.Length is < 3 or > 100 || email.Length > 254
            || !new EmailAddressAttribute().IsValid(email))
            throw new ApplicationErrorException(ApplicationErrorKind.Validation, "Informe um nome e e-mail válidos.");

        var normalizedName = name.ToUpperInvariant();
        if (await repository.HasDuplicateAsync(command.UserId, normalizedName, email, cancellationToken))
            throw Conflict();

        var user = await repository.GetAsync(command.UserId, tracking: true, cancellationToken)
            ?? throw NotFound();
        user.Name = name;
        user.Email = email;
        user.NormalizedName = normalizedName;
        user.NormalizedEmail = email;

        try
        {
            await repository.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (
            exception.InnerException is Npgsql.PostgresException { SqlState: Npgsql.PostgresErrorCodes.UniqueViolation })
        {
            throw Conflict();
        }

        return ToDto(user);
    }

    private static UserDto ToDto(Model.Users user) =>
        new(user.Id, user.Name, user.Email, user.DataCadastro, user.IsAdmin, user.MustChangePassword);

    private static ApplicationErrorException NotFound() =>
        new(ApplicationErrorKind.NotFound, "Usuário não encontrado.");

    private static ApplicationErrorException Conflict() =>
        new(ApplicationErrorKind.Conflict, "Esse nome ou e-mail já está sendo usado.");
}
