# GRUB ATELIER

GRUB themes for [Ventoy](https://www.ventoy.net/), built with TypeScript, Sharp and resvg. The build rasterizes backgrounds and nine-slice UI assets and compiles GRUB PF2 bitmap fonts. Ventoy's theme plugin loads the finished files.

**The primary documentation is in Simplified Chinese.** This is the secondary English reference. [简体中文](../../README.md) · [Architecture](ARCHITECTURE.md) · [Compatibility](COMPATIBILITY.md) · [Verification](VERIFICATION.md) · [Art and licences](ART_AND_LICENSES.md)

## What is published here

This repository distributes the **Open Edition** only: `RHODES ISLAND // PRTS` and `TALOS-II // SURVEY TERMINAL`. Each has a 1920×1080 layout and a separately drawn 1280×720 layout. All illustrations in these builds were authored for the project. They do not come from game files, unpacked assets or third-party art sites.

| Rhodes Island // PRTS | TALOS-II // Survey Terminal |
| --- | --- |
| ![Rhodes Island Open Edition in Ventoy 1.1.19 UEFI](../screenshots/open-rhodes-1920x1080.png) | ![TALOS-II Open Edition in Ventoy 1.1.19 UEFI](../screenshots/open-talos-1920x1080.png) |

These captures are from the actual Ventoy 1.1.19 boot menu under QEMU/OVMF at 1920×1080. Native 720p captures: [Rhodes](../screenshots/open-rhodes-1280x720.png), [Talos](../screenshots/open-talos-1280x720.png).

The fonts are Rajdhani, Barlow Condensed, IBM Plex Mono and Noto Sans SC, all under the SIL Open Font License. `grub-mkfont` converts menu and status text to PF2 at build time. Booting a theme does not need Node.js, a network connection or a background service.

## Install and restore

Tested baseline: official **Ventoy 1.1.19**. Depending on the package, the preset targets 1920×1080 or 1280×720. Put at least one ISO or IMG that Ventoy recognizes in the data partition; the theme does not parse disk images itself.

ZIPs are not committed. Download a Release asset or run `npm run build:public`; outputs go to the ignored `dist/public/`.

```powershell
Expand-Archive .\rhodes-prts-open-ventoy-v1.0.0.zip -DestinationPath .\grub-atelier
# Preview additions, replacements and preserved settings
node .\grub-atelier\tools\grub-atelier-install.mjs install `
  --archive .\rhodes-prts-open-ventoy-v1.0.0.zip --target E:\ --dry-run
# Install after checking the target
node .\grub-atelier\tools\grub-atelier-install.mjs install `
  --archive .\rhodes-prts-open-ventoy-v1.0.0.zip --target E:\
```

`E:\` is the root of the mounted Ventoy **data partition**, not `E:\ventoy` and not the `VTOYEFI` partition. On Linux or macOS pass the mount point, for example `--target /media/$USER/Ventoy`. If Windows blocks writes to the removable volume, close programs using it and retry from an elevated terminal.

The installer verifies file hashes in the ZIP, checks the target, and merges only the `theme` object in `ventoy.json`. Existing `control`, `menu_alias`, other keys and comments are kept. Replaced files are copied to `~/.grub-atelier/backups/<id>` before writing; a real install prints the matching restore command.

```text
node tools/grub-atelier-install.mjs restore --target E:\ --backup <id> [--dry-run] [--force]
node tools/grub-atelier-install.mjs backups
node tools/grub-atelier-install.mjs doctor
node tools/grub-atelier-install.mjs help
```

Restore checks that `ventoy.json` still has the hash left by that installation. If the file changed afterwards, restore stops unless `--force` is supplied.

### Manual install

1. Back up `ventoy.json` on the USB data partition.
2. Copy `ventoy/themes/` from the extracted ZIP into the data partition.
3. Merge the `theme` object from `presets/*.ventoy.json` into `ventoy.json`; keep all other settings.
4. Boot Ventoy. `F5 → Tools → Theme Select` changes the theme for the current session. `F1` opens Ventoy's own help.

### Packages

| Archive | Themes | Preset |
| --- | --- | --- |
| `rhodes-prts-open-…` | Rhodes 1920×1080 and native 1280×720 | `default_file: 0`, `resolution_fit: 1`, `gfxmode: "1920x1080,1280x720"` |
| `talos-survey-open-…` | Talos 1920×1080 and native 1280×720 | same |
| `dual-1920x1080-open-…` | Rhodes and Talos at 1920×1080 | `default_file: 1` shows Rhodes first; `gfxmode: "1920x1080"`. Press F5 to switch to Talos |

`resolution_fit` uses the resolution in each theme's full path. The 720p layouts are redrawn from vectors with 24/16/12–14 px PF2 fonts, not a downscaled background. Runtime checks for 720p output changed the test disk's `gfxmode` to `1280x720`; real 720p monitor EDID negotiation was not part of the test. Other aspect ratios and resolutions are unsupported.

## Countdown and runtime variables

Shipped presets do not enable auto-boot and contain no `control`. Add this to `ventoy.json` if you want a countdown:

```json
{ "control": [ { "VTOY_MENU_TIMEOUT": "45" } ] }
```

The theme defines a solid `progress_bar` with `id="__timeout__"`; remaining seconds appear below the menu. Ventoy's `control` setting decides whether and for how long it counts down. The installer preserves a user-supplied setting.

Ventoy 1.1.19 supplies six variables. Normally the hotkey line is non-empty; the others appear only in their corresponding modes, and absent values do not reserve visible layout. Observed strings:

| Variable | Shown | Toggle |
| --- | --- | --- |
| `@VTOY_HOTKEY_TIP@` | `L:Language F1:Help F2:Browse F3:TreeView F4:Localboot F5:Tools F6:ExMenu` (localized in Chinese UI) | shown with menu |
| `@VTOY_MEM_DISK@` | `[Memdisk]` | `d` |
| `@VTOY_ISO_RAW@` | `Compatible Mode` | `i` |
| `@VTOY_GRUB2_MODE@` | `GRUB2 Mode` | `r` |
| `@VTOY_WIMBOOT_MODE@` | `WIMBOOT Mode` | `w` |
| `@VTOY_ISO_UEFI_DRV@` | `UEFI FS` | `u` |

`ventoy_left`, `ventoy_top` and `ventoy_color` position the version line at top right. `ventoy_top` must be an integer percentage such as `2%`; a fractional value triggers `unrecognized number` in Ventoy 1.1.19. These keys check status labels only; no WinPE, memdisk or EFI-driver boot is claimed.

## Build

Requirements: Node.js ≥22.18 (tested 24.15.0), npm and `grub-mkfont` (GRUB 2.12 tested). npm packages are pinned in `package-lock.json`; fonts are already in `assets/fonts/`.

```bash
npm ci
# optional in mainland China: npm ci --registry=https://registry.npmmirror.com
npm run build:public    # Open Edition -> dist/public/ (three ZIPs)
npm run verify          # archives, manifest, theme contract, PNG decode, PF2 references
npm run check           # Biome, tsc --noEmit, Vitest
npm run audit:public    # public-tree provenance, raster allowlist and secret scan
```

`grub-mkfont` runs directly on Linux. On Windows it is called through WSL, using Ubuntu-24.04 by default; set `GRUB_ATELIER_WSL_DISTRO` for another distribution. Generated PF2 files are cached in `.cache/pf2/`. ZIP ordering and timestamps are fixed. Each archive contains `LICENSE`, OFL texts, `manifest.json`, presets and the bundled installer.

## What has been tested

The test suite covers geometry, nine-slice assets, presets, deterministic ZIPs, JSONC merging, installation and two-generation restore, drift protection and the public boundary. Restore checks the backup record and the current config hash; it does not re-hash backup images. Archive checks verify `SHA256SUMS.txt`, 44 files per theme, PNG dimensions and decoding, PF2 size and config references. Exact public archive SHA-256 values are in [VERIFICATION.md](VERIFICATION.md).

Runtime checks used official Ventoy 1.1.19 on a disposable virtual disk with QEMU/OVMF UEFI. Both Open themes rendered at 1920×1080 and forced 1280×720 output. No operating-system boot is part of the public evidence.

Not tested: physical USB performance, vendor firmware or Secure Boot policies, other aspect ratios or resolutions, other Ventoy releases, or booting the modes shown by an indicator. The repository includes CI workflow files; execution and results are recorded on the hosting platform's Actions page. Details are in [COMPATIBILITY.md](COMPATIBILITY.md).

## Public and private material

The public repository holds redistributable source, original vector art, OFL fonts, documentation and Open Edition captures. `private/`, `.scratch/`, `.cache/` and `dist/` are ignored local working areas. Restricted artwork, private records, device details and installer backups stay local and do not belong in public documentation. Before proposing a change, run `npm run audit:public`; report suspected leaks as described in [SECURITY.md](SECURITY.md).

## Contributing and licence

See [CONTRIBUTING.md](CONTRIBUTING.md). Chinese is the primary documentation language; English pages in this directory are secondary references. Original code, tools, documentation and decorative art are MIT-licensed ([LICENSE](../../LICENSE)). Bundled fonts remain SIL OFL 1.1. Game titles, third-party marks, Ventoy and GRUB belong to their owners. This is an unofficial fan project with no affiliation or endorsement. Local builds containing third-party game art are not for publication.
