# Contributing to GRUB ATELIER

Thanks for helping make a better-looking Ventoy boot. Contributions are welcome for source code, original vector art, typography/layout improvements, tests, docs, runtime compatibility evidence and new native resolutions.

## Ground rules

1. **Public contributions use original or clearly compatible assets only.** Do not submit official game illustrations, traced copies, extracted game assets, unlicensed fan art/wallpapers, or screenshots containing them. The Archive Edition is intentionally local-only and is not part of pull-request content.
2. **Respect font and dependency licences.** New fonts must be OFL or otherwise redistributable, with their licence text added to `assets/fonts` and packaging as appropriate. Do not remove copyright notices.
3. **Never paste secrets or local paths.** No tokens, cookies, personal API URLs, drive paths from your workstation, or private logs. Redact VM screenshots if they contain real disk/ISO names you do not intend to publish.
4. **Evidence over assertion.** State official versions, guest firmware, display mode and exact steps. A design render is not a runtime screenshot; an emulator result is not physical-hardware proof.

## Development setup

```bash
# Node.js >=22.18 and npm
npm ci
npm run check
npm run build:public
npm run verify
npm run audit:public
```

- Install `grub-mkfont` for builds (GRUB 2.12 tested). Linux: `grub-common`. Windows: WSL2 Ubuntu with `grub-common`; the adapter defaults to `-d Ubuntu-24.04 -u root`, override distro with `GRUB_ATELIER_WSL_DISTRO`. If your environment differs, document your actual route in the PR; do not claim the Windows adapter was exercised if only Linux was.
- macOS is not a verified build host. A contribution adding native `grub-mkfont` setup there should include real command output.
- No network is required for fonts at build time; they are committed. Choose a reachable npm registry if needed.
- Generated output stays out of Git: `.cache/`, `dist/`, `private/`, `.scratch/`, coverage and node_modules are ignored.

## Change workflow

1. Open an issue or draft PR describing the design/behavior change and constraints.
2. For visual changes, include an **Open Edition** screenshot and note whether it is a vector render or real Ventoy capture. For runtime changes, add the QEMU/firmware/Ventoy version and a short dynamic test record.
3. Keep a theme's tokens in its `ThemeSpec`; do not hardcode scattered magic unless geometry is inherently renderer-specific. Reuse pure helpers. Keep the public build path incapable of loading archive imagery.
4. Add or update tests for changed contracts. A pure visual tweak that does not alter contracts still needs a rebuilt Open capture and existing checks green.
5. Run all gates above; ensure no unexpected generated/private files appear in `git status`.
6. Use a focused branch and commit messages explaining intent (conventional-prefix style welcome but not mandatory). Open a PR with summary, verification, and screenshots. Maintainers squash/rebase as needed.

## Adding or changing a native resolution

Update `RESOLUTIONS`, both theme layouts, authored title/body positions and slices appropriate to that canvas, and expected font counts/geometry tests. Rerender vectors and compile new PF2 sizes; never make a native variant by globally thumbnailing another resolution. Update single-theme preset gfxmode only for tested modes. Add real Ventoy runtime evidence at that framebuffer before claiming support. Other aspect ratios need their own design review.

## Adding a theme

A new public theme needs an original visual concept, typed palette/layout, deterministic vector renderer, exporter integration, docs/gallery, unit/integrity checks and an actual runtime capture. Any official-art variant belongs only to the local Archive flow and cannot enter public build inputs, snapshots, tests or audit allowlists.

## Screenshot policy

Public `docs/screenshots` currently allowlists exactly four images: the Open Rhodes and Talos themes at 1920×1080 and native1280×720. If you contribute a new original-art public capture, update the explicit allowlist in `scripts/audit-public.mjs`, its boundary tests and licence docs in the same PR. Do not merely remove the gate. Archive screenshots belong under ignored `private/screenshots/archive/` on the owner's machine and must never be attached to an issue or PR.

## Maintainer release checklist (Open Edition)

1. Starting from clean `main`, `npm ci && npm run check && npm run build:public && npm run verify && npm run audit:public`.
2. Confirm final hashes in `dist/public/SHA256SUMS.txt`; tag a version matching `PACKAGE_VERSION`. Build again from the tag to confirm determinism if release provenance is desired.
3. Draft a GitHub Release, attach only the three public ZIPs and `SHA256SUMS.txt`, summarise runtime verification and known limits, link the bilingual docs.
4. Never attach `private/dist`, official source images, archive screenshots or the disposable VM image. A release workflow must not be granted access to archive art stores.

This checklist describes the maintainer procedure; a remote CI/release run is not asserted by the presence of workflow files in this repository.
