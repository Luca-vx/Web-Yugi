using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using SkiaSharp;

namespace WebYugi.Services;

public sealed class CloudinaryCardImageStorage : ICardImageStorage
{
    private const long MaxFileBytes = 5 * 1024 * 1024;
    private const string AssetFolder = "webyugi/cards";
    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".jpg", ".jpeg", ".png", ".webp", ".gif"
    };

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly string? _cloudName;
    private readonly string? _apiKey;
    private readonly string? _apiSecret;

    public CloudinaryCardImageStorage(IHttpClientFactory httpClientFactory, IConfiguration configuration)
    {
        _httpClientFactory = httpClientFactory;
        _cloudName = configuration["CLOUDINARY_CLOUD_NAME"];
        _apiKey = configuration["CLOUDINARY_API_KEY"];
        _apiSecret = configuration["CLOUDINARY_API_SECRET"];
    }

    public async Task<string> SaveAsync(IFormFile file, CancellationToken cancellationToken = default)
    {
        ValidateFile(file);
        await using var buffer = new MemoryStream();
        await file.CopyToAsync(buffer, cancellationToken);
        ValidateImage(buffer);

        var credentials = GetCredentials();
        var publicId = $"{AssetFolder}/{Guid.NewGuid():N}";
        using var content = new MultipartFormDataContent();
        using var imageContent = new ByteArrayContent(buffer.ToArray());
        imageContent.Headers.ContentType = new MediaTypeHeaderValue(GetContentType(file.FileName));
        content.Add(imageContent, "file", Path.GetFileName(file.FileName));
        content.Add(new StringContent(publicId), "public_id");

        using var request = CreateRequest(credentials, "image/upload", content);
        using var response = await _httpClientFactory.CreateClient().SendAsync(request, cancellationToken);
        var responseBody = await response.Content.ReadAsStringAsync(cancellationToken);
        if (!response.IsSuccessStatusCode)
            throw new HttpRequestException("O Cloudinary não aceitou o upload da imagem.", null, response.StatusCode);

        using var result = JsonDocument.Parse(responseBody);
        if (!result.RootElement.TryGetProperty("secure_url", out var secureUrl)
            || !Uri.TryCreate(secureUrl.GetString(), UriKind.Absolute, out var imageUri)
            || imageUri.Scheme != Uri.UriSchemeHttps)
            throw new HttpRequestException("O Cloudinary retornou uma URL de imagem inválida.");

        return imageUri.AbsoluteUri;
    }

    public async Task DeleteAsync(string? storedPath, CancellationToken cancellationToken = default)
    {
        if (!TryGetManagedPublicId(storedPath, out var publicId))
            return;

        var credentials = GetCredentials();
        using var content = new MultipartFormDataContent();
        content.Add(new StringContent(publicId), "public_id");
        content.Add(new StringContent("true"), "invalidate");
        using var request = CreateRequest(credentials, "image/destroy", content);
        using var response = await _httpClientFactory.CreateClient().SendAsync(request, cancellationToken);
        if (!response.IsSuccessStatusCode)
            throw new HttpRequestException("O Cloudinary não conseguiu excluir a imagem.", null, response.StatusCode);
    }

    private static void ValidateFile(IFormFile file)
    {
        if (file is null || file.Length == 0)
            throw new InvalidOperationException("Selecione uma imagem.");
        if (file.Length > MaxFileBytes)
            throw new InvalidOperationException("A imagem deve ter no máximo 5 MB.");

        var extension = Path.GetExtension(file.FileName);
        if (string.IsNullOrWhiteSpace(extension) || !AllowedExtensions.Contains(extension))
            throw new InvalidOperationException("Formato inválido. Use JPG, PNG, WEBP ou GIF.");
    }

    private static void ValidateImage(MemoryStream buffer)
    {
        buffer.Position = 0;
        using var codec = SKCodec.Create(buffer);
        if (codec is null)
            throw new InvalidOperationException("O arquivo enviado não é uma imagem válida.");
    }

    private CloudinaryCredentials GetCredentials()
    {
        if (string.IsNullOrWhiteSpace(_cloudName)
            || string.IsNullOrWhiteSpace(_apiKey)
            || string.IsNullOrWhiteSpace(_apiSecret))
            throw new CloudinaryStorageConfigurationException(
                "Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY e CLOUDINARY_API_SECRET para enviar imagens.");

        return new CloudinaryCredentials(_cloudName, _apiKey, _apiSecret);
    }

    private static HttpRequestMessage CreateRequest(
        CloudinaryCredentials credentials,
        string action,
        HttpContent content)
    {
        var request = new HttpRequestMessage(HttpMethod.Post,
            $"https://api.cloudinary.com/v1_1/{Uri.EscapeDataString(credentials.CloudName)}/{action}")
        {
            Content = content
        };
        var token = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{credentials.ApiKey}:{credentials.ApiSecret}"));
        request.Headers.Authorization = new AuthenticationHeaderValue("Basic", token);
        return request;
    }

    private bool TryGetManagedPublicId(string? storedPath, out string publicId)
    {
        publicId = string.Empty;
        if (!Uri.TryCreate(storedPath, UriKind.Absolute, out var uri)
            || uri.Scheme != Uri.UriSchemeHttps
            || uri.Host != "res.cloudinary.com")
            return false;

        var segments = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);
        var uploadIndex = Array.IndexOf(segments, "upload");
        if (uploadIndex < 2 || uploadIndex + 2 >= segments.Length
            || !string.Equals(segments[0], _cloudName, StringComparison.Ordinal)
            || segments[1] != "image")
            return false;

        var assetSegments = segments.Skip(uploadIndex + 1).ToArray();
        if (assetSegments[0].StartsWith('v')
            && assetSegments[0].Length > 1
            && assetSegments[0][1..].All(char.IsAsciiDigit))
            assetSegments = assetSegments[1..];

        if (assetSegments.Length < 3 || assetSegments[0] != AssetFolder.Split('/')[0]
            || assetSegments[1] != AssetFolder.Split('/')[1])
            return false;

        var lastSegment = assetSegments[^1];
        var extension = Path.GetExtension(lastSegment);
        if (string.IsNullOrEmpty(extension))
            return false;

        assetSegments[^1] = Path.GetFileNameWithoutExtension(lastSegment);
        publicId = string.Join('/', assetSegments);
        return true;
    }

    private static string GetContentType(string fileName) => Path.GetExtension(fileName).ToLowerInvariant() switch
    {
        ".jpg" or ".jpeg" => "image/jpeg",
        ".png" => "image/png",
        ".webp" => "image/webp",
        ".gif" => "image/gif",
        _ => "application/octet-stream"
    };

    private sealed record CloudinaryCredentials(string CloudName, string ApiKey, string ApiSecret);
}

public sealed class CloudinaryStorageConfigurationException(string message) : Exception(message);
