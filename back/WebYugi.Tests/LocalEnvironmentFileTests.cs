using WebYugi.Infrastructure;
using Xunit;

namespace WebYugi.Tests;

public sealed class LocalEnvironmentFileTests
{
    [Fact]
    public void LoadsValuesWithoutOverwritingExistingEnvironmentVariables()
    {
        const string existingName = "WEBYUGI_ENV_TEST_EXISTING";
        const string fileName = "WEBYUGI_ENV_TEST_FILE";
        var previousExistingValue = Environment.GetEnvironmentVariable(existingName);
        var previousFileValue = Environment.GetEnvironmentVariable(fileName);
        var path = Path.GetTempFileName();

        try
        {
            Environment.SetEnvironmentVariable(existingName, "from-environment");
            Environment.SetEnvironmentVariable(fileName, null);
            File.WriteAllText(path, $"{existingName}=from-file\n{fileName}=\"from-file\"\n");

            LocalEnvironmentFile.LoadIfPresent(path);

            Assert.Equal("from-environment", Environment.GetEnvironmentVariable(existingName));
            Assert.Equal("from-file", Environment.GetEnvironmentVariable(fileName));
        }
        finally
        {
            Environment.SetEnvironmentVariable(existingName, previousExistingValue);
            Environment.SetEnvironmentVariable(fileName, previousFileValue);
            File.Delete(path);
        }
    }
}
