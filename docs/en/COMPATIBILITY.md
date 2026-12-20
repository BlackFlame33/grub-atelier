# Compatibility

Chinese primary: [兼容性](../COMPATIBILITY.md). This English reference lists what the public repository can verify for the Open Edition. A `PASS` applies only to the conditions in the table; it does not extend to other displays, Ventoy releases or firmware.

## Reference environment

| Item | Setting |
| --- | --- |
| Ventoy | Official v1.1.19, release assets dated 2026-12-04 |
| Installation | Official Linux tarball, `Ventoy2Disk.sh -i -g` onto a throwaway 8 GiB raw virtual disk exposed to QEMU as USB storage |
| Data partition | exFAT, mounted under WSL to install the theme |
| VM | QEMU 8.2.2, KVM, `-machine q35 -cpu host -smp 4 -m 4096 -vga std`; no qxl |
| Firmware | UEFI with OVMF (4 MiB code and vars copy) |
| GRUB | 2.12; the build uses Ubuntu `grub-mkfont 2.12-1ubuntu7.3`, and menus use the GRUB bundled with Ventoy |
| Build host | Windows + WSL2 Ubuntu 24.04; Node.js 24.15.0, npm 11.12.1 |
| Display mode | 1920×1080 by default. The native 720 test temporarily set only the test disk's `ventoy.json` `theme.gfxmode` to `1280x720`; the release ZIP was unchanged |

Legacy BIOS is outside this public matrix. The official LiveCD was also booted once: it enters the graphical Ventoy2Disk environment. That is an installer, not the installed USB menu; menu captures start the written raw disk directly.

Upstream archives used for this baseline are below. They are Ventoy release files, not project output.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `ventoy-1.1.19-linux.tar.gz` | 20,287,824 | `7eaa775fc5ecaef75ee81b5f0e98c976560db8e1d4032190ea8d70144da1e4a9` |
| `ventoy-1.1.19-livecd.iso` | 195,952,640 | `3ef9d79c62c266f1eaadcd992b7c60fd77f2ec317e47a1fe1ad5359eb8685cc3` |
| `ventoy-1.1.19-windows.zip` | 16,644,654 | `08c5b2ffabcb81da89eb24fc3607842cb58ada3ee67579f16682208aef685b00` |

The Windows hash is listed in upstream `sha256.txt`. The Windows GUI installer was not part of this validation path.

## Public runtime matrix

This covers UEFI results for the Open Edition only. A single-style package has 1920×1080 and 1280×720; a dual package has only the two 1920×1080 themes. “Not tested separately” does not mean failure.

| Package / theme | UEFI 1920×1080 | UEFI native 1280×720 |
| --- | --- | --- |
| dual / Rhodes Open | PASS, default first theme; [screenshot](../screenshots/open-rhodes-1920x1080.png) | Not in this package |
| dual / Talos Open | PASS, selected through F5 Theme Select; [screenshot](../screenshots/open-talos-1920x1080.png) | Not in this package |
| single Rhodes | Not rerun separately; finished ZIP passed static verification | PASS, forced720, all six labels visible; [screenshot](../screenshots/open-rhodes-1280x720.png) |
| single Talos | Not rerun separately; finished ZIP passed static verification | PASS, forced720, all six labels visible; [screenshot](../screenshots/open-talos-1280x720.png) |

`forced720` means the test disk was set to 1280×720 and the output really was 1280×720 using the package's native 720 files. It does not show that a 720p monitor would negotiate that mode through EDID.

All three public ZIPs pass `npm run verify`. The single-style 1080 files have no separate public runtime capture or rerun record, only static verification; the public 1080 screenshots come from the dual package. Commands and results are in [Verification](../VERIFICATION.md).

## What the public screenshots show

The four images are the finished 1920×1080 and 1280×720 captures listed above. All four show `1.1.19 UEFI www.ventoy.net` at top right.

- Rhodes uses a cyan selected row; Talos uses yellow. Other rows use the dark menu plate.
- The 1080 captures show only the hotkey hint at the bottom. Both 720 captures show all six variables: `L:Language F1:Help F2:Browse F3:TreeView F4:Localboot F5:Tools F6:ExMenu`, `[Memdisk]`, `Compatible Mode`, `GRUB2 Mode`, `WIMBOOT Mode` and `UEFI FS`.
- Mixed Chinese, Latin, digits and underscores render in the menu. A synthetic long name is hard-clipped at the menu boundary, with no ellipsis and no wrapping. The names are test fixtures; the repository does not ship those ISOs.

These are static captures. They do not prove scrolling, shortcut overlays, countdown behaviour, submenus, mode switching or starting an operating system from the menu; those are covered under the limits below.

## Confirmed compatibility problems

| Symptom | Cause and handling |
| --- | --- |
| Ventoy 1.1.19 reports `property value invalid; enclose literal values in quotes ("); missing separator after property name` for a global scalar | GRUB's theme parser requires quoted global numeric literals; `+ boot_menu` geometry may stay bare. The emitter quotes all global scalars and contract tests cover it. |
| Even a minimal theme reports `error: unrecognized number.` | The cause is Ventoy preset `ventoy_top: "2.7%"`, not `theme.txt`. Presets use integer `2%`; tests require an integer percentage. |
| The countdown has text but no progress bar | A `bar_style` or `highlight_style` naming a missing pixmap does not draw a bar. The template omits both assignments so GRUB uses the solid colour fields; `verify` rejects those assignments. |
| The hotkey hint overflows the narrow 1080 Rhodes lane and both 720 layouts | The runtime hint is longer than static decoration, so the shared info face was too wide. Add a separate `hotkeyFont` and third PF2: 18 px at 1080, and 12 px for Rhodes / 14 px for Talos at 720. |
| Overlong ISO names are cut at the menu edge | Ventoy hard-clips at the item pixmap boundary without adding an ellipsis and without wrapping. This is how it handles menu text; missing glyphs are not the cause. |

The full `theme.txt` contract is in [Architecture](../ARCHITECTURE.md). Shipped presets contain no `control`; a user must enable automatic countdown. The theme defines only the `__timeout__` progress bar style.

## Untested and limits

- Only native 1920×1080 and 1280×720, both 16:9, were verified. 4:3, 1366×768, other 16:9 sizes, 2K/4K, letterboxing and arbitrary global gfxmode scaling were not tested.
- Automatic selection on a real 720p display was not tested. QEMU chose the default 1080p; the public 720 result came from explicitly setting `theme.gfxmode`. If a machine boots at an unexpected mode, set `"gfxmode": "1280x720"` in the theme config or use Ventoy's resolution controls.
- Ventoy 1.1.19 is the only version verified. Other 1.1.x releases may work but are not confirmed here.
- There were no tests with a physical USB drive, filesystem cache policies, other motherboard firmware, Secure Boot DB/KEK/MOK enrolment, docks/hubs or discrete-GPU output paths. The public baseline is a QEMU virtual USB device, exFAT and OVMF.
- Keys `d`, `w`, `r`, `i` and `u` only confirm the six variable displays. WIMBOOT, memdisk and GRUB2-mode boot, EFI drivers for ISOs and OS installation were not verified, and the public record does not show any OS booting from this menu.
- The public screenshots do not cover scrolling to the end, the F1 help layer, plugin configuration self-check, a complete countdown text/solid-bar run or the secondary boot menu. Legacy BIOS is outside the public scope.
- Long names are hard-clipped by Ventoy without wrapping or an ellipsis. The theme owns its titles and small text; Ventoy supplies the ISO names.
- CI workflow files are present. Whether they run, and their results, are determined by the hosting platform's Actions page; this document does not treat workflow files as evidence of a run. Release signing and provenance attestation are not configured.

## Public checks

```text
npm ci
npm run build:public
npm run verify
npm run check
npm run audit:public
```

`npm run verify` checks the three public ZIPs and `SHA256SUMS.txt`; `npm run check` runs Biome, TypeScript strict checking and Vitest; `npm run audit:public` checks the public-file inventory and its allowlist. `scripts/vm-smoke.sh` is a root-only, manual Linux VM helper. It is supplementary, is not the source of the matrix above, and does not replace automatic acceptance.
