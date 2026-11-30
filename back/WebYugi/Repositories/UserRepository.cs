using Microsoft.EntityFrameworkCore;
using WebYugi.Infrastructure;
using WebYugi.Model;

namespace WebYugi.Repositories;

public sealed class UserRepository(AppDbContext context) : IUserRepository
{
    public Task<Users?> FindByIdentifierAsync(string normalizedEmail, string normalizedName, CancellationToken cancellationToken) =>
        context.Users.FirstOrDefaultAsync(user =>
            user.NormalizedEmail == normalizedEmail || user.NormalizedName == normalizedName, cancellationToken);

    public Task<Users?> FindByEmailAsync(string email, CancellationToken cancellationToken) =>
        context.Users.FirstOrDefaultAsync(user => user.NormalizedEmail == email, cancellationToken);

    public Task<Users?> FindInitialAdminCandidateAsync(
        string normalizedEmail, string email, CancellationToken cancellationToken) =>
        context.Users.SingleOrDefaultAsync(user =>
            user.NormalizedEmail == normalizedEmail || user.Email.ToLower() == email, cancellationToken);

    public Task<Users?> GetAsync(int userId, bool tracking, CancellationToken cancellationToken)
    {
        var query = tracking ? context.Users : context.Users.AsNoTracking();
        return query.FirstOrDefaultAsync(user => user.Id == userId, cancellationToken);
    }

    public async Task<IReadOnlyList<Users>> GetOwnAsync(int userId, CancellationToken cancellationToken) =>
        await context.Users.AsNoTracking().Where(user => user.Id == userId).ToListAsync(cancellationToken);

    public Task<bool> HasDuplicateAsync(
        int userId, string normalizedName, string email, CancellationToken cancellationToken) =>
        context.Users.AnyAsync(user => user.Id != userId
            && (user.NormalizedName == normalizedName || user.NormalizedEmail == email), cancellationToken);

    public Task<bool> IsAdminAsync(int userId, CancellationToken cancellationToken) =>
        context.Users.AsNoTracking().AnyAsync(user => user.Id == userId && user.IsAdmin, cancellationToken);

    public Task<int?> GetPasswordVersionAsync(int userId, CancellationToken cancellationToken) =>
        context.Users.AsNoTracking().Where(user => user.Id == userId)
            .Select(user => (int?)user.PasswordVersion).SingleOrDefaultAsync(cancellationToken);

    public Task<PasswordResetToken?> GetResetTokenAsync(string tokenHash, DateTime now, CancellationToken cancellationToken) =>
        context.PasswordResetTokens.Include(token => token.User)
            .FirstOrDefaultAsync(token => token.TokenHash == tokenHash
                && token.UsedAt == null && token.ExpiresAt > now, cancellationToken);

    public async Task ExpireResetTokensAsync(
        int userId, DateTime now, long? exceptTokenId, CancellationToken cancellationToken)
    {
        await context.PasswordResetTokens.Where(token => token.UserId == userId
                && token.UsedAt == null && (exceptTokenId == null || token.Id != exceptTokenId))
            .ExecuteUpdateAsync(update => update.SetProperty(token => token.UsedAt, now), cancellationToken);
    }

    public async Task<bool> ClaimResetTokenAsync(long tokenId, DateTime now, CancellationToken cancellationToken) =>
        await context.PasswordResetTokens.Where(token => token.Id == tokenId
                && token.UsedAt == null && token.ExpiresAt > now)
            .ExecuteUpdateAsync(update => update.SetProperty(token => token.UsedAt, now), cancellationToken) == 1;

    public Task<bool> CanConnectAsync(CancellationToken cancellationToken) =>
        !context.Database.IsRelational()
            ? Task.FromResult(true)
            : context.Database.CanConnectAsync(cancellationToken);

    public async Task<IReadOnlyList<Users>> GetLegacyPasswordBatchAsync(int batchSize, CancellationToken cancellationToken) =>
        await context.Users.AsNoTracking().Where(user => !user.SenhaHashed)
            .OrderBy(user => user.Id).Take(batchSize).ToListAsync(cancellationToken);

    public Task<int> UpdateLegacyPasswordAsync(
        int userId, string oldPassword, string passwordHash, CancellationToken cancellationToken) =>
        context.Users.Where(user => user.Id == userId && !user.SenhaHashed && user.Senha == oldPassword)
            .ExecuteUpdateAsync(update => update.SetProperty(user => user.Senha, passwordHash)
                .SetProperty(user => user.SenhaHashed, true), cancellationToken);

    public async Task AddInitialAdminAsync(Users user, CancellationToken cancellationToken)
    {
        context.Users.Add(user);
        try
        {
            await context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (
            exception.InnerException is Npgsql.PostgresException { SqlState: Npgsql.PostgresErrorCodes.UniqueViolation })
        {
            context.ChangeTracker.Clear();
            if (!await context.Users.AnyAsync(candidate =>
                    candidate.NormalizedEmail == user.NormalizedEmail && candidate.IsAdmin, cancellationToken))
                throw;
        }
    }

    public void Add(Users user) => context.Users.Add(user);
    public void Add(PasswordResetToken token) => context.PasswordResetTokens.Add(token);
    public void Remove(Users user) => context.Users.Remove(user);
    public void Remove(PasswordResetToken token) => context.PasswordResetTokens.Remove(token);

    public async Task SaveChangesAsync(CancellationToken cancellationToken) =>
        await context.SaveChangesAsync(cancellationToken);

    public async Task<T> ExecuteInTransactionAsync<T>(Func<Task<T>> operation, CancellationToken cancellationToken)
    {
        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        var result = await operation();
        await transaction.CommitAsync(cancellationToken);
        return result;
    }
}
