# GRUB ATELIER

Secondary English reference. The [Simplified Chinese README](../../README.md) is the primary document; facts and numbers should agree, not every sentence is translated.

GRUB ATELIER builds complete themes for [Ventoy](https://www.ventoy.net/) from TypeScript. Version 2.0.0 provides two visual systems, each with a 1920×1080 layout and an independently typeset native 1280×720 layout.

| FROST DOCK · Rhodes Island // PRTS | SIGNAL FIELD · Endfield |
| --- | --- |
| ![Open FROST DOCK in Ventoy 1.1.19](screenshots/open-rhodes-1920x1080.png) | ![Open SIGNAL FIELD in Ventoy 1.1.19](screenshots/open-endfield-1920x1080.png) |

FROST DOCK keeps the illustration as a full scene on the left. On the right, cold white frosted tiles carry the terminal masthead and menu; the active row turns blue-cyan with pale type and an orange tick. SIGNAL FIELD uses warm aluminium paper, grid and heavy black type on the left, a graphite rail of chamfered rows, and one electric-yellow right-pointing wedge for the active row. Its right carbon stage carries a teal observation emblem for the Open Edition. Neither uses fake readings, instrument numbers or scan noise.

Both systems consume the same artwork slot. `open` supplies original vector illustrations drawn by this repository. `archive` reads an owner-supplied local illustration and is never built by the public workflow. `custom` turns one user-supplied image into a private package with the same layout, slices, fonts and state semantics. Only code, original Open artwork, OFL fonts and four Open screenshots belong in the public tree. Native 720p captures: [Rhodes](screenshots/open-rhodes-1280x720.png), [Endfield](screenshots/open-endfield-1280x720.png).

## Install

Baseline: official Ventoy 1.1.19. The target is the root of the Ventoy data partition, usually labeled `Ventoy`; never write `VTOYEFI`. The data partition needs at least one bootable image Ventoy recognizes before menu rows can appear.

```powershell
Expand-Archive .\rhodes-prts-open-ventoy-v2.0.0.zip -DestinationPath .\grub-atelier
node .\grub-atelier\tools\grub-atelier-install.mjs install --archive .\rhodes-prts-open-ventoy-v2.0.0.zip --target E:\ --dry-run
node .\grub-atelier\tools\grub-atelier-install.mjs install --archive .\rhodes-prts-open-ventoy-v2.0.0.zip --target E:\
```

The archive contains the self-contained installer. It verifies its embedded files and checks the target, merges only `theme` into Ventoy JSONC while preserving unrelated keys and comments, and backs up replaced files under `~/.grub-atelier/backups/<id>`. `restore`, `backups`, `doctor` and `help` are available. Restore refuses when the config drifted unless `--force`; it checks records and config state, not the hashes of every backed-up image. SHA-256 is integrity against corruption, not a publisher signature or a substitute for sandboxing.

| Open package | Contents and preset |
| --- | --- |
| `rhodes-prts-open-ventoy-v2.0.0.zip` | FROST DOCK 1080p + native 720p; `default_file: 0`, `resolution_fit: 1` |
| `endfield-signal-open-ventoy-v2.0.0.zip` | SIGNAL FIELD 1080p + native 720p; same preset policy |
| `dual-1920x1080-open-ventoy-v2.0.0.zip` | Two 1080p themes; first is Rhodes, `default_file: 1`, `gfxmode: "1920x1080"`; F5 Theme Select switches within the session |

Presets do not enable a timeout or contain `control`. Add `{"VTOY_MENU_TIMEOUT":"30"}` to `control` to see the themed `__timeout__` bar. Ventoy supplies version and runtime labels itself. Preserve integer `ventoy_top: "2%"`; fractional percentages caused GRUB `unrecognized number`. Standard Ventoy has no automatic rotation timer.

## Bring your own image

```bash
npm ci
npm run dev -- artwork --theme rhodes --image "/path/to/portrait.png" --out dist/custom
npm run dev -- artwork --theme endfield --image "/path/to/stage.webp" --out dist/custom
```

Accepted inputs: PNG, JPEG or WebP, at most 32 MiB and 40 million pixels; source files are never rewritten. Transparent images keep alpha and are contained at about 94% of the left slot for Rhodes or the right stage for Endfield. Opaque images are cover-cropped at attention for the Rhodes left slot with a fade into deep teal, or fill the Endfield carbon stage. Orientation metadata is honoured. The result is a two-resolution single-theme ZIP such as `rhodes-prts-custom-ventoy-v2.0.0.zip` with `ARTWORK.txt`, provenance in the manifest and the installer. The composited PNG contains your pixels; the MIT licence does not cover them. Do not publish private outputs or inputs in the repository, Releases or Issues.

## Build and checks

Requires Node.js ≥22.18, npm and `grub-mkfont` (baseline 2.12). On Windows it is called through WSL root, default distro `Ubuntu-24.04`, overridable with `GRUB_ATELIER_WSL_DISTRO`. Fonts are in the repository; no browser, system fontconfig or network is needed at boot.

```bash
npm ci
npm run build:public
npm run verify
npm run check
npm run audit:public
```

Open builds three ZIPs under ignored `dist/public/`. Local `npm run build:private` / `build:all` also builds Archive Edition when the owner has lawful local source artwork; public clones do not need it. Each ZIP has 98 entries: 44 files per theme (background, theme.txt, three PF2 fonts, 39 transparent slices), preset, licences, README, installer and generated manifest. Builds are deterministic for the same source and environment.

Evidence: 5 test files / 52 checks pass locally. Real captures come from Ventoy 1.1.19 in QEMU/OVMF UEFI: both Open themes at 1920×1080 and forced native 1280×720; scrolling, F5 selection, all runtime variables and temporary countdown were exercised. The 720p check changes test-disk `gfxmode`; it is not a physical-monitor EDID test. Archive production and physical USB loading are not claimed as finally revalidated by the new shared engine. See [verification](VERIFICATION.md) and [compatibility](COMPATIBILITY.md).

## Licence

Original source, tools, docs and original decorative art are MIT. Archivo Black, Rajdhani, IBM Plex Mono, Noto Sans SC are bundled under SIL OFL 1.1; Barlow Condensed is a retained OFL fallback asset not referenced by current produced themes. Game names and Ventoy/GRUB belong to their owners. This is an unofficial fan project, not affiliated with or endorsed by them. Archive/custom illustrations are excluded from MIT. See [artwork and licences](ART_AND_LICENSES.md), [architecture](ARCHITECTURE.md), [contributing](CONTRIBUTING.md) and [security](SECURITY.md).
