<div align="center">

# GRUB ATELIER · 方舟主题工坊

**《明日方舟》RHODES ISLAND // PRTS　×　《明日方舟：终末地》TALOS-II // SURVEY TERMINAL**

两款面向 [Ventoy](https://www.ventoy.net/) 的完整 GRUB 主题：程序化矢量美术、可选本地官图合成、九宫格 UI、按角色与画布单独制作的 PF2 字形，以及可逆安装器。

[English README](../../README.md) · [架构](../ARCHITECTURE.md) · [兼容性与实测边界](../COMPATIBILITY.md) · [验证报告](../VERIFICATION.md) · [素材与许可](../ART_AND_LICENSES.md)

</div>

![Rhodes Island // PRTS — Open Edition 在官方 Ventoy 1.1.19 UEFI 中运行](../screenshots/open-rhodes-1920x1080.png)

*上图是 **Open Edition · Rhodes Island // PRTS** 的真实启动菜单截图（QEMU/OVMF，1920×1080）。公开版从背景到图标均由原创矢量/程序绘制，无任何官方美术。*

| TALOS-II // SURVEY TERMINAL · 1920×1080 | Open Edition · 原生 1280×720 |
| --- | --- |
| ![Talos Open Edition 实机](../screenshots/open-talos-1920x1080.png) | ![Rhodes Open Edition 原生 720p 实机](../screenshots/open-rhodes-1280x720.png) |

另一张实拍：[Talos Open Edition 原生 720p](../screenshots/open-talos-1280x720.png)。

## 你会得到什么

| 风格 | 视觉语言 | 原创 Open Edition（可公开） | Archive Edition（仅本地私用） |
| --- | --- | --- | --- |
| **RHODES ISLAND // PRTS** | 深墨 `#071116`／冷板岩 `#0B1C24`／骨白 `#F1F3EC`／医疗青 `#63E6D6`／警示橙 `#FF6B35`。左主视觉、右终端菜单；同心信号环、心电脉冲、微字遥测、青色胶囊高亮。 | 原创「PRTS 心电信号/星轨」矢量画面 | 阿米娅官方 1920×1080 高清横图《于万千宇宙之中》；本地裁取主体、阴影过渡与版面合成 |
| **TALOS-II // SURVEY TERMINAL** | 石墨 `#171912`／暗橄榄 `#25291F`／暖象牙 `#F1EAD7`／信号黄 `#F2D64A`／氧化青 `#3FB8A5`／锈橙 `#E8643B`。左仪表面板、右勘探主视觉；切角高亮、取景刻度、警示边条。 | 原创「星盘/山脊/轨道行星」青绿测绘盘 | 佩丽卡官方 1680×1623 透明 PNG 干员插画；保留原图透明度与色彩，在青绿测绘盘上原位排版 |

两套均为独立设计语言，不是同一模板换色。字体：Rajdhani SemiBold（Rhodes 标题）、Barlow Condensed Bold/SemiBold（Talos 标题）、IBM Plex Mono Medium（仪表微字）、Noto Sans SC Medium/Regular（菜单、信息与热键）。开源或授权不明的壁纸、解包资源、第三方重绘与 AI 放大图均未用于主题。

## 两个发行版本：先读边界再安装

- **Open Edition（公开、可分发）**：只含原创程序矢量美术、原创装饰图形与 OFL 字体。原创代码、工具、文档与装饰美术采用 MIT；适合 push 到 GitHub、构建公开 Release、在 Issue/README 贴截图。
- **Archive Edition（私用、本地）**：含《明日方舟》《明日方舟：终末地》官方美术的衍生主题，成品 ZIP、源图和截图全部位于 `.gitignore` 排除的私用区。Hypergryph/Gryphline 的权利与条款不因非营利或 MIT 而改变；请仅在本人设备使用，不将官方原图或含官图的主题包/截图上传公开仓库、Release、网盘或社媒。

本地目录对应：

```text
dist/public/                 ← Open Edition 成品 ZIP（干净公开树生成，不纳入 Git）
docs/screenshots/            ← 仅 Open Edition 真实运行截图，可公开
private/archive-art/         ← 两张官方源图，仅本地
private/dist/                ← Archive Edition 成品 ZIP，绝不公开
private/screenshots/archive/ ← Archive Edition 实机证据，绝不公开
private/SOURCES.md            ← 官图出处、下载地址、SHA-256 与使用备注，仅本地
```

## 安装（推荐：安装器安全合并）

已实测标准环境：官方 Ventoy **v1.1.19**、输出分辨率 **1920×1080 或 1280×720**。U 盘需已安装 Ventoy 并挂载其数据分区；至少放入一个真实可识别的 ISO/IMG 后启动菜单才有条目。Node.js 仅供安装器/构建使用，装完不依赖 Node、网络或后台进程。

先列出本地可装的包与校验值：`Get-ChildItem private\dist`（私用版）或 `Get-ChildItem dist\public`（公开版）。

```powershell
# 例：安装本地私用版双主题（默认 Rhodes，F5 可临时切 Talos）
$zip = 'private\dist\dual-1920x1080-ventoy-v1.0.0.zip'
Expand-Archive $zip -DestinationPath .\grub-atelier -Force
$tool = '.\grub-atelier\tools\grub-atelier-install.mjs'

# 1. 只读预演：应显示会新增/替换哪些主题、保留哪些无关键
node $tool install --archive $zip --target E:\ --dry-run
# 2. 确认目标为 U 盘 Ventoy 数据分区根后正式安装
node $tool install --archive $zip --target E:\
```

`E:\` 仅示例盘符，请换成你的 Ventoy 数据分区。`--target` 指向**数据分区根**（包含 `ventoy/` 或卷标为 `Ventoy`），不是 `E:\ventoy`，也不是几十 MB 的 `VTOYEFI` 分区。安装器拒绝系统盘根、`VTOYEFI`、无 `ventoy/` 的普通目录、符号链接配置/主题；若 Windows 提示写保护或拒绝访问，请用管理员终端重试并确认没有其他程序占用该卷。Linux/macOS 形如 `--target /media/$USER/Ventoy`。

安装器会：校验 ZIP 内逐文件 SHA-256 → 验证 Ventoy 目标 → 仅更新 `ventoy.json` 的 `theme` 对象 → 保留注释与 `control`/`menu_alias`/持久化菜单等键 → 把旧文件备份到 `%USERPROFILE%\.grub-atelier\backups`（或 `~/.grub-atelier/backups`）→ 打印备份 id 和恢复命令。

```text
# 恢复（把 <id> 换成安装时打印的备份号）
node tools/grub-atelier-install.mjs restore --target E:\ --backup <id>
# 其他命令
node tools/grub-atelier-install.mjs backups [--backup-dir <目录>]
node tools/grub-atelier-install.mjs doctor
node tools/grub-atelier-install.mjs help
```

恢复前会检查 `ventoy.json` 当前字节哈希；若装完后你或其它工具又改了配置，默认拒绝覆盖以保护你的新设置，确需回滚旧配置才用 `--force`。恢复备份也会自检备份文件完整性。

### 手动安装（不使用安装器）

1. 备份 U 盘 `ventoy.json`。
2. 只把 ZIP 中 `ventoy/themes/...` 合并复制到 U 盘数据分区同名位置。
3. 用 UTF-8 JSON 工具把包内 `presets/*.ventoy.json` 的 `theme` 对象合并进 `ventoy.json`；不要删除原有 `control`、`menu_alias` 等。
4. 重启进 Ventoy。`F5 → Tools → Theme Select` 临时选主题，`F1` 查看 Ventoy 帮助；进入某个 ISO 后 Ventoy 的二级菜单（正常启动 / GRUB2 模式 / 校验 / 返回）也使用当前主题。

## 哪个 ZIP 适合你？

| 包 | 内含 | Ventoy preset 行为 |
| --- | --- | --- |
| `rhodes-prts-*`（单风格） | Rhodes 的 1920×1080 + 原生 1280×720 | `default_file: 0`、`resolution_fit: 1`、`gfxmode: "1920x1080,1280x720"`，按显示尺寸自动从同风格两档中匹配 |
| `talos-survey-*`（单风格） | Talos 的 1920×1080 + 原生 1280×720 | 同上 |
| `dual-1920x1080-*`（双主题展示包） | 两款的 1920×1080 | `file` 顺序 Rhodes → Talos；`default_file: 1` 默认 Rhodes；`gfxmode: "1920x1080"`，F5 切换 Talos 实测通过 |

Open 版同上，主题目录带 `-open` 后缀。两套主题只有风格和美术变体，不混入官方原图到 Open 版。720p 档为独立 1280×720 画布重新排版的矢量、九宫格与 24/16/12–14px PF2，不是把 1080p 位图整体缩图。只承诺 16:9 的这两种原生档；4:3、1366×768、2K/4K、双屏异尺寸、同一 Ventoy 同时加载其他第三方主题等未验证。

### 倒计时与六个 Ventoy 运行变量

主题定义了 `progress_bar id="__timeout__"`，但**发布的 preset 不主动开启自动启动**。若要倒计时，只需在 `ventoy.json` 自行添加 Ventoy 标准全局控制（安装/恢复会保留它）：

```json
{ "control": [ { "VTOY_MENU_TIMEOUT": "45" } ] }
```

启用后约在菜单下方绘制纯色进度条与秒数；任意按键立即隐藏并停止自动选中。我们的实机验证临时用了 30/45 秒 timeout，交付包不含该测试字段。

`theme.txt` 为 Ventoy 1.1.19 的六个动态变量都留了槽位；只有对应状态开启时才显示，不用担心空白槽：

| 主题变量 | Ventoy 1.1.19 实际展开/触发 | 实测 |
| --- | --- | --- |
| `@VTOY_HOTKEY_TIP@` | `L:Language F1:Help F2:Browse F3:TreeView F4:Localboot F5:Tools F6:ExMenu`，始终显示 | UEFI/Legacy、1080/720，使用独立较窄字体整行不溢边 |
| `@VTOY_MEM_DISK@` | `[Memdisk]`，按 `d` | 通过 |
| `@VTOY_ISO_RAW@` | `Compatible Mode`，按 `i` | 通过（变量名沿用 Ventoy 旧称，显示文本来自运行时） |
| `@VTOY_GRUB2_MODE@` | `GRUB2 Mode`，按 `r` | 通过 |
| `@VTOY_WIMBOOT_MODE@` | `WIMBOOT Mode`，按 `w` | 通过（仅界面指示，无 Windows ISO 实操） |
| `@VTOY_ISO_UEFI_DRV@` | `UEFI FS`，按 `u` | 通过（仅界面指示，无驱动加载实操） |

右上角版本字符串由 Ventoy 的 `ventoy_left/top/color` 绘制，实测显示 `1.1.19 UEFI www.ventoy.net` 或 `1.1.19 BIOS www.ventoy.net`。这些开关只用于验证布局/指示，不是使用主题所必需。不要开启调试模式再长期用目标系统。

## 本次交付成品（最终重建）

包数：公开 Open 3 个 + 本地 Archive 3 个；每个 ZIP 97 项，每个主题 44 个载荷文件。完整逐字节 SHA-256 见各自目录的 `SHA256SUMS.txt`。

### 公开 Open Edition · `dist/public/`

| ZIP 文件名 | 内容 | 字节数 | SHA-256 |
| --- | --- | ---: | --- |
| `rhodes-prts-open-ventoy-v1.0.0.zip` | Rhodes Open 1080p+原生720p | 8,496,106 | `09b925c20f6ae0e489e18bb47f80f11bfd9805dbf1a55946e4e6a25cf9f4de89` |
| `talos-survey-open-ventoy-v1.0.0.zip` | Talos Open 1080p+原生720p | 8,568,024 | `df86c409dc6c783205a7d260174417f9e325f7e8886662c8e26a7d91a3a00590` |
| `dual-1920x1080-open-ventoy-v1.0.0.zip` | 两款 Open 1080p | 10,259,413 | `1f7b2f89e3a87ec6ddcd79417c519f7fbe84221d367041f87abcd894c1aa45b0` |

### 本地私用 Archive Edition · `private/dist/`（勿上传）

| ZIP 文件名 | 内容 | 字节数 | SHA-256 |
| --- | --- | ---: | --- |
| `rhodes-prts-ventoy-v1.0.0.zip` | Rhodes Archive 1080p+原生720p | 10,702,844 | `6c86907ba75ef0b9fac6daa85ccc0a57f98d0f0ff4ba99a02c5f989084fd4060` |
| `talos-survey-ventoy-v1.0.0.zip` | Talos Archive 1080p+原生720p | 9,634,814 | `a0c9fb16179f44042afe810db74349ceb88284e781ed3af383d8404ab797e7b5` |
| `dual-1920x1080-ventoy-v1.0.0.zip` | Rhodes + Talos Archive 1080p | 12,518,021 | `e893ddbafbd86443571f2859c57b9f375b5060217e2850adc35f1956346f1a60` |

本地实机截图在 `private/screenshots/archive/`：Rhodes/Talos 默认与全状态、滚动到底、F1、F5、原生720、Legacy BIOS、单包自动1080、Ventoy 插件配置检查六字体 `[OK]`，以及用你指定 Ubuntu ISO 从主题菜单启动到安装器 TUI 的全链路。公开 README 只展示 Open Edition 实拍。

## 从源码构建与复现

需要 Node.js ≥22.18（本次实测 24.15.0）、npm、Git、`grub-mkfont`（GRUB 2.12）。字体文件已随仓库提供，包源在 `package-lock.json` 锁定；无需运行时下载。

```bash
npm ci
# 中国大陆可改用：npm ci --registry=https://registry.npmmirror.com
npm run build:public    # 仅 Open Edition → dist/public
npm run build:private   # Archive Edition，需本地 private/archive-art → private/dist
npm run build:all       # 打包安装器并构建两个版本
npm run verify          # 验公开三包 SHA、manifest、主题契约、PNG/PF2/预设引用
npm run verify:private  # 同样门禁验私用三包
npm run check           # Biome + tsc --noEmit + Vitest
npm run audit:public    # 公开树来源/密钥/不恰当位图门禁
```

- Windows 上 `src/fonts/pf2.ts` 通过 `wsl.exe -d Ubuntu-24.04 -u root -- grub-mkfont ...` 生成 PF2。若你的 WSL 发行版不同，设 `GRUB_ATELIER_WSL_DISTRO`；Ubuntu 内需能运行 `grub-mkfont`（`grub-common`）。Linux 直接调用 PATH 中 `grub-mkfont`。本次 Windows+WSL root 路线已实际跑通。
- PF2 缓存位于 `.cache/pf2/`。冷缓存首次会多花数十秒；缓存对齐后重建很快。如果修改字体族/字重/字号，会生成新的缓存键。
- Archive Edition 需要 `private/archive-art/amiya-archive-a.png` 与 `perlica-official.png`（或用环境变量 `ARKNIGHTS_ARCHIVE_ART_DIR` 指定目录）；构建会核对源图 SHA-256。公开分支没有也不能提供官方原图，因此公开复现只跑 `build:public`。来源记录在不入库的 `private/SOURCES.md`。
- 每次构建重新生成自包含 `theme.txt`、背景、九宫格与 PF2，再打入 ZIP：内含 MIT `LICENSE`、`README.txt`、逐载荷 SHA-256 `manifest.json`、OFL 许可全文、presets、单文件 Node 安装器。ZIP 固定时间/顺序，同输入可复现。
- 完整命令、测试清单、本次验证测量与未验证边界：[VERIFICATION.md](../VERIFICATION.md)；设计/数据流：[ARCHITECTURE.md](../ARCHITECTURE.md)；兼容矩阵：[COMPATIBILITY.md](../COMPATIBILITY.md)。

## 质量门与诚实边界

1. **静态门**：严格 TypeScript、Biome、Vitest 主题几何/九宫格/PRESET/ZIP 确定性/JSONC 合并/实际临时目录安装/两代恢复/哈希篡改拒绝/公开边界。
2. **成品门**：6 个最终 ZIP 逐包核对 `SHA256SUMS.txt`，每主题 44 文件，背景 PNG 真实尺寸，全部九宫格与滑块可被 Sharp 解码，三 PF2 >1 KiB，preset 路径/字体存在，主题.txt 六变量各一次且不使用失效的 styled-box 星号。
3. **官方运行环境**：Ventoy v1.1.19 LiveCD 安装到一次性 8GB 虚拟盘，官方 UEFI/OVMF 与 SeaBIOS Legacy 启动；UEFI、Legacy 两主题均实机显示；两个 Archive 单包在 UEFI 自动选1080p，另仅修改测试盘 `ventoy.json.theme.gfxmode="1280x720"` 验证了 Archive 两款与 Open 两款的原生720p 输出。该强制方式模拟720显示选择，不等同于真实720p显示器 EDID 协商矩阵。
4. **真实启动链路**：只读使用你提供的 `ubuntu-24.04.1-live-server-amd64.iso`，经 dd 放入虚拟U盘并核对 SHA-256；从主题菜单选 Ubuntu → Ventoy 二级菜单正常模式 → Ubuntu 自身 GRUB 2.12 → 内核日志 → `Ubuntu 24.04.1 LTS ubuntu-server tty1`、systemd/cloud-init → 安装器语言选择 TUI。**没有执行安装或改动原 ISO**。
5. **不作外推**：未物理 U 盘实测、未所有主板 Secure Boot 策略实测、未测非16:9/其它分辨率、未跨 Ventoy 版本矩阵；`d/w/r/i/u` 是界面指示全开实测，未逐个实际引导 Windows WinPE/Linux memdisk/自定义 UEFI 驱动。GitHub Actions 工作流文件按本地可执行命令编写，但本机无远端/身份，**没有向 GitHub 推送或声称远端 CI 已运行**。

## 贡献与许可

欢迎以原创美术、代码、原创示意截图、文档和新增实测分辨率贡献；提交前跑 `npm run check && npm run build:public && npm run verify`。禁止把官图、含官图截图、`private/` 成品或凭据、本机绝对路径带入公开 Issue/PR；`npm run audit:public` 会用精确 SHA-256、文件名/路径、位图白名单和秘密模式扫描将公开提交的 tracked + untracked-unignored 文件。详见 [CONTRIBUTING.md](../../CONTRIBUTING.md) 与 [SECURITY.md](../../SECURITY.md)。

原创代码、工具、文档和原创装饰美术采用 [MIT](../../LICENSE)。Rajdhani、Barlow Condensed、IBM Plex Mono、Noto Sans SC 为 SIL OFL 1.1，许可见 `assets/fonts/OFL-*.txt` 与 ZIP 内 `licenses/`。《明日方舟》《明日方舟：终末地》、Hypergryph、Gryphline、Ventoy、GRUB 及相关商标属于各自权利人。本项目为非官方爱好者作品，与上述公司无隶属或背书关系。**Open Edition 可公开；Archive Edition 及官图仅限本人本地使用。**
