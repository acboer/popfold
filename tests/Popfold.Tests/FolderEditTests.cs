using Xunit;

namespace Popfold.Tests;

public class FolderEditTests
{
    private static FolderItem Url(string u) => new() { Name = u, Path = u, Kind = ItemKind.Url };
    private static FolderItem File(string p) => new() { Name = p, Path = p };

    [Fact]
    public void Urls_differing_only_in_path_case_are_different()
    {
        // A08: links de Google Drive e afins diferenciam maiúsculas.
        Assert.False(FolderEdits.SameTarget(Url("https://example.org/A"), Url("https://example.org/a")));
        Assert.True(FolderEdits.SameTarget(Url("https://EXAMPLE.org/A"), Url("https://example.org/A")));
        Assert.False(FolderEdits.SameTarget(Url("https://example.org/#x"), Url("https://example.org/#y")));
    }

    [Fact]
    public void File_paths_ignore_case() =>
        Assert.True(FolderEdits.SameTarget(File(@"C:\Apps\X.exe"), File(@"c:\apps\x.EXE")));

    [Fact]
    public void Moving_to_a_folder_that_already_has_the_item_keeps_it_in_the_source()
    {
        var from = new FolderGroup { Name = "A" };
        var to = new FolderGroup { Name = "B" };
        var item = File(@"C:\x.exe");
        item.Name = "Meu nome";
        from.Items.Add(item);
        to.Items.Add(File(@"C:\X.EXE"));

        Assert.Equal(FolderEdits.MoveResult.AlreadyThere, FolderEdits.Move(from, to, item));
        Assert.Contains(item, from.Items);
        Assert.Single(to.Items);
    }

    [Fact]
    public void Moving_the_only_item_empties_the_source()
    {
        // A09: o último item também pode sair da pasta.
        var from = new FolderGroup();
        var to = new FolderGroup();
        var item = File(@"C:\x.exe");
        from.Items.Add(item);
        Assert.Equal(FolderEdits.MoveResult.Moved, FolderEdits.Move(from, to, item));
        Assert.Empty(from.Items);
        Assert.Same(item, to.Items[0]);
    }
}
