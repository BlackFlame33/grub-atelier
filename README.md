# GRUB ATELIER

面向 [Ventoy](https://www.ventoy.net/) 的 GRUB 主题工程。TypeScript 为不同画布生成原生布局、背景、九宫格切片、`theme.txt`、Ventoy 预设和 GRUB 位图字体，再打包成可安装的 ZIP。

**简体中文是主要文档语言。** [English reference](docs/en/README.md) · [架构](docs/ARCHITECTURE.md) · [兼容性](docs/COMPATIBILITY.md) · [验证](docs/VERIFICATION.md) · [素材与许可](docs/ART_AND_LICENSES.md)

## 两套设计，共用一个插画接口

当前版本是 3.0.0。Open Edition 公开维护两套主题，每套按同一组分辩率目录生成原生布局，不再只提供 1080p 和 720p：

| RHODES ISLAND // PRTS · FROST DOCK | ENDFIELD // SIGNAL FIELD |
| --- | --- |
| ![FROST DOCK 在 Ventoy 中运行](docs/screenshots/open-rhodes-1920x1080.png) | ![SIGNAL FIELD 在 Ventoy 中运行](docs/screenshots/open-endfield-1920x1080.png) |

FROST DOCK 把插画留作主场景，右侧用冷白磨砂磁贴承载标题和菜单。大字「终端 / BOOT MENU」是主标题牌，选中行是青蓝底白字并带橙色短线，普通行是浅底深墨字，底部热键收进暗色玻璃条。

SIGNAL FIELD 用中性混凝土白与烟炭黑等高线观测场分开操作区与插画区，中间是一条信号黄斜切线。Saira 宽体大标题、协议终端副题、中性白圆角卡片与细灰描边构成瑞士工业式信息层次；选中行整行填充信号黄，左侧刻线变为右指三角。右侧 Open Edition 的原创地形场由确定性连续模型逐层描出，Archive 与自备插画则占用同一观测场位置，不读虚构数据。

两套主题都通过同一个 `Artwork` 输入渲染界面。`open` 装的是项目自己画的矢量图；`archive` 只读取构建者自己的本地授权素材；`custom` 接收使用者的 PNG、JPEG 或 WebP。换的是插画槽，标题牌、菜单、切片、字体、配色语义和安装流程不变。公开仓库只有 `open` 的素材、截图和成品。

## 分辨率目录

v3 的目录是 3840×2160、3440×1440、2560×1440、2560×1080、1920×1200、1920×1080、1600×1200、1600×900、1366×768、1280×840、1280×800、1280×720、1024×768、800×600、640×480。预设的 `gfxmode` 按此顺序申请模式，`resolution_fit: 1` 用于匹配当前可用的模式。

每个分辨率有自己的画布、几何、字号和切片，不是把 1080p 整图缩放或拉伸。标题、菜单、进度条、滚动条、热键和五种 Ventoy 模式提示都从同一套几何协议派生；宽屏改变构图分配，4:3 和低分辨率会缩小边距与字号，底板和字重保留层次。Ventoy 仍是最终绘制者：若固件或显卡不提供某个图形模式，主题不能强制显示该模式。

## 安装公开主题

环境基线为官方 Ventoy 1.1.19。数据分区里需至少有一个 Ventoy 能识别的镜像；卷标通常是 `Ventoy`，另一分区 `VTOYEFI` 不要写。

ZIP 不提交到 git。可以从 [GitHub Releases](https://github.com/BlackFlame33/grub-atelier/releases) 下载，或本地 `npm run build:public` 后从 `dist/public/` 取。每个 ZIP 自带安装器，不需要另装 Node 依赖。

```powershell
Expand-Archive .\rhodes-prts-open-ventoy-v3.0.0.zip -DestinationPath .\grub-atelier
node .\grub-atelier\tools\grub-atelier-install.mjs install --archive .\rhodes-prts-open-ventoy-v3.0.0.zip --target E:\ --dry-run
node .\grub-atelier\tools\grub-atelier-install.mjs install --archive .\rhodes-prts-open-ventoy-v3.0.0.zip --target E:\
```

`E:\` 是 Ventoy 数据分区的根，不是 `E:\ventoy`。Linux 用挂载点，例如 `--target /media/$USER/Ventoy`。先看 `--dry-run`；Windows 阻止写入可移动盘时，关闭占用该卷的程序后重试。

安装器核验归档清单与文件哈希，识别卷标或真实 `ventoy/` 目录，拒绝 `VTOYEFI`。它只合并 `ventoy.json` 的 `theme`，保留 `control`、`menu_alias` 等其它键与注释。替换前把旧文件备份到 `~/.grub-atelier/backups/<id>`；`restore` 可回退，配置在安装后被改动时会拒绝，确需覆盖才用 `--force`。恢复检查备份记录和当前配置是否漂移，不会重新校验备份中每张图片；哈希用于完整性而非发布者签名。

手动安装时，把 ZIP 中 `ventoy/` 的主题目录合入数据分区的同名目录，再把 `presets/` 里的 `theme` 对象合并进 `ventoy.json`。手动修改前先备份。

## 选哪个包

| 文件 | 包含 | 使用说明 |
| --- | --- | --- |
| `rhodes-prts-open-ventoy-v3.0.0.zip` | FROST DOCK 的 15 档原生布局 | 单主题，`default_file: 0`、`resolution_fit: 1`，在当前可用模式里选择 |
| `endfield-signal-open-ventoy-v3.0.0.zip` | SIGNAL FIELD 的 15 档原生布局 | 同上 |
| `dual-responsive-open-ventoy-v3.0.0.zip` | 两套主题各 15 档，共 30 个主题目录 | `default_file: 0`、`resolution_fit: 1`：冷启动在当前可用模式的 Rhodes / Endfield 间随机；F5 的工具菜单可手动换另一风格 |

包内只保存一份规范化 PF2 字体库，放在每包首个主题目录的 `fonts/`，预设的 `fonts` 列出全部不同字重与字号。主题共享字体，各自保留独立的背景、切片和文本布局。这样 15 档不会重复携带相同字体，也不会出现某档缺失字形。

随包预设不启用倒计时。主题已定义 `__timeout__` 进度条；要在 `ventoy.json` 的 `control` 加入 `{"VTOY_MENU_TIMEOUT":"30"}` 才会出现。运行期版本、热键和模式状态由 Ventoy 自己绘制：`@VTOY_HOTKEY_TIP@` 常显，其余变量只在对应模式启用时有字。

## 用自备图片构建私有版

`artwork` 命令把一张图编译成对应风格的单主题包，默认输出整个分辨率目录：

```bash
npm ci
# 先在 Windows 准备好 grub-mkfont，见下方“构建”
npm run dev -- artwork --theme rhodes --image "/path/to/portrait.png" --out dist/custom
npm run dev -- artwork --theme endfield --image "/path/to/portrait.webp" --out dist/custom
```

- 输入支持 PNG、JPEG、WebP，源不超过 32 MiB、4000 万像素；只读原图。带方向信息的照片会先摆正。
- 透明图保留透明区域：Rhodes 放入左侧深青画幅，Endfield 居中放进右侧炭黑舞台。不透明图按主体位置裁切：Rhodes 填满左图槽并向右渐隐，Endfield 填满右舞台。用 `--resolutions 2560x1440,1280x840` 可只构建所需档位，字体库仍包含 4K 规范目录所需字形。
- 成品位图包含你的插画。包内 `ARTWORK.txt` 记录源文件名、尺寸、字节、SHA-256、透明标记，并声明素材不在 MIT 范围内；ZIP 不包含原始文件，只包含合成后的主题图。分享前自行确认图片授权；私有输出不要提交到本仓库、Release 或 Issue。
- 输出位于 `dist/custom/`，名称形如 `rhodes-prts-custom-ventoy-v3.0.0.zip`。安装方式与公开包相同。`npm run build:public` 会顺带打包安装器到 `dist/bin/`。

## 构建与检查

需要 Node.js ≥22.18、npm，以及能运行 `grub-mkfont`（本机基线为 2.12）。Linux 安装提供该命令的 `grub-common` 等包即可；Windows 经 WSL 调用，默认发行版 `Ubuntu-24.04`，可用 `GRUB_ATELIER_WSL_DISTRO` 指定其它发行版。生成 PF2 不需要浏览器或联网服务。

```bash
npm ci
npm run build:public    # 原创主题 → dist/public/，三个 ZIP
npm run verify          # ZIP/SHA256SUMS、清单、尺寸、PNG、PF2 引用和预设一致性
npm run check           # Biome、tsc --noEmit、Vitest
npm run audit:public    # 检查将公开的文件是否混入私有素材、密钥或未允许的位图
```

中国网络可给 `npm ci` 加 `--registry=https://registry.npmmirror.com`。字体已随仓库提供，构建不下载图片；PF2 按 `NotoSansSC-<weight>-<sizePx>.pf2` 缓存在 `.cache/pf2/`。`dev` 支持 `--resolutions` 限定构建档位，完整默认目录用于发布测试。

本地 `archive` 构建只在有合法素材时可用，入口为 `npm run build:private`；需要的原图及 SHA 由私有流程管理，不写入公开文档。`build:all` 同时做两个 edition。公开 clone 跑 `build:public` 即可。

ZIP 以固定顺序、文件权限和本地 `ZIP_MTIME` 打包，同输入同环境同字节。文件组织见 [架构](docs/ARCHITECTURE.md)。

## 验证范围

自动化检查覆盖 15 档几何与字体契约、原生尺寸 PNG、九宫格切片、GRUB 文本、共享字体清单、Ventoy JSONC 合并、安装与恢复、配置漂移保护、自备图输入和打包边界。实拍矩阵、命令与成品见 [验证记录](docs/VERIFICATION.md)，固件和显示边界见 [兼容性](docs/COMPATIBILITY.md)。

公开树只放原创代码、矢量装饰、OFL 字体、公开文档和 Open 实机截图。`private/`、`.scratch/`、`.cache/`、`dist/`、`node_modules/` 都被忽略。发现公开树可能混入受限素材，先跑 `npm run audit:public`，并按 [安全说明](SECURITY.md) 私下报告。贡献前读 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可与致谢

原创代码、工具、文档与原创装饰采用 [MIT](LICENSE)。构建位图使用 Saira、Rajdhani、IBM Plex Mono、Noto Sans SC；仓库还保留 Archivo Black 与 Barlow Condensed 备选。它们均附 SIL Open Font License 1.1，见 `assets/fonts/OFL-*.txt`。运行时 GRUB 字体是 Noto Sans SC 的 OFL 衍生位图。

《明日方舟》《明日方舟：终末地》及 Ventoy、GRUB 等名称属于各自权利人。本项目是非官方粉丝主题工程，与权利人或 Ventoy 作者没有隶属、赞助或背书关系。公开仓库不包含游戏官方插画；含此类素材的本地构建不随仓库分发。
