# Verification record

[简体中文（主稿）](../VERIFICATION.md) · Recorded 2026-12-21 Asia/Shanghai against final2.0.0 source/artifacts and official Ventoy1.1.19.

- `npm run build:all`: exit0. Three Open and three local Archive v2.0.0 ZIPs; 98 entries each,44 files per theme.
- `npm run verify` and `verify:private`: exit0 for SHA256SUMS, manifests, sizes, PNG decode/alpha policy, PF2 references, presets.
- `npm run check`: exit0; Biome, TypeScript and Vitest: **5 files,52 tests** (theme contract19, packaging15, public boundary11, release artifacts2, custom artwork5).
- `npm run audit:public`: exit0; only four allowlisted original-art Open runtime captures are accepted as raster payloads.

Final Open artifacts in ignored `dist/public/` (bytes and SHA-256):
- dual 9,466,808 — `1b0dff0012f36e7c58a3c2dda8f4ed1ef2041b6be040aa86f1ba3c755c9366ff`
- Rhodes single 7,503,256 — `36607661a8a6e0906739da411a9cdcc66359f2668001f5efccb09f6243d0c9e0`
- Endfield single 7,677,282 — `5483b8395e740c475a1913869866ff4ff29eb8dd6cf5c710c3144575f0a98d16`

Local Archive v2 outputs also verified: Rhodes10,729,879 B; Endfield8,965,305 B; dual12,552,119 B. Their private details stay ignored.

Actual captures of both Open themes at1080p and forced native720p are linked from README; QA temp VM also exercised five rows, bottom scrollbar, F5 manual switching, d/w/r/i/u status expansion and a temporary30-second timeout. Progress fill and remaining seconds change; FROST DOCK uses teal fill/warm text, SIGNAL FIELD yellow fill/light-grey track/ink text. Shipped presets contain no timeout. 720p images are from changing test-disk gfxmode, not physical monitor EDID. The final archive and final custom packages were not run end-to-end in VM; custom synthetic inputs and rendered outputs were tested automatically and visually reviewed only. Local results are not a claim about GitHub Actions or real USB boot timing.
