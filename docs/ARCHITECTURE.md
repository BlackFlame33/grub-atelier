# 架构

[English reference](en/ARCHITECTURE.md)

GRUB ATELIER 3.0.0 将主题规格、版式和插画编译为可安装的 Ventoy gfxmenu 主题包。公开构建有两套主题：Rhodes 的 FROST DOCK 与 Endfield 的 SIGNAL FIELD。本文描述 Open Edition 和自备插画构建（custom）；archive 依赖构建者另行提供的授权素材，不在公开仓库范围。

## 数据流

```text
ThemeSpec.layoutFor(width, height) -> ThemeLayout + Edition / Artwork
  -> renderFrostDock / renderSignalField
     background.png + 39 张切片 + theme.txt
  -> 收集 itemFont / infoFont / hotkeyFont / progressFont
  -> 共享 PF2 bank + Ventoy 预设 + manifest + licenses + 安装器
  -> 确定性 ZIP + SHA256SUMS.txt
ZIP -> 安装器写入 Ventoy 数据分区 -> GRUB 启动时读取 theme.txt
```

布局是纯函数：同一尺寸总得到同一份 `ThemeLayout`。渲染器、`theme.txt` 生成器和验证器都从它取坐标、字号与颜色。15 个目录名中的分辨率只是画布尺寸，每个尺寸都有对应的版式，不靠缩放 1080p 位图。

## 源码

| 位置 | 职责 |
| --- | --- |
| `src/core/types.ts` | 分辨率目录、ThemeSpec、ThemeLayout 与构建类型 |
| `src/themes/rhodes.ts`、`src/themes/endfield.ts` | 两套主题的 token、`layoutFor()` 与 15 项 `layouts` |
| `src/render/frost-dock-geometry.ts`、`src/render/signal-field-geometry.ts` | FROST DOCK / SIGNAL FIELD 的响应式几何 |
| `src/render/frost-dock.ts`、`src/render/signal-field.ts` | 背景、插画、切片与装饰栅格化 |
| `src/render/topography.ts` | SIGNAL FIELD 的确定性连续地形场与等高线追踪 |
| `src/render/slices.ts`、`src/render/svg.ts` | 九宫格切片与 resvg / Sharp 输出 |
| `src/render/custom-art.ts` | 只读载入自备图并记录来源信息 |
| `src/fonts/pf2.ts` | 解析字体描述、调用 `grub-mkfont`、缓存并命名 PF2 |
| `src/grub/theme.ts` | 生成 GRUB gfxmenu 的 `theme.txt` |
| `src/ventoy/preset.ts`、`src/ventoy/zip.ts` | 主题目录名、Ventoy 预设与确定性 ZIP |
| `src/build/build.ts` | 渲染、共享字库、打包与清单 |
| `src/verify/check.ts` | 发布包内容、尺寸、哈希与引用检查 |
| `src/installer/` | 包校验、目标检查、备份、JSONC 合并与恢复 |

## 分辨率与几何

`RESOLUTIONS` 及 `gfxmode` 使用同一顺序：

```text
3840x2160, 3440x1440, 2560x1440, 2560x1080, 1920x1200, 1920x1080,
1600x1200, 1600x900, 1366x768, 1280x840, 1280x800, 1280x720,
1024x768, 800x600, 640x480
```

`REFERENCE_RESOLUTION` 是 1920x1080。`ThemeSpec.layouts` 覆盖 15 个目录项，`layoutFor(width, height)` 用同一套公式生成它们；`parseResolution` 接受 320x240 至 7680x4320。命令行 `--resolutions` 只接受目录内的 15 个值。

每个 `ThemeLayout` 包含菜单矩形、行高、行距、内边距、四类运行时字体及其字号、六个标签槽、进度条、终端框和 Ventoy 标题位置。构建用它决定 GRUB 绘制的控件，也用它生成同尺寸的背景与切片。

### FROST DOCK

`frostDockResponsiveGeometry(width, height)` 保留 1920x1080 与 1280x720 两套旧网格，作为其余尺寸的基线。其他尺寸令 `s = height / 1080`：`small`（宽高比小于 1.5 且高度小于 680）简化装饰，`small` 与 `compact`（宽高比小于 1.5）把右栏贴近右缘，`ultra`（宽高比大于 2.2）加宽栏与插画，其余为 `standard`。

`small` 的菜单字号从 20 起随高度增加，信息与进度字号按 `s` 缩放后取整并设下限。其他非基线尺寸的菜单、信息、进度字号分别按 30、20、18 乘 `s` 取整。热键字号按列宽反推，下限为 10，`small` 的上限为 18，其他尺寸上限为 18 乘 `s`。`standard` 的 16:9 尺寸使用固定左距，其余贴右。

### SIGNAL FIELD

`signalFieldPlan(width, height)` 同时提供背景几何和运行期布局；`signalFieldBoundaryX` 定位纸面与舞台的斜切边界。宽高比从 16:10 到 4:3 时，`narrow` 让炭黑舞台收窄、纸面变宽；从 16:9 到 21:9 时，`ultra` 放大字号、行高和列宽。所有尺寸以 `s = height / 1080` 为底，字号为整数，菜单、信息、热键的最低字号分别为 15、14、12。

### 布局抽样（px）

| 主题 / 画布 | 菜单框 x,y,w,h | 行高 / 间距 | 字体：菜单 / 信息 / 热键 / 进度 | 进度条 x,y,w,h |
| --- | --- | --- | --- | --- |
| Rhodes 3840x2160 | 2359,527,1330,960 | 148 / 48 | 60 / 40 / 35 / 36 | 2360,1520,1328,68 |
| Rhodes 1920x1080 | 1179,263,666,480 | 74 / 24 | 30 / 20 / 18 / 18 | 1180,760,664,34 |
| Rhodes 1280x720 | 786,175,445,320 | 49 / 16 | 20 / 14 / 12 / 14 | 787,507,443,23 |
| Rhodes 640x480 | 150,124,469,250 | 42 / 8 | 20 / 12 / 12 / 12 | 151,380,467,17 |
| Endfield 3840x2160 | 159,695,1534,968 | 172 / 24 | 60 / 40 / 36 / 40 | 160,1688,1532,56 |
| Endfield 1920x1080 | 79,347,768,484 | 86 / 12 | 30 / 20 / 18 / 20 | 80,844,766,28 |
| Endfield 1280x720 | 52,231,513,323 | 57 / 8 | 20 / 14 / 12 / 14 | 53,563,511,19 |
| Endfield 640x480 | 44,154,360,215 | 38 / 5 | 15 / 14 / 9 / 14 | 45,375,358,12 |

菜单框字体为 Bold，信息、热键和进度为 Regular。其余数值以各自的 `ThemeLayout` 为准。两套主题的 `item_padding` 为 0；滚动条宽为 `max(6, round(10 * height / 1080))`，四边保留区为 0，`scrollbar_slice = center`。Rhodes 的 `item_icon_space` 为 `max(12, round(30 * height / 1080))`，Endfield 为 0。

## 两套视觉系统

**FROST DOCK** 用深青底色、冷白信息磁贴、蓝青选中态和橙色短刻线。六边形晶格、轨道、脉冲、标题牌与底部玻璃条由渲染器绘制并烘焙进背景；菜单行、标签和进度条由 GRUB 绘制。

**SIGNAL FIELD** 用中性混凝土白纸面与烟炭黑等高线观测场，由信号黄斜切线切分；普通行是带细灰描边的中性白圆角卡片，选中行整行填充信号黄，左侧刻线变为右指三角。Open Edition 的地形等高线由确定性连续模型生成并保留主次线层级；Archive 与 custom 在该观测场槽位合成插画。标题、标签与编号由字体栅格化进背景。

背景文字使用 Saira、Noto Sans SC 与 IBM Plex Mono；运行时只有 Noto Sans SC 以 PF2 加载。Archivo Black 与 Barlow Condensed 仍作为 OFL 资源保留，当前 Endfield 输出不引用。

### 自备插画

`loadCustomArtwork(path)` 读取原始字节、哈希和元数据，不改写源文件，限 32 MiB 与 4000 万像素，只接受静态 PNG、JPEG 和 WebP。`transparent` 的判据是存在 alpha 通道且最小 alpha 小于 255；带全不透明 alpha 通道的图仍按不透明图处理。

- Rhodes：不透明图按 attention 裁切进左侧画幅，向右渐隐到深青底；透明图保留 alpha，按约 94% 左槽等比放入，不裁切主体。
- Endfield：不透明图按 attention 裁切并铺入右侧炭黑舞台；透明图限定在可用舞台内等比缩放。

每个档位都从同一张源图重新合成。成品背景是无 alpha 的 RGB PNG。源图不进入仓库或 ZIP，包内只有合成后的像素；`ARTWORK.txt` 和 `manifest.artwork` 记录源文件名、尺寸、字节数、SHA-256 与透明标记，并把插画排除在 MIT 范围外。

## 包组成与共享字体

单主题 Open 包按 `rhodes-prts-open-<WxH>` 或 `endfield-signal-open-<WxH>` 命名 15 个主题目录；dual 包有 30 个，先 Rhodes 后 Endfield。`custom` 使用 `-custom` 后缀。每个主题目录含 `background.png`、`theme.txt` 与 39 张切片：`menu_`、`item_`、`select_`、`terminal_box_` 各九张，`slider_` 为 c、n、s 三张。九宫格保持角尺寸，边单轴拉伸、中心双轴拉伸；切片在构建时按最终像素栅格化。

每个包只有一个 `fonts/`，放在该包第一个主题目录：dual 和 single-rhodes 是 `rhodes-prts-open-3840x2160`，single-endfield 是 `endfield-signal-open-3840x2160`。这里放全包用到的 PF2；所有主题的 `theme.txt` 与预设都指向 `/ventoy/themes/<home>/fonts/<file>` 这个共享绝对路径。全部 15 档的 Open 包分别需要 26、27、30 枚（single-rhodes、single-endfield、dual）；只构建子集时，bank 仍留在 4K 主题目录。

### PF2 字体流水线

`pf2Requests(layout)` 从 `itemFont`、`infoFont`、`hotkeyFont`、`progressFont` 读取字体描述。运行时名形如 `Noto Sans SC Bold 30 Bold 30`，解析为字重与字号；不符合格式时抛 `Unexpected PF2 font descriptor: <name>`。`pf2Filename` 产出 `NotoSansSC-<Weight>-<px>.pf2`，这是共享 bank 中的文件名。

`grub-mkfont -s <px> -n "Noto Sans SC <Weight> <px>"` 由 `assets/fonts/NotoSansSC-<Weight>.otf` 生成字形。生成文件的内部 NAME 会重复字重和字号，`theme.txt` 必须引用这个实际 NAME。缓存位于 `.cache/pf2/NotoSansSC-<Weight>-<px>-full.pf2`，存在且大于 1024 字节即复用。Linux 直接调用；Windows 经 `wsl.exe -d <distro> -u root -- grub-mkfont ...`，发行版取 `GRUB_ATELIER_WSL_DISTRO`，默认 `Ubuntu-24.04`，路径转换为 `/mnt/...`。超时 120 秒；输出先写 `.partial-<pid>.pf2`，成功后 rename，缺失或不超过 1024 字节即报 `grub-mkfont produced no usable PF2`。失败会留 `.error` 诊断并提醒安装 grub-mkfont（grub-common）或配置 WSL。只有 build 与 artwork 阶段调用 `grub-mkfont`，`verify` 不调用。

菜单、信息、热键与进度各有独立字号；热键字号按列宽计算上限，避免最长的热键提示行溢出。

## GRUB theme.txt 与 Ventoy 预设

`theme.txt` 的全局数字属性必须加引号（例如 `terminal-left: "…"`），`+ boot_menu` 和 `+ progress_bar` 的坐标则写裸数字。全局 `desktop-image` 指向 `background.png`，终端使用 `terminal-box` 和 `terminal-font`，`+ boot_menu` 指定九宫格、字体、行高与滚动条。`+ progress_bar` 的 id 为 `__timeout__`，文本为 `@TIMEOUT_NOTIFICATION_SHORT@`，只写纯色 `text_color`、`fg_color`、`bg_color`、`border_color`，省略 `bar_style` 和 `highlight_style`。

六个 Ventoy 变量各有一个 `+ label`，全部使用 `hotkeyFont`；没有 GRUB 命令、模块、`loadfont` 或 hook。Ventoy 1.1.19 的显示文本如下：

| 变量 | 显示文本 |
| --- | --- |
| `VTOY_HOTKEY_TIP` | `L:Language F1:Help F2:Browse F3:TreeView F4:Localboot F5:Tools F6:ExMenu` |
| `VTOY_MEM_DISK` | `[Memdisk]` |
| `VTOY_ISO_RAW` | `Compatible Mode` |
| `VTOY_GRUB2_MODE` | `GRUB2 Mode` |
| `VTOY_WIMBOOT_MODE` | `WIMBOOT Mode` |
| `VTOY_ISO_UEFI_DRV` | `UEFI FS` |

这些标签只证明提示文本可见，不代表进入了对应模式。

### 打包与预设

| kind | ZIP | 预设 | `fonts` | `default_file` |
| --- | --- | --- | --- | --- |
| single-rhodes | `rhodes-prts-open-ventoy-v3.0.0.zip` | `rhodes-prts-open.ventoy.json` | 16 | 0 |
| single-endfield | `endfield-signal-open-ventoy-v3.0.0.zip` | `endfield-signal-open.ventoy.json` | 16 | 0 |
| dual | `dual-responsive-open-ventoy-v3.0.0.zip` | `dual-responsive-open.ventoy.json` | 16 | 0 |

三个预设都设置 `display_mode: "GUI"`、`resolution_fit: 1`、`gfxmode` 为 15 个目录值的逗号串、`ventoy_left: "65%"`、`ventoy_top: "2%"` 和与首主题 1080p 版式相同的 `ventoy_color`。`ventoy_left: "65%"` 给 640px 画布的版本号标签留出右边距；整数 `ventoy_top` 避免 Ventoy 1.1.19 数值解析错误。`theme.file` 按主题目录顺序列出 15 或 30 个 `/ventoy/themes/<id>/theme.txt`；`fonts` 是按文件名去重排序的全部共享 PF2 绝对路径。三个包全部为 `default_file: 0`，配合 `resolution_fit: 1` 在当前显卡实际可用的原生画布中随机选择；`default_file: 1` 会固定首项（4K 字体宿主画布），不用于成品预设。预设不含 `control`；倒计时只在用户自行加入 `control`（如 `{"VTOY_MENU_TIMEOUT":"30"}`）后显示。`ventoy_top` 用整数百分比，Ventoy 1.1.19 不接受小数。

`--resolutions` 用于只生成指定目录的子集；`build --edition open` 与 `artwork` 都接受 `--resolutions a,b`，空值或目录外的值报错。不指定时 15 档全建。`artwork` 只生成单主题 `custom` 包，目录和预设文件名带 `-custom`，输出到 `dist/custom`；公开构建固定 `open`，输出到 `dist/public`。

## 构建、校验与安装

### 构建与校验

`npm run build:public` 先用 esbuild 生成单文件安装器 `dist/bin/install.mjs`，再执行 `build --edition open`。两个主题各 15 个版式渲染到 staging，写入一个共享 PF2 bank，然后生成三个 ZIP 和 `SHA256SUMS.txt`。每个 ZIP 内有 `LICENSE`、`README.txt`、六个 OFL 许可文本、预设、主题目录，以及存在时的安装器和 `ARTWORK.txt`；`manifest.json` 最后写入，记录 schema、版本 3.0.0、edition、kind、target、preset、themes、除自身外每个文件的字节数与 SHA-256，custom 还记录 artwork 信息。

ZIP 条目按名字排序，使用 fflate 等级 6 与 `new Date(2026, 11, 20, 12, 0, 0)` 的本地时间戳，不额外设置 Unix 权限位。同一输入重复构建得到相同字节。`SHA256SUMS.txt` 每行是哈希、两个空格和 ZIP 名，按整行排序。

`npm run verify` 从 `SHA256SUMS.txt` 核对 ZIP 集合，重算哈希后逐个调用 `verifyReleaseZip`：

- 校验 manifest 的 schema、版本 3.0.0、kind、target 中的 `Ventoy 1.1.19`，以及 `LICENSE` 和 `README.txt`。
- 主题目录必须与 `packageThemes(kind)` 的完整列表和顺序一致。普通目录含 41 个文件；只有 canonical 主题目录另含共享 `fonts/` 且文件名、数量与全包字体请求一致，其他目录不得带字体。背景可解码且尺寸等于画布；39 张切片存在并可解码；`theme.txt` 含入口、终端框、`+ boot_menu` 和 `__timeout__` 进度条，六个变量各出现一次，引用本布局的四个字体名，且不出现 `bar_style` 或 `highlight_style` 赋值。
- 预设的 `theme.file` 列表、`fonts` 列表必须精确匹配，所有引用文件必须存在；同时检查 `gfxmode`、`resolution_fit: 1` 和 `default_file`。

静态验证不启动 GRUB。运行态证据和可复现步骤见 [验证记录](VERIFICATION.md)，测试环境与边界见 [兼容性记录](COMPATIBILITY.md)。

### 安装器

`dist/bin/install.mjs` 是捆绑好的单文件 ESM，只依赖 Node 内置模块，可脱离仓库运行。命令为 `install --archive <zip> --target <Ventoy 数据分区> [--dry-run]`、`restore --target <分区> --backup <id> [--dry-run] [--force]`、`backups [--backup-dir <dir>]`、`doctor` 与 `help`。备份目录优先级是 `--backup-dir`、`GRUB_ATELIER_BACKUP_DIR`、`~/.grub-atelier/backups`。

安装前先在内存中读取 ZIP：整个归档大于 128 MiB、任一条目原始大小大于 256 MiB，或展开总量大于 256 MiB 都会失败。条目路径校验会拒绝绝对路径、反斜杠、盘符、NUL、空段、`.` 和 `..`。manifest 必须使用 `grub-atelier.release/1`，`edition` 为 `open`、`archive` 或 `custom`；每个登记文件必须存在且长度与 SHA-256 匹配，未登记的多余条目直接报错。预设须位于 `presets/` 且引用存在的 `theme.txt`；主题 id 符合 `[a-z0-9][a-z0-9-]{1,80}`，未引用主题或缺 `theme.txt` 均失败。

目标检查用 realpath 确认存在目录，拒绝名为或卷标为 `VTOYEFI` 的目标、Windows 系统盘根与 POSIX 系统目录（`/`、`/boot`、`/boot/efi`、`/etc`、`/usr`、`/var`、`/bin`、`/sbin`、`/lib`、`/lib64`）。非 Ventoy 卷标且无 `ventoy/` 目录的目标也拒绝。`ventoy/` 若存在必须是真实目录且非符号链接，现有 `ventoy.json` 必须是普通文件。这是有限的目标检查，不是文件系统沙箱。

`--dry-run` 完成目标、归档与合并规划检查后退出，不写入也不备份。真实安装把被替换的主题目录与原有 `ventoy.json` 备份到 `<backupDir>/<id>/`，写出 `grub-atelier.backup/1` 记录，含目标、归档哈希、安装前后配置哈希和涉及的主题目录。随后在 `.grub-atelier-staging-<id>` 中组装新主题，先将旧目录 rename 到 staging 的 `previous-<id>` 再换入新目录；配置通过同目录临时文件加 rename 更新。失败时尽力恢复旧主题与旧配置，保留备份，并抛出 `Installation failed and was rolled back on a best-effort basis:` 前缀的错误。成功安装保留备份。

配置合并只改根对象的 `theme` 键，保留其他键和注释，允许原文件带注释或尾逗号；非空且无法解析的 JSON/JSONC 会被拒绝。写回时去掉 BOM、沿用原换行风格、用两个空格缩进并补末尾换行。计算出的内容与原文相同则不重写配置。

`restore` 校验备份记录结构、目标路径一致与主题 id，再比较当前 `ventoy.json` 的 SHA-256 和记录的安装后哈希；不同且没有 `--force` 时拒绝覆盖更新后的配置。恢复把当前主题移入暂存目录，换回有备份的旧主题，并恢复原有配置；原本没有配置则删除它。`beforeSha256` 不参与这项比较，备份中的主题文件也不会重新校验字节哈希。这些哈希用于完整性与冲突检测，不是发布者签名。

## 命令索引

```sh
npm ci
npm run build:public
npm run verify
npm run check
npm run audit:public

# 只构建部分档位（目录内的 WxH 值）
npm run dev -- build --edition open --resolutions 1920x1080,1280x720

# 从本地插画构建单主题 custom 包
npm run dev -- artwork --theme rhodes --image /path/to/art.png --resolutions 1920x1080,1280x720
```

自定义插画来自哪里、许可如何划分，见 [素材与许可](ART_AND_LICENSES.md)。
