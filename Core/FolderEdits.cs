using System;
using System.Collections.Generic;
using System.Linq;

namespace Popfold;

/// <summary>Regras puras sobre itens de pastas (sem WPF), para poderem ser testadas.</summary>
public static class FolderEdits
{
    /// <summary>
    /// Os dois itens apontam para o mesmo destino? Arquivos e pastas: o Windows não diferencia maiúsculas.
    /// Sites: esquema e domínio não diferenciam, mas o resto do endereço sim (ex.: links do Google Drive).
    /// </summary>
    public static bool SameTarget(FolderItem a, FolderItem b)
    {
        if (a.Kind != b.Kind) return false;
        if (!string.Equals(a.Arguments ?? "", b.Arguments ?? "", StringComparison.Ordinal)) return false;
        if (a.Kind == ItemKind.Url)
        {
            if (Uri.TryCreate(a.Path, UriKind.Absolute, out var ua) && Uri.TryCreate(b.Path, UriKind.Absolute, out var ub))
                return Uri.Compare(ua, ub, UriComponents.AbsoluteUri, UriFormat.UriEscaped, StringComparison.Ordinal) == 0;
            return string.Equals(a.Path, b.Path, StringComparison.Ordinal);
        }
        return string.Equals(a.Path, b.Path, StringComparison.OrdinalIgnoreCase);
    }

    public static bool Contains(IEnumerable<FolderItem> items, FolderItem candidate) =>
        items.Any(i => SameTarget(i, candidate));

    /// <summary>Resultado de mover um item entre pastas.</summary>
    public enum MoveResult { Moved, AlreadyThere, NotFound }

    /// <summary>
    /// Move um item de uma pasta para outra. Se o destino já tem um item igual, nada muda: o item fica
    /// na origem (antes ele sumia da origem, levando junto o nome personalizado).
    /// </summary>
    public static MoveResult Move(FolderGroup from, FolderGroup to, FolderItem item)
    {
        if (from == to || !from.Items.Contains(item)) return MoveResult.NotFound;
        if (Contains(to.Items, item)) return MoveResult.AlreadyThere;
        from.Items.Remove(item);
        to.Items.Add(item);
        return MoveResult.Moved;
    }
}
