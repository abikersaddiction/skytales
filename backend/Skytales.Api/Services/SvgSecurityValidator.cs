using System.Text.RegularExpressions;

namespace Skytales.Api.Services;

public static partial class SvgSecurityValidator
{
    private static readonly string[] AllowedXmlNamespaces =
    [
        "http://www.w3.org/2000/svg",
        "http://www.w3.org/1999/xlink",
        "https://www.w3.org/2000/svg"
    ];

    public static void Validate(string svg, string context)
    {
        if (string.IsNullOrWhiteSpace(svg))
        {
            throw new InvalidOperationException($"{context}: SVG markup must not be empty.");
        }

        if (ScriptTagRegex().IsMatch(svg))
        {
            throw new InvalidOperationException($"{context}: SVG contains forbidden <script> tag.");
        }

        if (ForeignObjectRegex().IsMatch(svg))
        {
            throw new InvalidOperationException($"{context}: SVG contains forbidden <foreignObject> tag.");
        }

        if (ImageTagRegex().IsMatch(svg))
        {
            throw new InvalidOperationException($"{context}: SVG contains forbidden raster <image> tag.");
        }

        if (InlineHandlerRegex().IsMatch(svg))
        {
            throw new InvalidOperationException($"{context}: SVG contains forbidden inline event handler.");
        }

        if (JavascriptUriRegex().IsMatch(svg))
        {
            throw new InvalidOperationException($"{context}: SVG contains forbidden javascript: URI.");
        }

        var scrubbed = svg;
        foreach (var ns in AllowedXmlNamespaces)
        {
            scrubbed = scrubbed.Replace(ns, string.Empty, StringComparison.OrdinalIgnoreCase);
        }

        if (ExternalUrlRegex().IsMatch(scrubbed))
        {
            throw new InvalidOperationException($"{context}: SVG contains forbidden external URL.");
        }
    }

    [GeneratedRegex(@"<\s*script\b", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex ScriptTagRegex();

    [GeneratedRegex(@"<\s*foreignObject\b", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex ForeignObjectRegex();

    [GeneratedRegex(@"<\s*image\b", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex ImageTagRegex();

    [GeneratedRegex(@"\bon[a-z]+\s*=", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex InlineHandlerRegex();

    [GeneratedRegex(@"javascript\s*:", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex JavascriptUriRegex();

    [GeneratedRegex(@"https?://", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex ExternalUrlRegex();
}
