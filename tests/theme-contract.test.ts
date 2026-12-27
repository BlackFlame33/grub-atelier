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

describe("v3 responsive theme design systems", () => {
  it("registers FROST DOCK and SIGNAL FIELD with distinct, deliberate palettes", () => {
    expect(THEME_LIST.map((t) => t.key)).toEqual(["rhodes", "endfield"]);
    expect(THEME_LIST.map((t) => t.title)).toEqual([
      "RHODES ISLAND // PRTS — FROST DOCK",
      "ENDFIELD // SIGNAL FIELD",
    ]);
    expect(THEMES.rhodes.palette).toMatchObject({
      ink: "#0A2231",
      primary: "#0BAED1",
      accent: "#FF6A2D",
    });
    expect(THEMES.endfield.palette).toMatchObject({
      ink: "#191919",
      bone: "#F2F2F2",
      primary: "#F2E200",
      accent: "#D9C700",
      cool: "#CFCFCF",
    });
    expect(THEMES.endfield.fonts).toMatchObject({
      display: "Saira",
      displayWeight: 800,
      micro: "Saira",
      microWeight: 600,
      menuFamily: "Noto Sans SC",
    });
    for (const spec of THEME_LIST) {
      expect(THEMES[spec.key]).toBe(spec);
      expect(spec.archiveArt.sha256).toMatch(/^[0-9a-f]{64}$/);
      for (const value of Object.values(spec.palette))
        expect(value).toMatch(HEX);
    }
  });

  describe.each(
    THEME_LIST.flatMap((spec) => RESOLUTIONS.map((res) => ({ spec, res }))),
  )("$spec.key at $res", ({ spec, res }) => {
    const layout = spec.layouts[res];
    if (!layout) throw new Error(`Missing layout ${spec.key} ${res}`);
    const [w, h] = res.split("x").map(Number) as [number, number];
    const text = renderThemeTxt(spec, layout);
    const menu = layout.menu;
    const s = h / 1080;

    it("keeps the 1080p grid and native 720p geometry inside the canvas", () => {
      expect({ w: layout.width, h: layout.height }).toEqual({ w, h });
      expect(menu.left).toBeGreaterThanOrEqual(0);
      expect(menu.top).toBeGreaterThanOrEqual(0);
      expect(menu.left + menu.width).toBeLessThanOrEqual(w);
      expect(menu.top + menu.height).toBeLessThanOrEqual(h);
      // Five readable entries fit the viewport; scrolling owns any overflow.
      expect(menu.itemHeight * 5 + menu.itemSpacing * 4).toBeLessThanOrEqual(
        menu.height,
      );
      expect(menu.itemHeight).toBeGreaterThanOrEqual(menu.fontPx);
      expect(menu.itemPadding).toBe(0);
      expect(layout.terminal.left + layout.terminal.width).toBeLessThanOrEqual(
        w,
      );
      expect(layout.terminal.top + layout.terminal.height).toBeLessThanOrEqual(
        h,
      );
      // The progress bar must clear the fifth visible row, not merely the
      // scroll viewport box (wide tiers reserve bottom breathing room in it).
      const fifthRowBottom =
        menu.top + (menu.itemHeight + menu.itemSpacing) * 4 + menu.itemHeight;
      expect(layout.progress.top).toBeGreaterThanOrEqual(fifthRowBottom);
      expect(layout.progress.left + layout.progress.width).toBeLessThanOrEqual(
        w,
      );
      expect(layout.progress.top + layout.progress.height).toBeLessThanOrEqual(
        layout.info[0]?.top ?? h,
      );
      expect(layout.ventoy.top).toMatch(/^\d+%$/);
      expect(layout.info).toHaveLength(6);
      for (const slot of layout.info) {
        expect(slot.left).toBeGreaterThanOrEqual(0);
        expect(slot.left).toBeLessThan(w);
        // All runtime labels use the compact hotkey face in v2.
        expect(slot.top + layout.hotkeyFontPx).toBeLessThanOrEqual(h - 4);
        expect(slot.color).toMatch(HEX);
      }
      for (let i = 0; i < layout.info.length; i++) {
        for (let j = i + 1; j < layout.info.length; j++) {
          const a = layout.info[i];
          const b = layout.info[j];
          if (!a || !b) continue;
          expect(
            a.variable === b.variable && a.left === b.left && a.top === b.top,
          ).toBe(false);
          const sameRow = Math.abs(a.top - b.top) < layout.hotkeyFontPx;
          if (sameRow) {
            // Conditional mode words occupy separate lanes horizontally.
            expect(Math.abs(a.left - b.left)).toBeGreaterThanOrEqual(
              Math.round(60 * s),
            );
          }
        }
      }
    });

    it("uses one bold menu face and compact regular faces for runtime text", () => {
      expect(layout.itemFont).toBe(
        `Noto Sans SC Bold ${menu.fontPx} Bold ${menu.fontPx}`,
      );
      expect(layout.infoFont).toBe(
        `Noto Sans SC Regular ${layout.infoFontPx} Regular ${layout.infoFontPx}`,
      );
      expect(layout.hotkeyFont).toBe(
        `Noto Sans SC Regular ${layout.hotkeyFontPx} Regular ${layout.hotkeyFontPx}`,
      );
      expect(layout.hotkeyFontPx).toBeLessThanOrEqual(layout.infoFontPx);
      if (res === "1920x1080") {
        expect(menu.fontPx).toBe(30);
        expect(layout.infoFontPx).toBe(20);
        expect(layout.hotkeyFontPx).toBe(18);
      }
      if (res === "1280x720") {
        expect(menu.fontPx).toBe(20);
        expect(layout.infoFontPx).toBe(14);
        expect(layout.hotkeyFontPx).toBe(12);
      }
      expect(Number.isInteger(menu.fontPx) && menu.fontPx >= 12).toBe(true);
      expect(
        Number.isInteger(layout.infoFontPx) && layout.infoFontPx >= 10,
      ).toBe(true);
      // SIGNAL FIELD 640x480 uses a measured 9 px hotkey face so its long
      // English footer fits the narrow paper column beside the art stage.
      expect(
        Number.isInteger(layout.hotkeyFontPx) && layout.hotkeyFontPx >= 9,
      ).toBe(true);
      expect(layout.progressFont).toMatch(
        /^Noto Sans SC (Bold|Regular) \d+ \1 \d+$/,
      );
    });

    it("emits every runtime label once, all in the compact face", () => {
      expect(text.split("+ label {")).toHaveLength(7);
      for (const variable of VARS)
        expect(text.split(`@${variable}@`)).toHaveLength(2);
      const labels = [
        ...text.matchAll(
          /\+ label \{[^}]*text = "@([^"]+)"[^}]*font = "([^"]+)"/g,
        ),
      ];
      expect(labels.map((m) => m[1]?.replace(/@$/, ""))).toEqual([...VARS]);
      for (const m of labels) expect(m[2]).toBe(layout.hotkeyFont);
      expect(layout.info.map((s) => s.variable)).toEqual([...VARS]);
    });

    it("emits GRUB grammar and the exact palette roles used by the runtime", () => {
      expect(text).not.toMatch(/^\s*(bar_style|highlight_style)\s*=/m);
      expect(text).toContain(
        `desktop-color: "${spec.key === "rhodes" ? "#0D2B3B" : "#F2F2F2"}"`,
      );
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
      expect(text).toContain(`item_font = "${layout.itemFont}"`);
      expect(text).toContain(`selected_item_font = "${layout.itemFont}"`);
      expect(text).toContain(`item_color = "${menu.itemColor}"`);
      expect(text).toContain(
        `selected_item_color = "${menu.selectedItemColor}"`,
      );
      expect(text).toContain("scrollbar = true");
      expect(text).toContain('scrollbar_thumb = "slider_*.png"');
      expect(text).toContain('id = "__timeout__"');
      expect(text).toContain('text = "@TIMEOUT_NOTIFICATION_SHORT@"');
      expect(text).toContain(`fg_color = "${layout.progress.fill}"`);
      expect(text).toContain(`bg_color = "${layout.progress.track}"`);
      expect(text).toContain(`border_color = "${layout.progress.border}"`);
      expect(text).toContain(`text_color = "${layout.progress.textColor}"`);
      expect(text).not.toContain("undefined");
      expect(text.endsWith("\n")).toBe(true);
    });
  });

  it("keeps the two themes recognisably different without theme.json branches in presets", () => {
    const r = THEMES.rhodes.layouts["1920x1080"];
    const e = THEMES.endfield.layouts["1920x1080"];
    if (!r || !e) throw new Error("Reference layouts missing");
    expect(r.menu.left).toBeGreaterThan(1000);
    expect(r.menu.left + r.menu.width).toBeGreaterThan(1840);
    expect(e.menu.left).toBeLessThan(100);
    expect(e.menu.selectedItemColor).not.toBe(r.menu.selectedItemColor);
    expect(r.progress.track).toBe("#0B2230");
    expect(e.progress.track).toBe("#D9D9D9"); // light track keeps ink text readable on both sides of the growing fill
    expect(r.terminal.width).toBe(e.terminal.width);
  });

  it("emits deterministic text across calls", () => {
    const spec = THEMES.endfield;
    const layout = spec.layouts["1920x1080"];
    if (!layout) throw new Error("Reference layout missing");
    expect(renderThemeTxt(spec, layout)).toBe(renderThemeTxt(spec, layout));
  });
});
