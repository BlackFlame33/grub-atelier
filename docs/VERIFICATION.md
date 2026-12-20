# 验证记录

英文参考：[Verification record](en/VERIFICATION.md)。日期：2026-12-21（Asia/Shanghai）；运行时：官方 Ventoy 1.1.19；本次测试对象为仓库 2.0.0 最终源码与重建归档。结果仅适用于 [兼容性](COMPATIBILITY.md) 列出的环境。

## 自动校验

- `npm run build:all`：exit 0。Open 与本地 archive 各生成三个 v2.0.0 ZIP；每主题 44 文件，每归档 98 条目。
- `npm run verify`、`npm run verify:private`：exit 0。核对 `SHA256SUMS.txt`、manifest、主题/文件字节、PNG 解码与尺寸/无透明通道约束、PF2 引用、预设和许可入口。自动校验检查结构，不替代画面检查。
- `npm run check`：exit 0。Biome、`tsc --noEmit`、Vitest 共 **5 个文件、52 个测试**：主题契约 19、打包 15、边界 11、归档产物 2、自备图 5。
- `npm run audit:public`：exit 0。扫描可发布的已追踪/未忽略文件，只允许四张列明白名单截图进入公开树；审计不是安全证明，也不替代构建测试。

## 最终 Open 归档

| 文件（位于忽略的 `dist/public/`） | 字节 | SHA-256 |
| --- | ---: | --- |
| `dual-1920x1080-open-ventoy-v2.0.0.zip` | 9,466,808 | `1b0dff0012f36e7c58a3c2dda8f4ed1ef2041b6be040aa86f1ba3c755c9366ff` |
| `rhodes-prts-open-ventoy-v2.0.0.zip` | 7,503,256 | `36607661a8a6e0906739da411a9cdcc66359f2668001f5efccb09f6243d0c9e0` |
| `endfield-signal-open-ventoy-v2.0.0.zip` | 7,677,282 | `5483b8395e740c475a1913869866ff4ff29eb8dd6cf5c710c3144575f0a98d16` |

本地 archive 同版重建也通过校验（`private/dist/`，不随公开树发布）：`rhodes-prts-ventoy-v2.0.0.zip` 10,729,879 B、`endfield-signal-ventoy-v2.0.0.zip` 8,965,305 B、`dual-1920x1080-ventoy-v2.0.0.zip` 12,552,119 B。哈希列在同目录被忽略的 `SHA256SUMS.txt`；私有素材、装配名单与来源记录不写进公开文档。

## 官方 Ventoy 实际画面

公开截图已全部替换为最终 v2 实拍。测试在隔离虚拟盘进行，不改动实体 U 盘。

| 证据 | 观察 |
| --- | --- |
| [Open Rhodes 1920×1080](screenshots/open-rhodes-1920x1080.png) | 第一项蓝青选中，冷白磁贴与橙短线可辨；长中英混合名硬裁不出框；右侧滑块随列表出现；底部英文热键在暗玻璃条内完整 |
| [Open Endfield 1920×1080](screenshots/open-endfield-1920x1080.png) | 石墨行与黄楔选中；原创观测盘、标题与右装饰无遮挡；热键和状态行不压右侧归档编号 |
| [Open Rhodes 1280×720](screenshots/open-rhodes-1280x720.png) | 单主题预设换档测试；标题牌、五行、滑块与底部文字采用独立 720 排版，热键通过放大复核完整 |
| [Open Endfield 1280×720](screenshots/open-endfield-1280x720.png) | 独立 720 背景和 20/14/12 px 字体；另以 `d w r i u` 启用状态变量，两列文字与底部热键无相互覆盖 |

另在隔离盘核对：F5 Tools 子菜单继承主题切片和字体；从清单选中另一主题后背景、着色器切片、文字立即切换，同会话可手工换装。最终双主题包注册两套 1080p；F5 列表显示原生主题路径并按其宽度裁剪。

运行变量在最终 Open 两套主题上均实际展开：`@VTOY_HOTKEY_TIP@` 常显；`d`→`[Memdisk]`、`i`→`Compatible Mode`、`r`→`GRUB2 Mode`、`w`→`WIMBOOT Mode`、`u`→`UEFI FS`。这是 Ventoy 自身状态字，不表示本项目验证过各模式引导结果。英文环境中 Endfield 两列与 Rhodes 单行都通过；中文 zh_CN 的热键在私有池验证过字形覆盖，不把语言切换说成已对最终公开包逐句复测。

倒计时只在测试盘临时写入 `control: [{ "VTOY_MENU_TIMEOUT": "30" }]`；正式预设不含该项。两套 1080p 主题均看到进度填充与剩余秒数变化：FROST DOCK 为蓝青填充暖字，SIGNAL FIELD 为黄色填充、浅灰轨、墨字。截图时取到不同的剩余时间，说明数字由运行时更新。

## 自备图与许可测试

自动测试用合成的渐变不透明图及带透明通道的剪影，不改动其源字节，核对载入元数据、误格式/超限拒绝、四种主题×透明度输出、opaque PNG 与尺寸、包名/预设/ARTWORK 记录/哈希。样张仅存于忽略的测试目录，不进入仓库或发布包。实际自备图在真实固件的显示仍属用户自行预览范围；自动测试只说明合成、打包与结构契约成立。

## 本地说明

发布工作流仅构建 Open Edition；它是否在 GitHub 托管环境运行，以仓库 Actions 状态为准，本记录只报告本地证据。GitHub-hosted 运行器的 KVM 可用性、真实硬件与物理移动盘的加载时延未测。
