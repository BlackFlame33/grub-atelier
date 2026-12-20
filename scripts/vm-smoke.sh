#!/usr/bin/env bash
# Experimental manual Linux smoke harness. Run as root in a disposable full VM/runner.
# Local measured results in docs/VERIFICATION.md came from a more detailed interactive QEMU run.
set -euo pipefail

if [[ ${EUID:-$(id -u)} -ne 0 ]]; then
  echo "Run as root: sudo -E bash scripts/vm-smoke.sh" >&2
  exit 2
fi
for tool in curl tar sha256sum losetup mount truncate qemu-system-x86_64 node python3; do
  command -v "$tool" >/dev/null || { echo "Missing required tool: $tool" >&2; exit 2; }
done

ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
WORK=${GRUB_ATELIER_VM_WORK:-/tmp/grub-atelier-vm-smoke}
VERSION=1.1.19
TARBALL="$WORK/ventoy-${VERSION}-linux.tar.gz"
TAR_SHA256=7eaa775fc5ecaef75ee81b5f0e98c976560db8e1d4032190ea8d70144da1e4a9
ARCHIVE="$ROOT/dist/public/dual-responsive-open-ventoy-v3.0.0.zip"
BUNDLED="$ROOT/dist/bin/install.mjs"
[[ -f "$ARCHIVE" && -f "$BUNDLED" ]] || { echo "Run npm run build:public first" >&2; exit 2; }
mkdir -p "$WORK/screens" "$WORK/mnt" "$WORK/backups"

if [[ ! -f "$TARBALL" ]]; then
  curl --fail --location --retry 3 --output "$TARBALL" "https://github.com/ventoy/Ventoy/releases/download/v${VERSION}/ventoy-${VERSION}-linux.tar.gz"
fi
if ! echo "${TAR_SHA256}  ${TARBALL}" | sha256sum --status -c -; then
  echo "Pinned Ventoy archive digest mismatch; refusing to install" >&2
  exit 1
fi
if [[ ! -d "$WORK/ventoy-${VERSION}" ]]; then
  tar -xzf "$TARBALL" -C "$WORK"
fi

IMG="$WORK/ventoy-smoke.img"
LOOP=""
MNT="$WORK/mnt"
PIDFILE="$WORK/qemu.pid"
cleanup() {
  if [[ -f "$PIDFILE" ]]; then
    local pid; pid=$(cat "$PIDFILE" || true)
    [[ -n "$pid" ]] && kill "$pid" 2>/dev/null || true
  fi
  if mountpoint -q "$MNT"; then umount "$MNT" 2>/dev/null || true; fi
  if [[ -n "$LOOP" ]]; then losetup -d "$LOOP" 2>/dev/null || true; fi
}
trap cleanup EXIT

rm -f "$IMG" "$PIDFILE" "$WORK/qmp.sock" "$WORK/screens/smoke.ppm" "$WORK/screens/smoke.png"
truncate -s 8G "$IMG"
LOOP=$(losetup --find --show "$IMG")
echo "Installing official Ventoy $VERSION onto disposable $LOOP (log: $WORK/ventoy-install.log)"
if ! (cd "$WORK/ventoy-${VERSION}" && printf "y\ny\n" | ./Ventoy2Disk.sh -i -g "$LOOP") >"$WORK/ventoy-install.log" 2>&1; then
  tail -n 40 "$WORK/ventoy-install.log" >&2
  exit 1
fi
PART="${LOOP}p1"
for _ in 1 2 3 4 5; do [[ -b "$PART" ]] && break; sleep 1; done
[[ -b "$PART" ]] || { echo "Ventoy exFAT partition not found at $PART" >&2; exit 1; }
if ! mount -t exfat "$PART" "$MNT" 2>/dev/null; then mount.exfat-fuse "$PART" "$MNT"; fi
sleep 1
node "$BUNDLED" install --archive "$ARCHIVE" --target "$MNT" --backup-dir "$WORK/backups"

# A tiny valid ISO9660 image gives GRUB one selectable item (not booted by this smoke).
if command -v xorriso >/dev/null; then
  mkdir -p "$WORK/iso-tree"
  printf "GRUB ATELIER layout smoke fixture; not bootable.\n" > "$WORK/iso-tree/README.TXT"
  xorriso -as mkisofs -quiet -R -J -V GRUB_ATELIER_SMOKE -o "$MNT/ATELIER_QA_Smoke.iso" "$WORK/iso-tree"
  truncate -s 2M "$MNT/ATELIER_QA_Smoke.iso"
fi
sync

OVMF_CODE=""
OVMF_VARS=""
for code in /usr/share/OVMF/OVMF_CODE_4M.fd /usr/share/OVMF/OVMF_CODE.fd; do
  if [[ -f "$code" ]]; then
    candidate="${code/CODE/VARS}"
    [[ -f "$candidate" ]] && { OVMF_CODE=$code; OVMF_VARS=$candidate; break; }
  fi
done
[[ -n "$OVMF_CODE" ]] || { echo "OVMF CODE/VARS firmware files not found" >&2; exit 1; }
cp "$OVMF_VARS" "$WORK/vars-smoke.fd"
if [[ -r /dev/kvm && -w /dev/kvm ]]; then ACCEL=(-accel kvm -cpu host); echo "Accelerator: KVM"; else ACCEL=(-accel tcg,thread=multi -cpu max); echo "Accelerator: TCG (software; slower)"; fi
qemu-system-x86_64 -machine q35 "${ACCEL[@]}" -smp 2 -m 2048 \
  -device qemu-xhci,id=xhci -drive if=none,file="$IMG",format=raw,cache=writeback,id=smoke \
  -device usb-storage,drive=smoke,bus=xhci.0 -qmp "unix:$WORK/qmp.sock,server=on,wait=off" \
  -vga std -display none -daemonize -pidfile "$PIDFILE" -D "$WORK/qemu.log" -name grub-atelier-smoke \
  -drive if=pflash,format=raw,readonly=on,file="$OVMF_CODE" -drive if=pflash,format=raw,file="$WORK/vars-smoke.fd"
for _ in 1 2 3 4 5 6 7 8 9 10; do [[ -S "$WORK/qmp.sock" ]] && break; sleep 1; done
[[ -S "$WORK/qmp.sock" ]] || { echo "QMP socket did not appear" >&2; exit 1; }
echo "Booting installed disposable disk; waiting up to ${SMOKE_TIMEOUT:-180}s for theme framebuffer"
python3 "$ROOT/scripts/vm_qmp_smoke.py" "$WORK/qmp.sock" "$WORK/screens/smoke.ppm" "${SMOKE_TIMEOUT:-180}"
sha256sum "$WORK/screens/smoke.ppm" | tee "$WORK/screens/smoke.sha256"
echo "SMOKE_ARTIFACTS=$WORK/screens"
