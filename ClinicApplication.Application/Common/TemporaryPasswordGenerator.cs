using System.Security.Cryptography;

namespace ClinicApplication.Application.Common;

public static class TemporaryPasswordGenerator
{
    public static string Generate()
    {
        var bytes = RandomNumberGenerator.GetBytes(12);
        return Convert.ToBase64String(bytes)
            .TrimEnd('=')
            .Replace('+', '-')
            .Replace('/', '_');
    }
}
