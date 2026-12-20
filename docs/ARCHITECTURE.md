# 架构

## 从插画到可启动包

```text
ThemeSpec + ThemeLayout（rhodes / endfield × 1080p / 720p）
  + Edition（open / archive / custom）与可选 CustomArtwork
        ↓ renderFrostDock / renderSignalField
背景 PNG + 九宫格与滚动条切片 + theme.txt + 3 个 PF2
        ↓ 清单、哈希、确定性 ZIP、SHA256SUMS.txt
主题 ZIP → 安装器写入 Ventoy 数据分区 → GRUB 在启动时加载
```

公开入口：[src/themes/rhodes.ts](../src/themes/rhodes.ts)、[src/themes/endfield.ts](../src/themes/endfield.ts)、[src/themes/index.ts](../src/themes/index.ts)。它们只保存规格与设计 token；[src/render/frost-dock.ts](../src/render/frost-dock.ts) 和 [src/render/signal-field.ts](../src/render/signal-field.ts) 读规格和插画出图。初版的独立渲染器已被这套共享插画槽的引擎替换。

| 模块 | 职责 |
| --- | --- |
| `src/core/types.ts` | ThemeKey、Edition、几何、标签、字体与构建结果类型 |
| `src/render/geometry.ts` | 两套设计在 1080p/720p 的栅格坐标，菜单、标题牌、进度、终端框和运行标签共用 |
| `src/render/frost-dock.ts` | FROST DOCK 的标题牌、冷白磁贴与蓝青高亮；原创脉冲、私用 slot 或自备图 |
| `src/render/signal-field.ts` | SIGNAL FIELD 的网格纸、炭黑舞台、石墨切角与黄色楔形；Endfield 原创徽记或用户图 |
| `src/render/custom-art.ts` | 只读载入 PNG/JPEG/WebP，验证大小/像素、方向与透明度，记录原图哈希 |
| `src/render/slices.ts`、`svg.ts` | 九宫格切片与 resvg/Sharp 栅格化 |
| `src/fonts/pf2.ts` | 调 `grub-mkfont`、按字重/字号缓存并给出 GRUB 实际字体名 |
| `src/grub/theme.ts` | 生成 GRUB gfxmenu 的 `theme.txt` |
| `src/ventoy/preset.ts`、`zip.ts` | Ventoy 预设、包名和确定性归档 |
| `src/build/build.ts` | edition/custom 构建、逐文件清单、OFL/安装器/说明打包 |
| `src/verify/check.ts` | 发布包的独立结构与引用核对 |
| `src/installer/` | 识别目标、备份、JSONC 合并、恢复、诊断 |

## 两种视觉系统

**FROST DOCK / Rhodes Island // PRTS** 以深青、冷白、蓝青、橙色组成一套有职责的颜色：深青是场景与文字对比底色，冷白是信息磁贴，蓝青表示当前选择，橙色只作短刻线。标题牌用 Noto Sans SC Bold 的大字「终端」，菜单文字 Bold30/20；菜单与文字由 GRUB 绘制，背景上的标题牌、六边形晶格与底部暗玻璃条是烘焙位图。原创插画为六节点轨道和心电脉冲；archive 时把合法原图放左幅并渐隐入右栏。

**SIGNAL FIELD / Endfield** 用偏暖的铝白纸、细网格与炭黑舞台构成亮暗两面，信号黄是状态色。Archivo Black 大标题、Noto Sans SC Bold「协议终端」、Rajdhani 辅助字和 IBM Plex Mono 微标都在背景阶段栅格化；GRUB 只加载 Noto 的菜单/信息/热键 PF2。普通行是带切角的石墨导轨；选中项是右指黄楔、黑字与黑色斜杠。原创观测盘由青绿圆盘、四角星、山脊、行星、轨道弧组成，archive/custom 时舞台承接角色插图。大面积黄只给当前动作；淡黄弧线只是背景品牌图形。

### 运行期几何（px）

| 主题/画布 | 菜单框 x,y,w,h | 行高 / 间距 | 菜单 / 信息 / 热键 PF2 | 进度条 x,y,w,h |
| --- | --- | --- | --- | --- |
| Rhodes 1920×1080 | 1179,263,666,480 | 74 / 24 | Bold30 / Regular20 / Regular18 | 1180,760,664,34 |
| Rhodes 1280×720 | 786,175,445,320 | 49 / 16 | Bold20 / Regular14 / Regular12 | 787,507,443,23 |
| Endfield 1920×1080 | 79,347,768,484 | 86 / 12 | Bold30 / Regular20 / Regular18 | 80,844,766,28 |
| Endfield 1280×720 | 52,231,513,323 | 57 / 8 | Bold20 / Regular14 / Regular12 | 53,563,511,19 |

位置和色彩以 `geometry.ts` 与主题规格为准。两套的 `item_padding` 都是 0，配合切片留白对齐像素；透明 `menu_*` 负责让 GRUB 计算尺寸，实际行底来自 `item_*` 与 `select_*`。滚动条宽 10、保留区为 0，滑块由 `slider_*.png` 绘制。

## 自备插画的两种输入

`loadCustomArtwork(path)` 读取原始字节和哈希，不改写源。上限 32 MiB、4000 万像素，只接受 PNG/JPEG/WebP。`transparent` 的判据是图像有 alpha 且最小 alpha 小于 255，因此一张带全不透明 alpha 通道的图仍走图片填充路径。

- **Rhodes**：不透明图片按视觉显著位置裁成左侧画幅，向右渐隐进深青底；透明图片保留 alpha，按约 94% 画幅等比放入左槽后与背景合成。
- **Endfield**：不透明图片按 attention 裁切并铺进右侧约 1020×1080 的炭黑舞台；透明图片按约 94% 舞台等比放入，保留原画的留白轮廓。
- 最终背景始终是无 alpha 的 RGB PNG；输出中只保留合成后的插画像素。`ARTWORK.txt` 记录输入文件名、原尺寸/字节/SHA、透明标记与权利提示。调用者把图交给 `artwork` 命令即授权本地合成，项目不对用户图片授予再分发权。

## 主题目录与 GRUB 契约

每个主题目录 44 个文件：`background.png`、`theme.txt`、`fonts/` 下三枚 PF2、39 张透明 PNG（menu/item/select/terminal_box 各九片，slider 三片）。九宫格角保持像素尺寸，边单轴拉伸，中心双轴拉伸；切片在构建期按最终像素栅格化，不靠 GRUB 缩放整图。

`theme.txt` 的全局数字属性加引号；`+ boot_menu` 指定定位、字体、色彩、间距、图标空隙、滚动条；`+ progress_bar` 的 id 为 `__timeout__`，使用纯色 `fg_color/bg_color/border_color/text_color`，不写 `bar_style` 或 `highlight_style`。六类 Ventoy 变量全部有独立 `+ label`，默认只显热键；五种模式状态在 Rhodes 下横排于右侧下方，在 Endfield 下分两列于左侧菜单下。Rhodes 进度轨为深色，暖色字可读；Endfield 从 0 涨到满的黄色填充同时压字，故轨道有意用浅石墨，墨字在整段动画中保持对比。

字体方面，`grub-mkfont -n` 收到的规范短名是 `Noto Sans SC <Weight> <px>`；生成的 PF2 实际 NAME 会把 style 再附加一次（如 `Noto Sans SC Bold 30 Bold 30`）。`pf2.ts` 以短名生成、读取实际 NAME 供主题引用，并用 `<weight>-<px>-full.pf2` 缓存避免旧缓存混用。Linux 直接调用；Windows 通过 WSL root 调用。

## Ventoy 预设与安装器

单主题 Open 包包含同一种风格的 1080p 和 720p；预设 `file` 两项、`default_file: 0`、`resolution_fit: 1`，`fonts` 六项（每档三枚），`gfxmode: "1920x1080,1280x720"`。双主题包只含两套 1080p；`default_file: 1` 让 Ventoy 默认选第一项 Rhodes，F5 的 Theme Select 可在本次会话手工切换。`ventoy_top` 一律整数百分比 `"2%"`，小数在 Ventoy 1.1.19 中会被拒绝。

安装器先校验自身归档的 manifest 与 SHA-256，再判目标：拒绝 `VTOYEFI` 卷或假目录，只接受 Ventoy 卷标、真实 `ventoy/` 目录或挂载根下明显的数据区。写入前备份原始 `ventoy.json` 与被替换目录；JSONC 修改保留注释和无关键。先暂存新主题并移开旧目录再改名到位，配置经临时文件加 rename 更新；失败做力所能及的回滚。备份记录含目标、安装前后配置哈希、主题清单；恢复时核对记录和当前配置漂移，`--force` 才放弃后续修改。恢复不重新验证备份图片，也不把哈希当发布者签名。

`buildCustomArtwork` 把 edition 设为 `custom`，产物为 `dist/custom/<slug>-custom-ventoy-v2.0.0.zip`，含两档主题、单个 `-custom.ventoy.json` 预设、`ARTWORK.txt` 与同一安装器。公开构建固定 edition `open`；发布工作流不会构建 archive 或 custom。

更完整的运行时证据见 [VERIFICATION.md](VERIFICATION.md)，版本差异与未测边界见 [COMPATIBILITY.md](COMPATIBILITY.md)。
