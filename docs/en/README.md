# GRUB ATELIER

Secondary English reference. The [Simplified Chinese README](../../README.md) is the primary document; facts and numbers should agree, not every sentence is translated.

GRUB ATELIER builds complete themes for [Ventoy](https://www.ventoy.net/) from TypeScript. Version 3.0.0 provides two visual systems, each compiled into 15 native layouts from 640×480 to 3840×2160.

| FROST DOCK · Rhodes Island // PRTS | SIGNAL FIELD · Endfield |
| --- | --- |
| ![Open FROST DOCK in Ventoy 1.1.19](../screenshots/open-rhodes-1920x1080.png) | ![Open SIGNAL FIELD in Ventoy 1.1.19](../screenshots/open-endfield-1920x1080.png) |

FROST DOCK keeps the illustration as a full scene on the left. On the right, cold white frosted tiles carry the terminal masthead and menu; the active row turns blue-cyan with pale type and an orange tick. SIGNAL FIELD pairs a neutral concrete-white information field with a smoked-charcoal contour survey, divided by a signal-yellow slash. Saira wide display type, neutral white rounded cards and fine grey rules set the hierarchy; the active row fills with signal yellow and turns the unselected slate bar into a forward triangle. The Open Edition's right-hand observation field is traced by a deterministic continuous terrain model; Archive and custom artwork occupy the same illustration slot. Neither system uses fake readings or scan noise.

Both systems consume the same artwork slot. `open` supplies original vector illustrations drawn by this repository. `archive` reads an owner-supplied local illustration and is never built by the public workflow. `custom` turns one user-supplied image into a private package with the same layout, slices, fonts and state semantics. Only code, original Open artwork, OFL fonts and four Open screenshots belong in the public tree. Native 720p captures: [Rhodes](../screenshots/open-rhodes-1280x720.png), [Endfield](../screenshots/open-endfield-1280x720.png).

## Install

Baseline: official Ventoy 1.1.19. The target is the root of the Ventoy data partition, usually labeled `Ventoy`; never write `VTOYEFI`. The data partition needs at least one bootable image Ventoy recognizes before menu rows can appear.

```powershell
Expand-Archive .\rhodes-prts-open-ventoy-v3.0.0.zip -DestinationPath .\grub-atelier
node .\grub-atelier\tools\grub-atelier-install.mjs install --archive .\rhodes-prts-open-ventoy-v3.0.0.zip --target E:\ --dry-run
node .\grub-atelier\tools\grub-atelier-install.mjs install --archive .\rhodes-prts-open-ventoy-v3.0.0.zip --target E:\
```

The archive contains the self-contained installer. It verifies its embedded files and checks the target, merges only `theme` into Ventoy JSONC while preserving unrelated keys and comments, and backs up replaced files under `~/.grub-atelier/backups/<id>`. `restore`, `backups`, `doctor` and `help` are available. Restore refuses when the config drifted unless `--force`; it checks records and config state, not the hashes of every backed-up image. SHA-256 is integrity against corruption, not a publisher signature or a substitute for sandboxing.

| Open package | Contents and preset |
| --- | --- |
| `rhodes-prts-open-ventoy-v3.0.0.zip` | FROST DOCK, 15 native layouts; `default_file: 0`, `resolution_fit: 1` |
| `endfield-signal-open-ventoy-v3.0.0.zip` | SIGNAL FIELD, 15 native layouts; same preset policy |
| `dual-responsive-open-ventoy-v3.0.0.zip` | Both themes across the full 15-layout catalogue; F5 Theme Select switches within the session |

Presets do not enable a timeout or contain `control`. Add `{"VTOY_MENU_TIMEOUT":"30"}` to `control` to see the themed `__timeout__` bar. Ventoy supplies version and runtime labels itself. Preserve integer `ventoy_top: "2%"`; fractional percentages caused GRUB `unrecognized number`. Standard Ventoy has no automatic rotation timer.

Release archives are published on [GitHub Releases](https://github.com/BlackFlame33/grub-atelier/releases); `npm run build:public` writes the same three Open Edition archives and `SHA256SUMS.txt` to `dist/public/`.

## Bring your own image

```bash
npm ci
npm run dev -- artwork --theme rhodes --image "/path/to/portrait.png" --out dist/custom
npm run dev -- artwork --theme endfield --image "/path/to/stage.webp" --out dist/custom
```

Accepted inputs: PNG, JPEG or WebP, at most 32 MiB and 40 million pixels; source files are never rewritten. Transparent images keep alpha and are contained at about 94% of the left slot for Rhodes or the right field for Endfield. Opaque images are cover-cropped at attention for the Rhodes left slot with a fade into deep teal, or fill the Endfield charcoal field. Orientation metadata is honoured. The result is a 15-layout single-theme ZIP such as `rhodes-prts-custom-ventoy-v3.0.0.zip` with `ARTWORK.txt`, provenance in the manifest and the installer. The composited PNG contains your pixels; the MIT licence does not cover them. Do not publish private outputs or inputs in the repository, Releases or Issues.

## Build and checks

Requires Node.js ≥22.18, npm and `grub-mkfont` (baseline 2.12). On Windows it is called through WSL root, default distro `Ubuntu-24.04`, overridable with `GRUB_ATELIER_WSL_DISTRO`. Fonts are in the repository; no browser, system fontconfig or network is needed at boot.

```bash
npm ci
npm run build:public
npm run verify
npm run check
npm run audit:public
```

Open builds three ZIPs under ignored `dist/public/`. Local `npm run build:private` / `build:all` also builds Archive Edition when the owner has lawful local source artwork; public clones do not need it. Each theme directory has 41 files (background, theme.txt and 39 transparent slices); the shared PF2 bank, preset, licences, README, installer and generated manifest are deduplicated at package level. Builds are deterministic for the same source and environment.

Evidence: 6 test files / 159 checks pass locally. The Endfield rework was captured from Ventoy 1.1.19 in QEMU/OVMF UEFI at native 1920×1080 and forced native 1280×720, plus the local Archive Endfield package at 1920×1080. The 720p check changes test-disk `gfxmode`; it is not a physical-monitor EDID test. Earlier F5, scrolling, runtime-variable and countdown checks on Rhodes were not rerun for this rework. See [verification](VERIFICATION.md) and [compatibility](COMPATIBILITY.md).

## Licence

Original source, tools, docs and original decorative art are MIT. Saira, Rajdhani, IBM Plex Mono and Noto Sans SC are bundled under SIL OFL 1.1; Archivo Black and Barlow Condensed are retained OFL resources not referenced by current produced themes. Game names and Ventoy/GRUB belong to their owners. This is an unofficial fan project, not affiliated with or endorsed by them. Archive/custom illustrations are excluded from MIT. See [artwork and licences](ART_AND_LICENSES.md), [architecture](ARCHITECTURE.md), [contributing](CONTRIBUTING.md) and [security](SECURITY.md).
