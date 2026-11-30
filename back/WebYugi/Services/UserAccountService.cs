using System.ComponentModel.DataAnnotations;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using WebYugi.DTOs;
using WebYugi.Exceptions;
using WebYugi.Model;
using WebYugi.Repositories;

namespace WebYugi.Services;

public sealed class UserAccountService(
    IUserRepository repository,
    IPasswordHasher<Users> passwordHasher,
    IPasswordResetEmailSender emailSender,
    IConfiguration configuration,
    ILogger<UserAccountService> logger)
{
    private readonly Users _dummyUser = new("", "", "");
    private readonly string _dummyPasswordHash = passwordHasher.HashPassword(
        new Users("", "", ""), Convert.ToBase64String(RandomNumberGenerator.GetBytes(24)));

    public async Task<Users?> LoginAsync(LoginRequest request, CancellationToken cancellationToken)
    {
        var identifier = request.EmailOrName.Trim();
        var user = await repository.FindByIdentifierAsync(identifier.ToLowerInvariant(),
            identifier.ToUpperInvariant(), cancellationToken);
        if (user is null)
        {
            passwordHasher.VerifyHashedPassword(_dummyUser, _dummyPasswordHash, request.Password);
            return null;
        }

        if (!VerifyPassword(user, request.Password)) return null;
        if (!user.SenhaHashed || passwordHasher.VerifyHashedPassword(user, user.Senha, request.Password)
                == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.Senha = passwordHasher.HashPassword(user, request.Password);
            user.SenhaHashed = true;
            await repository.SaveChangesAsync(cancellationToken);
        }

        return user;
    }

    public async Task<UserDto> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken)
    {
        var name = request.Name.Trim();
        var email = request.Email.Trim().ToLowerInvariant();
        if (!PasswordPolicy.IsStrong(request.Senha, name, email.Split('@')[0]))
            throw new ApplicationErrorException(ApplicationErrorKind.Validation,
                "Use uma senha com pelo menos 8 caracteres, letras maiúsculas e minúsculas, um número e um símbolo. Evite dados da conta.");

        var normalizedName = name.ToUpperInvariant();
        if (await repository.HasDuplicateAsync(0, normalizedName, email, cancellationToken))
            throw RegistrationConflict();

        var user = new Users(name, email, "")
        {
            SenhaHashed = true,
            NormalizedName = normalizedName,
            NormalizedEmail = email
        };
        user.Senha = passwordHasher.HashPassword(user, request.Senha);
        repository.Add(user);
        try
        {
            await repository.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (IsUniqueViolation(exception))
        {
            logger.LogInformation("Cadastro rejeitado por conflito em restrição única.");
            throw RegistrationConflict();
        }

        return ToDto(user);
    }

    public async Task RequestPasswordResetAsync(ForgotPasswordRequest request, CancellationToken cancellationToken)
    {
        if (!emailSender.IsConfigured) return;
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await repository.FindByEmailAsync(email, cancellationToken);
        if (user is null) return;

        var now = DateTime.UtcNow;
        await repository.ExpireResetTokensAsync(user.Id, now, null, cancellationToken);
        var rawToken = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(32));
        var token = new PasswordResetToken
        {
            UserId = user.Id,
            TokenHash = HashToken(rawToken),
            ExpiresAt = now.AddMinutes(20)
        };
        repository.Add(token);
        await repository.SaveChangesAsync(cancellationToken);

        var resetBaseUrl = configuration["Email:PasswordResetUrl"];
        if (!Uri.TryCreate(resetBaseUrl, UriKind.Absolute, out var baseUri) || baseUri.Scheme != Uri.UriSchemeHttps)
        {
            logger.LogError("Password reset email is configured without a valid HTTPS reset URL.");
            repository.Remove(token);
            await repository.SaveChangesAsync(cancellationToken);
            return;
        }

        var separator = resetBaseUrl!.Contains('?') ? "&" : "?";
        var resetUrl = $"{resetBaseUrl}{separator}token={Uri.EscapeDataString(rawToken)}";
        try
        {
            await emailSender.SendAsync(email, user.Name, resetUrl, cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            logger.LogError("Password reset email delivery failed: {ErrorType}", exception.GetType().Name);
            repository.Remove(token);
            await repository.SaveChangesAsync(cancellationToken);
        }
    }

    public async Task ResetPasswordAsync(ResetPasswordRequest request, CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;
        var token = await repository.GetResetTokenAsync(HashToken(request.Token), now, cancellationToken)
            ?? throw ResetTokenError();
        if (!PasswordPolicy.IsStrong(request.NewPassword, token.User.Name, token.User.Email.Split('@')[0]))
            throw new ApplicationErrorException(ApplicationErrorKind.Validation,
                "Use uma senha com pelo menos 8 caracteres, letras maiúsculas e minúsculas, um número e um símbolo. Evite dados da conta.");

        await repository.ExecuteInTransactionAsync(async () =>
        {
            if (!await repository.ClaimResetTokenAsync(token.Id, now, cancellationToken))
                throw ResetTokenError();
            token.User.Senha = passwordHasher.HashPassword(token.User, request.NewPassword);
            token.User.SenhaHashed = true;
            token.User.MustChangePassword = false;
            token.User.PasswordVersion++;
            await repository.ExpireResetTokensAsync(token.UserId, now, token.Id, cancellationToken);
            await repository.SaveChangesAsync(cancellationToken);
            return true;
        }, cancellationToken);
    }

    public async Task<UserDto> GetAsync(int userId, CancellationToken cancellationToken)
    {
        var user = await repository.GetAsync(userId, tracking: false, cancellationToken)
            ?? throw new ApplicationErrorException(ApplicationErrorKind.NotFound, "Usuário não encontrado.");
        return ToDto(user);
    }

    public async Task<IReadOnlyList<UserDto>> GetOwnAsync(int userId, CancellationToken cancellationToken)
    {
        var users = await repository.GetOwnAsync(userId, cancellationToken);
        return users.Select(ToDto).ToArray();
    }

    public async Task<Users> UpdateAsync(int userId, UpdateProfileRequest request, CancellationToken cancellationToken)
    {
        var name = request.Name?.Trim();
        var email = request.Email?.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(name) || name.Length is < 3 or > 100
            || string.IsNullOrWhiteSpace(email) || email.Length > 254
            || !new EmailAddressAttribute().IsValid(email))
            throw new ApplicationErrorException(ApplicationErrorKind.Validation, "Informe um nome e e-mail válidos.");

        var normalizedName = name.ToUpperInvariant();
        if (await repository.HasDuplicateAsync(userId, normalizedName, email, cancellationToken))
            throw ProfileConflict();

        var user = await repository.GetAsync(userId, tracking: true, cancellationToken)
            ?? throw new ApplicationErrorException(ApplicationErrorKind.NotFound, "Usuário não encontrado.");
        string? newPassword = null;
        if (!string.IsNullOrEmpty(request.Senha))
        {
            if (!PasswordPolicy.IsStrong(request.Senha, name, email.Split('@')[0]))
                throw new ApplicationErrorException(ApplicationErrorKind.Validation,
                    "Use uma senha com pelo menos 8 caracteres, letras maiúsculas e minúsculas, um número e um símbolo. Evite dados da conta.");
            if (string.IsNullOrWhiteSpace(request.SenhaAtual) || !VerifyPassword(user, request.SenhaAtual))
                throw new ApplicationErrorException(ApplicationErrorKind.Unauthorized, "A senha atual está incorreta.");
            newPassword = request.Senha;
        }

        user.Name = name;
        user.Email = email;
        user.NormalizedName = normalizedName;
        user.NormalizedEmail = email;
        if (newPassword is not null) UpdatePassword(user, newPassword);

        try
        {
            await repository.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (IsUniqueViolation(exception))
        {
            throw ProfileConflict();
        }
        return user;
    }

    public async Task DeleteAsync(int userId, CancellationToken cancellationToken)
    {
        var user = await repository.GetAsync(userId, tracking: true, cancellationToken)
            ?? throw new ApplicationErrorException(ApplicationErrorKind.NotFound, "Usuário não encontrado.");
        if (user.IsAdmin)
            throw new ApplicationErrorException(ApplicationErrorKind.Conflict,
                "Um administrador não pode excluir a própria conta por este endpoint. Faça a transferência administrativa manualmente antes.");
        repository.Remove(user);
        await repository.SaveChangesAsync(cancellationToken);
    }

    public static UserDto ToDto(Users user) =>
        new(user.Id, user.Name, user.Email, user.DataCadastro, user.IsAdmin, user.MustChangePassword);

    private bool VerifyPassword(Users user, string password) => user.SenhaHashed
        ? passwordHasher.VerifyHashedPassword(user, user.Senha, password) != PasswordVerificationResult.Failed
        : CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(user.Senha), Encoding.UTF8.GetBytes(password));

    private void UpdatePassword(Users user, string password)
    {
        user.Senha = passwordHasher.HashPassword(user, password);
        user.SenhaHashed = true;
        user.PasswordVersion++;
        user.MustChangePassword = false;
    }

    private static bool IsUniqueViolation(DbUpdateException exception) =>
        exception.InnerException is Npgsql.PostgresException { SqlState: Npgsql.PostgresErrorCodes.UniqueViolation };

    private static ApplicationErrorException RegistrationConflict() =>
        new(ApplicationErrorKind.Conflict, "Não foi possível concluir o cadastro com os dados informados.");

    private static ApplicationErrorException ProfileConflict() =>
        new(ApplicationErrorKind.Conflict, "Esse nome ou e-mail já está sendo usado.");

    private static ApplicationErrorException ResetTokenError() =>
        new(ApplicationErrorKind.Validation, "Link de redefinição inválido ou expirado.");

    private static string HashToken(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}
