import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { type ParseError, parse } from "jsonc-parser/lib/esm/main.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RESOLUTIONS } from "../src/core/types";
import {
  digest,
  loadPackageArchive,
  type ReleaseManifest,
} from "../src/installer/archive";
import {
  installArchive,
  mergeThemeDocument,
  restoreBackup,
  validateTarget,
} from "../src/installer/install";
import { THEMES } from "../src/themes";
import {
  buildPreset,
  FONT_HOME_RESOLUTION,
  PACKAGE_KINDS,
  PACKAGE_VERSION,
  packageThemes,
  packageZipName,
  presetFonts,
  themeDirName,
  themeFonts,
} from "../src/ventoy/preset";
import { deterministicZip, readZipEntries, textEntry } from "../src/ventoy/zip";

const FIXTURE_ID = "fixture-open-1920x1080";
const FIXTURE_PRESET = "presets/fixture-open.ventoy.json";
const THEME_TEXT = 'desktop-image: "background.png"\n+ boot_menu {\n}\n';
const themePath = (file: string) => `ventoy/themes/${FIXTURE_ID}/${file}`;

function fixtureMap(): Map<string, Uint8Array> {
  const payload: Record<string, Uint8Array> = {
    [themePath("theme.txt")]: textEntry(THEME_TEXT),
    [FIXTURE_PRESET]: textEntry(
      JSON.stringify({
        theme: {
          file: [`/ventoy/themes/${FIXTURE_ID}/theme.txt`],
          display_mode: "GUI",
          default_file: 1,
        },
      }),
    ),
    LICENSE: textEntry("MIT fixture license"),
    "README.txt": textEntry("Fixture release"),
  };
  const manifest: ReleaseManifest = {
    schema: "grub-atelier.release/1",
    name: "fixture",
    version: "1.0.0",
    edition: "open",
    kind: "single-rhodes",
    target: "Ventoy 1.1.19",
    preset: FIXTURE_PRESET,
    themes: [FIXTURE_ID],
    files: Object.fromEntries(
      Object.entries(payload).map(([name, data]) => [
        name,
        { bytes: data.byteLength, sha256: digest(data) },
      ]),
    ),
  };
  return new Map([
    ...Object.entries(payload),
    ["manifest.json", textEntry(JSON.stringify(manifest, null, 2))],
  ]);
}

async function writeFixture(
  dir: string,
  name: string,
  map: Map<string, Uint8Array>,
): Promise<string> {
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, name);
  await writeFile(file, deterministicZip(map));
  return file;
}

function parseJson(text: string): unknown {
  const errors: ParseError[] = [];
  const value = parse(text, errors, {
    allowTrailingComma: true,
    disallowComments: false,
  });
  expect(errors).toEqual([]);
  return value;
}

describe("Ventoy presets for the editions", () => {
  it.each(["open", "archive"] as const)(
    "dual %s: one native layout per catalog canvas, Rhodes first, integer chrome geometry",
    (edition) => {
      const preset = buildPreset("dual", edition);
      const expected = packageThemes("dual").map(
        ({ key, res }) =>
          `/ventoy/themes/${themeDirName(THEMES[key], edition, res)}/theme.txt`,
      );
      expect(expected).toHaveLength(RESOLUTIONS.length * 2);
      expect(preset.theme).toMatchObject({
        file: expected,
        display_mode: "GUI",
        default_file: 0,
        resolution_fit: 1,
        gfxmode: RESOLUTIONS.join(","),
        ventoy_top: "2%",
        ventoy_left: "65%",
      });
      expect(preset.theme.fonts).toEqual(presetFonts("dual", edition));
      expect(new Set(preset.theme.fonts).size).toBe(preset.theme.fonts?.length);
      expect(preset.theme.fonts).toHaveLength(
        presetFonts("dual", edition).length,
      );
      const bankRoot = `/ventoy/themes/rhodes-prts${edition === "open" ? "-open" : ""}-${FONT_HOME_RESOLUTION}/fonts/`;
      for (const font of preset.theme.fonts ?? []) {
        expect(font.startsWith(bankRoot)).toBe(true);
        expect(/\/fonts\/NotoSansSC-(Bold|Regular)-\d+\.pf2$/.test(font)).toBe(
          true,
        );
      }
      expect(preset.theme.fonts?.length).toBeLessThan(
        packageThemes("dual").reduce(
          (n, { key, res }) => n + themeFonts(THEMES[key], edition, res).length,
          0,
        ),
      );
      // Real Ventoy 1.1.19 rejects fractional ventoy_top percentages.
      expect(preset.theme.ventoy_top).toMatch(/^\d+%$/);
      expect(preset).toEqual({ theme: preset.theme });
    },
  );
  it.each(["open", "archive", "custom"] as const)(
    "single %s: every catalog canvas has a native layout and one deduplicated font bank",
    (edition) => {
      for (const kind of ["single-rhodes", "single-endfield"] as const) {
        const spec = kind === "single-rhodes" ? THEMES.rhodes : THEMES.endfield;
        const preset = buildPreset(kind, edition);
        const expected = RESOLUTIONS.map(
          (res) =>
            `/ventoy/themes/${themeDirName(spec, edition, res)}/theme.txt`,
        );
        expect(preset.theme.file).toEqual(expected);
        expect(preset.theme).toMatchObject({
          default_file: 0,
          resolution_fit: 1,
          gfxmode: RESOLUTIONS.join(","),
          display_mode: "GUI",
        });
        expect(preset.theme.fonts).toEqual(presetFonts(kind, edition));
        expect(new Set(preset.theme.fonts).size).toBe(
          preset.theme.fonts?.length,
        );
        for (const res of RESOLUTIONS)
          for (const font of themeFonts(spec, edition, res))
            expect(preset.theme.fonts).toContain(font);
        expect(
          preset.theme.fonts?.every((f) =>
            /\/fonts\/NotoSansSC-(Bold|Regular)-\d+\.pf2$/.test(f),
          ),
        ).toBe(true);
      }
    },
  );
  it("never smuggles auto-boot control entries into shipped presets", () => {
    for (const edition of ["open", "archive"] as const)
      for (const kind of PACKAGE_KINDS) {
        const preset = buildPreset(kind, edition);
        expect(Object.keys(preset)).toEqual(["theme"]);
        expect(JSON.stringify(preset)).not.toContain("VTOY_MENU_TIMEOUT");
        expect(packageZipName(kind, edition)).toBe(
          `${kind === "dual" ? "dual-responsive" : kind === "single-rhodes" ? "rhodes-prts" : "endfield-signal"}${edition === "open" ? "-open" : ""}-ventoy-v${PACKAGE_VERSION}.zip`,
        );
      }
  });
});
describe("deterministic ZIP writer", () => {
  it("produces identical bytes independent of insertion order and round-trips binary payloads", () => {
    const a = new Map([
      ["z/last.txt", textEntry("last")],
      ["a/first.bin", new Uint8Array([0, 1, 2, 255])],
      ["m/中文.txt", textEntry("阿米娅")],
    ]);
    const b = new Map([...a.entries()].reverse());
    const first = deterministicZip(a);
    const second = deterministicZip(b);
    expect(Buffer.from(first).equals(Buffer.from(second))).toBe(true);
    expect([...readZipEntries(first).keys()]).toEqual([
      "a/first.bin",
      "m/中文.txt",
      "z/last.txt",
    ]);
    expect([...(readZipEntries(first).get("a/first.bin") ?? [])]).toEqual([
      0, 1, 2, 255,
    ]);
    expect(
      new TextDecoder().decode(readZipEntries(first).get("m/中文.txt")),
    ).toBe("阿米娅");
  });
});

describe("JSONC theme merge", () => {
  it("creates a clean JSON document when no previous config exists", () => {
    const theme = buildPreset("dual", "open").theme;
    const merged = mergeThemeDocument(null, theme);
    expect(JSON.parse(merged)).toEqual({ theme });
    expect(merged.endsWith("\n")).toBe(true);
  });

  it("updates only theme, keeps comments and unrelated keys, and accepts CRLF with a BOM", () => {
    const original =
      '\uFEFF{\r\n  // operator note\r\n  "control": [{"VTOY_MENU_TIMEOUT":"12"}],\r\n  "menu_alias": [{"alias":"Tools"}],\r\n  "theme": {"file":"/ventoy/themes/old/theme.txt"}\r\n}\r\n';
    const theme = buildPreset("single-endfield", "archive").theme;
    const merged = mergeThemeDocument(original, theme);
    expect(merged).toContain("// operator note");
    expect(merged).toContain("VTOY_MENU_TIMEOUT");
    expect(merged).toContain("Tools");
    expect(merged).not.toContain("/ventoy/themes/old/theme.txt");
    expect(merged).toContain("\r\n");
    expect(parseJson(merged)).toMatchObject({
      control: [{ VTOY_MENU_TIMEOUT: "12" }],
      menu_alias: [{ alias: "Tools" }],
      theme,
    });
    // Applying the same theme again is byte-stable.
    expect(mergeThemeDocument(merged, theme)).toBe(merged);
  });

  it("refuses malformed, non-object, and wrong-typed source documents without silently replacing them", () => {
    const theme = buildPreset("dual", "open").theme;
    expect(() => mergeThemeDocument('{"control": [', theme)).toThrow(
      /not valid JSON\/JSONC/,
    );
    expect(() => mergeThemeDocument("[]", theme)).toThrow(/object at its root/);
    expect(() => mergeThemeDocument('"hello"', theme)).toThrow(
      /object at its root/,
    );
  });
});

describe("installer against fixture archives", () => {
  let sandbox = "";
  beforeAll(async () => {
    // The installer intentionally refuses the Windows system drive, where os.tmpdir() lives.
    // Use a gitignored, non-system workspace cache on win32; use the OS temp directory elsewhere.
    const base =
      process.platform === "win32" ? path.resolve(".cache") : os.tmpdir();
    await mkdir(base, { recursive: true });
    sandbox = await mkdtemp(path.join(base, "grub-atelier-test-"));
  });
  afterAll(async () => {
    if (sandbox) await rm(sandbox, { recursive: true, force: true });
  });

  it("authenticates manifest hashes, byte counts and the exact file inventory before install", async () => {
    const good = await writeFixture(sandbox, "good.zip", fixtureMap());
    const pkg = await loadPackageArchive(good);
    expect(pkg.themeDirIds).toEqual([FIXTURE_ID]);
    expect(pkg.themes.get(FIXTURE_ID)?.[0]?.path).toBe("theme.txt");
    const tampered = fixtureMap();
    tampered.set(themePath("theme.txt"), textEntry(`${THEME_TEXT}tampered`));
    await expect(
      loadPackageArchive(
        await writeFixture(sandbox, "hash-mismatch.zip", tampered),
      ),
    ).rejects.toThrow(/Size mismatch|SHA-256 mismatch/);
    const extra = fixtureMap();
    extra.set("README.extra.txt", textEntry("unlisted"));
    await expect(
      loadPackageArchive(await writeFixture(sandbox, "extra.zip", extra)),
    ).rejects.toThrow(/not listed in the manifest/);
  });

  it("rejects non-Ventoy directories and the lower-case EFI volume name", async () => {
    const arbitrary = path.join(sandbox, "plain-folder");
    await mkdir(arbitrary, { recursive: true });
    await expect(validateTarget(arbitrary)).rejects.toThrow(
      /Not a mounted Ventoy data partition/,
    );
    const efi = path.join(sandbox, "VTOYEFI");
    await mkdir(efi, { recursive: true });
    await expect(validateTarget(efi)).rejects.toThrow(/Refusing VTOYEFI/);
    await expect(
      validateTarget(path.join(sandbox, "does-not-exist")),
    ).rejects.toThrow(/does not exist/);
  });

  it("dry-runs without writes, then merges real files, keeps unrelated config, and restores both generations", async () => {
    const archive = await writeFixture(sandbox, "fixture.zip", fixtureMap());
    const target = path.join(sandbox, "usb");
    const ventoy = path.join(target, "ventoy");
    const backups = path.join(sandbox, "backups");
    await mkdir(ventoy, { recursive: true });
    const original = [
      "{",
      "  // operator note",
      '  "control": [{"VTOY_MENU_TIMEOUT":"12"}],',
      '  "menu_alias": [{"key":"A","alias":"Tools"}],',
      '  "theme": {"file":"/ventoy/themes/old/theme.txt"},',
      '  "persistence": []',
      "}",
      "",
    ].join("\n");
    const configPath = path.join(ventoy, "ventoy.json");
    await writeFile(configPath, original, "utf8");

    const dry = await installArchive({
      archive,
      target,
      backupDir: backups,
      dryRun: true,
    });
    expect(dry).toMatchObject({
      dryRun: true,
      installed: false,
      configAction: "update",
      backupId: null,
      edition: "open",
      preservesKeys: ["control", "menu_alias", "persistence"],
    });
    expect(dry.themeDirs).toEqual([
      {
        id: FIXTURE_ID,
        files: 1,
        bytes: Buffer.byteLength(THEME_TEXT),
        action: "new",
      },
    ]);
    expect(await readFile(configPath, "utf8")).toBe(original);

    const first = await installArchive({ archive, target, backupDir: backups });
    expect(first).toMatchObject({
      installed: true,
      configAction: "update",
      dryRun: false,
    });
    expect(first.backupId).toEqual(expect.any(String));
    expect(
      await readFile(
        path.join(ventoy, "themes", FIXTURE_ID, "theme.txt"),
        "utf8",
      ),
    ).toBe(THEME_TEXT);
    const firstConfig = await readFile(configPath, "utf8");
    expect(firstConfig).toContain("// operator note");
    expect(parseJson(firstConfig)).toEqual({
      control: [{ VTOY_MENU_TIMEOUT: "12" }],
      menu_alias: [{ key: "A", alias: "Tools" }],
      theme: {
        file: [`/ventoy/themes/${FIXTURE_ID}/theme.txt`],
        display_mode: "GUI",
        default_file: 1,
      },
      persistence: [],
    });
    const record1 = JSON.parse(
      await readFile(
        path.join(backups, first.backupId as string, "record.json"),
        "utf8",
      ),
    );
    expect(record1).toMatchObject({
      ventoyJsonExisted: true,
      installedThemeDirs: [FIXTURE_ID],
      replacedThemeDirs: [],
      beforeSha256: digest(original),
    });

    const second = await installArchive({
      archive,
      target,
      backupDir: backups,
    });
    expect(second.configAction).toBe("unchanged");
    expect(second.backupId).not.toBe(first.backupId);
    expect(second.themeDirs[0]?.action).toBe("replace");
    expect(await readFile(configPath, "utf8")).toBe(firstConfig);

    const back2 = await restoreBackup({
      target,
      backup: second.backupId as string,
      backupDir: backups,
    });
    expect(back2).toMatchObject({
      restored: true,
      restoredConfig: true,
      restoredThemes: [FIXTURE_ID],
      removedThemes: [],
    });
    expect(
      await readFile(
        path.join(ventoy, "themes", FIXTURE_ID, "theme.txt"),
        "utf8",
      ),
    ).toBe(THEME_TEXT);

    const back1 = await restoreBackup({
      target,
      backup: first.backupId as string,
      backupDir: backups,
    });
    expect(back1).toMatchObject({
      restored: true,
      restoredConfig: true,
      restoredThemes: [],
      removedThemes: [FIXTURE_ID],
    });
    expect(await readFile(configPath, "utf8")).toBe(original);
    await expect(
      readFile(path.join(ventoy, "themes", FIXTURE_ID, "theme.txt"), "utf8"),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("creates ventoy.json on a fresh partition and rolls back a created config without requiring it to pre-exist", async () => {
    const archive = await writeFixture(sandbox, "fresh.zip", fixtureMap());
    const target = path.join(sandbox, "fresh-usb");
    const ventoy = path.join(target, "ventoy");
    const backups = path.join(sandbox, "fresh-backups");
    await mkdir(ventoy, { recursive: true });
    const dry = await installArchive({
      archive,
      target,
      backupDir: backups,
      dryRun: true,
    });
    expect(dry.configAction).toBe("create");
    expect(
      await readFile(path.join(ventoy, "ventoy.json"), "utf8").catch(
        () => null,
      ),
    ).toBeNull();
    const installed = await installArchive({
      archive,
      target,
      backupDir: backups,
    });
    expect(installed.configAction).toBe("create");
    const config = JSON.parse(
      await readFile(path.join(ventoy, "ventoy.json"), "utf8"),
    );
    expect(config.theme.file).toEqual([
      `/ventoy/themes/${FIXTURE_ID}/theme.txt`,
    ]);
    const restored = await restoreBackup({
      target,
      backup: installed.backupId as string,
      backupDir: backups,
    });
    expect(restored).toMatchObject({
      restored: true,
      restoredConfig: false,
      removedThemes: [FIXTURE_ID],
    });
    expect(
      await readFile(path.join(ventoy, "ventoy.json"), "utf8").catch(
        () => null,
      ),
    ).toBeNull();
  });

  it("refuses to overwrite newer config edits during restore unless explicitly forced", async () => {
    const archive = await writeFixture(sandbox, "newer.zip", fixtureMap());
    const target = path.join(sandbox, "newer-usb");
    const ventoy = path.join(target, "ventoy");
    const backups = path.join(sandbox, "newer-backups");
    await mkdir(ventoy, { recursive: true });
    const original = '{\n  "control": [{"VTOY_MENU_TIMEOUT":"20"}]\n}\n';
    await writeFile(path.join(ventoy, "ventoy.json"), original);
    const installed = await installArchive({
      archive,
      target,
      backupDir: backups,
    });
    const newer = (
      await readFile(path.join(ventoy, "ventoy.json"), "utf8")
    ).replace("20", "30");
    await writeFile(path.join(ventoy, "ventoy.json"), newer);
    await expect(
      restoreBackup({
        target,
        backup: installed.backupId as string,
        backupDir: backups,
      }),
    ).rejects.toThrow(/changed since this installation/);
    expect(await readFile(path.join(ventoy, "ventoy.json"), "utf8")).toBe(
      newer,
    );
    const forced = await restoreBackup({
      target,
      backup: installed.backupId as string,
      backupDir: backups,
      force: true,
    });
    expect(forced.restored).toBe(true);
    expect(await readFile(path.join(ventoy, "ventoy.json"), "utf8")).toBe(
      original,
    );
  });
});
