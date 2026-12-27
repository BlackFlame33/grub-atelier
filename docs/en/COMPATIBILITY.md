# Compatibility

[简体中文（主稿）](../COMPATIBILITY.md) · [English README](README.md)

PASS below applies only to the listed baseline: official Ventoy 1.1.19, QEMU q35/KVM with OVMF UEFI or SeaBIOS legacy, std VGA, 4 cores/4 GiB, isolated 8 GB exFAT disk. Build host observed with Node.js 24.15.0 (engines ≥22.18.0), GRUB 2.12 grub-mkfont, WSL Ubuntu 24.04. Produced themes use only Noto Sans SC Bold/Regular PF2 at runtime; Saira, Rajdhani and IBM Plex Mono are baking fonts, while Archivo Black and Barlow Condensed are retained OFL resources not referenced by current outputs.

| Object | UEFI 1920×1080 | Native 1280×720 | Legacy BIOS |
| --- | --- | --- | --- |
| Open FROST DOCK (Rhodes) | not rerun for this Endfield rework; earlier UEFI capture retained | not rerun | not rerun |
| Open SIGNAL FIELD (Endfield) | PASS: five fixture ISOs, default selection, long mixed name clipped at card edge, Saira spacing and contour survey intact | PASS: single package with test-disk gfxmode forced to native 1280×720 | not rerun |
| Open dual package | build and verification pass; F5 switching not rerun | 15 layouts included; not separately captured | not rerun |
| Local archive builds | Endfield single-theme UEFI 1920×1080 PASS; other archive artifacts not re-captured | 15 layouts built and verified; not separately captured | not rerun |
| custom artwork | four transparent/opaque × theme combinations and multiple layouts exercised automatically; shares the Endfield geometry/slice engine, not captured in firmware | 15 layouts emitted; not separately run | not rerun |

Known limits: v3 emits 15 native layouts from 640×480 to 3840×2160, covering 4:3, 16:10, 16:9 and ultrawide, in both single and dual packages. This ENDFIELD rework captured only 1920×1080 and forced native 1280×720 in firmware; the remaining layouts were checked by generation and contract/image tests. Forced 720 is not physical EDID negotiation. Color depth, cold-load latency, high refresh, Secure Boot policies, other Ventoy releases and actual boot success in special modes are outside verified scope. d/w/r/i/u only check indicator strings, not whether a mode boots an image. F1 uses Ventoy's built-in help overlay with its own font. Long names are hard-clipped by GRUB at slice bounds, with no ellipsis; scrolling still reaches every entry. F5 Theme Select shows native theme paths, truncated visually when long, and is manual and temporary. Stock Ventoy has no automatic slideshow. Custom art gets deterministic compositing, not retouching or face segmentation; users must preview and check reuse rights.

Corrections discovered: GRUB repeats PF2 style names; decimal ventoy_top fails so integer percent is used; image-mode bar_style without textures suppresses bar drawing and is omitted; SIGNAL FIELD had a 720p canvas mismatch fixed by rendering into each native layout size. In the 2026-12 Endfield rework, live capture caught two typographic/state issues: Saira Wide needed more space between PROTOCOL and TERMINAL, and the selected-row triangle pointed left and was corrected to point forward.
