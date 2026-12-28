using System;
using System.Globalization;
using System.Net;

namespace Popfold;

/// <summary>Nome legível para um site arrastado para uma pasta (o usuário pode renomear depois).</summary>
public static class UrlNames
{
    // Segundo nível comum em domínios de países: exemplo.com.br, bbc.co.uk, site.gov.br...
    private static readonly string[] SecondLevel =
    {
        "com", "net", "org", "gov", "edu", "co", "ac", "gob", "mil", "nom", "or", "ne", "go", "art", "blog", "app",
    };

    public static string FromUrl(Uri url) => FromHost(url.Host);

    public static string FromHost(string host)
    {
        if (string.IsNullOrWhiteSpace(host)) return host;
        if (IPAddress.TryParse(host.Trim('[', ']'), out _)) return host;

        var labels = host.ToLowerInvariant().Split('.', StringSplitOptions.RemoveEmptyEntries);
        if (labels.Length > 2 && labels[0] == "www") labels = labels[1..]; // www.gov.br → gov.br
        int n = labels.Length;
        string core;
        if (n <= 1) core = n == 1 ? labels[0] : host;
        else if (n >= 3 && labels[n - 1].Length == 2 && Array.IndexOf(SecondLevel, labels[n - 2]) >= 0)
            core = labels[n - 3];
        else core = labels[n - 2];

        if (core == "www" || core.Length == 0) return host;
        return char.ToUpper(core[0], CultureInfo.InvariantCulture) + core[1..];
    }
}
