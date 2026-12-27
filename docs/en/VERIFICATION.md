# Verification record

[简体中文（主稿）](../VERIFICATION.md) · Recorded 2026-12-27 Asia/Shanghai against final 3.0.0 source/artifacts, the Endfield rework and official Ventoy 1.1.19.

- `npm run build:all`: exit 0. Three Open and three local Archive v3.0.0 ZIPs; both theme families have 15 native layouts and 41 files per theme directory.
- `npm run verify` and `verify:private`: exit 0 for SHA256SUMS, manifests, sizes, PNG decode/alpha policy, PF2 references, presets and licence entries.
- `npm run check`: exit 0; Biome, TypeScript and Vitest: **6 files, 159 tests** (theme contract 123, packaging 15, public boundary 11, release artifacts 2, custom artwork 6, SIGNAL FIELD terrain/palette 2).
- `npm run audit:public`: exit 0; only four allowlisted original-art Open runtime captures are accepted as raster payloads.

Final Open artifacts in ignored `dist/public/` (bytes and SHA-256):
- `dual-responsive-open-ventoy-v3.0.0.zip` 39,525,112 — `067c069c9b2b580f5ae30001c0c6d341193bd1ff32b9ff7c044f9cc642bd8fe8`
- `rhodes-prts-open-ventoy-v3.0.0.zip` 30,122,521 — `3f35476d1445dd412030e18b86d9672ae2242c97838451102ab13a6735df867f`
- `endfield-signal-open-ventoy-v3.0.0.zip` 35,052,918 — `d69913d984b1ee423ae2e4d5668e1a9606de62b7cb3a50a741c60d137c40994c`

Local Archive v3 outputs also verified: Rhodes 65,119,747 B; Endfield 48,621,915 B; dual 88,091,446 B. Their private details and SHA256SUMS stay ignored.

ZIP entry order and timestamps are fixed, but font bitmaps come from each environment's `grub-mkfont`, and image-library or platform versions can also change encoding. Rebuilt ZIP hashes therefore differ between environments. Each GitHub Release's attached `SHA256SUMS.txt` is authoritative for that published build; the figures above record this Windows build and are not expected hashes for rebuilds elsewhere. The SIGNAL FIELD Archive neutral-palette assertion uses a temporary synthetic transparent cut-out and never reads the private illustration; real Archive artwork evidence remains the captures and local private build described here.

Actual Endfield captures from official Ventoy 1.1.19 QEMU/OVMF UEFI: Open 1920×1080, forced native 1280×720, and a local Archive single-theme 1920×1080 run (five fixture ISOs, forward yellow selection, neutral rounded cards, Saira typography, contour survey on Open and the licensed Perlica illustration on Archive). The private Archive evidence stays in ignored `.cache/vm/endfield-archive-1080.png`. The 720p capture comes from changing test-disk gfxmode, not physical monitor EDID. F5 switching, scrolling, runtime status variables and countdown were not rerun for this Endfield rework, and the Rhodes captures were not refreshed. Custom synthetic inputs and outputs were tested automatically across opaque/transparent and multiple native sizes, not captured in firmware. Local results are not a claim about GitHub Actions or real USB boot timing.
