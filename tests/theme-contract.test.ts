import { describe, expect, it } from "vitest";
import { RESOLUTIONS } from "../src/core/types";
import { renderThemeTxt } from "../src/grub/theme";
import { THEME_LIST, THEMES } from "../src/themes";

const VARS = [
  "VTOY_HOTKEY_TIP",
  "VTOY_MEM_DISK",
  "VTOY_ISO_RAW",
  "VTOY_GRUB2_MODE",
  "VTOY_WIMBOOT_MODE",
  "VTOY_ISO_UEFI_DRV",
] as const;
const HEX = /^#[0-9A-F]{6}$/;

describe("theme house system", () => {
  it("registers exactly two distinct, closed palettes", () => {
    expect(THEME_LIST.map((t) => t.key)).toEqual(["rhodes", "talos"]);
    for (const spec of THEME_LIST) {
      expect(THEMES[spec.key]).toBe(spec);
      expect(spec.archiveArt.sha256).toMatch(/^[0-9a-f]{64}$/);
      for (const value of Object.values(spec.palette))
        expect(value).toMatch(HEX);
      expect(
        Object.values(spec.palette).some((v) => v === spec.palette.primary),
      ).toBe(true);
    }
  });

  describe.each(
    THEME_LIST.flatMap((spec) => RESOLUTIONS.map((res) => ({ spec, res }))),
  )("$spec.key at $res", ({ spec, res }) => {
    const layout = spec.layouts[res];
    const [w, h] = res.split("x").map(Number) as [number, number];
    const text = renderThemeTxt(spec, layout);
    const menu = layout.menu;

    it("keeps authored geometry inside its canvas with room for runtime labels", () => {
      expect({ w: layout.width, h: layout.height }).toEqual({ w, h });
      expect(menu.left).toBeGreaterThanOrEqual(0);
      expect(menu.top).toBeGreaterThanOrEqual(0);
      expect(menu.left + menu.width).toBeLessThanOrEqual(w);
      expect(menu.top + menu.height).toBeLessThanOrEqual(h);
      expect(menu.itemHeight * 8 + menu.itemSpacing * 7).toBeLessThanOrEqual(
        menu.height,
      );
      expect(menu.fontPx).toBeLessThanOrEqual(
        menu.itemHeight - menu.itemPadding,
      );
      expect(layout.terminal.left + layout.terminal.width).toBeLessThanOrEqual(
        w,
      );
      expect(layout.terminal.top + layout.terminal.height).toBeLessThanOrEqual(
        h,
      );
      expect(layout.progress.top).toBeGreaterThanOrEqual(
        menu.top + menu.height,
      );
      expect(layout.info).toHaveLength(6);
      for (const slot of layout.info) {
        const px =
          slot.variable === "VTOY_HOTKEY_TIP"
            ? layout.hotkeyFontPx
            : layout.infoFontPx;
        expect(slot.left).toBeGreaterThanOrEqual(0);
        expect(slot.left).toBeLessThan(w);
        expect(slot.top + px).toBeLessThanOrEqual(h - 4);
        expect(slot.color).toMatch(HEX);
      }
      for (let i = 0; i < layout.info.length; i++) {
        for (let j = i + 1; j < layout.info.length; j++) {
          const a = layout.info[i];
          const b = layout.info[j];
          if (!a || !b) continue;
          const sameRow =
            a.top < b.top + layout.infoFontPx &&
            b.top < a.top + layout.infoFontPx;
          expect(
            a.variable === b.variable && a.left === b.left && a.top === b.top,
          ).toBe(false);
          // Two status columns share rows, but never occupy the same horizontal lane.
          if (sameRow)
            expect(Math.abs(a.left - b.left)).toBeGreaterThanOrEqual(200);
        }
      }
      for (const left of new Set(layout.info.map((s) => s.left))) {
        const tops = layout.info
          .filter((s) => s.left === left)
          .map((s) => s.top)
          .sort((a, b) => a - b);
        for (let i = 1; i < tops.length; i++)
          expect(
            (tops[i] as number) - (tops[i - 1] as number),
          ).toBeGreaterThanOrEqual(layout.infoFontPx);
      }
    });

    it("uses a fit-for-purpose compact hotkey face without disturbing informational text", () => {
      expect(layout.hotkeyFontPx).toBeLessThan(layout.infoFontPx);
      expect(layout.hotkeyFontPx).toBeGreaterThanOrEqual(12);
      expect(layout.infoFont).toBe(`Noto Sans SC Regular ${layout.infoFontPx}`);
      expect(layout.hotkeyFont).toBe(
        `Noto Sans SC Regular ${layout.hotkeyFontPx}`,
      );
      if (spec.key === "rhodes" && res === "1280x720")
        expect(layout.hotkeyFontPx).toBe(12);
      if (spec.key === "talos" && res === "1280x720")
        expect(layout.hotkeyFontPx).toBe(14);
    });

    it("emits every runtime label exactly once with the correct font slot", () => {
      expect(text.split("+ label {")).toHaveLength(7);
      for (const variable of VARS)
        expect(text.split(`@${variable}@`)).toHaveLength(2);
      const labels = [
        ...text.matchAll(
          /\+ label \{[^}]*text = "@([^"]+)"[^}]*font = "([^"]+)"/g,
        ),
      ];
      expect(labels.map((m) => m[1]?.replace(/@$/, ""))).toEqual([...VARS]);
      expect(labels[0]?.[2]).toBe(layout.hotkeyFont);
      for (const m of labels.slice(1)) expect(m[2]).toBe(layout.infoFont);
      expect(layout.info.map((s) => s.variable)).toEqual([...VARS]);
    });

    it("emits GRUB grammar that survived the official Ventoy runtime", () => {
      expect(text).not.toMatch(/^\s*(bar_style|highlight_style)\s*=/m);
      expect(text).toContain('desktop-image: "background.png"');
      expect(text).toContain('terminal-box: "terminal_box_*.png"');
      for (const line of [
        "terminal-left",
        "terminal-top",
        "terminal-width",
        "terminal-height",
      ]) {
        expect(text).toMatch(new RegExp(`^${line}: "\\d+"$`, "m"));
      }
      expect(text).toContain("+ boot_menu {");
      expect(text).toContain('menu_pixmap_style = "menu_*.png"');
      expect(text).toContain('item_pixmap_style = "item_*.png"');
      expect(text).toContain('selected_item_pixmap_style = "select_*.png"');
      expect(text).toContain("scrollbar = true");
      expect(text).toContain('scrollbar_thumb = "slider_*.png"');
      expect(text).toContain('id = "__timeout__"');
      expect(text).toContain('text = "@TIMEOUT_NOTIFICATION_SHORT@"');
      expect(text).toContain(`fg_color = "${spec.palette.primary}"`);
      expect(text).toContain(`bg_color = "${spec.palette.slate}"`);
      expect(text).not.toContain("undefined");
      expect(text.endsWith("\n")).toBe(true);
    });
  });

  it("emits deterministic text across calls", () => {
    const spec = THEMES.talos;
    expect(renderThemeTxt(spec, spec.layouts["1920x1080"])).toBe(
      renderThemeTxt(spec, spec.layouts["1920x1080"]),
    );
  });
});
