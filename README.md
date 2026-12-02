# ASCII Wallpapers for Antigravity

Live, animated backgrounds for the [Antigravity](https://antigravity.google) desktop app **and Antigravity IDE (plus VS Code)**, drawn entirely in text characters. 50 themes, a searchable sidebar picker, and nothing leaves your machine.

**[Watch the demo and see the themes →](https://mix4o445.github.io/antigravity-ascii-wallpapers/)**

![Jellyfish theme with the picker open](assets/picker.jpg)

> Unofficial community mod. Not affiliated with or endorsed by Google. It patches your local copy of the app (with a verified backup), so use it at your own risk.

## Features

- **50 live themes**: 22 light and 28 dark. Cloud Drift, Aurora, Honu Lagoon, Koi Pond, Jellyfish, Paper Boats, Sakura, Fireflies, Moonlit, Ember Dunes, Night Rain, Snowfall, Sky Lanterns, Windy Meadow, Spiral Galaxy, Bamboo Grove, Digital Rain, Morning Tide, Autumn Leaves, Alpine Dawn, Retro Sunset, Lava Lamp, Starry Catnap, Supercell, Black Smokers, Candlelight, Neon Alley, Black Hole, Volcano, Swirling Night, Radar Scope, Ice Giant, Kelp Forest, Signal Glitch, Peacock Feathers, Blueprint, Stained Glass, Ink Wash, Ice Cave, Hot Air Balloons, Coral Reef, Pop Art, Paper Cranes, Matcha, Desert Oasis, Lavender Fields, Windmills, Island Palms, Moire and Zen Garden.
- **Sidebar picker**: themes open in a panel docked to the right, with live previews, names, search, a Light/Dark filter and Shuffle. Arrow keys move through the grid.
- **Whole-app theming (or wallpaper-only)**: the sidebar, side panel, menus, composer, outer title bar and Windows caption buttons are recolored to match each scene, or uncheck **Adjust → Theme app** to keep Antigravity's stock UI chrome.
- **Animated model intelligence slider**: replaces the composer model picker with a magnetic, spring-snapping effort slider (`Light` → `Medium` → `High` → `Extra High` → `Ultra`) featuring streaming sparkles, a confetti burst, and a radial ASCII shockwave in the background on max effort. Matches your active wallpaper theme and Antigravity's font automatically, and can be toggled under **Adjust → Model slider**.
- **Three ways to open or switch**: click **Themes** in the top right, press **Ctrl+Alt+W** (or **Cmd+Option+W** on macOS), or type `/theme` in the composer (including direct commands like `/theme catnap`, `/theme random` or `/theme off`).
- **Controls**: Pause freezes the animation, Adjust sets intensity, glyph style (**ASCII**, **Braille**, **Blocks**, **Katakana**) and grid density (**Fine**, **Normal**, **Chunky**), and Off restores the stock look instantly.
- **Reacts to your agents & slider**: the scene speeds up and brightens while agents are running, with scene-specific touches (Catnap's ear twitches and tail swishes, Digital Rain adds streams, Aurora flares, Koi and Fireflies liven up). When an agent finishes (or when you select max effort on the slider), a ripple spreads out from the composer. If the window was hidden at the time, the ripple plays when you come back. Turn agent reactivity off under **Adjust → React to agents**.
- **Model quota on screen**: a compact circular quota ring next to the composer mode (`Turbo`) button and a bar in the title bar show your remaining model quota. Click either to see every model group with its percentage and time until reset. It refreshes every minute and after each agent finishes. Turn it off under **Adjust → Show quota**.
- **Automatic mod updates**: checks [`version.json`](version.json) on startup and every 6 hours, syntax-verifies new releases in the background, and shows an **Update & Restart** banner inside **Themes** (or applies cleanly when you quit Antigravity). Turn it off under **Adjust → Auto-update**.
- **Stays out of the way**: the background sits behind your text and the composer stays fully interactive. Rendering pauses while the window is hidden, and reduced-motion settings are respected.
- **Private**: your themes, prompts, and conversations never leave your machine. The quota meter only asks Antigravity's own local server (`127.0.0.1`), and the only external request is checking `raw.githubusercontent.com` for mod updates when **Adjust → Auto-update** is enabled. Your preferences are saved locally in `%APPDATA%\Antigravity\ascii-wallpapers-preferences.json` on Windows, `~/Library/Application Support/Antigravity/ascii-wallpapers-preferences.json` on macOS, or `~/.config/Antigravity/ascii-wallpapers-preferences.json` on Linux.

| | | |
|---|---|---|
| ![Aurora](assets/aurora.jpg) | ![Ember Dunes](assets/dunes.jpg) | ![Koi Pond](assets/koi.jpg) |
| ![Sakura](assets/sakura.jpg) | ![Night Rain](assets/rain.jpg) | ![Retro Sunset](assets/retro.jpg) |

## Requirements

- Linux, macOS, or Windows, with Antigravity installed in a default location (`/opt/Antigravity` or `/usr/share/antigravity` on Linux, `/Applications/Antigravity.app` on macOS, `%LOCALAPPDATA%\Programs\antigravity` or `%ProgramFiles%\Antigravity` on Windows), or passed as an argument / `ANTIGRAVITY_APP_PATH`.
- [Node.js](https://nodejs.org) 18 or newer.

Signed macOS builds of Antigravity cannot use this mod. Replacing an archive inside the signed app breaks macOS signature verification. If an earlier install caused a “damaged” warning, follow [Uninstall](#uninstall) below.

Versions **2.29.0** and **2.28.2** were inspected by hand. Other versions are checked automatically before anything is changed (see [Safety checks](#safety-checks)), and the installer refuses any build that fails them.

## Install

### Quick install (recommended)

Close Antigravity completely, then run one command in Terminal (macOS / Linux) or PowerShell (Windows):

**Linux (also works with unsigned macOS builds):**
```bash
curl -fsSL https://raw.githubusercontent.com/erlttt0/antigravity-ascii-wallpapers/main/install.sh | bash
```
*(Automatically retries with `sudo` if `/Applications` or `/opt` requires administrator privileges.)*

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/erlttt0/antigravity-ascii-wallpapers/main/install.ps1 | iex
```

Reopen Antigravity and click **Themes** (or press **Cmd+Option+W** / **Ctrl+Alt+W**).

Other one-liner commands on macOS & Linux:
```bash
# Check status without changing anything
curl -fsSL https://raw.githubusercontent.com/erlttt0/antigravity-ascii-wallpapers/main/install.sh | bash -s -- status

# Dry-run archive rebuild verification
curl -fsSL https://raw.githubusercontent.com/erlttt0/antigravity-ascii-wallpapers/main/install.sh | bash -s -- verify

# Install to a custom Antigravity path
curl -fsSL https://raw.githubusercontent.com/erlttt0/antigravity-ascii-wallpapers/main/install.sh | bash -s -- install /path/to/Antigravity.app
```

### Manual install (from local clone or ZIP)

1. Download this repository (**Code → Download ZIP**) and extract it.
2. Close Antigravity completely.
3. Open Terminal (Linux or macOS) or PowerShell (Windows) in the extracted folder and run:

   **Linux / macOS:**
   ```bash
   ./install.sh
   # or directly:
   node manage-wallpapers.cjs install
   ```
   *(If installed in `/opt` or a protected `/Applications` directory, prefix with `sudo` when running `node` directly)*

   **Windows:**
   ```powershell
   .\install.ps1
   # or directly:
   node .\manage-wallpapers.cjs install
   ```

   *(Optional)* If Antigravity is installed in a non-standard location, pass the path directly:
   ```bash
   node manage-wallpapers.cjs install /path/to/Antigravity.app
   ```

4. Reopen Antigravity and click **Themes**.

To check that the archive rebuild works without changing anything, run `node manage-wallpapers.cjs verify` first. `node manage-wallpapers.cjs status` shows the detected app version, whether wallpapers are installed, and whether the build can be patched.

## Install for Antigravity IDE (and VS Code)

This repository also includes a dedicated, Trusted-Types-safe edition for **Antigravity IDE** (and compatible VS Code-based IDEs) sharing all 50 scenes, with IDE-specific readability controls (**Backdrop**, **Glass blur**, **Calm behind code**, and polarity-safe **Theme IDE**). See [IDE.md](IDE.md) for full details.

```powershell
# Check compatibility without changing any files
node .\manage-ide-wallpapers.cjs status
node .\manage-ide-wallpapers.cjs verify

# Install into Antigravity IDE
node .\manage-ide-wallpapers.cjs install

# Or target a custom IDE folder (e.g. VS Code)
node .\manage-ide-wallpapers.cjs install "$env:LOCALAPPDATA\Programs\Microsoft VS Code"

# Uninstall and restore original workbench.html
node .\manage-ide-wallpapers.cjs uninstall
```

Reload or restart the IDE window, then click **Themes** in the title bar or press **Ctrl+Alt+W** (**Cmd+Option+W** on macOS). You can also preview the IDE runtime in a browser without patching your IDE by serving this folder and opening [`ide-demo.html`](ide-demo.html).

## After an Antigravity update

Updates replace the app archive, which removes the wallpapers. Close Antigravity and re-run the install command:

```bash
curl -fsSL https://raw.githubusercontent.com/erlttt0/antigravity-ascii-wallpapers/main/install.sh | bash
```

The installer detects the new build, runs the safety checks, and keeps the old build's backup next to the new one as `app.asar.ascii-wallpapers.backup.<old version>-<timestamp>`. You can delete that file once the new version works.

## Uninstall

Close Antigravity completely, then run:

**macOS & Linux:**
```bash
curl -fsSL https://raw.githubusercontent.com/erlttt0/antigravity-ascii-wallpapers/main/install.sh | bash -s -- uninstall
```

**Windows (PowerShell):**
```powershell
$env:ASCII_WALLPAPERS_ACTION = "uninstall"; irm https://raw.githubusercontent.com/erlttt0/antigravity-ascii-wallpapers/main/install.ps1 | iex
```

Or from a local folder: `node manage-wallpapers.cjs restore` (`uninstall` is an alias for `restore`). The original archive is kept next to the app as `app.asar.ascii-wallpapers.backup`. Restore checks hashes first and refuses to overwrite a newer app version.

On signed macOS builds, uninstall also removes the wallpaper backup and receipt files from the app bundle and verifies the restored code signature. If the backup is missing or verification fails, replace the app with a [fresh download from Google](https://antigravity.google/download).

## Safety checks

Before patching a build that wasn't inspected by hand, the installer requires all of the following and changes nothing if any fails:

- `package.json` names the app as Antigravity, with `dist/main.js` as its entry point.
- `dist/preload.js` and `dist/main.js` are packed in the archive and don't already contain the mod.
- The patched `dist/preload.js` and `dist/main.js` compile. This catches syntax or name clashes with the new app code.
- Electron's `EnableEmbeddedAsarIntegrityValidation` fuse is off. On macOS an unreadable fuse blocks installation; on Linux and Windows it produces a warning. If the fuse is on, an edited archive would stop the app from launching.

It also prints a note if an optional hook is missing. In that case only that feature stops working: saved preferences, title bar colors, or agent reactivity.

## How it works

The installer appends the wallpaper scripts to Antigravity's `dist/preload.js` and `dist/main.js` inside `app.asar`, rebuilds the archive, and updates every integrity hash. It then re-verifies every packed file before replacing the archive. It runs through the app's existing isolated preload: Node integration and context isolation stay as shipped.

Agent reactivity uses the running-agent count that Antigravity already sends from the page to the main process for its tray menu (`agent:update-active-count`). The preload watches that call as it passes through. It doesn't read the page or your conversations.

| File | Purpose |
|---|---|
| `wallpaper-scenes.js` | The 50 scene renderers (shared by desktop app and IDE) |
| `ascii-wallpapers.js` | Desktop app theme definitions, picker UI, topbar/sidebar theming and quota bar |
| `model-slider.js` | Desktop app animated Shadow DOM model intelligence slider and composer quota ring |
| `wallpapers-main.js` | Desktop app preferences and `version.json` auto-updates in the main process |
| `manage-wallpapers.cjs` | Desktop app install, verify, status and restore (`app.asar`) |
| `ascii-wallpapers-ide.js` | Antigravity IDE / VS Code workbench runtime, picker UI, and glass CSS |
| `manage-ide-wallpapers.cjs` | IDE install, verify, status and restore (`workbench.html`) |
| `ide-demo.html` / `ide-demo.js` | Browser sandbox simulating the Antigravity IDE workbench under strict CSP |
| `IDE.md` | Full documentation for the Antigravity IDE / VS Code edition |
| `version.json` | Current mod version and release notes for auto-updates |

## License

MIT. See [LICENSE](LICENSE).
