# ASCII Wallpapers for Antigravity IDE

Live, animated ASCII backgrounds for **Antigravity IDE** (and compatible VS Code-based IDEs), reusing all 50 character-field scenes from `wallpaper-scenes.js` with an IDE-native translucent glass layer and strict Trusted-Types compliance.

> Unofficial community mod. It patches your local IDE's `workbench.html` (with a verified backup), so use it at your own risk.

## Features

- **All 50 live scenes** (22 light, 28 dark) rendered behind your code editor, sidebars, terminal panel, title bar, and agent sidebar.
- **Built for code readability**:
  - **Calm behind code**: automatically renders the active code editor column as a subtle line-sketch while leaving sidebars and empty editor areas rich and full (lifts automatically when all tabs are closed).
  - **Backdrop veil (`0%–92%`)**: tune the translucent backdrop behind editors and panels in real time.
  - **Glass blur (`0px–20px`)**: optional frosted-glass `backdrop-filter` on sidebars, title bar, and panels.
  - **Polarity-safe IDE theming (`Theme IDE`)**: tints chrome, tabs, and borders to harmonize with the wallpaper when it matches your IDE's Dark/Light color theme, while automatically protecting code contrast if you preview a mismatched polarity.
- **Strict CSP & Trusted Types clean**: loads as a local `'self'` bundle beside `workbench.html` without relaxing Content-Security-Policy and without using `innerHTML` or `eval`.
- **Cross-window sync**: preferences are saved locally in `localStorage` and sync live across multiple IDE windows.
- **Shortcuts**: click **Themes** in the title bar (or bottom-right pill when using a native title bar), or press **Ctrl+Alt+W** (**Cmd+Option+W** on macOS).

## Requirements

- **Node.js 18+**
- **Antigravity IDE** installed in a default location (or pass a custom path to Antigravity IDE, VS Code, or another VS Code-based IDE).
- Signed macOS `.app` bundles cannot be patched because modifying bundled files breaks macOS code signature verification.

## Usage

### Check compatibility (no files changed)

```powershell
# Windows (PowerShell)
node .\manage-ide-wallpapers.cjs status
node .\manage-ide-wallpapers.cjs verify
```

```bash
# macOS / Linux
node ./manage-ide-wallpapers.cjs status
node ./manage-ide-wallpapers.cjs verify
```

### Install

Close Antigravity IDE (or reload its window afterward) and run:

```powershell
# Windows (PowerShell — works even when .ps1 execution policy is Restricted)
node .\manage-ide-wallpapers.cjs install
```

```bash
# macOS / Linux
./install-ide.sh
# or directly:
node ./manage-ide-wallpapers.cjs install
```

To target a custom IDE folder (including VS Code, VS Code Insiders, or Cursor):

```powershell
node .\manage-ide-wallpapers.cjs install "$env:LOCALAPPDATA\Programs\Microsoft VS Code"
```

After installing, restart or run **Developer: Reload Window** in the IDE, then click **Themes** or press **Ctrl+Alt+W**.

> **Note about the IDE warning banner:** Because `workbench.html` is modified, VS Code-based IDEs may display a one-time *"Your installation appears to be corrupt"* notification. This is expected for workbench mods — click its gear icon and choose **Don't Show Again**.

### Uninstall / Restore

```powershell
node .\manage-ide-wallpapers.cjs uninstall
```

`uninstall` (alias for `restore`) verifies the backup checksum, restores the exact original `workbench.html`, and removes `ascii-wallpapers-ide.bundle.js`.

## Try the Live IDE Sandbox in a Browser

You can preview the exact IDE runtime without patching your IDE by serving this folder locally and opening `ide-demo.html`:

```powershell
python -m http.server 8080
# Open http://localhost:8080/ide-demo.html
```

## Files

| File | Purpose |
|---|---|
| `ascii-wallpapers-ide.js` | IDE workbench runtime, Shadow DOM theme picker, polarity-safe glass CSS |
| `manage-ide-wallpapers.cjs` | Safe CLI installer, verifier, status checker, and restorer |
| `install-ide.ps1` / `install-ide.sh` | Convenience wrappers for Windows and macOS/Linux |
| `ide-demo.html` / `ide-demo.js` | Strict-CSP browser sandbox simulating the Antigravity IDE workbench |
| `tests/manage-ide-wallpapers.test.cjs` | Automated installer + Trusted-Types runtime test suite |
