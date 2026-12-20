# 验证记录

英文版：[VERIFICATION.md](en/VERIFICATION.md)

记录日期：2026-12-21（Asia/Shanghai）。目标运行时：Ventoy 1.1.19。本地结果仅来自公开仓库、Open Edition 和公开测试夹具；仓库附工作流文件，外部 CI 是否运行及结果不属于本文记录。

## 复现

```bash
npm ci
npm run build:public
npm run check
npm run verify
npm run audit:public
```

环境：Node.js ≥22.18（本次 24.15.0）、npm、Git 和 `grub-mkfont`（GRUB 2.12）。依赖版本由 `package-lock.json` 锁定，字体已在 `assets/fonts/`。

`npm run build:public` 打包命令行安装器并构建 Open Edition，成品写到 `dist/public/`。`npm run check` 依次运行 Biome、`tsc --noEmit` 和 Vitest，不写发布产物。`npm run verify` 从磁盘读取已生成的 ZIP 和校验和清单。`npm run audit:public` 扫描 Git 会看到的候选文件，即已跟踪文件加上未忽略的未跟踪文件。

## 检查结果

| 检查 | 结果 |
| --- | --- |
| Biome 2.6.11 | 通过；`Checked 34 files`，`No fixes applied.` |
| TypeScript 5.9.3 `--noEmit` | 通过；零诊断。配置为 strict、`verbatimModuleSyntax`、`noUncheckedIndexedAccess`、ESM。 |
| Vitest 3.2.7 | 通过；公开范围 4 个文件、44 项：theme-contract 18、packaging 14、public-boundary 11、release-artifacts 1。成品用例在存在 `dist/public/SHA256SUMS.txt` 时运行，否则自动跳过。 |
| `npm run verify` | 通过；3 个公开 ZIP。 |
| `npm run audit:public` | 通过；0 个问题，白名单位图恰为 4 张。 |

## 主题契约测试（18 项）

- 两套主题各有闭合调色板：颜色都是大写 `#RRGGBB`，并包含 `primary`。2 个主题 × 2 档分辨率共 4 套布局；画布、菜单、终端和进度条的边界与原生分辨率一致，8 行菜单项加 7 个行距仍可容纳，菜单字号不超过行高减内边距。
- 六个状态槽都在画布内，底边至少留 4 px，且无重复槽位。同一行的槽位水平间距至少 200 px，同一列相邻槽位纵向间距至少 `infoFontPx`。热键字体为 Noto Sans SC Regular，小于信息字号且不小于 12 px；720p 下 Rhodes 为 12 px，Talos 为 14 px。
- `theme.txt` 的终端几何量带引号，引用 `background.png`、`boot_menu` 九宫格、`scrollbar` 和 `__timeout__` 进度条，不出现 `bar_style` 或 `highlight_style` 赋值。六个 `@VTOY_*@` 各出现一次；六个 `+ label` 顺序固定，只有热键标签使用较窄字体。
- 同一输入重复生成，文本和字节一致。

## 打包与安装器测试（14 项）

- 双主题预设只列两个 1920×1080 主题，Rhodes 在前，`default_file: 1`，`gfxmode: "1920x1080"`，不写 `resolution_fit`。单风格预设按 1920×1080、1280×720 排列，`default_file: 0`，`resolution_fit: 1`，`gfxmode: "1920x1080,1280x720"`。两类预设都注册 6 个不重复且可解析的 PF2，`ventoy_top` 为整数百分比 `2%`，不带 `control` 或 `VTOY_MENU_TIMEOUT`。
- ZIP 的条目顺序和时间固定，插入顺序不影响结果；中文文件名与二进制载荷可往返。
- JSONC：`null` 文档生成只含 `theme` 的新配置；遇到 BOM、CRLF、注释以及 `control`、`menu_alias`、`persistence` 等无关键时保留原内容，只合并 `theme`；非法 JSON 或根类型不是对象时拒绝；重复合并不改字节。
- 夹具归档按 manifest 逐项校验大小与 SHA-256，篡改的内容和 manifest 之外的额外文件都会被拒绝。
- 安装器拒绝普通目录、不存在的目标和 `VTOYEFI` 分区；`--dry-run` 不写文件。
- 在临时 Ventoy 布局上实际安装：只更新 `theme`，保留注释和无关字段；第二次安装报告配置未变并生成替换备份。恢复第二代回到上一代内容；恢复第一代会移除该次安装新增的主题和原本不存在的配置。若安装后配置又被改动，恢复默认拒绝，只有 `--force` 才覆盖。
- 测试临时目录在结束后删除。

## 公开边界测试（11 项）

- 用例允许源码、文档、OFL 字体和四张 Open Edition 截图；拒绝私有或生成目录、ZIP、官方来源文件名、未批准位图、路径穿越、类似令牌的字符串和本机工作站路径。已知官方插画原图另有内容哈希拦截断言。
- `npm run audit:public` 扫描 Git 候选集，检查路径、ZIP、私有文件名、位图白名单、内容哈希、凭据模式与本机路径，并要求 `.gitignore` 和 `LICENSE` 存在。测试还会实际枚举候选集，确认没有忽略的私有或生成目录。
- 这些检查只覆盖 Git 候选文件，不替代人工审阅或 Git 历史清理。发现私有材料进入公开面时，按 [SECURITY.md](../SECURITY.md) 处理。

## 公开成品

下表与 `dist/public/SHA256SUMS.txt` 一致（行序相同）。`dist/public/` 被 `.gitignore` 排除，不提交到仓库。

| 归档 | 字节 | SHA-256 |
| --- | ---: | --- |
| `dual-1920x1080-open-ventoy-v1.0.0.zip` | 10,259,413 | `1f7b2f89e3a87ec6ddcd79417c519f7fbe84221d367041f87abcd894c1aa45b0` |
| `rhodes-prts-open-ventoy-v1.0.0.zip` | 8,496,106 | `09b925c20f6ae0e489e18bb47f80f11bfd9805dbf1a55946e4e6a25cf9f4de89` |
| `talos-survey-open-ventoy-v1.0.0.zip` | 8,568,024 | `df86c409dc6c783205a7d260174417f9e325f7e8886662c8e26a7d91a3a00590` |

`npm run verify` 从磁盘读取这三个 ZIP 并核对：

- `dist/public/SHA256SUMS.txt` 每行由 64 位小写十六进制哈希、两个空格和 `.zip` 文件名组成；目录中的 ZIP 集合与清单完全一致，重算的哈希一致。
- `manifest.json` 使用 `grub-atelier.release/1`，`edition` 为 `open`，目标说明含 `Ventoy 1.1.19`；清单条目的路径存在，字节数和 SHA-256 相等。
- 每个主题有 44 个文件；背景 PNG 为对应的 1920×1080 或 1280×720 并能解码；39 张九宫格与滑块 PNG 可解码；3 个 PF2 均大于 1024 字节。`theme.txt` 包含所需引用，六个占位符各出现一次；预设中的主题路径和字体引用都指向同一主题的条目。
- 三个 ZIP 均为 97 个条目，对应 `single-rhodes`、`single-talos`、`dual`；所有报告都是 `edition: "open"`，主题 ID 仅含 Open Edition。

```text
ZIP（97 个条目，固定时间戳和顺序）
├── ventoy/themes/：2 个主题 × 44 文件 = 88
│   └── 每主题：theme.txt 1、background.png 1、fonts/ 3、PNG 切片与滑块 39
│       └── 切片与滑块：menu 9、item 9、select 9、terminal_box 9、slider 3
├── presets/<name>.ventoy.json：1
├── tools/grub-atelier-install.mjs：1
├── manifest.json：1
├── README.txt：1
├── LICENSE：1
└── licenses/OFL-*.txt：4
```

## 公开截图与运行时边界

公开仓库中的位图白名单只有以下四张，均为 QEMU/OVMF 下 Ventoy 1.1.19 UEFI 菜单的帧缓冲截图，不是设计稿：

- [open-rhodes-1920x1080.png](screenshots/open-rhodes-1920x1080.png)：Rhodes，1920×1080 默认启动菜单。
- [open-talos-1920x1080.png](screenshots/open-talos-1920x1080.png)：Talos，1920×1080，经 F5 Theme Select 切换。
- [open-rhodes-1280x720.png](screenshots/open-rhodes-1280x720.png)：Rhodes，1280×720。
- [open-talos-1280x720.png](screenshots/open-talos-1280x720.png)：Talos，1280×720。

两张 720p 截图通过测试盘的 `gfxmode` 设为 `1280x720` 得到；同一帧内可见热键提示行和 `[Memdisk]`、`Compatible Mode`、`GRUB2 Mode`、`WIMBOOT Mode`、`UEFI FS` 五个状态标签，未遮挡菜单。该设置不改变单风格包的发布预设（`gfxmode: "1920x1080,1280x720"`、`resolution_fit: 1`），也不代表已测试物理 720p 显示器的 EDID 协商。

已知边界：Ventoy 1.1.19 对小数形式的 `ventoy_top` 报 `unrecognized number`，公开预设使用整数 `2%`。

公开运行证据仅限于上述四张截图，即 QEMU/OVMF 下 Ventoy 1.1.19 UEFI 的 1920×1080 菜单实拍，以及测试盘强制 `gfxmode=1280x720` 的 720p 截图；其余检查是公开源码与公开测试夹具上的静态检查或自动化测试。

## 未验证范围

物理 U 盘性能、各厂商固件与 Secure Boot 策略、其他分辨率或宽高比、其他 Ventoy 版本、Windows/WinPE、memdisk 或 ISO EFI 驱动的实际引导、完整操作系统安装，以及远端 GitHub Actions 或签名发布。本记录不构成物理硬件矩阵。
