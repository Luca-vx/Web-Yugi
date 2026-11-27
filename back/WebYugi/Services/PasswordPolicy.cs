using System.Text.RegularExpressions;

namespace WebYugi.Services;

public static class PasswordPolicy
{
    public const int MinimumLength = 8;
    public const int MaximumLength = 128;

    public static bool IsStrong(string? password, params string?[] accountTerms)
    {
        if (string.IsNullOrWhiteSpace(password) || password.Length is < MinimumLength or > MaximumLength)
            return false;

        if (!password.Any(char.IsUpper)
            || !password.Any(char.IsLower)
            || !password.Any(char.IsDigit)
            || !password.Any(character => char.IsPunctuation(character) || char.IsSymbol(character)))
            return false;

        var normalizedPassword = Normalize(password);
        var normalizedAccountTerms = accountTerms
            .Where(term => !string.IsNullOrWhiteSpace(term))
            .Select(term => Normalize(term!))
            .Where(term => term.Length >= 4);

        return normalizedAccountTerms.All(term => !normalizedPassword.Contains(term, StringComparison.Ordinal));
    }

    private static string Normalize(string value) =>
        Regex.Replace(value, "[^a-z0-9]", "", RegexOptions.IgnoreCase).ToLowerInvariant();
}
