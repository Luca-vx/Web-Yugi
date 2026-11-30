using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Identity;
using WebYugi.Model;
using WebYugi.Repositories;

namespace WebYugi.Services;

public sealed class InitialAdminSeeder(IServiceProvider services, IConfiguration configuration, ILogger<InitialAdminSeeder> logger) : IHostedService
{
    public async Task StartAsync(CancellationToken cancellationToken)
    {
        var name = (configuration["ADMIN_INITIAL_NAME"] ?? "admin").Trim();
        var email = (configuration["ADMIN_INITIAL_EMAIL"] ?? "admin@gmail.com").Trim().ToLowerInvariant();
        var password = configuration["ADMIN_INITIAL_PASSWORD"];
        if (name.Length is < 3 or > 100 || email.Length > 254 || !new EmailAddressAttribute().IsValid(email))
            throw new InvalidOperationException("ADMIN_INITIAL_NAME ou ADMIN_INITIAL_EMAIL contém valor inválido.");
        if (string.IsNullOrWhiteSpace(password) || !PasswordPolicy.IsStrong(password, name, email.Split('@')[0]))
            throw new InvalidOperationException("Configure ADMIN_INITIAL_PASSWORD com uma senha forte antes de iniciar.");

        await using var scope = services.CreateAsyncScope();
        var users = scope.ServiceProvider.GetRequiredService<IUserRepository>();
        if (!await users.CanConnectAsync(cancellationToken))
            throw new InvalidOperationException("Banco indisponível durante a criação do administrador inicial.");

        var existing = await users.FindInitialAdminCandidateAsync(email, email, cancellationToken);
        if (existing is not null)
        {
            if (!existing.IsAdmin)
                throw new InvalidOperationException($"Já existe uma conta comum com o e-mail {email}. Resolva manualmente antes de inicializar o administrador.");
            return;
        }
        var admin = new Users(name.Trim(), email, "")
        {
            NormalizedName = name.Trim().ToUpperInvariant(),
            NormalizedEmail = email,
            IsAdmin = true,
            SenhaHashed = true
        };
        admin.Senha = scope.ServiceProvider.GetRequiredService<IPasswordHasher<Users>>().HashPassword(admin, password!);
        await users.AddInitialAdminAsync(admin, cancellationToken);
        logger.LogInformation("Administrador inicial verificado/criado.");
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;
}
