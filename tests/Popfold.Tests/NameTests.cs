using System;
using System.IO;
using Xunit;

namespace Popfold.Tests;

public class UrlNameTests
{
    [Theory]
    [InlineData("exemplo.com.br", "Exemplo")]      // A17: antes virava "Com"
    [InlineData("www.globo.com.br", "Globo")]
    [InlineData("bbc.co.uk", "Bbc")]
    [InlineData("www.gov.br", "Gov")]
    [InlineData("github.com", "Github")]
    [InlineData("mail.google.com", "Google")]
    [InlineData("claude.ai", "Claude")]
    [InlineData("localhost", "Localhost")]
    [InlineData("192.168.0.10", "192.168.0.10")]
    public void Names_come_from_the_registrable_domain(string host, string expected) =>
        Assert.Equal(expected, UrlNames.FromHost(host));
}

public class LinkNameTests
{
    [Theory]
    [InlineData("Jogos", "Jogos")]
    [InlineData("A:B", "A_B")]
    [InlineData("A?B", "A_B")]
    [InlineData("  ...  ", "Popfold")]
    [InlineData("CON", "_CON")]
    [InlineData("nul.txt", "_nul.txt")]
    public void Safe_names(string name, string expected) => Assert.Equal(expected, LinkNames.Safe(name, "Popfold"));

    [Fact]
    public void Long_names_are_cut() => Assert.Equal(80, LinkNames.Safe(new string('a', 300), "x").Length);

    [Fact]
    public void Same_name_as_another_folder_gets_a_suffix()
    {
        // A07: "A:B" e "A?B" (ou duas pastas "Jogos") não podem dividir o mesmo .lnk.
        string dir = "dir";
        string first = Path.Combine(dir, "A_B.lnk");
        Assert.Equal(first, LinkNames.Unique(dir, "A?B", "P", _ => false));
        Assert.Equal(Path.Combine(dir, "A_B (2).lnk"), LinkNames.Unique(dir, "A?B", "P", f => f == first));
    }
}

public class UpdateTagTests
{
    [Theory]
    [InlineData("v0.4.2", "0.4.2")]
    [InlineData("V1.0", "1.0.0")]
    public void Valid_tags(string tag, string expected)
    {
        Assert.True(UpdateChecker.TryParseTag(tag, out var v));
        Assert.Equal(Version.Parse(expected), v);
    }

    [Theory]
    [InlineData("v0.5.0-beta")]
    [InlineData("")]
    [InlineData("latest")]
    public void Prerelease_and_junk_tags_are_ignored(string tag) => Assert.False(UpdateChecker.TryParseTag(tag, out _));
}
