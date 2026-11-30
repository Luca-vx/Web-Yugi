using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.FileProviders;
using SkiaSharp;
using WebYugi.Services;
using Xunit;

namespace WebYugi.Tests;

public sealed class LocalCardImageStorageTests
{
    [Fact]
    public async Task SavesAndDeletesImagesInsideProjectUploadsFolder()
    {
        var contentRoot = Path.Combine(Path.GetTempPath(), $"webyugi-{Guid.NewGuid():N}");
        Directory.CreateDirectory(contentRoot);

        try
        {
            var storage = new LocalCardImageStorage(new TestWebHostEnvironment(contentRoot));
            using var bitmap = new SKBitmap(1, 1);
            using var image = SKImage.FromBitmap(bitmap);
            using var encodedImage = image.Encode(SKEncodedImageFormat.Png, 100);
            await using var stream = new MemoryStream(encodedImage.ToArray());
            var upload = new FormFile(stream, 0, stream.Length, "image", "card.png")
            {
                Headers = new HeaderDictionary(),
                ContentType = "image/png"
            };

            var storedPath = await storage.SaveAsync(upload);
            var savedFile = Path.Combine(contentRoot, "uploads", "cartas", Path.GetFileName(storedPath));

            Assert.StartsWith("/uploads/cartas/", storedPath);
            Assert.True(File.Exists(savedFile));

            storage.Delete(storedPath);

            Assert.False(File.Exists(savedFile));
        }
        finally
        {
            Directory.Delete(contentRoot, recursive: true);
        }
    }

    private sealed class TestWebHostEnvironment(string contentRoot) : IWebHostEnvironment
    {
        public string ApplicationName { get; set; } = "WebYugi.Tests";
        public string EnvironmentName { get; set; } = "Testing";
        public string WebRootPath { get; set; } = contentRoot;
        public string ContentRootPath { get; set; } = contentRoot;
        public IFileProvider WebRootFileProvider { get; set; } = new NullFileProvider();
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }
}
