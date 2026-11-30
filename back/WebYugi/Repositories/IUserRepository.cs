using WebYugi.Model;

namespace WebYugi.Repositories;

public interface IUserRepository
{
    Task<Users?> FindByIdentifierAsync(string normalizedEmail, string normalizedName, CancellationToken cancellationToken);
    Task<Users?> FindByEmailAsync(string email, CancellationToken cancellationToken);
    Task<Users?> FindInitialAdminCandidateAsync(string normalizedEmail, string email, CancellationToken cancellationToken);
    Task<Users?> GetAsync(int userId, bool tracking, CancellationToken cancellationToken);
    Task<IReadOnlyList<Users>> GetOwnAsync(int userId, CancellationToken cancellationToken);
    Task<bool> HasDuplicateAsync(int userId, string normalizedName, string email, CancellationToken cancellationToken);
    Task<bool> IsAdminAsync(int userId, CancellationToken cancellationToken);
    Task<int?> GetPasswordVersionAsync(int userId, CancellationToken cancellationToken);
    Task<PasswordResetToken?> GetResetTokenAsync(string tokenHash, DateTime now, CancellationToken cancellationToken);
    Task ExpireResetTokensAsync(int userId, DateTime now, long? exceptTokenId, CancellationToken cancellationToken);
    Task<bool> ClaimResetTokenAsync(long tokenId, DateTime now, CancellationToken cancellationToken);
    Task<bool> CanConnectAsync(CancellationToken cancellationToken);
    Task<IReadOnlyList<Users>> GetLegacyPasswordBatchAsync(int batchSize, CancellationToken cancellationToken);
    Task<int> UpdateLegacyPasswordAsync(int userId, string oldPassword, string passwordHash, CancellationToken cancellationToken);
    Task AddInitialAdminAsync(Users user, CancellationToken cancellationToken);
    void Add(Users user);
    void Add(PasswordResetToken token);
    void Remove(Users user);
    void Remove(PasswordResetToken token);
    Task SaveChangesAsync(CancellationToken cancellationToken);
    Task<T> ExecuteInTransactionAsync<T>(Func<Task<T>> operation, CancellationToken cancellationToken);
}
