## Popfold 0.4.2

A reliability release: your folders are much harder to lose, and a few everyday annoyances are gone.

### Safer settings
- If Popfold can't read its settings file when it starts (for example, because another program has it open), it no longer starts over with the sample folders. It changes nothing and asks whether to try again.
- Popfold keeps a daily backup of your folders (the last 7 days, in the data folder under `backups`). If the settings file is ever damaged, your folders come back from the latest backup automatically.
- Shortcuts stored inside a folder are only deleted after the change has been saved.

### Improved
- **Move to…** in an item's right-click menu sends it to another Popfold, including ones that are only on the taskbar, or to a new folder.
- You can now drag the last item of a folder into another folder.
- Folders keep their place when a monitor is disconnected (for example, a laptop off its dock). They show up somewhere visible in the meantime and go back when the monitor returns.
- Opening Popfold from the Start menu while it's already running now shows the Options window.
- Changes in Options are saved right away.
- Website icons that failed to load (for example, when the PC started before Wi-Fi was up) are fetched again when the connection comes back.

### Fixed
- Brazilian and other country websites get proper names: `exemplo.com.br` is now "Exemplo", not "Com".
- Two pinned folders with the same name no longer share (and overwrite) the same taskbar shortcut.
- Moving an item to a folder that already has it now leaves the item where it was, instead of quietly removing it.
- Web addresses that differ only in upper/lower case (common in Google Drive links) are no longer treated as the same item.

### Install
Download **Popfold-Setup-0.4.2.exe** below and run it. Installing over an older version keeps your folders. Requires Windows 10 (1809) or 11, 64-bit.

Popfold isn't digitally signed yet, so Windows may say *"Windows protected your PC"*: click **More info** → **Run anyway**.

---

**Em português:** versão de confiabilidade. Se o Popfold não conseguir ler a configuração ao abrir, ele não recomeça mais com as pastas de exemplo: não muda nada e pergunta se tenta de novo. Há um backup diário das suas pastas (últimos 7 dias), usado automaticamente se a configuração estragar. Novidades: **Mover para…** no menu do item, arrastar o último item de uma pasta, pastas que mantêm o lugar quando um monitor é desconectado, abrir o Popfold de novo mostra as Opções, opções gravadas na hora e ícones de sites buscados de novo quando a internet volta. Correções: sites `.com.br` ganham o nome certo, pastas fixadas com o mesmo nome não disputam o mesmo atalho e mover um item para uma pasta que já o tem não o apaga mais. Instale por cima: suas pastas são mantidas.
