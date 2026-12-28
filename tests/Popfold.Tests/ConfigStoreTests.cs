using System;
using System.IO;
using System.Linq;
using Xunit;

namespace Popfold.Tests;

/// <summary>Cada teste usa uma pasta de dados temporária própria.</summary>
public sealed class TempDataDir : IDisposable
{
    public string Dir { get; } = Path.Combine(Path.GetTempPath(), "popfold-tests-" + Guid.NewGuid().ToString("N"));
    private readonly string _oldData = ConfigStore.DataDir;
    private readonly string _oldOld = ConfigStore.OldDataDir;

    public TempDataDir()
    {
        Directory.CreateDirectory(Dir);
        ConfigStore.DataDir = Path.Combine(Dir, "Popfold");
        ConfigStore.OldDataDir = Path.Combine(Dir, "SmartFolders");
    }

    public string ConfigPath => Path.Combine(ConfigStore.DataDir, "config.json");

    public void Dispose()
    {
        ConfigStore.DataDir = _oldData;
        ConfigStore.OldDataDir = _oldOld;
        try { Directory.Delete(Dir, true); } catch { }
    }
}

// ConfigStore usa estado estático: os testes desta coleção não rodam em paralelo.
[CollectionDefinition("ConfigStore", DisableParallelization = true)]
public sealed class ConfigStoreCollection { }

[Collection("ConfigStore")]
public class ConfigStoreTests
{
    private static AppConfig Sample(string name = "KEEP")
    {
        var cfg = new AppConfig();
        cfg.Folders.Add(new FolderGroup { Name = name, Items = { new FolderItem { Name = "x", Path = @"C:\x.exe" } } });
        return cfg;
    }

    [Fact]
    public void Fresh_install_starts_with_sample_folders()
    {
        using var t = new TempDataDir();
        var r = ConfigStore.Load();
        Assert.Equal(ConfigLoadStatus.New, r.Status);
        Assert.True(r.CanSave);
        Assert.NotEmpty(r.Config.Folders);
    }

    [Fact]
    public void Valid_config_loads_and_is_backed_up()
    {
        using var t = new TempDataDir();
        ConfigStore.Save(Sample());
        var r = ConfigStore.Load();
        Assert.Equal(ConfigLoadStatus.Loaded, r.Status);
        Assert.Equal("KEEP", r.Config.Folders.Single().Name);
        Assert.Single(ConfigStore.Backups());
    }

    [Fact]
    public void Locked_config_is_unreadable_and_must_not_be_saved()
    {
        // A01: um config.json em uso por outro programa não pode virar "pastas de exemplo" gravadas por cima.
        if (!OperatingSystem.IsWindows()) return; // FileShare.None só bloqueia leitura no Windows
        using var t = new TempDataDir();
        ConfigStore.Save(Sample());
        byte[] before = File.ReadAllBytes(t.ConfigPath);
        ConfigLoadResult r;
        using (new FileStream(t.ConfigPath, FileMode.Open, FileAccess.ReadWrite, FileShare.None))
            r = ConfigStore.Load();
        Assert.Equal(ConfigLoadStatus.Unreadable, r.Status);
        Assert.False(r.CanSave);
        Assert.Equal(before, File.ReadAllBytes(t.ConfigPath));
    }

    [Fact]
    public void Corrupted_config_is_kept_and_restored_from_backup()
    {
        using var t = new TempDataDir();
        ConfigStore.Save(Sample());
        ConfigStore.Load(); // cria o backup do dia
        File.WriteAllText(t.ConfigPath, "{ \"folders\": [ { \"name\": "); // truncado

        var r = ConfigStore.Load();
        Assert.Equal(ConfigLoadStatus.RestoredFromBackup, r.Status);
        Assert.Equal("KEEP", r.Config.Folders.Single().Name);
        Assert.Single(Directory.GetFiles(ConfigStore.DataDir, "config.json.broken-*"));
    }

    [Fact]
    public void Corrupted_config_without_backup_keeps_a_copy()
    {
        using var t = new TempDataDir();
        Directory.CreateDirectory(ConfigStore.DataDir);
        File.WriteAllText(t.ConfigPath, "null");
        var r = ConfigStore.Load();
        Assert.Equal(ConfigLoadStatus.ResetAfterCorruption, r.Status);
        Assert.True(r.CanSave);
        Assert.Single(Directory.GetFiles(ConfigStore.DataDir, "config.json.broken-*"));
    }

    [Fact]
    public void Read_only_load_writes_nothing()
    {
        using var t = new TempDataDir();
        ConfigStore.Save(Sample());
        ConfigStore.Load(readOnly: true);
        Assert.Empty(ConfigStore.Backups());
    }

    [Fact]
    public void Null_settings_and_duplicate_ids_are_repaired()
    {
        // A04
        var cfg = ConfigStore.TryParse("""
            { "settings": null, "folders": [
                { "id": "same", "name": "A", "items": null },
                { "id": "same", "name": null, "items": [ null, { "name": "x", "path": "" }, { "name": null, "path": "C:\\y" } ] },
                null ] }
            """);
        Assert.NotNull(cfg);
        Assert.NotNull(cfg!.Settings);
        Assert.Equal("auto", cfg.Settings.Language);
        Assert.Equal(2, cfg.Folders.Count);
        Assert.NotEqual(cfg.Folders[0].Id, cfg.Folders[1].Id);
        Assert.Equal("same", cfg.Folders[0].Id); // a primeira mantém o Id (atalhos da barra continuam dela)
        Assert.Empty(cfg.Folders[0].Items);
        Assert.Equal("", cfg.Folders[1].Name);
        Assert.Single(cfg.Folders[1].Items);
    }

    [Fact]
    public void Old_data_is_migrated_even_if_new_folder_already_exists_empty()
    {
        // A02: até a 0.4.1 a sonda criava a pasta Popfold vazia antes da migração.
        using var t = new TempDataDir();
        Directory.CreateDirectory(ConfigStore.OldDataDir);
        File.WriteAllText(Path.Combine(ConfigStore.OldDataDir, "config.json"), "{\"folders\":[{\"name\":\"OLD\"}]}");
        Directory.CreateDirectory(ConfigStore.DataDir);

        ConfigStore.MigrateFromOldName();

        var r = ConfigStore.Load();
        Assert.Equal(ConfigLoadStatus.Loaded, r.Status);
        Assert.Equal("OLD", r.Config.Folders.Single().Name);
    }

    [Fact]
    public void Migration_never_overwrites_existing_config()
    {
        using var t = new TempDataDir();
        ConfigStore.Save(Sample("NEW"));
        Directory.CreateDirectory(ConfigStore.OldDataDir);
        File.WriteAllText(Path.Combine(ConfigStore.OldDataDir, "config.json"), "{\"folders\":[{\"name\":\"OLD\"}]}");

        ConfigStore.MigrateFromOldName();

        Assert.Equal("NEW", ConfigStore.Load().Config.Folders.Single().Name);
    }

    [Fact]
    public void Only_recent_backups_are_kept()
    {
        using var t = new TempDataDir();
        Directory.CreateDirectory(ConfigStore.BackupDir);
        for (int d = 1; d <= 10; d++)
            File.WriteAllText(Path.Combine(ConfigStore.BackupDir, $"config-200001{d:00}.json"), "{}");
        ConfigStore.Save(Sample());
        ConfigStore.Load();
        Assert.Equal(ConfigStore.BackupsToKeep, ConfigStore.Backups().Count());
        Assert.Contains(ConfigStore.Backups(), b => b.EndsWith($"config-{DateTime.Now:yyyyMMdd}.json"));
    }
}
