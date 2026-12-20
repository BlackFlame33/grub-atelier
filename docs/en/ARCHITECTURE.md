# Architecture

[简体中文（主稿）](../ARCHITECTURE.md) · [English README](README.md)

Pipeline: typed ThemeSpec + ThemeLayout (rhodes/endfield × 1080p/720p) → renderFrostDock or renderSignalField with edition open/archive/custom → opaque background PNG, 39 transparent slices, theme.txt and three PF2 faces → manifest/hash/deterministic ZIP → installer merges Ventoy JSONC. The layout, slices, fonts and interaction states are shared across editions; only the illustration slot changes.

| Module | Role |
| --- | --- |
| `src/themes/{rhodes,endfield,index}.ts` | Tokens, font requests, per-resolution specs |
| `src/render/geometry.ts` | Authored pixel positions for both systems at both layouts |
| `src/render/frost-dock.ts` | Cold white tiles, cyan selection, dark glass footer, original pulse/archive/custom art |
| `src/render/signal-field.ts` | Warm paper, graphite chamfered rail, yellow wedge, carbon stage, observation emblem |
| `src/render/custom-art.ts` | Read-only PNG/JPEG/WebP loader with size/pixel checks, orientation, alpha detection and original SHA-256 |
| `src/fonts/pf2.ts` | grub-mkfont invocation, cache keys and actual GRUB font names |
| `src/grub/theme.ts`, `src/ventoy/preset.ts`, `src/build/build.ts` | Runtime theme text, presets and release composition |
| `src/installer/`, `src/verify/check.ts` | Staged install/backup/restore and independent archive validation |

FROST DOCK uses deep teal as the scene, cold white as information surfaces, blue-cyan for selection and orange only for short rails. Its title tile says 终端 / BOOT MENU. SIGNAL FIELD uses warm aluminium paper, black Archivo Black display type, Noto Chinese type and graphite rails; the large yellow signal colour is reserved for the active right-pointing wedge. Background calligraphy uses Archivo Black, Rajdhani and IBM Plex Mono where appropriate. GRUB runtime faces are only Noto Sans SC Bold/Regular compiled to PF2.

| Layout | Menu box x,y,w,h | Row height / spacing | Menu / info / hotkey px | Timeout bar x,y,w,h |
| --- | --- | --- | --- | --- |
| Rhodes 1920×1080 | 1179,263,666,480 | 74 / 24 | Bold30 / Regular20 / Regular18 | 1180,760,664,34 |
| Rhodes 1280×720 | 786,175,445,320 | 49 / 16 | Bold20 / Regular14 / Regular12 | 787,507,443,23 |
| Endfield 1920×1080 | 79,347,768,484 | 86 / 12 | Bold30 / Regular20 / Regular18 | 80,844,766,28 |
| Endfield 1280×720 | 52,231,513,323 | 57 / 8 | Bold20 / Regular14 / Regular12 | 53,563,511,19 |

Exact colours, terminal frames and label slots live in source (`geometry.ts` and theme specs). Both themes use `item_padding = 0`, transparent `menu_*.png` sizing, graphite/glass `item_*.png`, state-coded `select_*.png` and a 10 px scrollbar with three slider slices. All numeric GRUB globals are quoted. The timeout bar uses solid `fg_color`, `bg_color`, `border_color` and `text_color`, without image-style tokens. Rhodes has a deep track with warm text; Endfield deliberately uses a light track so ink remains readable as bright yellow fills behind it.

`grub-mkfont -n "Noto Sans SC <Weight> <px>"` produces a PF2 whose stored NAME repeats the style, for example `Noto Sans SC Bold 30 Bold 30`. Themes reference the actual name. Cache files are keyed by weight, pixel size and `-full`. Linux calls grub-mkfont directly; Windows uses WSL root.

Custom input is loaded as original bytes plus SHA-256. Limit: 32 MiB, 40 million pixels. Transparency means an alpha channel whose minimum is below 255. Transparent art retains alpha and occupies about 94% of its stage; opaque art is reshaped to target aspect with Sharp attention cover: left slot with fade on Rhodes, 1020×1080 carbon stage on Endfield. Output backgrounds are opaque RGB PNG. `ARTWORK.txt` and manifest.artwork record source metadata and the exclusion from MIT.

Ventoy presets: single Open packages contain both resolutions of one system (`default_file: 0`, `resolution_fit: 1`, `gfxmode: "1920x1080,1280x720"`), dual contains both systems at 1080p (`default_file: 1`, first Rhodes). `ventoy_top` is integer `"2%"`. Installer rejects `VTOYEFI`, validates embedded hashes, stages writes, backs up and restores with config-drift checks; it is not a sandbox or signature verifier. See the [Chinese primary](../ARCHITECTURE.md) for the ownership and install lifecycle.
