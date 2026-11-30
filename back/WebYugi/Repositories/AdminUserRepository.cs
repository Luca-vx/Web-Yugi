using Microsoft.EntityFrameworkCore;
using WebYugi.Infrastructure;
using WebYugi.Model;

namespace WebYugi.Repositories;

public sealed class AdminUserRepository(AppDbContext context) : IAdminUserRepository
{
    public async Task<IReadOnlyList<Users>> SearchAsync(string? search, CancellationToken cancellationToken)
    {
        var query = context.Users.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(user => EF.Functions.ILike(user.Name, $"%{term}%")
                || EF.Functions.ILike(user.Email, $"%{term}%"));
        }

        return await query.OrderBy(user => user.Name).ToListAsync(cancellationToken);
    }

    public Task<Users?> GetAsync(int userId, bool tracking, CancellationToken cancellationToken)
    {
        var query = tracking ? context.Users : context.Users.AsNoTracking();
        return query.FirstOrDefaultAsync(user => user.Id == userId, cancellationToken);
    }

    public Task<bool> HasDuplicateAsync(
        int userId, string normalizedName, string email, CancellationToken cancellationToken) =>
        context.Users.AnyAsync(user => user.Id != userId
            && (user.NormalizedName == normalizedName || user.NormalizedEmail == email), cancellationToken);

    public async Task SaveChangesAsync(CancellationToken cancellationToken) =>
        await context.SaveChangesAsync(cancellationToken);
}
