#!/usr/bin/env python3
"""Wait for a non-trivial 1920x1080 GRUB frame over QMP; stdlib only.

This is an opt-in manual smoke helper. It does not replace the recorded runtime matrix.
"""
from __future__ import annotations
import json
import os
import socket
import sys
import time
from pathlib import Path

class QMP:
    def __init__(self, path: str) -> None:
        self.sock = socket.socket(socket.AF_UNIX)
        self.sock.settimeout(15)
        self.sock.connect(path)
        self.file = self.sock.makefile("rwb", buffering=0)
        self._read()  # greeting
        self.cmd("qmp_capabilities")

    def _read(self) -> dict:
        while True:
            line = self.file.readline()
            if not line:
                raise RuntimeError("QMP connection closed")
            message = json.loads(line)
            if "event" not in message:
                return message

    def cmd(self, execute: str, arguments: dict | None = None):
        request: dict = {"execute": execute}
        if arguments is not None:
            request["arguments"] = arguments
        self.sock.sendall((json.dumps(request) + "\n").encode())
        response = self._read()
        if "error" in response:
            raise RuntimeError(str(response))
        return response.get("return")

    def close(self) -> None:
        try:
            self.cmd("quit")
        except Exception:
            pass
        self.sock.close()

def read_ppm(path: Path) -> tuple[int, int, bytes]:
    data = path.read_bytes()
    tokens: list[bytes] = []
    cursor = 0
    while len(tokens) < 4:
        while cursor < len(data) and data[cursor] in b" \t\r\n":
            cursor += 1
        if data[cursor : cursor + 1] == b"#":
            while cursor < len(data) and data[cursor] != 10:
                cursor += 1
            continue
        start = cursor
        while cursor < len(data) and data[cursor] not in b" \t\r\n":
            cursor += 1
        tokens.append(data[start:cursor])
    if tokens[0] != b"P6" or int(tokens[3]) != 255:
        raise RuntimeError("QEMU screendump was not binary P6 RGB")
    width, height = int(tokens[1]), int(tokens[2])
    cursor += 1
    pixels = data[cursor : cursor + width * height * 3]
    if len(pixels) != width * height * 3:
        raise RuntimeError("short PPM framebuffer")
    return width, height, pixels

def frame_stats(path: Path) -> tuple[int, int, int, int, int]:
    width, height, rgb = read_ppm(path)
    colors: set[tuple[int, int, int]] = set()
    bright = 0
    sampled = 0
    for offset in range(0, len(rgb) - 2, 12):  # every fourth pixel
        r, g, b = rgb[offset], rgb[offset + 1], rgb[offset + 2]
        colors.add((r >> 4, g >> 4, b >> 4))
        if r + g + b > 330:
            bright += 1
        sampled += 1
    return width, height, len(colors), bright, sampled

def main() -> int:
    if len(sys.argv) != 4:
        print("usage: vm_qmp_smoke.py QMP_SOCKET OUTPUT.ppm TIMEOUT_SECONDS", file=sys.stderr)
        return 2
    sock_path, output, timeout = sys.argv[1], Path(sys.argv[2]), float(sys.argv[3])
    deadline = time.monotonic() + timeout
    qmp: QMP | None = None
    best = (0, 0, 0, 0, 0)
    try:
        while time.monotonic() < deadline:
            if qmp is None:
                if not os.path.exists(sock_path):
                    time.sleep(0.5)
                    continue
                qmp = QMP(sock_path)
            try:
                qmp.cmd("screendump", {"filename": str(output)})
                width, height, colors, bright, sampled = frame_stats(output)
            except (FileNotFoundError, RuntimeError, ValueError, IndexError):
                time.sleep(1)
                continue
            if colors > best[2] or bright > best[3]:
                best = (width, height, colors, bright, sampled)
            print(f"frame {width}x{height} quantized_colors={colors} bright_samples={bright}/{sampled}", flush=True)
            # A wrong-size or monochrome GRUB error screen cannot pass these thresholds.
            # The solid Open Rhodes background has >100 quantized colors and large luminous title/glow.
            if width == 1920 and height == 1080 and colors >= 70 and bright >= 1000:
                try:
                    from PIL import Image  # optional: publish a convenient PNG preview
                    Image.open(output).convert("RGB").save(output.with_suffix(".png"))
                except ImportError:
                    pass
                print(f"VM_SMOKE_PASS {output} {best}", flush=True)
                return 0
            time.sleep(1.5)
        print(f"VM_SMOKE_TIMEOUT no qualifying 1920x1080 themed frame within {timeout}s; best={best}", file=sys.stderr)
        return 1
    finally:
        if qmp is not None:
            qmp.close()

if __name__ == "__main__":
    raise SystemExit(main())
