# Contributing

**The primary documentation is in Simplified Chinese.** This is the secondary English reference. [简体中文](../../CONTRIBUTING.md) · [README](../../README.md) · [Security](SECURITY.md)

Contributions: code, original vector art, typography, tests, docs, compatibility records, native resolutions.

## Ground rules

- Assets must be original or clearly compatible: no official game art, traced or extracted assets, unlicensed fan art, or screenshots containing them. Private official-art builds stay out of PRs, public builds, snapshots and the allowlist.
- Fonts: OFL or another redistributable licence; licence text in `assets/fonts` and packaging; keep copyright notices.
- No secrets, cookies, personal API URLs or private logs. Redact real disk or ISO names in VM screenshots unless meant for publication.
- State official versions, guest firmware, display mode and reproduction steps. A design render is not a runtime capture; an emulator result is not hardware proof.

## Documentation conventions

- Simplified Chinese is primary (root, `docs/`); `docs/en/` holds English references. Facts and numbers must agree; check both sides after edits.
- Write for developers: behaviour, limits and failure modes; short headings and plain sentences; tables for parameters, comparisons and compatibility data. Keep commands, paths, versions and known defects verbatim. Avoid slogans, self-praise, forced contrasts, dense bold, dashes and repeated disclaimers.
- Public docs: reproducible code, commands and Open Edition results only. Personal devices, private art, local notes and absolute paths stay out of docs, issues and PRs; local material goes in ignored `private/`. Mark untested claims unverified.

## Development setup

Node.js ≥22.18, npm, `grub-mkfont` (GRUB 2.12 tested).

```bash
npm ci
npm run check
npm run build:public
npm run verify
npm run audit:public
```

Linux: `grub-common`. Windows: `wsl.exe -d Ubuntu-24.04 -u root -- grub-mkfont …`; `GRUB_ATELIER_WSL_DISTRO` overrides the distro. State the route tested; Linux-only does not verify the Windows adapter. macOS is unverified; native support needs real `grub-mkfont` output. Fonts are committed (no build-time download); use another npm registry if needed. Ignored: `.cache/`, `dist/`, `private/`, `.scratch/`, `coverage/`, `node_modules/`.

## Change workflow

1. Open an issue or draft PR stating the change and constraints.
2. Visual: Open Edition screenshot marked vector render or real Ventoy capture. Runtime: QEMU, firmware and Ventoy versions, plus a short dynamic test record.
3. Put theme parameters in `ThemeSpec`; reuse pure helpers and add tests for changed contracts. Visual-only changes still need rebuilt Open Edition captures and passing checks. Public build paths must not load private art.
4. Run the gates; `git status` must show no unexpected generated or private files. Keep branches focused; PRs state change, verification and screenshots.

Docs-only changes: at least `npm run audit:public`.

## Changing a native resolution

Update `RESOLUTIONS`, both theme layouts, title/body positions and nine-slice cuts for that canvas, expected font counts and geometry tests. Rerender vectors and compile matching PF2 sizes; never thumbnail one resolution into a native variant. Single-theme `gfxmode`: tested modes only; support claims at that framebuffer need real Ventoy evidence. Other aspect ratios need separate design review.

## Adding a theme

A new public theme requires an original visual concept, typed palette/layout, deterministic vector renderer, exporter integration, docs and gallery, unit/integrity checks, and a real runtime screenshot. Official-art variants stay in the local private flow and never enter public build inputs, snapshots, tests or the allowlist.

## Screenshots

`docs/screenshots/` allowlists exactly four images: Open Edition Rhodes and Talos at 1920×1080 and native 1280×720. A new original-art capture needs the explicit allowlist in `scripts/audit-public.mjs`, boundary tests and licence docs updated in the same PR, not the gate removed. Other screenshots stay out of the public repo, issues and PRs.

## Maintainer release checklist (Open Edition)

1. From clean `main`: `npm ci && npm run check && npm run build:public && npm run verify && npm run audit:public`.
2. Check final hashes in `dist/public/SHA256SUMS.txt`; the tag version must match `PACKAGE_VERSION`. For provenance, rebuild from the tag and confirm reproducibility.
3. GitHub Release: only the three public ZIPs and `SHA256SUMS.txt`; summarise runtime verification, known limits, and link both language versions.
4. Never attach `private/dist`, official source images, private-edition screenshots or the disposable VM image. Release workflows must not access private artwork.

Workflow files do not mean CI ran: confirm Actions checks and builds passed before release.
