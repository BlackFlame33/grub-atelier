# Verification report

Run date: **2026-12-21** (Asia/Shanghai; late local work session). Target: Ventoy v1.1.19. This document records local executions and observable results, not aspirational CI badges. The repository is local/unpushed; no remote workflow has run.

## Reproduce the gates

```bash
npm ci
npm run build:all
npm run check
npm run verify
npm run verify:private   # owner machine with private archive inputs/outputs
npm run audit:public
```

`npm run check` is `biome check . && tsc --noEmit && vitest run`. It writes no release artifacts. `npm run build:all` runs `esbuild` for the installer and then compiles both editions. The semantic verifier reads the finished archives from disk; it is not trusting just the in-memory renderer output.

## Local gate results

| Gate | Result |
| --- | --- |
| Biome 2.6.11 (lint + format + import sorting) | **PASS** — `Checked 34 files … No fixes applied.` |
| TypeScript 5.9.3 strict `--noEmit` | **PASS** — zero diagnostics (`verbatimModuleSyntax`, `noUncheckedIndexedAccess`, strict ESM). |
| Vitest 3.2.7 | **PASS** — 4 files / **45 tests**, 0 failed (theme-contract 18, packaging 14, public-boundary 11, release-artifacts 2). |
| `npm run verify` | **PASS** — all three public ZIPs. |
| `npm run verify:private` | **PASS** — all three archive ZIPs. |
| `npm run audit:public` | **PASS** — tracked + untracked-unignored candidates only; 0 leaked official/private rasters or issues. Final run: **68** publishable files scanned, including exactly **4** allowlisted Open Edition screenshots; zero issues. The candidate count grows with docs. |
| Ventoy plugin self-check | **PASS** — real runtime listed active theme files + all six PF2 registrations `[ OK ]`. |
| Runtime matrix | **PASS within stated scope** — see [COMPATIBILITY.md](COMPATIBILITY.md). No physical-hardware matrix claimed. |

## What each automated layer proves

### Theme contract tests (18)

- Both palettes expose distinct, valid authored tokens and every layout stays inside its native canvas.
- Menu, terminal, progress bar, and six info slots are in safe areas with readable spacing; side-by-side indicators do not collide. Hotkey width hierarchy is deliberate at 1080 and 720.
- `theme.txt` globals are quoted; `+ boot_menu` selects authored menu/item/select/slider slices and scrollbar; timeout bar has id, text, geometry, colors and no invalid styled-box attribute; six placeholders each occur exactly once; only the hotkey label uses the narrow font.
- Output is deterministic for identical inputs.

### Packaging and installer tests (14)

- Dual preset: exactly two 1080 paths, Rhodes-first/default_file1, gfxmode1920×1080, no resolution_fit, six registered PF2; fractional or invalid placement rejected. Single preset: 1080+720 same style, default_file0, resolution_fit1, six fonts, no duplicates; shipped presets contain no control/timeout key.
- ZIP deterministic ordering/timestamps; read/write round trip.
- JSONC merge creates theme on null document; preserves BOM/CRLF/comments/unrelated control, menu_alias and persistence properties; bad root types/JSON rejected; unchanged config remains byte-stable.
- Fixture archives: manifest length/SHA checked; tampered sizes/hashes, missing payloads and unlisted extra files rejected.
- Installer rejects ordinary non-Ventoy directories, nonexistent targets and `VTOYEFI` (case variants). Dry-run writes nothing.
- Real temporary-directory install on a valid Ventoy layout: adds payload, updates only theme, preserves unrelated config/comments; second install reports config unchanged and creates a replacement backup.
- Restore second generation restores previous installed content/config; first-generation restore removes a theme introduced by that install and removes originally absent config.
- Restore refuses to clobber newer config edits unless `--force`. Tests use the same Node runtime/filesystem as production; temporary directories are removed afterward.

### Public boundary tests (11)

Synthetic allowed source/docs/OFL/Open screenshots pass. Private directories, ZIPs, official names, unapproved rasters, path traversal, token-like strings and workstation paths fail. Recomputed known official-art hashes are blocked. A live `git ls-files --cached --others --exclude-standard -z` scan verifies actual candidate set contains no ignored private/generated paths.

### Release-artifact tests (2)

Only when generated release folders exist, both editions are loaded from actual `SHA256SUMS.txt` files. They assert exact edition/kind composition and six final archive reports; each 97 entries, each theme 44 files, all payloads pass manifest, theme contract, image decoding and font/preset reference checks. Public reports must contain only open theme IDs; private reports are archive edition and never copied to public output.

## Final archive digests

These are the final rebuilt artifacts, not intermediate bring-up builds. All three public and all three private archives passed verification at these hashes. `SHA256SUMS.txt` in each output folder is authoritative and is what release attachment should include.

### Open Edition — `dist/public/`

| Archive | Bytes | SHA-256 |
| --- | ---: | --- |
| `rhodes-prts-open-ventoy-v1.0.0.zip` | 8,496,106 | `09b925c20f6ae0e489e18bb47f80f11bfd9805dbf1a55946e4e6a25cf9f4de89` |
| `talos-survey-open-ventoy-v1.0.0.zip` | 8,568,024 | `df86c409dc6c783205a7d260174417f9e325f7e8886662c8e26a7d91a3a00590` |
| `dual-1920x1080-open-ventoy-v1.0.0.zip` | 10,259,413 | `1f7b2f89e3a87ec6ddcd79417c519f7fbe84221d367041f87abcd894c1aa45b0` |

### Archive Edition — `private/dist/` only

| Archive | Bytes | SHA-256 |
| --- | ---: | --- |
| `rhodes-prts-ventoy-v1.0.0.zip` | 10,702,844 | `6c86907ba75ef0b9fac6daa85ccc0a57f98d0f0ff4ba99a02c5f989084fd4060` |
| `talos-survey-ventoy-v1.0.0.zip` | 9,634,814 | `a0c9fb16179f44042afe810db74349ceb88284e781ed3af383d8404ab797e7b5` |
| `dual-1920x1080-ventoy-v1.0.0.zip` | 12,518,021 | `e893ddbafbd86443571f2859c57b9f375b5060217e2850adc35f1956346f1a60` |

## Anatomy checked in every ZIP

```text
ZIP (97 entries, fixed timestamp/order)
├── theme payloads: 2 × 44 = 88
│   └── per theme: theme.txt 1 + background.png 1 + fonts 3 + assets 39
│       assets = menu 9 + item 9 + select 9 + terminal_box 9 + slider 3
├── presets/<preset>.ventoy.json        1
├── LICENSE                             1
├── README.txt                          1
├── manifest.json                       1
├── tools/grub-atelier-install.mjs      1
└── licenses/OFL-*.txt                  4
```

Verification checks SHA-256 for every payload, background decodes to the exact native dimensions, every slice/thumb decodes as PNG, every theme registers three PF2 objects >1024 bytes, preset theme paths and every path in `fonts[]` resolve to real archive entries of the same theme, and no star-styled invalid bar names are present. Archive Zips also include transformed official-art backgrounds; that fact is recorded by manifest edition. Open ZIPs never contain archive theme IDs.

## Runtime evidence (local owner machine)

All captures below are QMP screenshots of the actual framebuffer emulated for QEMU, not design mockups. Public originals: `docs/screenshots/open-{rhodes,talos}-{1920x1080,1280x720}.png` (four files). Archive originals are excluded from Git under `private/screenshots/archive/`.

| Evidence | Observed |
| --- | --- |
| `open-rhodes-1920x1080.png`, `open-talos-1920x1080.png` | Final Open Edition in UEFI/Ventoy default boot menu; F5 Theme Select live switch; original art only. |
| `open-rhodes-1280x720.png`, `open-talos-1280x720.png` | Final Open single packages at actual1280×720 framebuffer with test-only gfxmode; all six runtime indicators fit. |
| `rhodes-1080-default.png`, `talos-1080-default.png` | Archive dual, UEFI, native1080, titles/menu/selection/version/hotkey visible. |
| `rhodes-1080-runtime-flags.png`, `talos-1080-runtime-flags.png` | All six Ventoy variables nonempty at once, no overlap; 1080 archive appearance unchanged by later720-only/progress-solid code changes. |
| `rhodes-1080-countdown.png` | Final countdown bar fill + `39s` text with opt-in Ventoy timeout. |
| `talos-1080-scrolled-to-end.png` | Bottom rows and scrollbar thumb at bottom; final item highlighted. |
| `talos-1080-help-overlay.png` | F1 opens Ventoy-owned readable help overlay. |
| `rhodes-1280x720-runtime-flags.png`, `talos-1280x720-runtime-flags.png` | Final archive native720, all six labels fit; final Rhodes hotkey face12px. |
| `rhodes-single-auto-1080.png` | Archive single package chooses1920 output automatically and loads Rhodes native1080. |
| `legacy-bios-rhodes-1080-countdown.png`, `legacy-bios-talos-1080.png` | SeaBIOS legacy path, both themes, version label says BIOS. |
| `ventoy-plugin-check-six-fonts-ok.png` | Ventoy's own theme check, both theme files and six font rows `[ OK ]`. |
| `rhodes-1080-with-ubuntu-iso.png`, `rhodes-1080-ubuntu-selected.png`, `rhodes-1080-ventoy-secondary-menu.png` | Real Ubuntu Server ISO visible/selected in theme; countdown disappears on key; themed secondary normal boot menu. |
| `ubuntu-own-grub.png`, `ubuntu-kernel-boot-log.png`, `ubuntu-systemd-userspace.png`, `ubuntu-installer-tui.png` | Upstream bootloader, kernel messages, userspace, and interactive installer language screen after handoff. |

## Measured environment and exploratory notes

- Official Ventoy v1.1.19 Linux tar + LiveCD verified against release SHA-256s listed in [COMPATIBILITY.md](COMPATIBILITY.md). LiveCD is an installer environment; direct boot of the installed virtual-disk Ventoy was used for theme captures.
- Virtual USB: one throwaway 8GiB exFAT raw image, installed with Ventoy; test fixtures were tiny ISO9660 images plus official LiveCD and a copy of the operator-supplied Ubuntu Server ISO. The virtual test disk, historical backup generations and private screenshots are not release artifacts.
- QEMU UEFI OVMF and SeaBIOS both support the1920×1080 mode under `-vga std`. Real display negotiation beyond these runs is not claimed.
- Build time: cold PF2 cache requires `grub-mkfont` compilation and takes longer; cached rebuilds complete in seconds. Timings are informational, not performance requirements.
- WSL stderr is noisy under Windows PowerShell; exit codes from npm/Node/verifier were explicitly captured. All final checks above exited0. Real menu behavior was inspected by screenshots and runtime plugin diagnostics, not inferred from exit status.

## Unverified / deferred

Physical USB hardware and every firmware/Secure Boot variant; other resolutions or aspect ratios; other Ventoy releases; actual Windows/WinPE or ISO-EFI-driver boot; full OS install; remote GitHub Actions execution or signed publishing. See the detailed limits section of [COMPATIBILITY.md](COMPATIBILITY.md).
