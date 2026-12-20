# Compatibility and validation matrix

This page separates what was executed in the official Ventoy runtime from what was only statically verified or inferred. The short version: **Ventoy 1.1.19 on both UEFI and Legacy BIOS boot paths rendered both themes correctly at 1920×1080; all four final themes rendered at native 1280×720 in UEFI when the runtime graphics mode was constrained to it.** No physical USB or physical display matrix was tested.

## Reference runtime

| Component | Version / setting used |
| --- | --- |
| Ventoy | Official release **v1.1.19** (2026-12-04 release assets) |
| Installation | Official Linux tar's `Ventoy2Disk.sh -i -g` into a throwaway 8 GiB raw virtual disk, opened as QEMU USB storage. The LiveCD ISO was also booted once: it enters the graphical Ventoy2Disk environment; it is an installer environment, not the installed USB boot menu. |
| USB filesystem | exFAT data partition mounted under WSL; official Windows installer bundle also worked against the same disk through the `\\wsl.localhost\...` UNC target. |
| Hypervisor | QEMU 8.2.2, KVM, `-machine q35 -cpu host -smp 4 -m 4096 -vga std`, qxl not used. |
| Firmware | UEFI: OVMF 4 MiB code + private vars copy. Legacy: SeaBIOS supplied by the same QEMU. |
| Guest GRUB | GRUB 2.12 (Ubuntu package `grub-mkfont 2.12-1ubuntu7.3` for build; Ventoy-bundled GRUB runtime for menus). |
| Build host | Windows + WSL2 Ubuntu 24.04; Node.js 24.15.0, npm 11.12.1. |
| Display mode | 1920×1080 for the default runtime captures. For native720 tests, only the test disk's `ventoy.json.theme.gfxmode` was temporarily set to `1280x720`; the ZIP was not modified. |

Official v1.1.19 files used during validation (SHA-256):

| Asset | Bytes | SHA-256 |
| --- | ---: | --- |
| `ventoy-1.1.19-linux.tar.gz` | 20,287,824 | `7eaa775fc5ecaef75ee81b5f0e98c976560db8e1d4032190ea8d70144da1e4a9` |
| `ventoy-1.1.19-livecd.iso` | 195,952,640 | `3ef9d79c62c266f1eaadcd992b7c60fd77f2ec317e47a1fe1ad5359eb8685cc3` |
| `ventoy-1.1.19-windows.zip` | 16,644,654 | `08c5b2ffabcb81da89eb24fc3607842cb58ada3ee67579f16682208aef685b00` (listed in upstream `sha256.txt`; Windows GUI installer was not the validation route) |

Sources: Ventoy GitHub Release v1.1.19, official theme/plugin documentation and GNU GRUB theme-file manual. Large assets were fetched through reachable mirrors due slow direct GitHub downloads; final SHA-256 was checked against official release checksums. Node dependencies were installed from npmmirror; OFL font sources from Google Fonts/Noto CJK via jsDelivr mirror. No upstream binary was modified.

## Final runtime matrix

`Archive` means official-art local edition. `Open` is the publishable original-art edition. `forced720` means the displayed output really was 1280×720 and the native 720 theme files were loaded by Ventoy; it does not mean a physical 720p monitor negotiated that mode automatically.

| Edition / package | Theme | UEFI 1920×1080 | UEFI native 1280×720 | Legacy BIOS 1920×1080 |
| --- | --- | --- | --- | --- |
| Archive dual | Rhodes // PRTS | **PASS** default first theme | Not in this package (use single-style ZIP) | **PASS** |
| Archive dual | Talos-II // Survey | **PASS** via F5 Theme Select | Not in this package | **PASS** via F5 Theme Select |
| Archive single Rhodes | Rhodes // PRTS | **PASS** automatic matching variant at default runtime mode | **PASS** forced720 + all six variable labels | Not separately rerun; dual 1080p renderer identical |
| Archive single Talos | Talos-II // Survey | Packaged/static checked; single auto-1080 path exercised on Rhodes; dual Talos runtime passed | **PASS** forced720 + all six variable labels | Not separately rerun |
| Open dual | Rhodes Open | **PASS**, public screenshot | Not in this package | Not separately tested |
| Open dual | Talos Open | **PASS**, public screenshot | Not in this package | Not separately tested |
| Open single Rhodes | Rhodes Open | Not separately rerun (same preset builder as Archive single); release-level static verify passed | **PASS** forced720 + all six labels | Not tested |
| Open single Talos | Talos Open | Not separately rerun; release-level static verify passed | **PASS** forced720 + all six labels | Not tested |

All six final archives passed the independent semantic verifier. Public screenshots in the README were captured from final Open builds. Archive evidence is kept in the ignored private directory. The first 1080 Archive default/all-variable captures were taken from the same 1080 visual output immediately before the final countdown-bar solid rendering change and a 720-only hotkey size adjustment; those changes do not alter 1080 non-timeout output. Final 720 Archive captures and all final Open captures came from the final rebuilt archives. Final public SHA-256 values are listed in both READMEs and each `SHA256SUMS.txt`.

## Dynamic UI checks performed in the real boot menu

| Behavior | Observation / result |
| --- | --- |
| Registry loading | Ventoy's built-in **Check theme plugin configuration** listed both active theme files, `gfxmode 1920x1080`, `display_mode GUI`, `ventoy_left 77%`, `ventoy_top 2%`, color, and six PF2 files each ending `[ OK ]`. |
| Normal / selected items | Normal rows use dark themed `item_*.png` plates with cyan or ivory text; selected row uses themed `select_*.png` accent (cyan Rhodes, signal yellow Talos) with dark contrasting text. |
| Fonts | Without registered PF2 Ventoy uses its own fallback and a cramped terminal message. With presets applied, menu/terminal/title indicators render in the authored faces. CJK, Latin, underscores, digits and mixed names rendered; punctuation preserved. |
| Long names | A synthetic very long mixed Chinese/Latin ISO filename was truncated at the menu pixmap boundary, never painted over the artwork or outside the menu column. Ventoy/GRUB does not add an ellipsis; it is a hard clip. The full suffix was readable on the wider Talos 1080 layout. Not a theme defect, documented limitation. |
| More items than rows | 15+ fixture ISOs plus the Ubuntu entry. Down-arrow navigation reached the bottom; scrollbar thumb reached the bottom and the final item (`Z_Bootable_Ventoy_LiveCD_1.1.19_x86_64.iso`) was fully visible and highlighted. Pressing Up on first row did not wrap in this environment. |
| F5 → Theme Select | Ventoy lists the two active theme paths in its own submenu using the themed menu frame; selection changes theme live. Residual unregistered theme folders from earlier test installs are ignored by Ventoy; only preset paths are shown. |
| F1 | Ventoy-owned help overlay appears above the theme. It uses Ventoy's own dark box and monospace drawing rather than our palette; fully readable. This layer is intentionally not restyled. |
| Theme Select paths | Ventoy displays raw theme.txt paths rather than friendly theme titles. That is Ventoy's built-in interface; our theme names are visible in the artwork masthead. |
| Secondary boot menu | After selecting an ISO, a themed submenu appears: Boot in normal mode / Boot in grub2 mode / File checksum / Return to previous menu. It used the active Rhodes palette and fonts. This is additional coverage beyond the main boot_menu. |
| Countdown text | With test-only `control: [{VTOY_MENU_TIMEOUT: "45"}]` the countdown shows e.g. `39s`/`40s` in warm text below the boot menu. Shipped preset doesn't include control; user opts in. |
| Countdown bar | After removing invalid unstyled pixmap names, actual runtime screenshot shows a solid cyan fill growing in a slate track with cool border under Rhodes at x1136, y856, width688, height28. Any key hides bar/countdown and stops auto-selection. |
| Version labels | Top-right: `1.1.19 UEFI www.ventoy.net` on OVMF and `1.1.19 BIOS www.ventoy.net` on SeaBIOS. Color/placement do not collide with masthead. |
| Six variables | Default: hotkey hint non-empty only. Toggling `d`, then `w`, `r`, `i`, `u` together produced all six indicators on Rhodes1080, Talos1080, both archive720 and both open720: `L:Language … F6:ExMenu`, `[Memdisk]`, `Compatible Mode`, `GRUB2 Mode`, `WIMBOOT Mode`, `UEFI FS`. No overlap/clipping in any final capture. |
| Narrow hotkey correction | At 1080 the original shared info font made the hotkey hint overflow Rhodes's narrow column; a dedicated Regular18 face fits. At 720 Regular12 (Rhodes) and Regular14 (Talos) fit. All final runtime captures reflect these fixes. |

## Real Ventoy → Ubuntu user-space smoke

The operator supplied `ubuntu-24.04.1-live-server-amd64.iso` on the host. It was used read-only:

- Source size **2,773,874,688 bytes**; SHA-256 **`e240e4b801f7bb68c20d1356b60968ad0c33a41d00d828e74ceb3364a0317be9`**; source modification time unchanged after test.
- A copy named `Ubuntu_24.04.1_Live_Server_amd64.iso` was written with `dd`/`conv=fsync` into the throwaway exFAT virtual USB's data area. Target size and SHA-256 matched source. No system was installed; the VM disk is disposable test state only and is not a deliverable.
- Chain observed in QMP framebuffer captures: themed Rhodes menu showing the Ubuntu entry and countdown → pressing Down×4 highlights Ubuntu and hides countdown → Enter opens themed Ventoy secondary menu → normal boot resets graphics → Ubuntu's own GNU GRUB 2.12 menu **Try or Install Ubuntu Server** → Linux kernel/initrd boot log → `Ubuntu 24.04.1 LTS ubuntu-server tty1`, systemd unit messages, cloud-init wait → **Ubuntu Server installer text UI** with welcome banner and highlighted English language row.
- Evidence: local `private/screenshots/archive/rhodes-1080-with-ubuntu-iso.png`, `rhodes-1080-ubuntu-selected.png`, `rhodes-1080-ventoy-secondary-menu.png`, `ubuntu-own-grub.png`, `ubuntu-kernel-boot-log.png`, `ubuntu-systemd-userspace.png`, `ubuntu-installer-tui.png`.

This verifies the real handoff from our installed themes through Ventoy's boot logic into a mounted Linux live installer user space. It does not claim an OS installation, persistence, Secure Boot enforcement, or every Ventoy boot mode.

## Problems found only by real runtime tests (and final handling)

| Symptom in the wild | Root cause | Resolution retained in code/tests |
| --- | --- | --- |
| `property value invalid; enclose literal values in quotes ("); missing separator after property name` at `theme.txt` global terminal geometry | Global numeric scalars require quoted values in GRUB's theme parser. Component-level assignments may be bare numbers. | All global terminal geometry quoted; emitter contract tests. |
| `error: unrecognized number.` even with a minimal theme | Not theme.txt. Ventoy preset `ventoy_top: "2.7%"` fractional percentage was rejected. | Integer `2%` top; test requires integer-percent. |
| First LiveCD boot did not show the installed USB menu | Official LiveCD boots to graphical Ventoy2Disk environment; the installed raw disk must be booted directly. | Harness distinction recorded; screenshots are from direct boot of installed virtual Ventoy disk. |
| Default font hotkey line cut at right edge, especially Rhodes narrow lane and all 720 variants | Runtime hotkey string is much longer than a static decorative label; shared info face was too wide. | Dedicated `hotkeyFont`/`hotkeyFontPx`; third PF2 per theme; actual screenshots confirm fit. |
| Countdown only text, no progress bar | `bar_style="*"`/`highlight_style="*"` names had no pixmaps. | Names omitted so GRUB solid colors render bar; verify rejects star styles; final runtime capture shows bar. |
| Ventoy reported JSON syntax error after edit | Local PowerShell deserializer mismatch produced invalid test-only config during manipulation; not produced by shipped presets/installer. | Restored valid JSON; installer JSONC path tested, including comments and unrelated keys. |
| Talos/Rhodes raw 720 hotkey clipped | Same width issue persisted at smaller sizes until measured in actual 1280×720 runtime. | Rhodes 12px, Talos14px final captures clean. |

## Known limits / not claimed

- **Native resolutions only:** 1920×1080 and1280×720, 16:9. 4:3, 1366×768, other 16:9 sizes, 2K/4K, letterboxing, and arbitrary Ventoy global gfxmode scaling were not verified. A single-style package lists only these two. The default dual ZIP is for 1920×1080.
- **Automatic 720 selection on real hardware:** archive single package auto-selected 1080p under QEMU default. Native 720 rendering was forced through Ventoy's own `gfxmode` on the test disk for both editions/styles. Real monitor EDID fallback for 720-only panels was not enumerated; if a machine boots in an unexpected mode, set `"gfxmode": "1280x720"` in the theme config or use Ventoy resolution controls. Do not assume other modes are supported.
- **Other Ventoy releases:** tested only official v1.1.19. Other 1.1.x builds might work but are not claimed without evidence.
- **Physical ecosystem:** no real USB flash drive, Windows/OS filesystem cache policy, every motherboard firmware, Secure Boot DB/KEK/MOK enrollment, dock/hub, or discrete GPU output path was tested. QEMU virtual USB/exFAT/UEFI OVMF and Legacy SeaBIOS are the measured baseline.
- **Dynamic indicators vs actual modes:** d/w/r/i/u were toggled to validate the six displayed variables. We did not boot a Windows/WinPE ISO in WIMBOOT/memdisk, run GRUB2-mode boot of every distro, load the ISO EFI driver, or complete Ubuntu installation. Normal-mode Linux boot to installer UI did pass.
- **Long labels:** Ventoy truncates overlong ISO names without ellipsis at item pixmap edge; names are not wrapped. Theme titles and microcopy authored within bounds; UI strings are owned by Ventoy.
- **Remote CI:** workflows are included and commands were run locally, but the repository has no remote configured here and no remote runner has executed them. Release workflow signing/provenance attestation is not configured.
