# GRUB ATELIER

面向 [Ventoy](https://www.ventoy.net/) 的 GRUB 主题项目。用 TypeScript、Sharp 和 resvg 生成背景、九宫格切片与 GRUB 位图字体，再由 Ventoy 主题插件加载。

**简体中文是主要文档语言。** [English documentation](docs/en/README.md) · [架构](docs/ARCHITECTURE.md) · [兼容性](docs/COMPATIBILITY.md) · [验证](docs/VERIFICATION.md) · [素材与许可](docs/ART_AND_LICENSES.md)

## 当前公开内容

仓库公开维护的是 **Open Edition**：两套主题 `RHODES ISLAND // PRTS` 和 `TALOS-II // SURVEY TERMINAL`，各自有 1920×1080 与原生 1280×720 两档。插画素材由项目自行绘制（信号环、心电波形、测绘盘、山脊和星体），不来自游戏解包或第三方图站。

| Rhodes Island // PRTS | TALOS-II // Survey Terminal |
| --- | --- |
| ![Open Edition Rhodes Island // PRTS 在 Ventoy 1.1.19 UEFI 中运行](docs/screenshots/open-rhodes-1920x1080.png) | ![Open Edition TALOS-II // Survey Terminal 在 Ventoy 1.1.19 UEFI 中运行](docs/screenshots/open-talos-1920x1080.png) |

以上是 Ventoy 1.1.19 实际启动菜单的截图（QEMU/OVMF，1920×1080）。原生 720p 的实拍见 [Rhodes](docs/screenshots/open-rhodes-1280x720.png) 和 [Talos](docs/screenshots/open-talos-1280x720.png)。

公开主题使用的字体为 Rajdhani、Barlow Condensed、IBM Plex Mono 与 Noto Sans SC，均随仓库提供 OFL 许可。菜单和状态文字在构建时由 `grub-mkfont` 转成 PF2；运行主题不依赖 Node.js、网络或后台服务。

## 安装与恢复

环境基线是官方 **Ventoy 1.1.19**，显示输出按包内预设为 1920×1080 或 1280×720。U 盘数据分区内至少有一个 Ventoy 能识别的 ISO/IMG，启动菜单才有条目；主题本身不负责识别镜像格式。

仓库不提交 ZIP。请从 Release 下载公开包，或在本地运行 `npm run build:public`，成品位于被忽略的 `dist/public/`。

```powershell
Expand-Archive .\rhodes-prts-open-ventoy-v1.0.0.zip -DestinationPath .\grub-atelier
# 先预览将新增、替换或保留什么
node .\grub-atelier\tools\grub-atelier-install.mjs install `
  --archive .\rhodes-prts-open-ventoy-v1.0.0.zip --target E:\ --dry-run
# 确认目标后安装
node .\grub-atelier\tools\grub-atelier-install.mjs install `
  --archive .\rhodes-prts-open-ventoy-v1.0.0.zip --target E:\
```

`E:\` 是 Ventoy **数据分区**的根目录，不是 `E:\ventoy`，也不是 `VTOYEFI` 分区。Linux/macOS 可用挂载点，如 `--target /media/$USER/Ventoy`。Windows 如果阻止写入可移动卷，请先关闭占用该卷的程序，再在管理员终端执行。

安装器先核对 ZIP 内文件哈希，再检查目标盘，只合并 `ventoy.json` 的 `theme` 字段。原有的 `control`、`menu_alias` 和其他键及其注释会保留。替换旧主题前，文件备份到 `~/.grub-atelier/backups/<id>`；真实安装会打印对应的恢复命令。

```text
node tools/grub-atelier-install.mjs restore --target E:\ --backup <id> [--dry-run] [--force]
node tools/grub-atelier-install.mjs backups
node tools/grub-atelier-install.mjs doctor
node tools/grub-atelier-install.mjs help
```

恢复前会检查 `ventoy.json` 是否仍等于安装后的版本。若你后来改过配置，恢复默认停止；确认要放弃后续修改时再加 `--force`。

### 手动安装

1. 备份 U 盘的 `ventoy.json`。
2. 将包内 `ventoy/themes/` 合并复制到数据分区。
3. 将 `presets/*.ventoy.json` 里的 `theme` 对象合并到 `ventoy.json`，保留其他设置。
4. 重启进入 Ventoy。本次启动内临时切换主题用 `F5 → Tools → Theme Select`，查看 Ventoy 自带帮助用 `F1`。

### 三个包的区别

| 包名 | 收录主题 | 预设行为 |
| --- | --- | --- |
| `rhodes-prts-open-…` | Rhodes 1920×1080、原生 1280×720 | `default_file: 0`、`resolution_fit: 1`、`gfxmode: "1920x1080,1280x720"`，按显示尺寸筛选同一风格的两档 |
| `talos-survey-open-…` | Talos 1920×1080、原生 1280×720 | 同上 |
| `dual-1920x1080-open-…` | Rhodes、Talos 的 1920×1080 | `default_file: 1`，默认显示列表第一项 Rhodes；`gfxmode: "1920x1080"`，用 F5 可切到 Talos |

720p 档从矢量重新排版并生成 24/16/12–14 px 的 PF2，不是把 1080p 图整体缩小。单风格包的 720 显示测试是在 VM 中把测试盘 `gfxmode` 设为 `1280x720` 得到的，没有覆盖真实 720p 显示器的 EDID 协商。其他比例或分辨率未列为支持项。

## 倒计时与运行时变量

预设不启用自动启动，也不包含 `control`。需要倒计时时，可自行在 `ventoy.json` 添加：

```json
{ "control": [ { "VTOY_MENU_TIMEOUT": "45" } ] }
```

主题为 `id="__timeout__"` 提供实色进度条，剩余秒数显示在菜单下方。是否计时、计时多长由 Ventoy 的 `control` 设置决定；安装器会保留用户自己添加的这项设置。

主题使用到 Ventoy 1.1.19 的六个变量。默认通常只有热键提示非空；其余变量由启动模式决定，不显示时不会占用可见布局。

| 变量 | 实测显示 | 触发 |
| --- | --- | --- |
| `@VTOY_HOTKEY_TIP@` | `L:Language F1:Help F2:Browse F3:TreeView F4:Localboot F5:Tools F6:ExMenu`（在中文环境显示本地化键名） | 菜单显示时 |
| `@VTOY_MEM_DISK@` | `[Memdisk]` | `d` |
| `@VTOY_ISO_RAW@` | `Compatible Mode` | `i` |
| `@VTOY_GRUB2_MODE@` | `GRUB2 Mode` | `r` |
| `@VTOY_WIMBOOT_MODE@` | `WIMBOOT Mode` | `w` |
| `@VTOY_ISO_UEFI_DRV@` | `UEFI FS` | `u` |

右上角版本行由 `ventoy_left`、`ventoy_top`、`ventoy_color` 控制。`ventoy_top` 须写成整数百分比，如 `2%`；在 Ventoy 1.1.19 中小数百分比会触发 `unrecognized number`。这些按键用于检查界面状态，不表示已经实际引导 WinPE、memdisk 或其他对应模式。

## 从源码构建

构建需要 Node.js ≥22.18（验证使用 24.15.0）、npm 和 `grub-mkfont`（验证版本 GRUB 2.12）。npm 依赖由 `package-lock.json` 锁定，字体已在 `assets/fonts/`，构建时无需下载。

```bash
npm ci
# 中国大陆可加镜像参数：npm ci --registry=https://registry.npmmirror.com
npm run build:public    # → dist/public/，生成三个 Open Edition ZIP
npm run verify          # 校验公开 ZIP 的哈希、清单、主题契约、PNG 与 PF2 引用
npm run check           # Biome、tsc --noEmit、Vitest
npm run audit:public    # 检查将公开的文件是否混入私有素材、密钥或未允许的位图
```

- Linux 需安装 `grub-common` 或提供 `grub-mkfont` 的包。
- Windows 上通过 WSL 调用 `grub-mkfont`，默认发行版为 Ubuntu-24.04；使用其他发行版时设置 `GRUB_ATELIER_WSL_DISTRO`。
- 生成的 PF2 缓存在 `.cache/pf2/`。换字体族、字重或字号会生成新的缓存项。
- `build:public` 不需要任何游戏素材。公开仓库可以独立复现全部 Open Edition。
- ZIP 内固定条目顺序和时间，同输入重建得到相同字节；包含 `LICENSE`、OFL 文本、`manifest.json`、`presets/` 与安装器。

公开成品与 SHA-256 见 [验证记录](docs/VERIFICATION.md)。安装器合并规则和主题文件约定见 [架构说明](docs/ARCHITECTURE.md)。

## 验证范围

自动化测试覆盖主题几何、九宫格切片、预设生成、确定性 ZIP、JSONC 合并、安装与备份恢复、配置漂移保护和公开边界。恢复时核对当前配置是否仍等于安装后的版本，并检查备份记录；不会用哈希来重新验证备份中的主题图片。成品校验另行核对 `SHA256SUMS.txt`、每主题 44 个文件、PNG 尺寸与解码、PF2 大小及配置引用。

实机记录来自官方 Ventoy 1.1.19 在 QEMU/OVMF UEFI 下的一次性虚拟磁盘。公开 Open Edition 的 Rhodes、Talos 都在 1920×1080 和强制 1280×720 输出下实际渲染过；720 档是调整测试盘 `gfxmode` 后观察到的结果，不是物理显示器的协商记录。

未验证的范围包括真实移动盘上的加载耗时、不同主板的 Secure Boot 策略、其他宽高比和分辨率、其他 Ventoy 版本，以及各启动模式是否真的引导进系统。仓库附有 GitHub Actions 工作流；是否执行、结果如何，以对应仓库的 Actions 页面为准。详见 [兼容性记录](docs/COMPATIBILITY.md)。

## 公开与私有内容的边界

公开仓库只包含可再分发的代码、原创矢量装饰、OFL 字体、文档和 Open Edition 截图。`private/`、`.scratch/`、`.cache/`、`dist/` 均被 `.gitignore` 排除；其中可能有本机素材、实验原型、截图和安装备份，不属于公开项目，也不应写进公开文档。

涉及受限美术的本地测试、素材来源、私有成品哈希、个人设备信息或安装备份，只记录在本机私有区。不要在 Issue、PR、Release 或文档中贴出这些内容。怀疑公开树混入私有文件时，先跑 `npm run audit:public`，再按 [安全说明](SECURITY.md) 处理。

## 参与开发

欢迎提交代码、原创矢量图、文档或实测记录。提交前请执行：

```bash
npm run check && npm run build:public && npm run verify && npm run audit:public
```

文档以简体中文为主，英文版放在 `docs/en/`。写作和贡献约定见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可

原创代码、工具、文档与原创装饰美术采用 [MIT](LICENSE)。随仓库分发的 Rajdhani、Barlow Condensed、IBM Plex Mono、Noto Sans SC 使用 SIL Open Font License 1.1，许可全文在 `assets/fonts/OFL-*.txt` 及发布包 `licenses/`。《明日方舟》《明日方舟：终末地》及其权利人 Hypergryph、Gryphline 的名称与标识，以及 Ventoy、GRUB 等第三方名称和商标归各自权利人。本项目非官方，与这些项目的作者无隶属或背书关系。

本仓库不包含游戏官方插画；含此类素材的本地构建不随仓库分发。
