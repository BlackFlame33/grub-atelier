# 架构

GRUB ATELIER 把一份类型化主题规格编译为 PNG/PF2 资产、GRUB [theme.txt](https://www.gnu.org/software/grub/manual/grub/html_node/Theme-file-format.html)、Ventoy 预设和可校验的发布 ZIP。主题没有运行时脚本：GRUB 读取 `theme.txt` 并绘制位图，Ventoy 提供菜单项并展开运行时变量。

本文只描述公开仓库的 Open Edition。源码里还有依赖额外素材的 `archive` 分支，那些素材不随仓库分发，本文不展开。英文次级参考：[Architecture](en/ARCHITECTURE.md)。

## 数据流

```text
ThemeSpec × LayoutSpec × Edition
        ├─ 主题渲染：SVG → resvg → PNG → sharp 合成
        ├─ 九宫格切片 → assets/*.png
        ├─ 字体请求 → grub-mkfont → 缓存的 PF2
        └─ renderThemeTxt() → theme.txt
                              │
                 .cache/build/<edition>/ventoy/themes/<id>/
                              │
预设 + manifest.json + 确定性 ZIP → dist/public/*.zip、SHA256SUMS.txt
                              │
        loadPackageArchive → verifyReleaseZip → 安装器 / 备份
```

公开构建的视觉资产由源码生成：背景、39 张切片、`theme.txt` 和 3 个 PF2 都写进构建暂存区。源树中没有手工编辑的发布二进制。

## 源码地图

| 模块 | 职责 |
| --- | --- |
| `src/core/types.ts` | 调色板、菜单几何、标签位置、字体请求、布局等纯类型，无 I/O。 |
| `src/themes/rhodes.ts`、`src/themes/talos.ts`、`src/themes/index.ts` | 两套主题在两种分辨率下的设计规格；可变视觉 token 集中在这里。 |
| `src/render/svg.ts` | 类型化 SVG 基元；resvg 只用显式列出的展示字体做栅格化，不依赖浏览器。 |
| `src/render/rhodes.ts`、`src/render/talos.ts` | Open Edition 的矢量绘制，返回背景 PNG 与切片资产。 |
| `src/render/slices.ts` | 九宫格裁切与导出；角像素不缩放。 |
| `src/fonts/pf2.ts` | 解析字体请求，缓存并调用 `grub-mkfont`，拒绝失败或过小的输出。 |
| `src/grub/theme.ts` | 纯函数生成 `theme.txt`。 |
| `src/ventoy/preset.ts` | 单风格与双主题预设、主题目录和字体路径。 |
| `src/ventoy/zip.ts` | 基于 fflate 的确定性 ZIP 读写。 |
| `src/build/build.ts` | 渲染、暂存、打包、manifest、README 与校验和表。 |
| `src/verify/check.ts` | 对成品 ZIP 和输出目录做独立检查。 |
| `src/installer/archive.ts` | 归档读取、路径检查与 manifest 校验。 |
| `src/installer/install.ts` | 目标检查、JSONC 合并、备份、安装、恢复。 |
| `src/installer/main.ts`、`src/installer/cli.ts` | 安装器 CLI；esbuild 打成单个 ESM 文件。 |
| `src/cli.ts` | 开发入口：build、verify，并转发安装器命令。 |
| `scripts/audit-public.mjs` | 公开树审计，独立于 TypeScript 构建。 |

## 版式与主题 token

两套主题各有 1920×1080 与 1280×720 的原生布局。下表的菜单区写作 `(x, y) 宽×高`，单位是像素。

| 主题 / 档位 | 菜单区 | 行高 / 间距 / 内边距 | 字号：菜单 / 信息 / 热键 | 进度条 `(x, y) 宽×高` |
| --- | --- | --- | --- | --- |
| Rhodes 1080 | `(1136,318) 688×520` | 58 / 8 / 18 | 32 / 22 / 18 | `(1136,856) 688×28` |
| Rhodes 720 | `(760,212) 460×355` | 40 / 5 / 14 | 24 / 16 / 12 | `(760,570) 460×22` |
| Talos 1080 | `(96,360) 840×536` | 60 / 8 / 20 | 32 / 22 / 18 | `(96,914) 840×26` |
| Talos 720 | `(64,240) 560×355` | 40 / 5 / 14 | 24 / 16 / 14 | `(64,610) 560×20` |

- Rhodes 调色板：ink `#071116`，slate `#0B1C24`，bone `#F1F3EC`，muted `#8AA6A9`，主色 `#63E6D6`，强调色 `#FF6B35`，cool `#2D7F93`。展示标题 Rajdhani 600，小字 IBM Plex Mono 500，菜单 Noto Sans SC。
- Talos 调色板：ink `#171912`，slate `#25291F`，bone `#F1EAD7`，muted `#A8A78D`，主色 `#F2D64A`，强调色 `#E8643B`，cool `#3FB8A5`。展示标题 Barlow Condensed 700，小字 IBM Plex Mono 500，菜单 Noto Sans SC。
- 同一份规格还定义终端框、六个运行时标签的坐标，以及右上角版本行的位置和颜色。两套主题都用 `ventoy_left: 77%`、`ventoy_top: 2%`；颜色分别是 `#7EA8AA` 和 `#AAA988`。具体值见 `src/themes/`。

Rhodes 的 Open 背景是程序绘制的 PRTS 信号研究：同心环、径向刻度、星场、心电描记和定位标记，标题块贴近右侧菜单列。Talos 的 Open 背景是矢量测绘装置：青色扫描线行星盘、层叠山脊、四角罗盘星、锈橙环行星、轨道线、刻度、细网格和警示条；标题用 Barlow Condensed，遥测文字用 IBM Plex Mono。两套主题共用以下切片：menu、item、select、terminal_box 各 9 张，slider 为 c、n、s 三张，共 39 张。GRUB 拉伸九宫格的边和中心，角像素保持原尺寸。

## 字体流水线

`ThemeLayout` 携带完整的 GRUB face 名和像素值：`itemFont`、`infoFont`、`hotkeyFont` 及 `*Px`。菜单用 Noto Sans SC Medium，信息与热键用 Noto Sans SC Regular。`pf2Requests()` 解析并收集选中布局的 `(weight, px)` 请求；构建对每个请求执行 `grub-mkfont -s <px> -o <out.pf2> -n <face name> <source.otf>`，输出名与 `theme.txt` 中引用的一致。

PF2 缓存在 `.cache/pf2/NotoSansSC-<weight>-<px>.pf2`。已有文件大于 1024 字节才复用；新输出也要通过同一大小门槛，失败时写临时诊断文件并抛出含所缺工具和修复提示的错误。主题内的文件名是 `<key>-menu-<px>.pf2`、`<key>-info-<px>.pf2`、`<key>-hotkey-<px>.pf2`。

单风格包构建两档布局，共 3×2 = 6 个字体请求；双主题包是两个 1080 主题各 3 个，也是 6 个。菜单、信息、热键分字号有实际原因：Rhodes 的菜单栏只有 688 px（1080 档），热键提示串在 1080 和 720 都曾因共用信息字号而溢出。最终热键字号为 18 / 12（Rhodes 1080 / 720）和 18 / 14（Talos）。

`grub-mkfont` 只在 `npm run build:*` 时运行，测试不调用它。Linux 直接执行；Windows 走 `wsl.exe -d <distro> -u root -- grub-mkfont …`，`GRUB_ATELIER_WSL_DISTRO` 可覆盖默认的 `Ubuntu-24.04`。运行时不需要 fontconfig、Python 或系统 CJK 字体，也不需要 Node.js；发布包已带 PF2。

## theme.txt 约定

`renderThemeTxt(spec, layout)` 是纯函数。输出有以下几项约定。

- 全局标量全部加双引号，包括 `desktop-image`、`desktop-color`、`title-text`、`terminal-box`、`terminal-font` 和 `terminal-left/top/width/height`。`+ boot_menu` 的几何是裸数字。未加引号的全局数字会让 Ventoy 1.1.19 报 `property value invalid; enclose literal values in quotes ("); missing separator after property name`，相关形式由测试锁定。
- `desktop-image` 为 `"background.png"`，`title-text` 是一个空格，标题已画进背景。`+ boot_menu` 使用 `menu_*.png`、`item_*.png`、`select_*.png`、`slider_*.png`，并设 `scrollbar = true`、`scrollbar_width = 10`、`scrollbar_slice = center`。
- `+ progress_bar` 的 id 是 `__timeout__`，文字是 `@TIMEOUT_NOTIFICATION_SHORT@`，使用 `infoFont` 以及调色板里的 `text_color`、`fg_color`、`bg_color`、`border_color`。不要写 `bar_style` 或 `highlight_style`：赋 `"*"` 而没有匹配 pixmap 时，Ventoy 只画倒计时文字，不画条；省略两项后按实色字段绘制。校验拒绝这两项赋值。
- 六个 `+ label` 各绑定一个运行时变量，位置和颜色来自版式 token。`@VTOY_HOTKEY_TIP@` 用热键字体，其余用信息字体。变量为空时不显示内容。
- 右上角版本行由 `ventoy_left`、`ventoy_top`、`ventoy_color` 控制。Ventoy 1.1.19 拒绝 `ventoy_top: "2.7%"` 并报 `error: unrecognized number.`，所以预置用整数 `2%`；`ventoy_left` 是 `77%`。
- `theme.txt` 不含 GRUB 命令、模块、`loadfont` 或 hook。字体由 Ventoy 按 JSON 预设注册。

### 运行时变量

| 变量 | Ventoy 1.1.19 显示 | 触发 / 说明 |
| --- | --- | --- |
| `VTOY_HOTKEY_TIP` | `L:Language F1:Help F2:Browse F3:TreeView F4:Localboot F5:Tools F6:ExMenu` | 菜单显示时存在；最长，重点检查溢出。 |
| `VTOY_MEM_DISK` | `[Memdisk]` | 按 `d`。 |
| `VTOY_ISO_RAW` | `Compatible Mode` | 按 `i`；变量名沿用旧称。 |
| `VTOY_GRUB2_MODE` | `GRUB2 Mode` | 按 `r`。 |
| `VTOY_WIMBOOT_MODE` | `WIMBOOT Mode` | 按 `w`。 |
| `VTOY_ISO_UEFI_DRV` | `UEFI FS` | 按 `u`。 |

这些按键只验证了界面提示能显示；没有据此验证 WIMBOOT、memdisk、GRUB2 模式或 EFI 驱动实际引导。[兼容性记录](COMPATIBILITY.md) 只采用公开的 Open Edition 证据。

## 预设策略

Ventoy 的 `theme.file` 可以是单个路径或数组。`default_file: 1` 取第一项；`default_file: 0` 由 Ventoy 在候选中决定。`resolution_fit: 1` 会用实际显示尺寸匹配完整路径里的尺寸 token，所以生成的主题目录名始终包含小写的 `1920x1080` 或 `1280x720`。

| 预设 | `theme.file` 条目 | `default_file` | `resolution_fit` | `gfxmode` | 版本行取用 |
| --- | --- | --- | --- | --- | --- |
| 单风格 | 同风格 1080、720 | 0 | 1 | `1920x1080,1280x720` | 该风格 1080 布局 |
| 双主题 | Rhodes 1080、Talos 1080 | 1（Rhodes） | 未设置 | `1920x1080` | Rhodes 1080 布局 |

`fonts` 为每个主题登记 menu、info、hotkey 三个 PF2：单风格两个主题目录共 6 个，双主题两个主题共 6 个。主题根为 `/ventoy/themes/<id>`。公开预设都不含 `control`，测试断言这一点；自动倒计时需要用户自己往 `ventoy.json` 添加，主题只提供 `__timeout__` 进度条定义。

## 安装器

### 归档校验

`loadPackageArchive()` 将整个 ZIP 读入内存，经 fflate 解包并逐条检查。大小上限：压缩包 128 MiB；fflate 报告的单条目原始大小 256 MiB；累计展开 256 MiB。条目路径必须是相对路径，拒绝空段、`.`、`..`、反斜杠、盘符、NUL 和开头的 `/`。

`manifest.json` 必须是对象，`schema` 为 `grub-atelier.release/1`，`edition` 为 `open` 或 `archive`，并带 `files`、`preset`、`themes`。`files` 里每一项都要求有字节数、64 位小写十六进制 SHA-256，且在 ZIP 中存在并匹配；除 `manifest.json` 之外的未登记条目会被拒绝。预设必须位于 `presets/`、以 `.ventoy.json` 结尾，并含 `theme.file`；主题 id 只能是 `[a-z0-9][a-z0-9-]{1,80}`，路径必须是 `/ventoy/themes/<id>/theme.txt`；每个被列出的主题都要有 `theme.txt`，每个主题目录都要被预设引用。

这是对发布包完整性的检查，不是签名，也不证明来源。请从项目的 Release 下载公开包。

### 目标检查

`--target` 经 `path.resolve` 和 `realpath` 后必须是已存在的目录。拒绝 `VTOYEFI` 目录名或同名卷标：它是 EFI 分区，不是数据分区。还拒绝 Windows 的系统盘根目录，以及 `/`、`/boot`、`/boot/efi`、`/etc`、`/usr`、`/var`、`/bin`、`/sbin`、`/lib`、`/lib64`。

Windows 上通过 PowerShell CIM 读取盘符卷标。卷标是 `VENTOY` 时，接受还没有 `ventoy/` 目录的新数据分区；其他情况下必须已有 `ventoy/` 目录才能通过。`ventoy/` 若存在，必须是非符号链接的真实目录；`ventoy.json` 若存在，必须是普通文件。检查只覆盖这两层，不递归扫描主题目录里的符号链接。

`--dry-run` 会完成校验与规划，返回 `dryRun: true`，不写入文件，也不创建备份；真实写入前仍会执行同样检查。

### 备份、写入与回滚

备份根目录优先级是 `--backup-dir`、环境变量 `GRUB_ATELIER_BACKUP_DIR`、`~/.grub-atelier/backups`。每次安装生成带 UTC 时间前缀和 6 位十六进制随机后缀的 id，目录含 `record.json`，有旧配置时还有 `ventoy.json.before`，被替换的旧主题放在 `themes/<id>/`。`record.json` 记录归档名与 SHA-256、目标根、安装前配置是否存在、前后配置哈希，以及本次涉及和替换的 theme id。备份不会在安装后自动删除。

主题先写入目标下的 `.grub-atelier-staging-<id>/`，再逐目录把旧目录移到暂存区、把新目录 rename 到位。新配置用同目录临时文件加 rename 写入。替换阶段出错时执行尽力回滚并保留备份：有旧主题就拷回，没有就移除新目录；若配置尚未写入，则恢复旧配置或删除本次新建的配置。错误以 `Installation failed and was rolled back on a best-effort basis:` 开头。

### JSONC 合并

`mergeThemeDocument()` 先去掉输入开头的 BOM；空白文件视为 `{}`。它接受注释和尾逗号，根必须为对象；非空但解析失败时直接拒绝，报 `Existing ventoy.json is not valid JSON/JSONC; refusing to edit it. Fix the file first (a backup is never modified).`。

合并通过 `jsonc-parser` 的 `modify` 只替换 `theme`，使用 2 空格缩进并沿用原文的换行风格，保留注释及其他键，末尾补换行后重新解析确认。若合并结果与原文哈希相同，配置内容保持原样，不做无意义的改写。BOM 会被移除。

### 恢复

`restore --target <挂载点> --backup <id>` 会重新检查目标，读取 `record.json`，验证目标根与记录一致、主题 id 合法。随后计算当前 `ventoy.json` 的 SHA-256；若与记录里的 `afterSha256` 不同且没有 `--force`，则报 `ventoy.json changed since this installation. Refusing to overwrite newer edits; re-run restore with --force to restore the backed-up configuration.`，不覆盖后续编辑。

实际恢复时，把 `installedThemeDirs` 中的现有主题目录移入恢复暂存区；只在 `replacedThemeDirs` 中且备份存在旧目录时拷回旧主题，否则该主题保持移除。`ventoy.json` 原本存在就原子写回 `ventoy.json.before`，原本不存在就删除。`--dry-run` 只返回计划。恢复流程只核对 record 结构、目标、id 和当前配置哈希；它不校验备份内主题文件的内容哈希，也不拿 `beforeSha256` 与保存的旧配置比较。需要时请自行核对备份文件。

### 独立运行

`npm run bundle` 用 esbuild 生成 `dist/bin/install.mjs`：单个 ESM 文件，只依赖 Node.js 内置模块（fflate 和 jsonc-parser 编进产物）。发布包把它放在 `tools/grub-atelier-install.mjs`，从解压目录运行时不需要 `npm install`。入口支持 `install`、`restore`、`backups`、`doctor`、`help`；`doctor` 报告 Node 版本、平台/架构和备份根目录。

常用命令：

```text
node tools/grub-atelier-install.mjs install --archive <release.zip> --target <mount> [--dry-run]
node tools/grub-atelier-install.mjs restore --target <mount> --backup <id> [--dry-run] [--force]
node tools/grub-atelier-install.mjs backups
node tools/grub-atelier-install.mjs doctor
```

## 打包与校验

`npm run build:public` 在 `dist/public/` 生成三个 ZIP 和 `SHA256SUMS.txt`：Rhodes 单风格、Talos 单风格各含 1920×1080 与 1280×720 两个主题目录；dual 包含两套 1080 主题。每个主题目录恰好 44 个文件：`theme.txt`、`background.png`、3 个 PF2、39 张切片。ZIP 还带一个预设、根 `LICENSE` 与 `README.txt`、`manifest.json`、四份 `licenses/OFL-*.txt`，以及存在 `dist/bin/install.mjs` 时的安装器。

`manifest.json` 由构建写出，不手改。`edition` 是 `open`，`version` 是 `1.0.0`，`target` 为 `Ventoy 1.1.19 / GNU GRUB gfxmenu`，`files` 覆盖除自身以外的所有条目。`SHA256SUMS.txt` 每行是 `<sha256>  <zip>`。

ZIP 条目按路径排序，压缩级别 6，mtime 传 `new Date(2026, 11, 20, 12, 0, 0)`。这个时间按本地时区构造，源码没有显式归一 Unix 权限或锁定 UTC 瞬时值；测试覆盖“插入顺序不影响字节”，没有声称跨时区、跨平台逐字节一致。

`verifyReleaseZip()` 先走 `loadPackageArchive()`，再独立读条目：检查 `target` 含 `Ventoy 1.1.19`、LICENSE 与 README.txt、每个主题 44 个文件、`theme.txt` 的关键结构、六变量各出现一次、PNG 可解码且尺寸正确、九宫格与 slider 齐全、每个主题 3 个大于 1024 字节的 PF2、预设引用的主题路径与字体都存在。`verifyOutputDir()` 先核对目录里的 ZIP 集合与 `SHA256SUMS.txt`，再逐个重算哈希并做上述校验。

公开检查命令见 [验证记录](VERIFICATION.md)：`npm run verify` 检查三个公开 ZIP；`npm run check` 运行 Biome、TypeScript 严格检查和 Vitest；`npm run audit:public` 用 `git ls-files --cached --others --exclude-standard -z` 枚举待公开文件，位图白名单只有四张 Open Edition 运行截图，并断言必要的忽略规则。`scripts/vm-smoke.sh` 是 root 下手动执行的 Linux VM 冒烟脚本，属于辅助手段，不是自动验收。

## 扩展

- 新增分辨率：在两套主题的 `ThemeSpec` 里补完整 `LayoutSpec`，更新 `RESOLUTIONS` 和受影响的计数、测试，按新画布重新出图并生成原生布局。不要直接缩放 1080 缩略图；用真实字串测 GRUB 字体宽度。
- 新增主题：补 `ThemeSpec`、纯渲染器、预设接线、验证证据和许可分类。`generated` 与设计 token 应放在规格层，渲染器不各自维护一套颜色。
- 更新 Ventoy 基线：同时改中英文兼容性文档，用实际运行时截图更新验证证据，重跑数值、变量和字体检查。`ventoy_top` 的小数百分比和无效 pixmap 名是两个已经确认的解析器陷阱。
