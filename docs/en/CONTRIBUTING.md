# Contributing

[简体中文（主稿）](../../CONTRIBUTING.md) · [English README](README.md)

Contributions may add code, original vector art, layout, tests, docs, compatibility evidence or another native resolution. Simplified Chinese is primary; docs/en is a secondary reference that must remain factually consistent.

- Only original or clearly redistribution-compatible assets enter the public tree. Never submit official illustrations, derivatives, private-roster lists/hashes, generated custom artwork, secrets or local absolute paths. The public audit is a provenance guardrail, not proof of licence or security.
- New fonts need OFL or compatible terms with notices. Runtime text uses generated Noto PF2; do not reintroduce mismatched cache names.
- Keep typed design tokens and authored positions in themes/geometry/renderer; editions share layout and differ in artwork/state only. New native resolutions need independent layout, slices and PF2 sizes, not downscaled copies.
- Run `npm ci && npm run check && npm run build:public && npm run verify && npm run audit:public`. Visual changes need new Open captures and docs; label renderer simulations differently from real Ventoy frames.
- Release candidates are only the three public ZIPs plus SHA256SUMS.txt. Never attach private archives, official inputs or VM disks. CI/release existence is not evidence they have run on GitHub.
