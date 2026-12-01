namespace WebYugi.Services
{
    public interface ICardImageStorage
    {
        Task<string> SaveAsync(IFormFile file, CancellationToken cancellationToken = default);
        Task DeleteAsync(string? storedPath, CancellationToken cancellationToken = default);
    }
}
