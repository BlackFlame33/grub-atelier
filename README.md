# GRUB ATELIER

面向 [Ventoy](https://www.ventoy.net/) 的 GRUB 主题项目。TypeScript 生成背景、九宫格切片、`theme.txt`、Ventoy 预设和 GRUB 位图字体，打包成可安装的 ZIP。

**简体中文是主要文档语言。** [English reference](docs/en/README.md) · [架构](docs/ARCHITECTURE.md) · [兼容性](docs/COMPATIBILITY.md) · [验证](docs/VERIFICATION.md) · [素材与许可](docs/ART_AND_LICENSES.md)

## 两套设计，共用一个插画接口

当前版本是 2.0.0。Open Edition 公开维护两套重新设计的主题，各有 1920×1080 和工程内重新排版的 1280×720 两档：

| RHODES ISLAND // PRTS · FROST DOCK | ENDFIELD // SIGNAL FIELD |
| --- | --- |
| ![FROST DOCK 在 Ventoy 1.1.19 UEFI 中运行](docs/screenshots/open-rhodes-1920x1080.png) | ![SIGNAL FIELD 在 Ventoy 1.1.19 UEFI 中运行](docs/screenshots/open-endfield-1920x1080.png) |

FROST DOCK 把插画留作左侧主场景，右侧用一组冷白磨砂磁贴承载标题和菜单。最大的标题牌是「终端 / BOOT MENU」，选中行翻成青蓝白字并带一道橙线，其余行是深墨字浅卡片，底部热键收在暗色玻璃条里。颜色只表达层级和状态，不再用仪表刻度或伪代码装饰画面。

SIGNAL FIELD 用暖铝白网格纸和炭黑斜切舞台把人物与操作区分开。Archivo Black 大标题、协议终端副题和石墨切角行构成左侧信息层次；大面积信号黄只给当前选中项，形状是右指的楔形。右侧保留轻量的原创观测盘、轨道弧和星体，不读虚构数据。

两套主题都通过同一个 `Artwork` 输入渲染界面。`open` 装的是项目自己画的矢量插画；`archive` 只在构建者有合法素材和授权时读取本地原图；`custom` 接收使用者的 PNG、JPEG 或 WebP。换的是插画槽，标题牌、菜单、切片、字体、配色语义和安装流程不变。公开仓库只有 `open` 的素材、截图和成品。

Open 实机截图另见 [Endfield 1080p](docs/screenshots/open-endfield-1920x1080.png)、[Rhodes 720p](docs/screenshots/open-rhodes-1280x720.png)、[Endfield 720p](docs/screenshots/open-endfield-1280x720.png)。这些是 Ventoy 1.1.19 在 QEMU/OVMF UEFI 下的实际画面，不是渲染器拼出的模拟菜单。

## 安装公开主题

环境基线为官方 Ventoy 1.1.19。U 盘数据分区里需至少有一个 Ventoy 能识别的镜像；数据分区卷标通常是 `Ventoy`，另一分区 `VTOYEFI` 不要写。

ZIP 不提交到 git。可以从 Release 下载，或在本地 `npm run build:public` 后从 `dist/public/` 取。每个 ZIP 已包含 `tools/grub-atelier-install.mjs`，不需要另外安装 Node 依赖。

```powershell
Expand-Archive .\rhodes-prts-open-ventoy-v2.0.0.zip -DestinationPath .\grub-atelier
node .\grub-atelier\tools\grub-atelier-install.mjs install --archive .\rhodes-prts-open-ventoy-v2.0.0.zip --target E:\ --dry-run
node .\grub-atelier\tools\grub-atelier-install.mjs install --archive .\rhodes-prts-open-ventoy-v2.0.0.zip --target E:\
```

`E:\` 是 Ventoy 数据分区的根，不是 `E:\ventoy`。Linux 用挂载点，例如 `--target /media/$USER/Ventoy`。先看 `--dry-run` 的增改计划；Windows 阻止写入可移动盘时，关闭占用该卷的程序后重试。

安装器核验归档清单与文件哈希，识别卷标或真实 `ventoy/` 目录，拒绝 `VTOYEFI`。它只合并 `ventoy.json` 的 `theme`，保留 `control`、`menu_alias` 等其它键与注释。替换前把旧文件备份到 `~/.grub-atelier/backups/<id>`；`restore` 可回退，配置在安装后被改动时会拒绝，确需覆盖才用 `--force`。恢复检查备份记录和当前配置是否漂移，不会重新校验备份中每张图片；哈希也用于完整性而非发布者签名。

也可以手动安装：把 ZIP 中 `ventoy/` 下的主题目录合入数据分区同名目录，并把 `presets/` 对应文件里的 `theme` 对象合并进 `ventoy.json`。手动修改前先备份。

## 选哪个包

| 文件 | 包含 | 使用说明 |
| --- | --- | --- |
| `rhodes-prts-open-ventoy-v2.0.0.zip` | FROST DOCK 的 1080p 与原生 720p | `default_file: 0`、`resolution_fit: 1`，在两档支持的显示模式下匹配同风格版本 |
| `endfield-signal-open-ventoy-v2.0.0.zip` | SIGNAL FIELD 的 1080p 与原生 720p | 同上 |
| `dual-1920x1080-open-ventoy-v2.0.0.zip` | 两套的 1080p | `default_file: 1`，两份文件列表默认显示第一项 Rhodes；`gfxmode: "1920x1080"` |

单主题包不要直接用于 4:3 或只支持别的分辨率的显示输出。720p 版本是独立排版和单独生成的字体，不是把 1080p 缩图。本次 720p 实拍通过把测试盘 `gfxmode` 设为 `1280x720` 得到，未验证物理显示器的 EDID 自动协商。

随包预设不启用倒计时。主题里已定义 `__timeout__` 进度条；要在 `ventoy.json` 的 `control` 中加入 `{"VTOY_MENU_TIMEOUT":"30"}` 才会出现。运行期版本、热键和五种模式状态由 Ventoy 自己绘制：`@VTOY_HOTKEY_TIP@` 常显，其余变量只在对应模式启用时有字。

## 用自备图片构建私有版

`artwork` 命令把一张图编译成对应风格的单主题包，输出两档 PNG 成品：

```bash
npm ci
# 先在 Windows 准备好 grub-mkfont，见下方“构建”
npm run dev -- artwork --theme rhodes --image "/path/to/portrait.png" --out dist/custom
npm run dev -- artwork --theme endfield --image "/path/to/portrait.webp" --out dist/custom
```

- 输入支持 PNG、JPEG、WebP；源文件不超过 32 MiB、4000 万像素。只读原图，不会重写它。带方向信息的照片会先摆正。
- 有透明背景的图会保留透明区域并居中摆放：Rhodes 放在左侧深青画幅，Endfield 放在右侧炭黑舞台。完全不透明的图按主体位置裁切填充：Rhodes 填满左图槽并向右渐隐，Endfield 填满右舞台。人物、明暗和透明边缘是否合适仍需自己看图；复杂背景可能干扰文字。
- 源码和步骤可复现，但**成品位图就是你的插画**。包内 `ARTWORK.txt` 记录源文件名、尺寸、字节数、SHA-256、透明标记，并声明素材不在 MIT 范围内；ZIP 不包含原始文件，只包含合成后的主题图。公开或分享前自行确认图片授权，Private 输出不要提交到本仓库、Release 或 Issue。
- 出包位于 `dist/custom/`，名称形如 `rhodes-prts-custom-ventoy-v2.0.0.zip`。安装方式与公开包相同。`npm run build:public` 会顺带打包安装器到 `dist/bin/`。

## 构建与检查

需要 Node.js ≥22.18、npm，以及能运行 `grub-mkfont`（本机基线为 2.12）。Linux 安装 `grub-common` 等提供该命令的包即可；Windows 经 WSL 调用，默认发行版 `Ubuntu-24.04`，可用 `GRUB_ATELIER_WSL_DISTRO` 指定其它发行版。生成 PF2 不需要浏览器或联网服务。

```bash
npm ci
npm run build:public    # 原创主题 → dist/public/，三个 ZIP
npm run verify          # ZIP/SHA256SUMS、清单、尺寸、PNG、PF2 引用和预设一致性
npm run check           # Biome、tsc --noEmit、Vitest
npm run audit:public    # 检查将公开的文件是否混入私有素材、密钥或未允许的位图
```

中国网络可给 `npm ci` 加 `--registry=https://registry.npmmirror.com`。字体已随仓库提供，构建时不会下载图片。PF2 缓存在 `.cache/pf2/`，换字重或字号会生成新文件。

本地 `archive` 构建只在你有合法素材时可用，入口为 `npm run build:private`；需要的原图及 SHA 校验值由你自己的私有流程管理，不写入公开文档。`build:all` 同时做两个 edition。公开 clone 只跑 `build:public` 即可。

ZIP 以固定顺序、文件权限和本地 `ZIP_MTIME` 打包，同输入同环境同字节。清单列出 98 个条目：每主题 44 件、预设、许可、README、安装器和 manifest。主题文件的组织见 [架构](docs/ARCHITECTURE.md)。

## 验证范围

自动化检查覆盖两档几何、字体契约、GRUB 文本输出、切片与透明 PNG、Ventoy JSONC 合并、安装/恢复、配置漂移保护、自备图输入与打包边界。公开边界的审计只允许四张 Open 实机图进入仓库。命令与成品见 [验证记录](docs/VERIFICATION.md)，分辨率与已知限制见 [兼容性](docs/COMPATIBILITY.md)。

已实际运行：官方 Ventoy 1.1.19 的 QEMU/OVMF UEFI 1920×1080；Open Edition 两套主题，以及强制 1280×720 的原生版。两档实测了菜单、滚动、中文/英文提示、六种运行变量的展开（含临时开启倒计时）。没有验证所有物理显卡、Secure Boot 策略、真实 720p 显示器协商、引导镜像到安装器完成或其它 Ventoy 版本。隔离环境里启动镜像的验证与主题能否绘制是两回事。

## 公开与私有

公开树只放：原创代码和矢量装饰、OFL 字体、公开文档、Open 实机截图。`private/`、`.scratch/`、`.cache/`、`dist/`、`node_modules/` 都被忽略。私有主题池的素材、名单、哈希、设备/备份、截图都不属于公开文档；不要贴到 Issue、PR 或 Release。

发现公开树可能混入私材，先跑 `npm run audit:public`，并按 [安全说明](SECURITY.md) 私下报告。贡献前读 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可与致谢

原创代码、工具、文档与原创装饰采用 [MIT](LICENSE)。构建位图使用 Archivo Black、Rajdhani、IBM Plex Mono、Noto Sans SC；仓库还保留了 Barlow Condensed 字体备选。它们均附 SIL Open Font License 1.1，见 `assets/fonts/OFL-*.txt`。运行时 GRUB 字体由 Noto Sans SC 生成，属同一 OFL 衍生使用。

《明日方舟》《明日方舟：终末地》及 Ventoy、GRUB 等名称属于各自权利人。本项目是非官方粉丝主题工程，与权利人或 Ventoy 作者没有隶属、赞助或背书关系。公开仓库不包含游戏官方插画；含此类素材的本地构建不随仓库分发。
