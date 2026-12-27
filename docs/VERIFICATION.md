# 验证记录

英文参考：[Verification record](en/VERIFICATION.md)。日期：2026-12-27（Asia/Shanghai）；运行时：官方 Ventoy 1.1.19；本次测试对象为仓库 3.0.0 最终源码、重建归档与终末地主题改造。结果仅适用于 [兼容性](COMPATIBILITY.md) 列出的环境。

## 自动校验

- `npm run build:all`：exit 0。Open 与本地 archive 各生成三个 v3.0.0 ZIP；两个主题族均含 15 档原生布局，每主题目录 41 个文件。
- `npm run verify`、`npm run verify:private`：exit 0。核对 `SHA256SUMS.txt`、manifest、主题/文件字节、PNG 解码与尺寸/无透明通道约束、PF2 引用、预设和许可入口。自动校验检查结构，不替代画面检查。
- `npm run check`：exit 0。Biome、`tsc --noEmit`、Vitest 共 **6 个文件、159 个测试**：主题契约 123、打包 15、边界 11、归档产物 2、自备图 6、SIGNAL FIELD 地形与中性配色 2。
- `npm run audit:public`：exit 0。扫描可发布的已追踪/未忽略文件，只允许四张列明白名单截图进入公开树；审计不是安全证明，也不替代构建测试。

## 最终 Open 归档

| 文件（位于忽略的 `dist/public/`） | 字节 | SHA-256 |
| --- | ---: | --- |
| `dual-responsive-open-ventoy-v3.0.0.zip` | 39,525,112 | `067c069c9b2b580f5ae30001c0c6d341193bd1ff32b9ff7c044f9cc642bd8fe8` |
| `rhodes-prts-open-ventoy-v3.0.0.zip` | 30,122,521 | `3f35476d1445dd412030e18b86d9672ae2242c97838451102ab13a6735df867f` |
| `endfield-signal-open-ventoy-v3.0.0.zip` | 35,052,918 | `d69913d984b1ee423ae2e4d5668e1a9606de62b7cb3a50a741c60d137c40994c` |

本地 archive 同版重建也通过校验（`private/dist/`，不随公开树发布）：`rhodes-prts-ventoy-v3.0.0.zip` 65,119,747 B、`endfield-signal-ventoy-v3.0.0.zip` 48,621,915 B、`dual-responsive-ventoy-v3.0.0.zip` 88,091,446 B。哈希列在同目录被忽略的 `SHA256SUMS.txt`；私有素材、装配名单与来源记录不写进公开文档。

## 官方 Ventoy 实际画面

公开截图中的 SIGNAL FIELD 已替换为本次最终实拍。测试在隔离虚拟盘进行，不改动实体 U 盘。

| 证据 | 观察 |
| --- | --- |
| [Open Endfield 1920×1080](screenshots/open-endfield-1920x1080.png) | 官方 Ventoy 1.1.19 UEFI 实际启动；五条测试 ISO 下选中行整行信号黄、左刻线变右指三角；中性白圆角卡片、细灰描边、Saira 大标题与协议终端副题间距清楚；长中英混合名在卡片边界硬裁；右侧烟炭黑观测场与等高线完整，底部热键不压编号 |
| [Open Endfield 1280×720](screenshots/open-endfield-1280x720.png) | 同一包在测试盘强制原生 `gfxmode` 为 1280×720；独立 720 排版、圆角卡片、中英文字与等高线画面完整 |
| 本地 Archive Endfield 1920×1080 | 同一官方 Ventoy 隔离盘，`private/dist/endfield-signal-ventoy-v3.0.0.zip` 的 UEFI 实拍通过；五条菜单、中性纸面与卡片布局正常，右侧观测场由授权人物插画占用。证据保存在忽略的 `.cache/vm/endfield-archive-1080.png`，不进入公开树 |

本次终末地改造没有重新运行 F5 切换、滚动条、六类运行变量与临时倒计时；Rhodes 的两张公开截图沿用既有 UEFI 实拍，未用本次构建重新取证。这些项目不写成本轮新增结论。列表上限、滚动与状态布局由生成器契约、主题/切片测试及 15 档输出检查覆盖。

## 自备图与许可测试

自动测试用合成的渐变不透明图及带透明通道剪影，不改动源字节，核对载入元数据、误格式/超限拒绝、四种主题×透明度输出、opaque PNG 与尺寸、包名/预设/ARTWORK 记录/哈希。SIGNAL FIELD 的 Open、Archive 与 custom 共用同一几何、卡片切片与等高线/插画槽；测试覆盖 custom 在 640×480、1280×840、2560×1440、3840×2160 的原生输出。样张仅存于忽略的测试目录，不进入仓库或发布包。实际自备图在真实固件的显示仍属用户自行预览范围；自动测试只说明合成、打包与结构契约成立。

## 本地说明

ZIP 的条目顺序与时间戳固定；但字体位图由各环境的 `grub-mkfont` 生成，图像库与平台版本也可能引入编码差异，因此不同环境重建出的 ZIP 哈希可能不同。每个 GitHub Release 附带的 `SHA256SUMS.txt` 是该次发布产物的校验依据；上表是本次 Windows 本地构建记录，不应当作其它环境重建的预期哈希。SIGNAL FIELD 的 Archive 中性配色断言使用临时的合成透明占位图，不读取私有插画；真实 Archive 素材的证据仍来自上表实拍与本地私有构建。

发布工作流仅构建 Open Edition；它是否在 GitHub 托管环境运行，以仓库 Actions 状态为准，本记录只报告本地证据。GitHub-hosted 运行器的 KVM 可用性、真实硬件与物理移动盘的加载时延未测。
