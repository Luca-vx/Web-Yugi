namespace WebYugi.Exceptions;

public enum ApplicationErrorKind
{
    Validation,
    NotFound,
    Conflict,
    Unauthorized
}

public sealed class ApplicationErrorException(
    ApplicationErrorKind kind,
    string message,
    IReadOnlyDictionary<string, object?>? details = null) : Exception(message)
{
    public ApplicationErrorKind Kind { get; } = kind;
    public IReadOnlyDictionary<string, object?> Details { get; } = details ?? new Dictionary<string, object?>();
}
