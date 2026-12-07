> **Fixed in v0.1.7:** earlier versions could overwrite a drawing when switching
> files in the same tab. Update to this version, and back up your `.excalidraw`
> files before upgrading as a precaution.

> **Changed in v0.1.8:** reopening an already open drawing focuses its existing
> tab instead of creating a second editor. Obsidian's **Split right** and
> **Split down** commands are native pane actions; when used on a drawing, the
> temporary duplicate pane closes again to keep a single editor for the file.

> **New in v0.1.9:** Just Simple Excalidraw is available on Obsidian mobile,
> with the same local-first drawing files and autosave behavior as desktop.

# Just Simple Excalidraw

> **Fixed in v0.1.10:** removed an unused upstream Firebase configuration and
> Google API key from the bundled editor to avoid secret-scanner alerts.

An intentionally small, local-first [Excalidraw](https://excalidraw.com/) editor
for Obsidian that preserves the original's brilliant simplicity. It edits
portable `.excalidraw` JSON files directly in the vault.

![Just Simple Excalidraw running in Obsidian](assets/just-simple-excalidraw-screenshot.png)

## Why this plugin exists

Excalidraw is brilliant because it makes drawing feel immediate. Open a canvas,
think with your hands, and get out of the way. Just Simple Excalidraw brings
that essential experience to an offline Obsidian vault without turning it into
another complex workspace.

The excellent [Obsidian Excalidraw plugin by zsviczian](https://github.com/zsviczian/obsidian-excalidraw-plugin)
offers extensive integrations and a large feature set for people who need them.
This plugin has a deliberately different goal: no feature race, no extra
workflow layer, and no attempt to reproduce hundreds of options. It is for
people who want the original, focused Excalidraw canvas inside Obsidian.

If Excalidraw is an important part of your work, please consider supporting the
upstream team with [Excalidraw+](https://plus.excalidraw.com/). This plugin uses
the open-source editor locally; Excalidraw+ helps sustain the product and adds
online services for users who need them. If you need the advanced features this
plugin intentionally leaves out, Excalidraw+ is the better fit—and directly
supports the people building Excalidraw.

## What it does

- Creates and opens native `.excalidraw` drawings from the command palette or
  the ribbon.
- Runs on Obsidian desktop, phones, and tablets.
- Uses the official Excalidraw editor with sticky notes, a minimap and improved
  navigation for flowcharts.
- Converts Mermaid text into Excalidraw drawings locally using the official
  Mermaid converter.
- Saves automatically after a short pause and writes images into the drawing as
  embedded data, so a drawing stays self-contained.
- Stops autosave if its file changes outside the open editor, avoiding silent
  overwrites.
- Reports malformed drawings without changing the original file.
- Follows Obsidian's light and dark theme.

The plugin focuses on a local drawing workflow in Obsidian.

## Obsidian Sync and plugin size

Version 0.1.14 bundles Excalidraw's `0.18.0-4ad1c82` prerelease and Mermaid
converter 3.6.0 in a ~7.5 MB `main.js`. The per-file limit is 5 MB on Obsidian
Sync Standard and 200 MB on Obsidian Sync Plus.
[Obsidian Sync plans and limits](https://obsidian.md/help/sync/plans)

If you use **Obsidian Sync Standard**, install or update the plugin on each
device. Use Community plugins where available or follow the manual installation
steps below. For **Obsidian Sync Plus**, the bundle fits within the file limit.
Syncing community plugins is an opt-in setting on each device.
[Obsidian Sync settings](https://obsidian.md/help/sync/settings)

Drawings sync separately from the plugin. In Obsidian Sync, enable "Sync all
other types" for `.excalidraw` files. Each drawing is subject to your plan's
per-file limit, including any images embedded in that file.
[Selective syncing](https://obsidian.md/help/sync/settings)

The editor and converter run offline after installation. The bundle includes
one Excalifont subset covering Latin characters, including Spanish accents.
Other scripts and optional font variants use fonts available on the device.

## Privacy and permissions

Just Simple Excalidraw is local-first by design.

- **Network**. Drawing and Mermaid conversion run locally. The editor,
  converter and Latin font are included in the release.
- **Vault files:** it reads the `.excalidraw` files you open or embed and writes
  drawings you create or edit. Drawing previews are generated in memory.
- **Clipboard:** standard copy and paste actions, including pasting an image,
  run only after you invoke them. The plugin does not read the clipboard in the
  background.
- **Files outside the vault:** only an image explicitly chosen or pasted by you
  can be read; it is embedded into the active drawing. Images over 10 MiB are
  rejected.
- **Browser storage:** the plugin itself does not persist vault data in
  `localStorage` or `sessionStorage`; the drawing file in your vault is the
  source of truth. The bundled upstream Excalidraw runtime contains browser
  storage support for its own optional editor state.
- **Telemetry, ads, accounts and payments:** none.

## Installation

### Community Plugins

Find **Just Simple Excalidraw** under **Settings → Community plugins**.
Install and enable it on each device where you use the plugin.

### Manual installation

Download `main.js`, `manifest.json`, and `styles.css` from the matching GitHub
release. Put those three files in:

```text
<vault>/.obsidian/plugins/just-simple-excalidraw/
```

Then enable **Just Simple Excalidraw** in Obsidian.

## Use

Run **Create new Excalidraw drawing** from the command palette, or use the
pencil ruler icon in the ribbon. The new file is created in the vault root
using a timestamped `Drawing YYYY-MM-DD HH.MM.SS.excalidraw` name.

### Import a Mermaid diagram

Open a drawing and choose **More tools → Mermaid to Excalidraw**. Paste your
Mermaid source, review the preview and select **Insert**. You can also paste
Mermaid source directly onto the canvas. Flowcharts, sequence diagrams, class
diagrams, and other supported types convert to editable shapes and text.
Other supported diagram types import as images.
[Supported Mermaid diagrams](https://plus.excalidraw.com/docs/mermaid-to-excalidraw/supported-diagrams)

### Edit an exported SVG or PNG

Export a drawing from Excalidraw with "Embed scene" enabled and keep its
`.excalidraw.svg` or `.excalidraw.png` suffix. In Obsidian's file explorer,
open the file's context menu and choose **Open in Just Simple Excalidraw**.
Click **Save image** to update the same file with the edited drawing and its
embedded scene. Standard clicks and note embeds display the file as an image.
PNG exports are limited to 4096 pixels on the longest side. Publishing a saved
file also publishes its editable scene.

### Preview drawings in notes

Embed a drawing with `![[drawing.excalidraw]]` in Reading view or Live Preview.
Use `![[drawing.excalidraw|400]]` to set its width in pixels. Click or tap the
preview to open the drawing in the editor. It updates when the drawing is saved
and follows Obsidian's light or dark theme.

### One drawing, one editor

Each `.excalidraw` file is editable in one Obsidian tab at a time. Opening a
drawing that is already open activates its existing tab. This prevents two
editors from saving competing versions of the same file.

Obsidian's pane menu also shows **Split right** and **Split down** for every
tab. Those commands belong to Obsidian, not to this plugin, so they cannot be
hidden only for drawings through the supported plugin API. If you use either
command on a drawing, Obsidian may briefly create a new pane; the plugin then
returns focus to the original drawing and closes the duplicate pane.

## Development

Requires Node.js 22.13 or later and npm.

> **Development note**
> Just Simple Excalidraw was unapologetically vibe-coded: built iteratively
> with AI assistance, then tested and refined inside a real Obsidian vault.

```bash
npm ci
npm run check
```

`npm run check` runs the regression checks, builds the editor with Mermaid
and the bundled Latin font, and audits the release files in `dist`. The audit
reports the bundle size and flags files too large for Obsidian Sync Standard.

For an editable development build:

```bash
npm run dev
```

## Release

Create a Git tag that exactly matches `manifest.json`'s version (for example,
`0.1.0`). The release workflow builds and attaches exactly `main.js`,
`manifest.json`, and `styles.css` to the GitHub release.

## License and acknowledgements

This project is licensed under the [MIT License](LICENSE).
[Third-party notices](THIRD_PARTY_NOTICES.md) lists the bundled software and
font licenses. Their full notices are also part of the installed `main.js`.

Excalidraw is an independent open-source project. This plugin is not affiliated
with or endorsed by Excalidraw.

### Optional custom font

Place a WOFF2, WOFF, TTF or OTF file (up to 2 MB) inside the vault. In **Settings → Just Simple Excalidraw → Custom handwriting font**, enter its vault-relative path, such as `Fonts/My font.woff2`, then restart Obsidian. It replaces the Excalifont handwriting face in existing and new text using that face. Clear the setting and restart to restore the bundled font. Missing, invalid or oversized fonts fall back to Excalifont with a notice.

The plugin loads the font from the vault. To see the same font on another
device, use the same file and setting there. Drawings use standard Excalidraw
JSON and keep the built-in Excalifont family ID. Changing fonts can change
text metrics, so keep settings consistent across devices.
