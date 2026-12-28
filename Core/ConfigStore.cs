using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading;

namespace Popfold;

/// <summary>Como foi a leitura do config.json.</summary>
public enum ConfigLoadStatus
{
    /// <summary>Não havia configuração (nem backup): primeira execução, com as pastas de exemplo.</summary>
    New,
    /// <summary>Configuração lida normalmente.</summary>
    Loaded,
    /// <summary>O config.json estava corrompido ou faltando, e as pastas vieram do backup mais recente.</summary>
    RestoredFromBackup,
    /// <summary>O config.json estava corrompido e não havia backup bom: pastas de exemplo (o original foi guardado).</summary>
    ResetAfterCorruption,
    /// <summary>
    /// Não deu para ler o arquivo (em uso por outro programa, sem permissão...). Nada pode ser gravado:
    /// gravar agora apagaria as pastas do usuário.
    /// </summary>
    Unreadable,
}

public sealed record ConfigLoadResult(AppConfig Config, ConfigLoadStatus Status, string? Detail = null)
{
    /// <summary>A configuração pode ser gravada por cima do config.json.</summary>
    public bool CanSave => Status != ConfigLoadStatus.Unreadable;
}

/// <summary>Lê e grava a configuração em %AppData%\Popfold\config.json.</summary>
public static class ConfigStore
{
    /// <summary>Pasta de dados. Os testes apontam para uma pasta temporária.</summary>
    public static string DataDir { get; internal set; } =
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Popfold");

    /// <summary>Pasta usada antes do app se chamar Popfold.</summary>
    internal static string OldDataDir { get; set; } =
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "SmartFolders");

    /// <summary>Quantos backups diários do config.json são mantidos.</summary>
    public const int BackupsToKeep = 7;

    /// <summary>
    /// Move os dados da versão "Smart Folders" para a pasta do Popfold (uma vez só). Também vale quando a pasta
    /// do Popfold já existe mas ainda não tem configuração (versões até a 0.4.1 criavam a pasta vazia antes).
    /// </summary>
    public static void MigrateFromOldName()
    {
        if (!Directory.Exists(OldDataDir) || File.Exists(ConfigPath)) return;
        try
        {
            if (!Directory.Exists(DataDir))
            {
                Directory.Move(OldDataDir, DataDir);
                return;
            }
            // A pasta nova existe sem config.json: copia o conteúdo da antiga sem sobrescrever nada.
            CopyTree(OldDataDir, DataDir);
            Directory.Move(OldDataDir, OldDataDir + ".migrated");
        }
        catch { }
    }

    private static void CopyTree(string from, string to)
    {
        Directory.CreateDirectory(to);
        foreach (var f in Directory.GetFiles(from))
        {
            var dest = Path.Combine(to, Path.GetFileName(f));
            if (!File.Exists(dest)) File.Copy(f, dest);
        }
        foreach (var d in Directory.GetDirectories(from))
            CopyTree(d, Path.Combine(to, Path.GetFileName(d)));
    }

    /// <summary>Corrige caminhos de atalhos guardados que ainda apontam para a pasta antiga.</summary>
    private static bool FixMovedPaths(AppConfig cfg)
    {
        bool changed = false;
        string oldPrefix = OldDataDir + Path.DirectorySeparatorChar;
        foreach (var g in cfg.Folders)
            foreach (var item in g.Items)
                if (item.Path.StartsWith(oldPrefix, StringComparison.OrdinalIgnoreCase))
                {
                    item.Path = Path.Combine(DataDir, item.Path[oldPrefix.Length..]);
                    changed = true;
                }
        return changed;
    }

    /// <summary>Cópias dos atalhos (.lnk/.url) arrastados para dentro das pastas.</summary>
    public static string ShortcutsDir => Path.Combine(DataDir, "shortcuts");

    public static string IconCacheDir => Path.Combine(DataDir, "icons");

    public static string BackupDir => Path.Combine(DataDir, "backups");

    internal static string ConfigPath => Path.Combine(DataDir, "config.json");

    private static readonly JsonSerializerOptions Options = new()
    {
        WriteIndented = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        Converters = { new JsonStringEnumConverter() },
    };

    /// <summary>
    /// Lê a configuração. Nunca confunde "não consegui ler" com "não existe": um arquivo em uso
    /// devolve <see cref="ConfigLoadStatus.Unreadable"/> e quem chamou não pode gravar nada.
    /// </summary>
    /// <param name="readOnly">Só lê (ex.: item da jump list): não cria backups, cópias nem grava correções.</param>
    public static ConfigLoadResult Load(bool readOnly = false)
    {
        string? text = null;
        Exception? readError = null;
        bool exists = File.Exists(ConfigPath);

        if (exists)
        {
            // Antivírus, OneDrive e afins às vezes seguram o arquivo por um instante: tenta algumas vezes.
            for (int attempt = 0; attempt < 5; attempt++)
            {
                try { text = File.ReadAllText(ConfigPath); readError = null; break; }
                catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
                {
                    readError = ex;
                    Thread.Sleep(200);
                }
            }
            if (text == null)
                return new ConfigLoadResult(new AppConfig(), ConfigLoadStatus.Unreadable, readError?.Message);
        }

        if (text != null && TryParse(text) is { } cfg)
        {
            if (!readOnly)
            {
                if (FixMovedPaths(cfg)) TrySave(cfg);
                BackupDaily(text);
            }
            return new ConfigLoadResult(cfg, ConfigLoadStatus.Loaded);
        }

        // Corrompido (ou sumiu): guarda o original e tenta o backup mais recente que esteja bom.
        string? brokenCopy = null;
        if (text != null && !readOnly)
        {
            brokenCopy = ConfigPath + $".broken-{DateTime.Now:yyyyMMdd-HHmmss}";
            try { File.Copy(ConfigPath, brokenCopy, true); }
            catch (Exception ex)
            {
                // Sem a cópia, gravar por cima perderia o original para sempre.
                return new ConfigLoadResult(new AppConfig(), ConfigLoadStatus.Unreadable, ex.Message);
            }
        }

        foreach (var backup in Backups())
        {
            try
            {
                if (TryParse(File.ReadAllText(backup)) is { } restored)
                    return new ConfigLoadResult(restored, ConfigLoadStatus.RestoredFromBackup, Path.GetFileName(backup));
            }
            catch { }
        }

        return text == null
            ? new ConfigLoadResult(CreateDefault(), ConfigLoadStatus.New)
            : new ConfigLoadResult(CreateDefault(), ConfigLoadStatus.ResetAfterCorruption, brokenCopy);
    }

    /// <summary>Lê o JSON e conserta o que dá (nulos, Ids repetidos). Null se não for uma configuração.</summary>
    internal static AppConfig? TryParse(string json)
    {
        try
        {
            var cfg = JsonSerializer.Deserialize<AppConfig>(json, Options);
            if (cfg == null) return null;
            Normalize(cfg);
            return cfg;
        }
        catch (JsonException) { return null; }
        catch (NotSupportedException) { return null; }
    }

    /// <summary>Preenche nulos e garante um Id único por pasta (um config editado à mão pode ter qualquer coisa).</summary>
    internal static void Normalize(AppConfig cfg)
    {
        cfg.Settings ??= new AppSettings();
        cfg.Settings.Style ??= "light";
        cfg.Settings.Language ??= "auto";
        cfg.Folders ??= new List<FolderGroup>();
        cfg.Folders.RemoveAll(g => g == null);

        var ids = new HashSet<string>(StringComparer.Ordinal);
        foreach (var g in cfg.Folders)
        {
            if (string.IsNullOrWhiteSpace(g.Id) || !ids.Add(g.Id))
            {
                g.Id = Guid.NewGuid().ToString("N");
                ids.Add(g.Id);
            }
            g.Name ??= "";
            g.Items ??= new List<FolderItem>();
            g.Items.RemoveAll(i => i == null || string.IsNullOrWhiteSpace(i.Path));
            foreach (var i in g.Items) i.Name ??= "";
        }
    }

    public static void Save(AppConfig config)
    {
        Directory.CreateDirectory(DataDir);
        var tmp = ConfigPath + ".tmp";
        File.WriteAllText(tmp, JsonSerializer.Serialize(config, Options));
        File.Move(tmp, ConfigPath, overwrite: true);
    }

    private static void TrySave(AppConfig config)
    {
        try { Save(config); } catch { }
    }

    /// <summary>Backups do config.json, do mais novo para o mais antigo.</summary>
    internal static IEnumerable<string> Backups()
    {
        if (!Directory.Exists(BackupDir)) return Array.Empty<string>();
        return Directory.GetFiles(BackupDir, "config-*.json").OrderByDescending(Path.GetFileName, StringComparer.Ordinal).ToList();
    }

    /// <summary>Uma cópia por dia do último config.json lido com sucesso; mantém as mais recentes.</summary>
    private static void BackupDaily(string json)
    {
        try
        {
            Directory.CreateDirectory(BackupDir);
            string today = Path.Combine(BackupDir, $"config-{DateTime.Now:yyyyMMdd}.json");
            File.WriteAllText(today, json);
            foreach (var old in Backups().Skip(BackupsToKeep)) File.Delete(old);
        }
        catch { }
    }

    /// <summary>Copia um atalho para a pasta interna, para que o original possa ser apagado da área de trabalho.</summary>
    public static string StoreShortcut(string source)
    {
        Directory.CreateDirectory(ShortcutsDir);
        var dest = Path.Combine(ShortcutsDir, Guid.NewGuid().ToString("N")[..8] + "_" + Path.GetFileName(source));
        File.Copy(source, dest);
        return dest;
    }

    public static bool IsStoredShortcut(string path)
    {
        try
        {
            var full = Path.GetFullPath(path);
            return full.StartsWith(Path.GetFullPath(ShortcutsDir) + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase);
        }
        catch { return false; }
    }

    public static void DeleteIfStored(string path)
    {
        if (!IsStoredShortcut(path)) return;
        try { File.Delete(path); } catch { }
    }

    private static AppConfig CreateDefault()
    {
        string sys = Environment.SystemDirectory;
        string profile = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        string docs = Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments);

        var cfg = new AppConfig();

        var work = new FolderGroup { Name = L.DefWork };
        if (Directory.Exists(docs)) work.Items.Add(new FolderItem { Name = L.Documents, Path = docs });
        var downloads = Path.Combine(profile, "Downloads");
        if (Directory.Exists(downloads)) work.Items.Add(new FolderItem { Name = L.Downloads, Path = downloads });
        cfg.Folders.Add(work);

        cfg.Folders.Add(new FolderGroup { Name = L.DefGames });

        var ai = new FolderGroup { Name = L.DefAI };
        ai.Items.Add(new FolderItem { Name = "Claude", Path = "https://claude.ai", Kind = ItemKind.Url });
        cfg.Folders.Add(ai);

        var util = new FolderGroup { Name = L.DefUtilities };
        AddIfExists(util, L.Notepad, Path.Combine(sys, "notepad.exe"));
        AddIfExists(util, L.Calculator, Path.Combine(sys, "calc.exe"));
        AddIfExists(util, L.TaskManager, Path.Combine(sys, "taskmgr.exe"));
        AddIfExists(util, L.ControlPanel, Path.Combine(sys, "control.exe"));
        AddIfExists(util, L.CommandPrompt, Path.Combine(sys, "cmd.exe"));
        cfg.Folders.Add(util);

        return cfg;
    }

    private static void AddIfExists(FolderGroup g, string name, string path)
    {
        if (File.Exists(path)) g.Items.Add(new FolderItem { Name = name, Path = path });
    }
}
