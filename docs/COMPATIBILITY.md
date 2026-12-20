# 兼容性

本页记录公开仓库可以复核的验证结果，以及 Open Edition 已知的边界。证据来自成品 ZIP 的自动校验、仓库测试、四张公开截图和表中列出的参考环境。`PASS` 只对应下表条件，不外推到其他分辨率、Ventoy 版本或固件。英文次级参考：[Compatibility](en/COMPATIBILITY.md)。

## 参考环境

| 项目 | 设置 |
| --- | --- |
| Ventoy | 官方 v1.1.19，2026-12-04 的 release 资产 |
| 安装方式 | 官方 Linux 包的 `Ventoy2Disk.sh -i -g`，写入一次性 8 GiB raw 虚拟盘，由 QEMU 作为 USB storage 接入 |
| 数据分区 | exFAT，在 WSL 下挂载并安装主题 |
| 虚拟机 | QEMU 8.2.2，KVM，`-machine q35 -cpu host -smp 4 -m 4096 -vga std`；未使用 qxl |
| 固件 | UEFI 使用 OVMF（4 MiB code 与 vars 副本） |
| GRUB | 2.12。构建时用 Ubuntu 的 `grub-mkfont 2.12-1ubuntu7.3`；菜单由 Ventoy 自带的 GRUB 渲染 |
| 构建机 | Windows + WSL2 Ubuntu 24.04；Node.js 24.15.0，npm 11.12.1 |
| 显示模式 | 默认 1920×1080。原生 720 测试只把测试盘 `ventoy.json` 的 `theme.gfxmode` 临时设为 `1280x720`，不改发布 ZIP |

官方 LiveCD 也启动过一次：它进入图形化的 Ventoy2Disk 环境。这是安装器，不是已安装 USB 的启动菜单；菜单测试直接启动写入后的 raw 虚拟盘。

Legacy BIOS 不在本页公开运行矩阵范围。

本次基线的上游归档如下。它们是 Ventoy 的发行文件，不是本项目产物。

| 文件 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `ventoy-1.1.19-linux.tar.gz` | 20,287,824 | `7eaa775fc5ecaef75ee81b5f0e98c976560db8e1d4032190ea8d70144da1e4a9` |
| `ventoy-1.1.19-livecd.iso` | 195,952,640 | `3ef9d79c62c266f1eaadcd992b7c60fd77f2ec317e47a1fe1ad5359eb8685cc3` |
| `ventoy-1.1.19-windows.zip` | 16,644,654 | `08c5b2ffabcb81da89eb24fc3607842cb58ada3ee67579f16682208aef685b00` |

Windows 归档的哈希列在上游 `sha256.txt` 中；本次验证没有走 Windows GUI 安装器。

## 公开运行矩阵

表中只列 Open Edition 的 UEFI 结果。单风格包带 1920×1080 与 1280×720 两档，双主题包只带两套 1920×1080 主题。“未单独测试”不等于失败。

| 包 / 主题 | UEFI 1920×1080 | UEFI 原生 1280×720 |
| --- | --- | --- |
| dual / Rhodes Open | PASS，默认首主题；[截图](screenshots/open-rhodes-1920x1080.png) | 包内没有此档 |
| dual / Talos Open | PASS，经 F5 Theme Select 切换；[截图](screenshots/open-talos-1920x1080.png) | 包内没有此档 |
| single Rhodes | 未单独重测；成品 ZIP 通过静态校验 | PASS，forced720，六变量同时可见；[截图](screenshots/open-rhodes-1280x720.png) |
| single Talos | 未单独重测；成品 ZIP 通过静态校验 | PASS，forced720，六变量同时可见；[截图](screenshots/open-talos-1280x720.png) |

`forced720` 指测试盘被临时设为 1280×720 后，输出确实是 1280×720，且 Ventoy 加载了包内的原生 720 文件。它不说明 720p 显示器会通过 EDID 自动协商到这个模式。

三个公开 ZIP 都通过 `npm run verify`。single 包的 1080 档没有单独的公开运行截图或重测记录，只有静态校验结果；公开的 1080 截图来自 dual 包。命令和结果见 [验证记录](VERIFICATION.md)。

## 截图中可确认的界面行为

四张截图分别是上表的 1920×1080 和 1280×720 成品。右上角都显示 `1.1.19 UEFI www.ventoy.net`。

- Rhodes 选中行是青色强调，Talos 选中行是黄色强调；其他行使用深色菜单底板。
- 1080 截图底部只显示热键提示行。两个 720 截图同时显示全部六个变量：`L:Language F1:Help F2:Browse F3:TreeView F4:Localboot F5:Tools F6:ExMenu`、`[Memdisk]`、`Compatible Mode`、`GRUB2 Mode`、`WIMBOOT Mode`、`UEFI FS`。
- 中英文、数字和下划线混排在菜单里正常显示。合成长名称在菜单右缘被硬裁断，没有省略号，也不换行。截图中是测试夹具名称，不表示仓库分发这些 ISO。

截图是静态证据，不能证明滚动、快捷键菜单、倒计时、子菜单、模式切换或从菜单启动操作系统。它们在“未验证与边界”里单独说明。

## 已确认的兼容性问题

| 现象 | 原因与处理 |
| --- | --- |
| 全局标量没有加引号时，Ventoy 1.1.19 报 `property value invalid; enclose literal values in quotes ("); missing separator after property name` | GRUB 主题解析器要求全局数值字面量带引号，`+ boot_menu` 的几何可以裸写。生成器统一引用全局标量，契约测试覆盖。 |
| 最小主题也报 `error: unrecognized number.` | 来源是 Ventoy 预设的 `ventoy_top: "2.7%"`，不是 `theme.txt`。预置改成整数 `2%`，测试只接受整数百分比。 |
| 倒计时只有文字，没有进度条 | `bar_style` 或 `highlight_style` 指向不存在的 pixmap 时不会显示条。模板省略这两项，让 GRUB 用实色字段绘制；`verify` 拒绝这些赋值。 |
| hotkey 提示在 Rhodes 的 1080 窄栏和两套 720 布局中溢出 | 运行时热键串比静态装饰文字长，共用的信息字号不够。增加独立 `hotkeyFont` 和第三个 PF2；1080 用 18 px，720 的 Rhodes 用 12 px、Talos 用 14 px。 |
| 过长的 ISO 名称在菜单栏右缘被截断 | Ventoy 在条目 pixmap 边界硬裁，不补省略号，不换行。这是它处理外部菜单文字的方式，不是主题可以补齐的缺字。 |

`theme.txt` 的完整约定见 [架构](ARCHITECTURE.md)。预置本身不含 `control`，自动倒计时需要用户自行添加；主题只定义 `__timeout__` 进度条样式。

## 未验证与边界

- 只验证原生 1920×1080 和 1280×720，均为 16:9。4:3、1366×768、其他 16:9 尺寸、2K/4K、letterboxing 和任意全局 gfxmode 缩放都没有验证。
- 真实 720p 显示器的自动选择没有验证。QEMU 默认选了 1080p；公开的 720 结果是显式设置 `theme.gfxmode` 后取得的。若机器启动到非预期模式，可在主题配置里设 `"gfxmode": "1280x720"`，或使用 Ventoy 的分辨率控制。
- 只验证 Ventoy 1.1.19。其他 1.1.x 版本可能可用，但不在已确认范围。
- 没有真实 USB 闪存盘、不同文件系统的缓存策略、各主板固件、Secure Boot 的 DB/KEK/MOK 注册、dock/hub 或独立显卡输出路径的测试。公开矩阵的基线是 QEMU 虚拟 USB、exFAT 与 OVMF。
- `d`、`w`、`r`、`i`、`u` 只用来确认六个变量的显示。未验证 WIMBOOT、memdisk、GRUB2 模式的引导，未验证 ISO 的 EFI 驱动，未完成操作系统安装，公开记录也没有从菜单启动任何操作系统的证据。
- 公开截图没有覆盖滚动到列表末尾、F1 帮助层、插件配置自检、倒计时文字与实心条的完整运行、二级启动菜单。Legacy BIOS 不在公开范围内。
- 长名称被 Ventoy 硬裁断，不换行且没有省略号。主题标题和小字由仓库控制，菜单里的 ISO 名称由 Ventoy 提供。
- 仓库带 CI 工作流文件；工作流是否运行及结果以托管平台 Actions 页面为准，本文不把 workflow 文件存在当作已运行证据。Release 的签名与 provenance attestation 未配置。

## 公开检查

```text
npm ci
npm run build:public
npm run verify
npm run check
npm run audit:public
```

`npm run verify` 检查三个公开 ZIP 和 `SHA256SUMS.txt`；`npm run check` 运行 Biome、TypeScript 严格检查与 Vitest；`npm run audit:public` 检查待公开文件清单和白名单。`scripts/vm-smoke.sh` 是 root 下手动执行的 Linux VM 冒烟脚本，属于辅助手段，不是本页运行矩阵的来源，也不替代自动验收。
