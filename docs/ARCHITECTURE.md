# Architecture

GRUB ATELIER is a deterministic theme compiler. A small typed design specification is expanded into raster assets, GRUB theme text, Ventoy presets and a verified release archive. There is no runtime scripting layer in the theme itself: GRUB only paints authored PNG/PF2 assets and interprets `theme.txt`; Ventoy supplies menu entries and expands runtime variables.

## Data flow

```text
ThemeSpec × LayoutSpec × Edition
        │
        ├─► authored vector SVG layers ──► resvg ──► PNG compositing (sharp)
        │                                  └─ optional private raster extract/resize
        │
        ├─► nine-slice menus/buttons/terminal frames ──► authored indexed PNGs
        ├─► layout font requirements ──► cached grub-mkfont PF2
        └─► renderThemeTxt() ──► theme.txt
                                      │
                              .cache/build/<edition>/ventoy/themes/<id>/
                                      │
Ventoy presets + deterministic ZIP builder ──► 3 archives + SHA256SUMS.txt
                                      │
                        loadPackageArchive + independent verify gate
                                      │
                          reversible Node installer / backup store
```

All visual output is generated; there are no hand-edited release binaries in the source tree. Official archive inputs are asymmetric: the public build cannot read them, while an archive build refuses to proceed if their bytes differ from the pinned SHA-256 values.

## Source map and boundaries

| Module | Contract |
| --- | --- |
| `src/core/types.ts` | Pure TypeScript contracts: palette, menu geometry, info slots, Ventoy placement, font requirements, layouts, edition, resolutions. No I/O. |
| `src/themes/rhodes.ts`, `talos.ts`, `index.ts` | Authored design specifications for both styles, two canvas layouts each. All mutable visual tokens live here, not scattered through renderer code. |
| `src/render/svg.ts` | Thin typed SVG primitives; rasterizes with resvg using explicit display font files. No Chromium/browser dependency. |
| `src/render/rhodes.ts`, `talos.ts` | Style-specific composition. `openBase`/`openEmblem` only construct vectors. Archive branches read the private art root; deterministic crop/resize/composite and explicit credits. Return PNG buffers plus a map of authored PNG assets. |
| `src/render/slices.ts` | Nine-slice named exporter (`nw,n,ne,w,c,e,sw,s,se`) and shadow/glow/frame helpers. GRUB stretches named edges/centres; corner pixels are not scaled. |
| `src/fonts/pf2.ts` | Parses layout font requests into menu/info/hotkey faces, caches valid PF2 under `.cache/pf2`, invokes `grub-mkfont` directly on Linux or via WSL on Windows, rejects failed/too-small outputs. |
| `src/grub/theme.ts` | Pure emitter for `theme.txt`: quoted global values, boot menu, timeout bar, runtime labels. Easy to snapshot/test without rasterizing. |
| `src/ventoy/preset.ts` | Pure preset generator for dual/single archives and naming helpers. The single and dual configuration policies are explicit and tested. |
| `src/ventoy/zip.ts` | Canonical deterministic ZIP writer/reader built on fflate. Fixed timestamps, sorted paths, normalized permissions. |
| `src/build/build.ts` | Orchestrates rendering, staging, manifest generation, per-package README, installer embedding, archive generation, checksum file. |
| `src/verify/check.ts` | Independent post-build inspection: manifest + checksums + archive entry set + theme files + real PNG decode + font checks + preset target references. |
| `src/installer/archive.ts` | Loads only safe regular files from ZIP; validates manifest digest/length for every entry, rejects extra/unlisted payloads, missing files, package target/schema and edition/id rules. |
| `src/installer/install.ts` | Target validation, JSONC merge via `jsonc-parser`, atomic backups, staged theme replacement, rollback, restore safety hash checks. |
| `src/installer/main.ts`, `cli.ts` | Dependency-free CLI parser and bundled entry. esbuild emits one executable ESM file for Node ≥22. |
| `src/cli.ts` | Developer CLI for build/verify or forwarding to installer. |
| `scripts/audit-public.mjs` | Repository provenance gate; intentionally independent from the TypeScript build. |

## Two visual systems

### RHODES ISLAND // PRTS — right-hand command console

- Palette: ink `#071116`, slate `#0B1C24`, bone `#F1F3EC`, cyan `#63E6D6`, warning orange `#FF6B35`, cool `#2D7F93`.
- 1920×1080: menu at `(1136,318)`, `688×520`, item height 58, gap 8, padding 18, menu text 32px, info 22px, hotkey 18px. Progress bar at `(1136,856)`, `688×28`.
- 1280×720: menu at `(760,212)`, `460×355`, item height 40, gap 5, padding 14, menu 24px, info 16px, hotkey 12px. Progress bar `(760,570)`, `460×22`.
- Open art is a procedural PRTS signal study: concentric rings, radial ticks, starfield, luminous ECG trace and small registration marks. The upper-right title block is generated with Rajdhani, IBM Plex Mono and Noto Sans SC, sized to the menu column.
- Archive art starts from the official Amiya 1920×1080 illustration. The frame keeps source `x=640..1920`, scales that crop for each canvas and lays it on the ink field. Right-side gradients and a faint dot matrix provide the quiet terminal lane; credits and series microcopy sit in deliberately dark areas. Only the transformed theme background is packaged — never the original source file.

### TALOS-II // SURVEY TERMINAL — right-hand survey plate

- Palette: graphite `#171912`, olive `#25291F`, warm ivory `#F1EAD7`, signal yellow `#F2D64A`, teal `#3FB8A5`, rust `#E8643B`.
- 1920×1080: menu at `(96,360)`, `840×536`, item height 60, gap 8, padding 20, menu text 32px, info 22px, hotkey 18px. Progress bar `(96,914)`, `840×26`.
- 1280×720: menu at `(64,240)`, `560×355`, item height 40, gap 5, padding 14, menu 24px, info 16px, hotkey 14px. Progress bar `(64,610)`, `560×20`.
- Open art is a vector survey instrument: teal scan-lined planet disc, layered mountain ridges, yellow four-point compass star, rust-orange ringed planet, orbit traces, ticks, fine grids and hazard rails. Barlow Condensed supplies the large mission title; IBM Plex Mono supplies the telemetry labels.
- Archive art uses the official transparent Perlica operator PNG, resized with Lanczos3 and composited over the teal survey apparatus at the authored right-hand anchor. Its alpha channel is preserved rather than keyed/flattened; the background behind it is part of the theme composition.

Both systems use a themed layered terminal box with bitmap font, normal/selected item pixmaps, outer menu frame, scrollbar thumb, and authored slices for hover/selection. Decorative marks: cyan and orange for Rhodes; yellow/rust/teal hazard segmentation for Talos.

## Font pipeline

`ThemeLayout` carries full GRUB face names and pixel sizes: `itemFont`, `infoFont`, `hotkeyFont`, plus `*Px`. `pf2Requests()` collects unique `(weight,size)` pairs across the selected layouts. `grub-mkfont` output names are the same names emitted in `theme.txt`; the PF2 file names (`<style>-menu-<px>.pf2`, `-info-`, `-hotkey-`) are internal deterministic names. Each theme has three faces; single-style packages (two resolutions) register six. Font size includes the three roles because a single size was either too large for the 688px Rhodes lane or too small for menu items under Ventoy's real hotkey string.

Build-time only: generated cache entries live in `.cache/pf2`. The release contains compiled bitmaps and OFL texts; no fontconfig, Python package or system CJK font is needed at boot. Linux and Windows/WSL paths are implemented in `src/fonts/pf2.ts`; tests do not call `grub-mkfont` directly, `npm run build:*` does.

## GRUB theme text contract

- Global scalar properties are double-quoted: `desktop-image`, `desktop-color`, `title-text`, `terminal-box`, `terminal-font`, terminal geometry. An unquoted numeric global produced a real Ventoy parse failure during bring-up; this is regression-tested.
- `+ boot_menu` positions and dimensions are in pixels; `menu_*.png`, `item_*.png`, `select_*.png`, `slider_*.png` are relative to the theme directory. `scrollbar=true`, width 10, `scrollbar_slice="center"`. The title bar text is intentionally a single space; the art already carries the masthead.
- `+ progress_bar` id `__timeout__` uses `@TIMEOUT_NOTIFICATION_SHORT@`, `infoFont`, palette text color and solid `fg_color/bg_color/border_color`. Styled-box names containing `*` are deliberately absent: with no matching pixmaps Ventoy 1.1.19 showed countdown text but no bar. Omitting both style names paints the solid geometry; this was confirmed in live runtime.
- Six top-level `+ label` objects bind each runtime variable with authored x/y/color. Hotkey uses the narrow face. Other indications use `infoFont`; empty variables simply paint nothing.
- No GRUB commands, modules, `loadfont` calls or risky hooks are embedded in theme text. Ventoy handles font registration from its JSON preset.

### Runtime variable binding (observed in Ventoy 1.1.19)

| Variable | Ventoy display when active | Authoring note |
| --- | --- | --- |
| `VTOY_HOTKEY_TIP` | `L:Language F1:Help F2:Browse F3:TreeView F4:Localboot F5:Tools F6:ExMenu` | Always active; longest and most likely to overflow. Width is checked at all four themes/resolutions. |
| `VTOY_MEM_DISK` | `[Memdisk]` | `d` toggles. |
| `VTOY_ISO_RAW` | `Compatible Mode` | `i` toggles; display wording follows runtime even though variable retains older name. |
| `VTOY_GRUB2_MODE` | `GRUB2 Mode` | `r` toggles. |
| `VTOY_WIMBOOT_MODE` | `WIMBOOT Mode` | `w`; UI indicator was verified, not a Windows guest boot. |
| `VTOY_ISO_UEFI_DRV` | `UEFI FS` | `u`; UI indicator was verified, not an EFI-driver boot scenario. |

`ventoy_left`, `ventoy_top`, `ventoy_color` draw the Ventoy build/version at top right. Ventoy 1.1.19 rejected fractional `ventoy_top: "2.7%"` with `error: unrecognized number`; presets intentionally use integer `2%`, with `77%` left. Rho/Talos colors differ subtly but both keep sufficient contrast above the title area. This is tested as an integer-percent preset invariant.

## Preset policy

Ventoy's documented `theme.file` is either one path or an array. `default_file: 1` chooses the first entry; `default_file: 0` uses random selection among candidates. `resolution_fit: 1` filters candidates by the full path containing the actual display size token such as `AAAxBBB`. Our generated IDs include lowercase `x`, exactly `1920x1080` or `1280x720`.

- Dual showcase archives contain only one 1920×1080 theme per style (no 720 duplicates in the same file array). Default is Rhodes. Talos is chosen through Theme Select. `resolution_fit` is intentionally absent.
- Single-style archives contain two resolutions of the same style and use `default_file: 0` + `resolution_fit: 1` + a two-entry `gfxmode`. At a supported matching display, only the native geometry for that output should remain. Tests assert exact paths, ordering-independent set, fonts and absence of `control`.
- The installer writes only `.theme`; all other JSONC properties are retained. The release ZIP's manifest and preset are both verified against its actual file entries.

## Installer design and failure modes

1. **Archive trust boundary.** Read ZIP central directory only; reject absolute/`..`/backslash traversal paths and unexpected encryption. Parse manifest, validate schema/version/edition/kind, enforce safe theme IDs, compare declared payload count and each byte length/SHA-256. Extra unlisted files are rejected. This is integrity and tamper evidence, not a signature/authenticity system: only download public releases from the project's release page.
2. **Target validation.** On Windows root drive letters read the volume name through PowerShell CIM; `VTOYEFI` is rejected even if directories are manually spoofed. System roots are rejected. A mounted `Ventoy` volume label is accepted even when it has no top-level `ventoy/` directory yet (freshly installed Ventoy is often empty). Otherwise a real non-symlink `ventoy/` directory is required. UNC/WSL mounts without detectable label work when a real `ventoy/` marker directory exists. Existing config/theme paths are checked for symlink escapes where lstat is supported.
3. **Dry run.** Full validation and planning occur without writes/backups; output marks `[dry-run]`.
4. **Atomic backup-first write.** Each install gets timestamp-plus-random backup id under the backup root. Backs up pre-existing `ventoy.json` and any theme directories that will be replaced, records SHA-256 state and post-install config hash. Writes new theme directories through staging/rename so partial payload failures do not leave truncated replacements; on failure attempts rollback. Then edits only the `theme` property via JSONC `modify` with formatting options to minimize diffs and preserve comments/unrelated keys. Unchanged proposed theme leaves config bytes untouched.
5. **Restore.** Validates backup manifest and content hashes before applying. If current config hash differs from the install-time hash, stops unless `--force`; dry-run available. Restores previous config/themes, removes themes first introduced by that install if they are still owned by it, reports actions. Multi-generation backups are independent and tested round-trip.
6. **Standalone runtime.** The bundled tool is a single ESM file using only Node built-ins (fflate/jsonc-parser compiled inside). No `npm install` on the USB or project checkout is required to run it from an extracted release.

## Packaging and verification layers

- `manifest.json`: schema, version, edition, kind, target entry names for every payload with length/SHA-256, tooling metadata. Manifests are generated, never manually edited.
- Deterministic ZIP: sorted names, fixed timestamp `2026-12-20T12:00:00Z`, normalized mode; same inputs → same entries. The archive includes licence texts, README.txt, bundled installer, presets and theme folders.
- `verifyReleaseZip`: reloads through the archive trust boundary, then independently verifies required package docs, theme counts/files, pixel dimensions/PNG decodability, PF2 minimum size/name registrations against presets, theme.txt contract and hashes. `verifyOutputDir` compares the complete set with `SHA256SUMS.txt` before per-ZIP verification.
- Tests: `theme-contract` (pure geometry/emitter), `packaging` (preset/zip/installer using small synthetic packages), `public-boundary` (provenance patterns), `release-artifacts` (real generated ZIPs when present).
- Public audit: uses `git ls-files --cached --others --exclude-standard -z`, so it sees intended tracked and untracked-unignored files but never ignored private content. Raster allowlist is exactly the four documented Open Edition runtime screenshots. Known private source hashes and source basenames are always rejected. Required ignore rules are themselves asserted. A green local audit is not a substitute for never staging official art in the first place; `.gitignore` is the primary isolation boundary.

## Extending

- **New resolution:** add `LayoutSpec` geometry/font sizes to both themes, extend `RESOLUTIONS` and affected expected counts/tests, add a native rendering pass and rerender all raster assets at that canvas. Do not just copy a thumbnail. Validate real GRUB with actual font metrics because line widths depend on runtime strings.
- **New theme:** add typed `ThemeSpec`, pure renderer(s), preset wiring, visual/runtime evidence, and licence classification. An archive-only theme must never be allowed into the open build path.
- **New Ventoy baseline:** update `docs/COMPATIBILITY.md` and verification evidence from actual runtime captures; rerun numeric/variable/font tests because undocumented parser tolerances have already bitten fractional percentages and placeholder pixmaps.
