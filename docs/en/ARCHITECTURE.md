# Architecture

Chinese primary: [架构](../ARCHITECTURE.md). This page is an English reference for the public Open Edition. The source also has an `archive` branch that depends on assets not distributed here; it is out of scope.

GRUB ATELIER compiles typed theme specs into PNG slices, PF2 fonts, GRUB [theme.txt](https://www.gnu.org/software/grub/manual/grub/html_node/Theme-file-format.html), Ventoy presets and verified ZIPs. The theme has no runtime scripts: GRUB reads `theme.txt` and draws the bitmaps; Ventoy supplies the menu entries and expands runtime variables.

## Data flow

```text
ThemeSpec × LayoutSpec × Edition
  → vector drawing with resvg → PNG compositing with sharp
  → 39 slices + background.png
  → font requests → grub-mkfont → cached PF2
  → renderThemeTxt() → theme.txt
  → .cache/build/<edition>/ventoy/themes/<id>/
  → presets + manifest.json + deterministic ZIP → dist/public/*.zip + SHA256SUMS.txt
  → loadPackageArchive → verifyReleaseZip → standalone installer / backups
```

All visual output is generated. The source tree has no hand-edited release binaries. A build writes the background, 39 slices, `theme.txt` and three PF2 files into its staging directory.

## Source map

| Module | Responsibility |
| --- | --- |
| `src/core/types.ts` | Palettes, menu geometry, label positions, font requests and layout types. No I/O. |
| `src/themes/rhodes.ts`, `src/themes/talos.ts`, `src/themes/index.ts` | Typed design specs for the two styles at two resolutions; editable visual tokens live here. |
| `src/render/svg.ts` | Typed SVG primitives; resvg rasterizes with explicitly listed display fonts, without a browser. |
| `src/render/rhodes.ts`, `src/render/talos.ts`, `src/render/slices.ts` | Open Edition vector art, then nine-slice export. Corner pixels are not scaled. |
| `src/fonts/pf2.ts` | Parses font requests, caches PF2 files, invokes `grub-mkfont` and rejects failed or too-small output. |
| `src/grub/theme.ts` | Pure `theme.txt` emitter. |
| `src/ventoy/preset.ts`, `src/ventoy/zip.ts` | Single-style and dual presets, named font paths, and deterministic ZIP I/O on fflate. |
| `src/build/build.ts` | Rendering, staging, packaging, manifest, README and the checksum file. |
| `src/verify/check.ts` | Independent checks of a release ZIP and an output directory. |
| `src/installer/archive.ts`, `install.ts`, `main.ts`, `cli.ts` | Archive checks; target checks, JSONC merge, backup, install and restore; bundled CLI. |
| `src/cli.ts`, `scripts/audit-public.mjs` | Developer CLI and the public-tree audit. |

## Layout and theme tokens

Each style has native 1920×1080 and 1280×720 layouts. Menu cells give `(x, y) width×height` in pixels.

| Theme / mode | Menu | Item height / gap / padding | Type: menu / info / hotkey | Progress bar |
| --- | --- | --- | --- | --- |
| Rhodes 1080 | `(1136,318) 688×520` | 58 / 8 / 18 | 32 / 22 / 18 px | `(1136,856) 688×28` |
| Rhodes 720 | `(760,212) 460×355` | 40 / 5 / 14 | 24 / 16 / 12 px | `(760,570) 460×22` |
| Talos 1080 | `(96,360) 840×536` | 60 / 8 / 20 | 32 / 22 / 18 px | `(96,914) 840×26` |
| Talos 720 | `(64,240) 560×355` | 40 / 5 / 14 | 24 / 16 / 14 px | `(64,610) 560×20` |

- Rhodes palette: ink `#071116`, slate `#0B1C24`, bone `#F1F3EC`, muted `#8AA6A9`, primary `#63E6D6`, accent `#FF6B35`, cool `#2D7F93`. Titles use Rajdhani 600, small text IBM Plex Mono 500, menu text Noto Sans SC.
- Talos palette: ink `#171912`, slate `#25291F`, bone `#F1EAD7`, muted `#A8A78D`, primary `#F2D64A`, accent `#E8643B`, cool `#3FB8A5`. Titles use Barlow Condensed 700, small text IBM Plex Mono 500, menu text Noto Sans SC.
- Both styles use `ventoy_left: 77%` and `ventoy_top: 2%`, with `ventoy_color` `#7EA8AA` for Rhodes and `#AAA988` for Talos. The specs also define the terminal box and the six runtime label positions. See `src/themes/` for the exact values.

The Rhodes Open background is a procedural PRTS signal study: concentric rings, radial ticks, starfield, luminous ECG trace and registration marks, with its title block beside the menu column. The Talos Open background is a vector survey plate: a teal scan-lined planet disc, layered ridges, a yellow four-point compass star, rust-orange ringed planet, orbit traces, ticks, fine grids and hazard rails. Both styles share 39 slices: nine each for menu, item, select and terminal_box, plus slider `c`, `n` and `s`. GRUB stretches the named edges and centre of a nine-slice; corners keep their pixel size.

## Font pipeline

`ThemeLayout` carries complete GRUB face names and pixel sizes: `itemFont`, `infoFont`, `hotkeyFont`, plus `*Px`. Menu faces are `Noto Sans SC Medium <n>`; info and hotkey faces are `Noto Sans SC Regular <n>`. `pf2Requests()` parses these descriptors, collects unique `(weight, px)` pairs and throws on an unexpected descriptor. The build runs `grub-mkfont -s <px> -o <out> -n <face> assets/fonts/NotoSansSC-<weight>.otf` with a 120 s timeout and an output name matching `theme.txt`.

PF2 files are cached as `.cache/pf2/NotoSansSC-<weight>-<px>.pf2`. An existing file is reused only when it is larger than 1024 bytes; new output must pass the same check. On failure the error names the missing tool; on Windows the build also suggests enabling the WSL setup with `GRUB_ATELIER_WSL_DISTRO`. Theme-local names are `<key>-menu-<px>.pf2`, `<key>-info-<px>.pf2` and `<key>-hotkey-<px>.pf2`. A single-style package has three faces per resolution (6 total); a dual package has three per theme (6 total).

The split exists for measured widths: Rhodes has a 688 px menu lane at 1080, and the runtime hotkey string overflowed when it shared the info face. Final hotkey sizes are 18 / 12 px for Rhodes at 1080 / 720 and 18 / 14 px for Talos. On Linux the build calls `grub-mkfont` directly. On Windows it runs `wsl.exe -d <distro> -u root -- grub-mkfont ...`, defaulting the distro to `Ubuntu-24.04`. Only `npm run build:*` calls it; tests do not. Boot needs no fontconfig, Python, system CJK fonts or Node.js because the package contains the PF2 files.

## theme.txt contract

`renderThemeTxt(spec, layout)` is pure. Its rules:

- Global scalar values are double-quoted, including `desktop-image`, `desktop-color`, `title-text`, `terminal-box`, `terminal-font` and `terminal-left/top/width/height`. Geometry inside `+ boot_menu` is bare numbers. Ventoy 1.1.19 rejects an unquoted global numeric with `property value invalid; enclose literal values in quotes ("); missing separator after property name`; contract tests lock this. `desktop-image` is `"background.png"`; `title-text` is one space because the masthead is painted into the background.
- `+ boot_menu` uses `menu_*.png`, `item_*.png`, `select_*.png` and `slider_*.png`, with `scrollbar = true`, `scrollbar_width = 10` and `scrollbar_slice = center`.
- `+ progress_bar` has id `__timeout__`, text `@TIMEOUT_NOTIFICATION_SHORT@`, `infoFont`, and palette `text_color`, `fg_color`, `bg_color`, `border_color`. Do not assign `bar_style` or `highlight_style`: a `"*"` name with no matching pixmap draws the countdown text but no bar. Omitting both uses the solid colours, and `verify` rejects the assignments.
- Six `+ label` objects bind the runtime variables. `@VTOY_HOTKEY_TIP@` uses `hotkeyFont`; the rest use `infoFont`. Empty variables paint nothing.
- The top-right version line is controlled by `ventoy_left`, `ventoy_top` and `ventoy_color`. Ventoy 1.1.19 rejects `ventoy_top: "2.7%"` with `error: unrecognized number.`; presets use the integer `2%`, with `77%` left.
- No GRUB commands, modules, `loadfont` calls or hooks are embedded. Ventoy registers fonts from its JSON preset.

| Variable | Display in Ventoy 1.1.19 | Key / note |
| --- | --- | --- |
| `VTOY_HOTKEY_TIP` | `L:Language F1:Help F2:Browse F3:TreeView F4:Localboot F5:Tools F6:ExMenu` | Present with the menu; the longest string. |
| `VTOY_MEM_DISK` | `[Memdisk]` | `d` |
| `VTOY_ISO_RAW` | `Compatible Mode` | `i`; the variable keeps the older name. |
| `VTOY_GRUB2_MODE` | `GRUB2 Mode` | `r` |
| `VTOY_WIMBOOT_MODE` | `WIMBOOT Mode` | `w` |
| `VTOY_ISO_UEFI_DRV` | `UEFI FS` | `u` |

These keys were used to check display only. They do not show that WIMBOOT, memdisk, GRUB2 mode or an EFI driver can actually boot. See [Compatibility](../COMPATIBILITY.md) for the public evidence.

## Preset policy

Ventoy accepts `theme.file` as a string or array. `default_file: 1` takes the first entry; `default_file: 0` lets Ventoy choose among candidates. `resolution_fit: 1` matches the full path against the display size token, so every generated theme directory includes lowercase `1920x1080` or `1280x720`.

| Preset | `theme.file` entries | `default_file` | `resolution_fit` | `gfxmode` | Version line |
| --- | --- | --- | --- | --- | --- |
| Single style | same style at 1080, 720 | 0 | 1 | `1920x1080,1280x720` | that style, 1080 layout |
| Dual | Rhodes 1080, Talos 1080 | 1 (Rhodes) | absent | `1920x1080` | Rhodes, 1080 layout |

Theme roots are `/ventoy/themes/<id>`. `fonts` registers menu, info and hotkey PF2 files for each theme directory: six for a single-style package and six for the dual package. No shipped preset contains `control`; tests assert this. The theme defines the `__timeout__` progress bar, but automatic countdown has to be enabled by the user in `ventoy.json`.

## Installer

### Archive checks

`loadPackageArchive()` reads the whole ZIP into memory, unpacks it with fflate and checks every entry. Limits: 128 MiB for the archive; 256 MiB for a single entry original size, as reported by fflate; and 256 MiB total expanded size. Entry paths must be relative; empty segments, `.`, `..`, backslashes, drive letters, NUL and a leading `/` are rejected.

`manifest.json` must be an object with `schema: "grub-atelier.release/1"`, `edition` equal to `open` or `archive`, and the fields `files`, `preset` and `themes`. Each `files` entry supplies a byte count and a 64-character lowercase hex SHA-256; the entry must exist and match both. Extra entries not listed in `files` are rejected, except `manifest.json` itself. The preset must sit under `presets/`, end in `.ventoy.json` and include `theme.file`. Theme ids match `[a-z0-9][a-z0-9-]{1,80}` and each referenced path uses `/ventoy/themes/<id>/theme.txt`. Every referenced theme needs `theme.txt`; every theme directory must be referenced; each `manifest.themes` id must be present. `loadPackageArchive` does not validate `version`, `kind` or `target`; `verifyReleaseZip` checks that `target` contains `Ventoy 1.1.19`.

This is an integrity check, not a signature or proof of origin. Download public archives from the project release and check `SHA256SUMS.txt`.

### Target checks

After `path.resolve` and `realpath`, `--target` must be an existing directory. Reject a `VTOYEFI` directory name or volume label. Also reject the Windows system-drive root, plus `/`, `/boot`, `/boot/efi`, `/etc`, `/usr`, `/var`, `/bin`, `/sbin`, `/lib` and `/lib64`.

On Windows the volume label comes from PowerShell CIM. A `VENTOY` label is accepted even if `ventoy/` does not exist yet; otherwise the target needs a real non-symlink `ventoy/` directory. If `ventoy/` exists it must be a directory and not a symlink; if `ventoy.json` exists it must be a regular file. The check does not recursively inspect theme directories for symlinks. `--dry-run` completes validation and planning, returns `dryRun: true`, and writes or backs up nothing.

### Backup, write and rollback

The backup root is `--backup-dir`, else `GRUB_ATELIER_BACKUP_DIR`, else `~/.grub-atelier/backups`. Each install creates an id with a UTC timestamp and six random hex characters. Its directory holds `record.json`, optional `ventoy.json.before`, and replaced theme directories as `themes/<id>/`. The record stores the archive name and SHA-256, target root, whether the old config existed, before/after config hashes, and the installed and replaced theme ids. Backups are kept after a successful install.

New themes are staged under `.grub-atelier-staging-<id>/`, then moved into place by renaming old directories into staging and the new ones to the final paths. A config change uses a same-directory temporary file and rename. A failure during replacement attempts best-effort rollback and keeps the backup: copy the old theme back when there was one, otherwise remove the new directory; if the config was not touched, restore the old config or remove a newly created one. The error begins `Installation failed and was rolled back on a best-effort basis:`.

### JSONC merge

`mergeThemeDocument()` removes a leading BOM and treats a blank file as `{}`. It allows comments and trailing commas, but the root must be an object. A nonblank document that fails to parse is refused with `Existing ventoy.json is not valid JSON/JSONC; refusing to edit it. Fix the file first (a backup is never modified).` It uses `jsonc-parser` `modify` to change only `theme`, keeps comments and unrelated keys, uses two-space indentation and the document EOL style, adds a final newline and reparses to confirm. If the result hashes the same as the input, the config is not rewritten. The BOM is removed.

### Restore

`restore --target <mount> --backup <id>` checks the target again, reads `record.json`, checks that its root matches and theme ids are valid, then hashes the current `ventoy.json`. If that hash differs from `afterSha256` and `--force` is absent, it stops with `ventoy.json changed since this installation. Refusing to overwrite newer edits; re-run restore with --force to restore the backed-up configuration.` `--dry-run` only returns the plan.

A real restore moves existing directories listed in `installedThemeDirs` into a restore staging area. It copies a saved directory back only for ids in `replacedThemeDirs`; otherwise the installed theme stays removed. It writes `ventoy.json.before` back atomically if the file existed, or removes `ventoy.json` if it did not. Restore checks the record shape, target, ids and current config hash. It does not hash the backed-up theme contents and does not compare `beforeSha256` with the saved file; check backup files yourself when that matters.

### Standalone runtime

`npm run bundle` uses esbuild to emit `dist/bin/install.mjs`, one ESM file that needs only Node.js built-ins (fflate and jsonc-parser are bundled). It is copied to the release as `tools/grub-atelier-install.mjs` when present. Run it from an extracted release without `npm install`; `package.json` requires Node.js ≥22.18.0. Subcommands are `install`, `restore`, `backups`, `doctor` and `help`; `doctor` reports Node version, platform/arch and the backup root. `--backup-dir` is also available for the backup root.

```text
node tools/grub-atelier-install.mjs install --archive <release.zip> --target <mount> [--dry-run]
node tools/grub-atelier-install.mjs restore --target <mount> --backup <id> [--dry-run] [--force]
node tools/grub-atelier-install.mjs backups
node tools/grub-atelier-install.mjs doctor
```

## Packaging and checks

`npm run build:public` writes three ZIPs and `SHA256SUMS.txt` under `dist/public/`: single-style Rhodes, single-style Talos, and dual. A single-style package contains both resolutions for that style; dual contains the two 1080 themes. Each theme directory has exactly 44 files: `theme.txt`, `background.png`, three PF2 files and 39 slices. A ZIP also contains one preset, root `LICENSE` and `README.txt`, `manifest.json`, four `licenses/OFL-*.txt` files, and the installer if `dist/bin/install.mjs` exists.

`manifest.json` is generated, not edited by hand. It carries `schema`, `name`, `version` (`1.0.0`), `edition` (`open`), `kind`, `target` (`Ventoy 1.1.19 / GNU GRUB gfxmenu`), `preset`, `themes` and `files`; `files` covers every entry except the manifest. `SHA256SUMS.txt` has one `<sha256>  <zip>` line per archive. Entries are sorted by path, the deflate level is 6, and the ZIP mtime is `new Date(2026, 11, 20, 12, 0, 0)` in local time. There is no explicit permission normalization or UTC instant. Tests cover insertion-order independence, not byte identity across time zones or platforms.

`verifyReleaseZip()` first calls `loadPackageArchive()`, then reads the entries again. It checks the target contains `Ventoy 1.1.19`, LICENSE and README.txt, 44 files per theme, the key `theme.txt` structure, all six variables exactly once, PNG decoding and exact background dimensions, the nine-slice groups and slider, three PF2 files over 1024 bytes per theme, and that presets reference existing themes and fonts. `verifyOutputDir()` compares the ZIP set with `SHA256SUMS.txt`, rehashes each archive and runs the same checks.

```text
npm ci
npm run build:public
npm run verify
npm run check
npm run audit:public
```

See [Verification](../VERIFICATION.md) for current results. `npm run verify` checks the three public ZIPs; `npm run check` runs Biome, TypeScript strict checking and Vitest; `npm run audit:public` enumerates `git ls-files --cached --others --exclude-standard -z`, allows only four Open Edition screenshots as raster files, and asserts the required ignore rules. `scripts/vm-smoke.sh` is an opt-in manual Linux VM helper run as root; it is not automatic acceptance or the source of the compatibility matrix.

## Extending

- New resolution: add a full `LayoutSpec` to both themes, extend `RESOLUTIONS` and the affected counts and tests, and render native assets at that canvas. Do not downscale the 1080 images. Measure real strings for GRUB font widths.
- New theme: add a `ThemeSpec`, renderer, preset wiring, runtime evidence and licence classification. Keep generated art and design tokens in the spec layer.
- New Ventoy baseline: update both Chinese and English compatibility docs and capture new runtime evidence. Re-run numeric, variable and font checks; fractional `ventoy_top` percentages and invalid pixmap names are both confirmed parser traps.
