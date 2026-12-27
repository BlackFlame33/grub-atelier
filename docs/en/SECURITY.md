# Security policy

[简体中文（主稿）](../../SECURITY.md) · [English README](README.md)

Report vulnerabilities privately through the host repository's security advisories or the owner's private contact; do not post exploits, secrets or private artwork in a public Issue. There is no private channel guarantee for an arbitrary mirror.

Themes are data: theme.txt, PNG and PF2. GRUB/Ventoy/firmware parser bugs belong upstream with a minimal reproduction. The installer writes to a chosen Ventoy data partition, validates embedded hashes, rejects VTOYEFI and keeps backups; it is not a sandbox, anti-malware or code-signing authority. Use trusted archives and targets. `restore --force` intentionally overrides config-drift refusal. SHA-256 detects corruption or changes against a trusted value; it does not establish authorship. Tags alone do not replace checking the source and checksums.

Only Open Edition and synthetic fixtures may enter public CI/PRs/Releases. `npm run audit:public` is a guardrail, not a licence proof; never allowlist private rasters. If private material is exposed, remove public access, rotate affected credentials, notify the owner and consider history rewrite and takedown obligations. Supported security/maintenance line is current main and release line 3.0.0; Ventoy 1.1.19 is the verified runtime baseline, other versions are not guaranteed.
