<div align="center">

# GRUB ATELIER

**RHODES ISLAND // PRTS　×　TALOS-II // SURVEY TERMINAL**

Two narrative-driven GRUB themes for [Ventoy](https://www.ventoy.net/), built from authored vectors, optional locally supplied illustrations, nine-slice UI and bitmap-exact typography.

`TypeScript` · `Sharp` · `resvg` · `Ventoy 1.1.19` · `UEFI + Legacy BIOS` · `1920×1080 + 1280×720` · `MIT + OFL`

[中文说明](docs/zh-CN/README.md) · [Architecture](docs/ARCHITECTURE.md) · [Compatibility](docs/COMPATIBILITY.md) · [Verification](docs/VERIFICATION.md) · [Art & licences](docs/ART_AND_LICENSES.md)

</div>

![GRUB ATELIER — two original-art themes running in real Ventoy UEFI](docs/screenshots/open-rhodes-1920x1080.png)

*Above: **Open Edition — Rhodes Island // PRTS**, captured from the official Ventoy 1.1.19 boot menu in QEMU/OVMF at 1920×1080. Everything in this screenshot is original open-source artwork or OFL typography.*

| TALOS-II // SURVEY TERMINAL · 1920×1080 | Native 1280×720 variant |
| --- | --- |
| ![Talos Open Edition live in Ventoy](docs/screenshots/open-talos-1920x1080.png) | ![Rhodes Open Edition at native 720p](docs/screenshots/open-rhodes-1280x720.png) |

More real-runtime captures: [Talos at 720p](docs/screenshots/open-talos-1280x720.png).

## Why this is more than a wallpaper swap

- **Two complete visual identities.** Rhodes pairs a midnight teal command console, ECG-like signal rings and cyan selection bars with a serene white/blue illustration. Talos pairs a graphite-and-olive field instrument, hazard ticks, an original teal survey plate and signal-yellow selection caps with a crisp right-hand hero field.
- **Ventoy is treated as a runtime, not a screenshot.** Both themes are checked inside real Ventoy boot menus: keyboard navigation, scrollbar thumb at the final ISO, F1 Help, F5 → Theme Select, the secondary per-ISO boot menu, countdown text and bar, and every `@VTOY_*@` variable.
- **Text is a first-class material.** Titles use Rajdhani or Barlow Condensed; telemetry microcopy is IBM Plex Mono; menu labels and status lines use Noto Sans SC Medium/Regular compiled into GRUB PF2 bitmaps by `grub-mkfont`. A separate narrow hotkey face keeps Ventoy's long built-in hint inside both layouts.
- **Native 720p, not a downscaled 1080p render.** Geometry, vector strokes, slices, and PF2 sizes are regenerated for the smaller canvas.
- **Reversible installation.** The bundled Node.js installer validates the target, verifies archive hashes, merges only `theme` into JSONC while keeping comments/unrelated keys, creates a restore point, and refuses to overwrite later user edits on restore without `--force`.
- **Public/private provenance boundary.** The public repository contains only original code, OFL fonts, documentation and Open Edition captures. Official illustrations used by the local Archive Edition never enter Git or public release archives.

## Editions at a glance

| | **Open Edition** — public | **Archive Edition** — local / private |
| --- | --- |
| Artwork | Original vector signal diagrams and survey emblems authored for this project | Official *Arknights* / *Arknights: Endfield* illustrations, transformed locally |
| Themes | Rhodes Island // PRTS Open · Talos-II // Survey Terminal Open | Rhodes Island // PRTS · Talos-II // Survey Terminal |
| Resolutions | 1920×1080 and native 1280×720 | 1920×1080 and native 1280×720 |
| Distribution | MIT code/decorative art; attach `dist/public` ZIPs to a GitHub Release | **Not redistributable.** Local use only; ignored by Git and excluded from Releases |
| Real-runtime evidence | 4 public captures above; UEFI both themes at 1080p and native 720p | Local `private/screenshots/archive/`, never published |

The Archive Edition is the personal-use showcase the project was commissioned for. Its illustrations remain the property of Hypergryph and their respective rights holders; the MIT licence does not cover them. See [Art & licenses](docs/ART_AND_LICENSES.md).

## Install a release

**What you need:** a working Ventoy USB with its data partition mounted and at least one bootable ISO/IMG. Tested baseline: official Ventoy **v1.1.19**, display output **1920×1080** or **1280×720** with the theme's presets. Node.js is needed only for the installer and development, not to use an installed theme.

The extracted theme is self-contained: `theme.txt`, one `background.png`, authored nine-slice PNG assets and three PF2 fonts. No network access, Chromium, shell script or background service is required at boot.

### Recommended: safe merge with the bundled installer

PowerShell example for a public package:

```powershell
Expand-Archive .\rhodes-prts-open-ventoy-v1.0.0.zip -DestinationPath .\grub-atelier
# 1) Preview — read-only
node .\grub-atelier\tools\grub-atelier-install.mjs install `
  --archive .\rhodes-prts-open-ventoy-v1.0.0.zip --target E:\ --dry-run
# 2) Install
node .\grub-atelier\tools\grub-atelier-install.mjs install `
  --archive .\rhodes-prts-open-ventoy-v1.0.0.zip --target E:\
```

On Linux/macOS the same bundled tool takes the mounted Ventoy data root, for example `--target /media/$USER/Ventoy`.

`--target` is the **root of the Ventoy data partition** (it contains `ventoy/`, or carries the `Ventoy` volume label). Do not point it at `E:\ventoy` or at the small `VTOYEFI` boot partition. The installer refuses system roots, `VTOYEFI`, symlinked config/themes and non-Ventoy directories. Run from an elevated terminal if Windows requires it for removable-volume writes.

Every real install prints a backup id and an exact `restore` command. Backups live in `~/.grub-atelier/backups` by default; override with `--backup-dir <dir>`. Other bundled commands:

```text
node tools/grub-atelier-install.mjs restore --target E:\ --backup <id> [--dry-run] [--force]
node tools/grub-atelier-install.mjs backups [--backup-dir <dir>]
node tools/grub-atelier-install.mjs doctor
node tools/grub-atelier-install.mjs help
```

Restore checks that `ventoy.json` still has the hash left by that install. If another program or you edited it later, restore stops rather than clobbering the change; merge manually or use `--force` deliberately.

### Manual installation

1. Back up the USB's `ventoy.json`.
2. Copy `ventoy/themes/...` from the extracted ZIP to the data partition's `ventoy/themes/...` (merge folders).
3. Add or merge the `theme` object from the package's `presets/*.ventoy.json` into `ventoy.json` as UTF-8. Keep existing `control`, `menu_alias`, persistence, injection and other settings.
4. Reboot to Ventoy. `F5 → Tools → Theme Select` previews a registered theme for this session. `F1` opens Ventoy's Help overlay.

### Using themes in your own `ventoy.json`

Ventoy's own `theme` object is all the installer writes. The generated presets are the source of truth:

- **Dual-review package** (`dual-1920x1080-*`): `file` lists Rhodes then Talos at 1920×1080. `default_file: 1` picks the first (Rhodes); use Ventoy's Theme Select to inspect Talos. `gfxmode: "1920x1080"`. No `resolution_fit` is set because both listed files target the same resolution.
- **Single-style package** (`rhodes-prts-*` or `talos-survey-*`): `file` lists the same style's 1920×1080 and 1280×720 variants. `default_file: 0` with `resolution_fit: 1` lets Ventoy filter the list by matching the display size in each theme path. `gfxmode: "1920x1080,1280x720"`.
- Both include the six absolute `/ventoy/themes/.../fonts/*.pf2` paths for their two themes. Fonts are loaded by Ventoy before the theme is parsed.
- Shipped presets **do not enable automatic boot**. They contain no `control` entry.

To preview the theme's countdown bar, add Ventoy's standard menu timeout to your config without touching the theme:

```json
{ "control": [ { "VTOY_MENU_TIMEOUT": "45" } ] }
```

The theme draws `__timeout__` with a solid accent bar, dark track and warm countdown text; the first key press hides it. Installation and restore preserve this unrelated key.

## Release matrix

Built from the committed source with Node.js 24.15.0 on Windows; `npm run verify` + `npm run verify:private` check every listed archive against `SHA256SUMS.txt`. Full evidence and limits: [docs/VERIFICATION.md](docs/VERIFICATION.md).

### Open Edition — publish these three GitHub Release assets

| Archive | Theme(s) | Native variants | ZIP bytes | SHA-256 |
| --- | --- | --- | ---: | --- |
| `rhodes-prts-open-ventoy-v1.0.0.zip` | Rhodes Open | 1920×1080 + 1280×720 | 8,496,106 | `09b925c20f6ae0e489e18bb47f80f11bfd9805dbf1a55946e4e6a25cf9f4de89` |
| `talos-survey-open-ventoy-v1.0.0.zip` | Talos Open | 1920×1080 + 1280×720 | 8,568,024 | `df86c409dc6c783205a7d260174417f9e325f7e8886662c8e26a7d91a3a00590` |
| `dual-1920x1080-open-ventoy-v1.0.0.zip` | Rhodes Open + Talos Open | 1920×1080 only | 10,259,413 | `1f7b2f89e3a87ec6ddcd79417c519f7fbe84221d367041f87abcd894c1aa45b0` |

These ZIPs are generated under `dist/public/` (gitignored). Attach them together with the generated `SHA256SUMS.txt` to a tag/release; do not commit archives to Git.

### Archive Edition — private local artifacts only

| Archive | Theme(s) | Native variants | ZIP bytes | SHA-256 |
| --- | --- | --- | ---: | --- |
| `rhodes-prts-ventoy-v1.0.0.zip` | Rhodes Archive | 1920×1080 + 1280×720 | 10,702,844 | `6c86907ba75ef0b9fac6daa85ccc0a57f98d0f0ff4ba99a02c5f989084fd4060` |
| `talos-survey-ventoy-v1.0.0.zip` | Talos Archive | 1920×1080 + 1280×720 | 9,634,814 | `a0c9fb16179f44042afe810db74349ceb88284e781ed3af383d8404ab797e7b5` |
| `dual-1920x1080-ventoy-v1.0.0.zip` | Rhodes Archive + Talos Archive | 1920×1080 only | 12,518,021 | `e893ddbafbd86443571f2859c57b9f375b5060217e2850adc35f1956346f1a60` |

Archive archives are built to `private/dist/` and contain the same MIT/OFL tooling plus private official-art originals transformed into theme assets. Keep them local; do not upload them or their screenshots to GitHub, issue attachments, package registries, or public CI artifacts.

## Build from source

Requirements: **Node.js ≥ 22.18** (developed on 24.15.0), npm, Git, and GRUB's `grub-mkfont` (2.12 tested). `grub-mkfont` is only a build-time rasterizer; generated PF2 files are cached under `.cache/pf2/`.

- Linux: install `grub-common` (Debian/Ubuntu) or equivalent so `grub-mkfont` is on `PATH`.
- Windows: install WSL2 Ubuntu with `grub-common`. The adapter invokes `wsl.exe -d Ubuntu-24.04 -u root -- grub-mkfont ...`; set `GRUB_ATELIER_WSL_DISTRO` if your distro differs. Our tested route ran as WSL root.
- All npm packages are pinned by `package-lock.json`. Fonts are already committed under `assets/fonts/` with their OFL texts; no asset download is required at build time.

```bash
npm ci
# China mainland tip: npm ci --registry=https://registry.npmmirror.com

npm run build:public     # Open Edition: four native themes -> three ZIPs in dist/public
npm run build:private    # Archive Edition: requires private/archive-art -> private/dist
npm run build:all        # bundle installer + both editions
npm run verify           # public archives: hashes, manifest, GRUB contract, PNG decode, fonts
npm run verify:private   # same independent integrity pass for local Archive ZIPs
npm run check            # Biome + strict tsc --noEmit + Vitest
npm run audit:public     # provenance gate over tracked + untracked-unignored files
```

`npm run build` is the public build. First build with a cold PF2 cache takes longer because `grub-mkfont` compiles Noto Sans SC Medium/Regular for both editions/resolutions; subsequent builds reuse `.cache/pf2/`. PF2 generation on Linux emits directly; on Windows it goes through the WSL adapter. The generated installer is `dist/bin/install.mjs`; every release ZIP embeds the same bundle as `tools/grub-atelier-install.mjs`.

The **Archive build only works with locally supplied source illustrations** at `private/archive-art/amiya-archive-a.png` and `private/archive-art/perlica-official.png` (or `ARKNIGHTS_ARCHIVE_ART_DIR`). Their expected SHA-256 hashes are enforced. A fresh public clone intentionally lacks them, so run `build:public` and `verify` there. The owner's provenance note is kept outside Git at `private/SOURCES.md`.

### Generated package layout

```text
<archive>.zip
├── LICENSE
├── README.txt
├── manifest.json            # bytes + SHA-256 for every payload
├── licenses/OFL-*.txt
├── presets/<preset>.ventoy.json
├── tools/grub-atelier-install.mjs
└── ventoy/themes/<theme-id>/
    ├── theme.txt
    ├── background.png
    ├── assets/  (menu/item/select/terminal_box nine-slices + slider + accents)
    └── fonts/   (menu, info, hotkey PF2)
```

Each theme has 44 payload files; a release archive has 97 ZIP entries including build metadata/tooling. ZIP entries use fixed timestamps and canonical ordering, so rebuilds from the same inputs are reproducible.

## Repository map

| Path | Responsibility |
| --- | --- |
| `src/core/types.ts`, `src/themes/` | Typed design tokens, palette, geometry, fonts, six status slots, per-resolution specs |
| `src/render/svg.ts`, `rhodes.ts`, `talos.ts` | resvg/Sharp pipelines: authored vectors, optional archive raster, compositing, nine-slice export |
| `src/render/slices.ts` | Chromium-free styled-box slices with 4px borders |
| `src/fonts/pf2.ts` | Unique PF2 requests, cross-platform `grub-mkfont` adapter, cache and validation |
| `src/grub/theme.ts` | GRUB2 theme.txt emitter and Ventoy runtime contract |
| `src/ventoy/preset.ts`, `zip.ts` | Dual/single presets, deterministic fflate packaging |
| `src/build/build.ts` | Staging, manifest, checksums, release README and ZIP assembly |
| `src/installer/` | JSONC-preserving safe install/restore/backups/doctor, single-file esbuild bundle |
| `src/verify/check.ts` | Independent semantic verification of each final ZIP and SHA256SUMS |
| `scripts/audit-public.mjs` | Public provenance/secret/raster allowlist gate |
| `tests/` | Theme contract, packaging/installer round trips, public boundary, final artifacts |
| `docs/` | Chinese guide, architecture, compatibility, artwork/licence notes, measured verification |

## Verification in one view

| Surface | Result |
| --- | --- |
| Static gates | Biome check, strict `tsc --noEmit`, full Vitest suite |
| Six final archives | 3 public + 3 private pass SHA256SUMS, manifest hashes, entry counts, 44 files/theme, nine-slice decode, font/slice references, preset paths |
| Ventoy runtime | Official 1.1.19; QEMU/OVMF UEFI and SeaBIOS Legacy; both 1080p Archive themes, both Open themes, native 720p Archive **and** Open variants |
| Dynamic UI | Navigation, overflow list to final item, F1 Help, F5 Theme Select, per-ISO secondary menu, countdown bar when enabled, six variables all non-empty simultaneously |
| Real boot handoff | Official Ventoy LiveCD ISO boot entry → Ventoy normal mode → Ubuntu 24.04.1 Live Server kernel → systemd user space → installer TUI; no disk install performed |
| Not claimed | Physical USB/hardware matrix, 4:3/other resolutions, older Ventoy releases, Secure Boot policy variants, or installation of Ubuntu to a host disk |

See [docs/VERIFICATION.md](docs/VERIFICATION.md) for exact commands, test conditions, deltas fixed by real-runtime tests, and evidence locations.

## Contributing & security

Contributions to code, original vector art, documentation, and additional verified resolutions are welcome. Run `npm run check` and `npm run build:public && npm run verify` before proposing a change. Never attach official game art, private screenshots, private release ZIPs, credentials or workstation-specific paths to an issue or PR; `npm run audit:public` enforces this boundary. See [CONTRIBUTING.md](CONTRIBUTING.md). For a suspected leak, follow [SECURITY.md](SECURITY.md).

## License / fan-project notice

Original source code, tooling, documentation and original decorative artwork are released under the [MIT License](LICENSE). Bundled fonts — Rajdhani, Barlow Condensed, IBM Plex Mono and Noto Sans SC — remain under SIL Open Font License 1.1; their licence texts ship in `assets/fonts/OFL-*.txt` and inside every package. GRUB, Ventoy, *Arknights*, *Arknights: Endfield*, Hypergryph and all third-party marks belong to their owners. This is an unofficial fan-made project, not endorsed by or affiliated with Hypergryph, Gryphline, Ventoy or the GRUB project.

**The Open Edition is safe to publish. The Archive Edition is for private local use only.**
