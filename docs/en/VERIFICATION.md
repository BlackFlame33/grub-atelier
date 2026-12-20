# Verification record

Simplified Chinese (primary): [VERIFICATION.md](../VERIFICATION.md)

Record date: 2026-12-21 (Asia/Shanghai). Target runtime: Ventoy 1.1.19. Local results come only from the public repository, the Open Edition and public test fixtures. The repository includes workflow files; whether external CI runs and what it reports are outside the scope of this record.

## Reproduce

```bash
npm ci
npm run build:public
npm run check
npm run verify
npm run audit:public
```

Environment: Node.js ≥22.18 (24.15.0 for this run), npm, Git and `grub-mkfont` (GRUB 2.12). `package-lock.json` pins dependency versions; fonts are already in `assets/fonts/`.

`npm run build:public` bundles the command-line installer and builds the Open Edition into `dist/public/`. `npm run check` runs Biome, `tsc --noEmit` and Vitest in order, and writes no release artifacts. `npm run verify` reads the finished ZIPs and checksum file from disk. `npm run audit:public` scans the Git candidate set: tracked files plus untracked files that are not ignored.

## Check results

| Check | Result |
| --- | --- |
| Biome 2.6.11 | PASS; `Checked 34 files`, `No fixes applied.` |
| TypeScript 5.9.3 `--noEmit` | PASS; zero diagnostics. Config: strict, `verbatimModuleSyntax`, `noUncheckedIndexedAccess`, ESM. |
| Vitest 3.2.7 | PASS; 4 files, 44 tests in the public scope: theme-contract 18, packaging 14, public-boundary 11, release-artifacts 1. The artifact case runs when `dist/public/SHA256SUMS.txt` exists and is skipped otherwise. |
| `npm run verify` | PASS; all 3 public ZIPs. |
| `npm run audit:public` | PASS; 0 issues, exactly 4 allowlisted rasters. |

## Theme contract tests (18)

- Each theme has a closed palette: every colour is uppercase `#RRGGBB`, and `primary` is present. The 2 themes × 2 resolutions give 4 layouts. Canvas, menu, terminal and progress bounds match the native resolution; eight menu items plus seven gaps fit; the menu font size does not exceed item height minus inner padding.
- All six status slots are inside the canvas, with at least 4 px bottom margin and no duplicates. Slots in the same row are at least 200 px apart horizontally; adjacent slots in a column are at least `infoFontPx` apart vertically. The hotkey face is Noto Sans SC Regular, smaller than the info face and at least 12 px; at 720p it is 12 px for Rhodes and 14 px for Talos.
- `theme.txt` quotes terminal geometry; it uses `background.png`, the `boot_menu` nine-slice, `scrollbar` and the `__timeout__` progress bar, with no `bar_style` or `highlight_style` assignment. Each of the six `@VTOY_*@` placeholders occurs once; the six `+ label` entries have a fixed order, and only the hotkey label uses the narrower face.
- Identical inputs produce identical text and bytes.

## Packaging and installer tests (14)

- The dual preset lists only the two 1920×1080 themes, Rhodes first, `default_file: 1`, `gfxmode: "1920x1080"`, and no `resolution_fit`. A single-style preset lists 1920×1080 then 1280×720, `default_file: 0`, `resolution_fit: 1`, `gfxmode: "1920x1080,1280x720"`. Both register six distinct PF2 files that resolve, use an integer `ventoy_top` of `2%`, and carry no `control` or `VTOY_MENU_TIMEOUT`.
- ZIP entry order and timestamps are fixed; insertion order does not change the bytes; Chinese file names and binary payloads round-trip.
- JSONC: a `null` document produces a new config with only `theme`. BOM, CRLF, comments and unrelated keys such as `control`, `menu_alias` and `persistence` are preserved while only `theme` is merged. Invalid JSON or a non-object root is rejected. Repeating the merge does not change bytes.
- Fixture archives are checked entry by entry against the manifest for size and SHA-256; tampered content and extra files outside the manifest are rejected.
- The installer rejects an ordinary directory, a nonexistent target and the `VTOYEFI` partition. `--dry-run` writes nothing.
- A real install on a temporary Ventoy layout updates only `theme`, keeping comments and unrelated fields; a second install reports unchanged config and creates a replacement backup. Restoring to generation 2 returns the previous content; restoring generation 1 removes a theme added by that install and a config that did not exist before. If the config changed after install, restore refuses by default and only `--force` overwrites.
- Test temporary directories are removed afterwards.

## Public boundary tests (11)

- Cases accept source, docs, OFL fonts and the four Open Edition screenshots; they reject private or generated directories, ZIPs, official-source basenames, unapproved rasters, path traversal, token-like strings and local workstation paths. Known official illustration source bytes also have content-hash rejection assertions.
- `npm run audit:public` scans the Git candidate set for paths, ZIPs, private basenames, the raster allowlist, content hashes, credential patterns and local paths, and requires `.gitignore` and `LICENSE`. A test also enumerates the live candidate set and confirms it contains none of the ignored private or generated directories.
- This checks only Git candidates. It does not replace deliberate review or Git history hygiene. If private material reaches the public tree, follow [SECURITY.md](../../SECURITY.md).

## Public artifacts

The table matches `dist/public/SHA256SUMS.txt` (same row order). `dist/public/` is ignored by `.gitignore` and is not committed.

| Archive | Bytes | SHA-256 |
| --- | ---: | --- |
| `dual-1920x1080-open-ventoy-v1.0.0.zip` | 10,259,413 | `1f7b2f89e3a87ec6ddcd79417c519f7fbe84221d367041f87abcd894c1aa45b0` |
| `rhodes-prts-open-ventoy-v1.0.0.zip` | 8,496,106 | `09b925c20f6ae0e489e18bb47f80f11bfd9805dbf1a55946e4e6a25cf9f4de89` |
| `talos-survey-open-ventoy-v1.0.0.zip` | 8,568,024 | `df86c409dc6c783205a7d260174417f9e325f7e8886662c8e26a7d91a3a00590` |

`npm run verify` reads these three ZIPs from disk and checks:

- `dist/public/SHA256SUMS.txt` has one line per archive: 64 lowercase hex characters, two spaces, then the `.zip` name. The ZIP set in the directory equals the list, and recomputed hashes match.
- `manifest.json` uses `grub-atelier.release/1`, has `edition` set to `open`, and names `Ventoy 1.1.19` in its target; every listed path exists with matching bytes and SHA-256.
- Each theme has 44 files; its `background.png` matches the native 1920×1080 or 1280×720 canvas and decodes; all 39 nine-slice and slider PNGs decode; all three PF2 fonts exceed 1024 bytes. `theme.txt` has the required references and all six placeholders once. Theme and font paths in the preset resolve to entries of the same theme.
- All three ZIPs have 97 entries and map to `single-rhodes`, `single-talos` and `dual`; every report has `edition: "open"` and only Open Edition theme IDs.

```text
ZIP (97 entries, fixed timestamps and order)
├── ventoy/themes/: 2 themes × 44 files = 88
│   └── per theme: theme.txt 1, background.png 1, fonts/ 3, PNG slices and slider 39
│       └── slices and slider: menu 9, item 9, select 9, terminal_box 9, slider 3
├── presets/<name>.ventoy.json: 1
├── tools/grub-atelier-install.mjs: 1
├── manifest.json: 1
├── README.txt: 1
├── LICENSE: 1
└── licenses/OFL-*.txt: 4
```

## Public screenshots and runtime boundaries

The only allowlisted rasters in the public repository are these four. All are QEMU/OVMF framebuffer captures of the Ventoy 1.1.19 UEFI menu, not mockups:

- [open-rhodes-1920x1080.png](../screenshots/open-rhodes-1920x1080.png): Rhodes at 1920×1080 in the default boot menu.
- [open-talos-1920x1080.png](../screenshots/open-talos-1920x1080.png): Talos at 1920×1080, selected via F5 Theme Select.
- [open-rhodes-1280x720.png](../screenshots/open-rhodes-1280x720.png): Rhodes at 1280×720.
- [open-talos-1280x720.png](../screenshots/open-talos-1280x720.png): Talos at 1280×720.

The two 720p captures were taken with the test disk's `gfxmode` set to `1280x720`; one frame shows the hotkey line and five status labels, `[Memdisk]`, `Compatible Mode`, `GRUB2 Mode`, `WIMBOOT Mode` and `UEFI FS`, without covering the menu. This setting does not change the single-style package's shipped preset (`gfxmode: "1920x1080,1280x720"`, `resolution_fit: 1`) and does not show EDID negotiation on a physical 720p display.

Known boundary: Ventoy 1.1.19 reports `unrecognized number` for a fractional `ventoy_top`, so the public presets use the integer `2%`.

Public runtime evidence is limited to the four screenshots above: QEMU/OVMF captures of the Ventoy 1.1.19 UEFI menu at 1920×1080, plus the 720p captures taken with the test disk forced to `gfxmode=1280x720`. All other checks are static checks or automated tests against public source and public test fixtures.

## Not verified

Physical USB performance, vendor firmware and Secure Boot policies, other resolutions or aspect ratios, other Ventoy releases, actual boot through Windows/WinPE, memdisk or ISO EFI drivers, full operating-system installation, and remote GitHub Actions or signed publishing. This record is not a physical-hardware matrix.
