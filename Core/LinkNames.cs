using System;
using System.IO;
using System.Linq;

namespace Popfold;

/// <summary>Nome do atalho (.lnk) de uma pasta no menu Iniciar.</summary>
public static class LinkNames
{
    private static readonly string[] Reserved =
    {
        "CON", "PRN", "AUX", "NUL",
        "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8", "COM9",
        "LPT1", "LPT2", "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9",
    };

    private const int MaxLength = 80;

    /// <summary>O nome da pasta como nome de arquivo válido no Windows.</summary>
    public static string Safe(string name, string fallback)
    {
        // Lista fixa (a do .NET muda conforme o sistema e os testes rodam fora do Windows).
        const string bad = "\"<>|:*?\\/";
        var s = new string((name ?? "").Select(c => c < 32 || bad.Contains(c) ? '_' : c).ToArray()).Trim().TrimEnd('.', ' ');
        if (s.Length > MaxLength) s = s[..MaxLength].TrimEnd('.', ' ');
        if (s.Length == 0) return fallback;
        string stem = s.Split('.')[0];
        if (Reserved.Contains(stem, StringComparer.OrdinalIgnoreCase)) s = "_" + s;
        return s;
    }

    /// <summary>
    /// Caminho do .lnk de uma pasta, sem pegar o atalho de outra pasta que tenha o mesmo nome
    /// (ou um nome que vira o mesmo arquivo, como "A:B" e "A?B"): a segunda vira "Nome (2).lnk".
    /// </summary>
    /// <param name="takenByOther">O arquivo existe e pertence a outra pasta?</param>
    public static string Unique(string dir, string name, string fallback, Func<string, bool> takenByOther)
    {
        string baseName = Safe(name, fallback);
        for (int i = 1; ; i++)
        {
            string file = Path.Combine(dir, (i == 1 ? baseName : $"{baseName} ({i})") + ".lnk");
            if (!takenByOther(file)) return file;
        }
    }
}
