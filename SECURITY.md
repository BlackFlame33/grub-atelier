# Security policy

## Reporting

This is a local-first unofficial enthusiasts' GRUB theme project. If a public mirror with private vulnerability reporting/GitHub Security Advisories is available, use that private channel rather than filing a public issue. Include affected file/version, reproduction steps, impact and suggested mitigation. If no private channel exists, contact the repository owner directly through their published profile; do not post exploit details or private material publicly.

## Scope and trust model

- **Theme data, not privileged software.** A theme consists of `theme.txt`, PNG assets and GRUB PF2 fonts. The developer build generates all of them; release presets only register theme/font paths. No shell execution hooks are embedded in themes. Parsing bugs in GRUB/Ventoy or firmware are upstream matters; report those to upstream projects with minimized repros.
- **Installer writes your Ventoy data partition.** `grub-atelier-install.mjs` is bundled for convenience. It validates target labels/directories, verifies archive manifest hashes and keeps backups. It is not a sandbox or a code-signing system: run it only on a trusted machine with a trusted archive and the intended drive. `--force` on restore deliberately bypasses newer-config protection; use only when you understand the overwrite.
- **Integrity vs authenticity.** SHA-256 manifests/checksums detect accidental corruption and archive tampering relative to the shipped checksum. They do not prove who authored an archive. Obtain public ZIPs from the project's official GitHub Release and compare `SHA256SUMS.txt`; do not trust random reuploads.
- **Windows helper.** Target-volume label probing uses a bounded read-only PowerShell CIM query for a drive root. It does not execute archive-provided code. Still review bundled Node scripts before running them if this matters to your threat model.

## Private artwork/confidentiality

The Archive Edition contains third-party official illustrations under a private local-use boundary. Public releases, issues, PRs and CI must never receive those images, derived backgrounds, archive screenshots, private backups or build caches. `npm run audit:public` is defense in depth; do not attempt to bypass it or whitelist a private raster. If private material was exposed, remove public access, rotate any affected credentials, notify the repository owner and follow rights-holder takedown processes as applicable. Deleting source artwork from a later commit does not remove it from Git history; history rewrite may be required by the owner.

## Secrets and VM evidence

Never report real passwords, tokens, SSH keys, recovery codes or personal data. The verification VM uses disposable synthetic fixtures and a locally supplied distro ISO; screenshots should contain only intended QA filenames. Local test images/backups are not distributed. CI workflows must not print credentials and should run with least privilege; release publishing should be restricted to tags and trusted maintainers.

## Supported versions

Security/integrity fixes target the latest `main`/release line. Ventoy v1.1.19 is the only runtime baseline verified for v1.0.0.
