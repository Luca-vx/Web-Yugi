using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;
using WebYugi.Exceptions;
using WebYugi.Infrastructure;
using Xunit;

namespace WebYugi.Tests;

public sealed class ApiExceptionMiddlewareTests
{
    [Theory]
    [InlineData(ApplicationErrorKind.Validation, StatusCodes.Status400BadRequest)]
    [InlineData(ApplicationErrorKind.NotFound, StatusCodes.Status404NotFound)]
    [InlineData(ApplicationErrorKind.Conflict, StatusCodes.Status409Conflict)]
    [InlineData(ApplicationErrorKind.Unauthorized, StatusCodes.Status401Unauthorized)]
    public async Task ApplicationErrors_MapToHttpStatusAndMessage(
        ApplicationErrorKind kind, int expectedStatus)
    {
        var context = CreateContext();
        var middleware = CreateMiddleware(_ =>
            Task.FromException(new ApplicationErrorException(kind, "Erro de teste.")));

        await middleware.InvokeAsync(context);

        Assert.Equal(expectedStatus, context.Response.StatusCode);
        var body = await ReadJsonAsync(context);
        Assert.Equal("Erro de teste.", body.RootElement.GetProperty("message").GetString());
    }

    [Fact]
    public async Task UnexpectedErrors_ReturnGenericMessageWithoutTechnicalDetails()
    {
        var context = CreateContext();
        var middleware = CreateMiddleware(_ =>
            Task.FromException(new InvalidOperationException("secret database detail")));

        await middleware.InvokeAsync(context);

        Assert.Equal(StatusCodes.Status500InternalServerError, context.Response.StatusCode);
        var body = await ReadJsonAsync(context);
        Assert.Equal("Ocorreu um erro interno.", body.RootElement.GetProperty("message").GetString());
        Assert.DoesNotContain("secret", body.RootElement.GetRawText(), StringComparison.OrdinalIgnoreCase);
    }

    private static DefaultHttpContext CreateContext()
    {
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();
        return context;
    }

    private static ApiExceptionMiddleware CreateMiddleware(RequestDelegate next) =>
        new(next, NullLogger<ApiExceptionMiddleware>.Instance);

    private static async Task<JsonDocument> ReadJsonAsync(HttpContext context)
    {
        context.Response.Body.Position = 0;
        return await JsonDocument.ParseAsync(context.Response.Body);
    }
}
