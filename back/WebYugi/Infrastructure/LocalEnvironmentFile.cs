namespace WebYugi.Infrastructure;

public static class LocalEnvironmentFile
{
    public static void LoadIfPresent(string path)
    {
        if (!File.Exists(path))
            return;

        foreach (var rawLine in File.ReadLines(path))
        {
            var line = rawLine.Trim();
            if (line.Length == 0 || line.StartsWith('#'))
                continue;

            if (line.StartsWith("export ", StringComparison.Ordinal))
                line = line[7..].TrimStart();

            var separator = line.IndexOf('=');
            if (separator <= 0)
                continue;

            var name = line[..separator].Trim();
            if (name.Length == 0 || name.Any(character => !(char.IsAsciiLetterOrDigit(character) || character == '_')))
                continue;

            var value = line[(separator + 1)..].Trim();
            if (value.Length >= 2 && value[0] == value[^1] && value[0] is '\'' or '"')
                value = value[1..^1];
            else
            {
                var commentStart = value.IndexOf(" #", StringComparison.Ordinal);
                if (commentStart >= 0)
                    value = value[..commentStart].TrimEnd();
            }

            if (Environment.GetEnvironmentVariable(name) is null)
                Environment.SetEnvironmentVariable(name, value);
        }
    }
}
