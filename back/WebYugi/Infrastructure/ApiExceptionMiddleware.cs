using System.Net;
using WebYugi.Exceptions;

namespace WebYugi.Infrastructure;

public sealed class ApiExceptionMiddleware(RequestDelegate next, ILogger<ApiExceptionMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            throw;
        }
        catch (ApplicationErrorException exception)
        {
            await WriteErrorAsync(context, exception);
        }
        catch (Exception exception)
        {
            logger.LogError(exception, "Unhandled request failure for {Method} {Path}.", context.Request.Method, context.Request.Path);
            if (context.Response.HasStarted) throw;

            context.Response.Clear();
            context.Response.StatusCode = (int)HttpStatusCode.InternalServerError;
            await context.Response.WriteAsJsonAsync(new { message = "Ocorreu um erro interno." });
        }
    }

    private static async Task WriteErrorAsync(HttpContext context, ApplicationErrorException exception)
    {
        if (context.Response.HasStarted) throw exception;

        var statusCode = exception.Kind switch
        {
            ApplicationErrorKind.Validation => StatusCodes.Status400BadRequest,
            ApplicationErrorKind.NotFound => StatusCodes.Status404NotFound,
            ApplicationErrorKind.Conflict => StatusCodes.Status409Conflict,
            ApplicationErrorKind.Unauthorized => StatusCodes.Status401Unauthorized,
            _ => StatusCodes.Status500InternalServerError
        };

        context.Response.Clear();
        context.Response.StatusCode = statusCode;
        var body = new Dictionary<string, object?>(exception.Details)
        {
            ["message"] = exception.Message
        };
        await context.Response.WriteAsJsonAsync(body);
    }
}
