using System.Net;
using System.Text;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using SkiaSharp;
using WebYugi.Services;
using Xunit;

namespace WebYugi.Tests;

public sealed class CloudinaryCardImageStorageTests
{
    [Fact]
    public async Task UploadsValidatedImageAndReturnsSecureUrl()
    {
        var handler = new RecordingHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent("{\"secure_url\":\"https://res.cloudinary.com/test-cloud/image/upload/v1/webyugi/cards/id.png\"}")
        });
        var storage = CreateStorage(handler);

        var imageUrl = await storage.SaveAsync(CreatePngUpload());

        Assert.Equal("https://res.cloudinary.com/test-cloud/image/upload/v1/webyugi/cards/id.png", imageUrl);
        Assert.Equal("https://api.cloudinary.com/v1_1/test-cloud/image/upload", handler.RequestUri?.ToString());
        Assert.Equal("Basic", handler.AuthorizationScheme);
        Assert.Equal("test-key:test-secret", Encoding.UTF8.GetString(Convert.FromBase64String(handler.AuthorizationParameter!)));
        Assert.Contains("public_id", handler.RequestBody);
        Assert.Contains("webyugi/cards/", handler.RequestBody);
    }

    [Fact]
    public async Task DeletesOnlyManagedCloudinaryAssets()
    {
        var handler = new RecordingHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent("{\"result\":\"ok\"}")
        });
        var storage = CreateStorage(handler);

        await storage.DeleteAsync("https://res.cloudinary.com/test-cloud/image/upload/v123/webyugi/cards/card-1.png");

        Assert.Equal("https://api.cloudinary.com/v1_1/test-cloud/image/destroy", handler.RequestUri?.ToString());
        Assert.Contains("webyugi/cards/card-1", handler.RequestBody);
    }

    [Fact]
    public async Task IgnoresLegacyLocalImagePaths()
    {
        var handler = new RecordingHandler(_ => throw new InvalidOperationException("No request should be sent."));
        var storage = CreateStorage(handler);

        await storage.DeleteAsync("/uploads/cartas/legacy.png");

        Assert.Null(handler.RequestUri);
    }

    private static CloudinaryCardImageStorage CreateStorage(RecordingHandler handler)
    {
        var settings = new Dictionary<string, string?>
        {
            ["CLOUDINARY_CLOUD_NAME"] = "test-cloud",
            ["CLOUDINARY_API_KEY"] = "test-key",
            ["CLOUDINARY_API_SECRET"] = "test-secret"
        };
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(settings).Build();
        return new CloudinaryCardImageStorage(new TestHttpClientFactory(handler), configuration);
    }

    private static IFormFile CreatePngUpload()
    {
        using var bitmap = new SKBitmap(1, 1);
        using var image = SKImage.FromBitmap(bitmap);
        using var encodedImage = image.Encode(SKEncodedImageFormat.Png, 100);
        var stream = new MemoryStream(encodedImage.ToArray());
        return new FormFile(stream, 0, stream.Length, "image", "card.png")
        {
            Headers = new HeaderDictionary(),
            ContentType = "image/png"
        };
    }

    private sealed class TestHttpClientFactory(HttpMessageHandler handler) : IHttpClientFactory
    {
        public HttpClient CreateClient(string name) => new(handler, disposeHandler: false);
    }

    private sealed class RecordingHandler(Func<HttpRequestMessage, HttpResponseMessage> responseFactory) : HttpMessageHandler
    {
        public Uri? RequestUri { get; private set; }
        public string? AuthorizationScheme { get; private set; }
        public string? AuthorizationParameter { get; private set; }
        public string RequestBody { get; private set; } = string.Empty;

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            RequestUri = request.RequestUri;
            AuthorizationScheme = request.Headers.Authorization?.Scheme;
            AuthorizationParameter = request.Headers.Authorization?.Parameter;
            RequestBody = await request.Content!.ReadAsStringAsync(cancellationToken);
            return responseFactory(request);
        }
    }
}
