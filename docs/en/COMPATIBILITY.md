# Compatibility

[简体中文（主稿）](../COMPATIBILITY.md) · [English README](README.md)

PASS below applies only to the listed baseline: official Ventoy 1.1.19, QEMU q35/KVM with OVMF UEFI or SeaBIOS legacy, std VGA, 4 cores/4 GiB, isolated 8 GB exFAT disk. Build host observed with Node.js 24.15.0 (engines ≥22.18.0), GRUB 2.12 grub-mkfont, WSL Ubuntu 24.04. Produced themes use only Noto Sans SC Bold/Regular PF2 at runtime; other bundled font families are baking or retained resources.

| Object | UEFI 1920×1080 | Native 1280×720 | Legacy BIOS |
| --- | --- | --- | --- |
| Open FROST DOCK (Rhodes) | PASS: menu, scroll, all six runtime variables, temporary countdown | PASS: single package with test-disk gfxmode set to 1280x720; own 20/14/12 px faces | previous generation observed; final v2 archive not tested on legacy |
| Open SIGNAL FIELD (Endfield) | PASS: same checks, plus F5 switch to it | PASS: single package, forced 720; all-variable state screenshot fits | previous generation observed; final v2 archive not tested on legacy |
| Open dual package | PASS: two 1080p themes switched in-session via F5 Theme Select | none included | plugin-loaded; not separately accepted as a final combination |
| Local archive v2 builds | static, build and verify gates pass; new shared-engine archive ZIP not re-run per character in VM | backgrounds rendered, not run | not tested |
| custom artwork | four transparent/opaque × theme combinations rendered and decoded in tests; not a final VM acceptance | two sizes emitted, not separately run | not tested |

Known limits: only 1080p and720p outputs are defined; dual has only1080p. Forced720 is not physical EDID negotiation. Other aspect ratios, color depth, cold-load latency, high refresh, Secure Boot policies, other Ventoy releases and actual boot success in special modes are outside verified scope. d/w/r/i/u only check indicator strings, not whether a mode boots an image. F1 uses Ventoy's built-in help overlay with its own font. Long names are hard-clipped by GRUB at slice bounds, with no ellipsis; scrolling still reaches every entry. At720p Rhodes the English hotkey ends very near the right boundary but was zoom-checked complete. F5 Theme Select shows native theme paths, truncated visually when long, and is manual and temporary. Stock Ventoy has no automatic slideshow. Custom art gets deterministic compositing, not retouching or face segmentation; users must preview and check reuse rights.

Corrections discovered: GRUB repeats PF2 style names; decimal ventoy_top fails so integer percent is used; image-mode bar_style without textures suppresses bar drawing and is omitted; SIGNAL FIELD had a720p canvas mismatch now fixed by rendering the1920×1080 design grid into each layout size. Final720 captures are complete.
