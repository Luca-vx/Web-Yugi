using WebYugi.Model;

namespace WebYugi.Repositories;

public interface IAdminUserRepository
{
    Task<IReadOnlyList<Users>> SearchAsync(string? search, CancellationToken cancellationToken);
    Task<Users?> GetAsync(int userId, bool tracking, CancellationToken cancellationToken);
    Task<bool> HasDuplicateAsync(int userId, string normalizedName, string email, CancellationToken cancellationToken);
    Task SaveChangesAsync(CancellationToken cancellationToken);
}
