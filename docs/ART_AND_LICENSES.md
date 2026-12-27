# 素材与许可

英文参考：[Artwork and licences](en/ART_AND_LICENSES.md)。

项目按内容区分来源与许可；根 [LICENSE](../LICENSE) 的 MIT 只覆盖其中的原创代码和原创 Open 美术。

## 三类内容

1. **原创代码与原创美术（MIT）**：TypeScript 源码、生成脚本、测试、安装器、文档，以及 Open Edition 的 15 个分辨率背景和切片图形。包括 FROST DOCK 的六节点轨道、心电脉冲与几何网格，以及 SIGNAL FIELD 的等高线地形场、中性卡片、信号黄斜切带和几何文字编排。它们由本仓库渲染器绘制，可按根 [LICENSE](../LICENSE) 复用、修改和再分发。
2. **自备插画（不自动获得许可）**：`artwork --image` 读取的源图归原权利人。工具只读取本地源图做合成，不改写原文件，也不把源图打进 ZIP 或提交到仓库；`dist/custom/` 的输出同样不进入公开提交。生成 PNG 已嵌入插画像素，ZIP 内的 `ARTWORK.txt` 与 `manifest.artwork` 把插画排除在 MIT 范围外。项目不会因为处理过图片而取得版权；是否公开或分享，由使用者核查授权。
3. **OFL 字体**：每份发行包在 `licenses/` 下附带六个 OFL 许可文本，包括当前构建没有引用的字体许可。GRUB 实际加载的 PF2 由 Noto Sans SC 的 Bold、Regular 源字重生成；标题、辅助字与微字使用的字体在背景阶段栅格化。字体及其衍生位图仍遵守各自的 OFL，不因嵌入文件或转成位图而变成 MIT 内容。

| 字体 | 仓库源文件 | 当前用途 | 许可文本与来源 |
| --- | --- | --- | --- |
| Saira | ExtraBold、SemiBold 静态实例（取自 Saira 可变字体） | Endfield 大标题、副题、标签与编号 | `assets/fonts/OFL-Saira.txt`；Google Fonts `ofl/saira`；版权声明保留在 OFL 文件中 |
| Archivo Black | `ArchivoBlack-Regular.ttf` | 当前 Endfield 15 档版式不引用；许可文本仍随仓库和发行包保留 | `assets/fonts/OFL-ArchivoBlack.txt`；Google Fonts `ofl/archivoblack`；版权声明保留在 OFL 文件中 |
| Rajdhani | SemiBold、Medium、Regular | Rhodes 背景的辅助标题、英文小标、罗马标注 | `assets/fonts/OFL-Rajdhani.txt`；Indian Type Foundry，Google Fonts `ofl/rajdhani` |
| IBM Plex Mono | Medium、Regular | Endfield 与部分 Rhodes 背景的技术微字 | `assets/fonts/OFL-IBMPlexMono.txt`；IBM Corp.，保留字体名 “Plex”，Google Fonts `ofl/ibmplexmono` |
| Noto Sans SC | Bold、Medium、Regular 源字重 | GRUB 菜单、信息、热键、进度的 PF2；背景中文大字也使用 | `assets/fonts/OFL-NotoSansSC.txt`；Google Fonts `ofl/notosanssc` |
| Barlow Condensed | Bold、SemiBold、Medium | 当前 15 档版式不引用；许可文本仍随仓库和发行包保留 | `assets/fonts/OFL-BarlowCondensed.txt`；保留上游声明 |

字体源文件在 `assets/fonts/`，许可原文随仓库和发行包 `licenses/` 提供。字体或字重留在仓库中，不等于主题引用了它；每个主题声明本布局实际用到的四个 PF2 运行时字体名。

## 公开范围与第三方素材

公开发行包只构建 `edition: "open"`：内容为仓库内的原创矢量装饰、Open 图形和 OFL 字体。其他本地素材分支需要构建者合法提供的授权素材，这些素材和生成物不在公开仓库内，本页不列出来源或成品。自备插画只在本地 `artwork` 构建中使用，公开仓库提供的是工具、契约和原创样张。

项目中的 Rhodes Island / PRTS 与 ENDFIELD / SIGNAL FIELD 标题、字标排版、界面图元和配色，是为 GRUB 场景重新设计的粉丝表达。它们不是 Hypergryph/Gryphline 的官方 UI 素材、logo 矢量或解包资源，也没有使用第三方角色图或游戏图标作为项目标识。

## 运行软件与商标

Ventoy、GNU GRUB、Sharp、libvips、resvg、fflate、jsonc-parser 等保留各自许可；仓库不分发 Ventoy 二进制。《明日方舟》《明日方舟：终末地》、Hypergryph、Gryphline、Ventoy 及相关名称和标识归各自权利人。本项目非官方，与这些权利人无隶属、赞助或背书关系。

以下四张 Open Edition 截图只覆盖 1920x1080 与 1280x720，不能代表其余 13 个分辨率或 v3 全部版式的实机结果：

- [Rhodes 1920×1080](screenshots/open-rhodes-1920x1080.png)
- [Endfield 1920×1080](screenshots/open-endfield-1920x1080.png)
- [Rhodes 1280×720](screenshots/open-rhodes-1280x720.png)
- [Endfield 1280×720](screenshots/open-endfield-1280x720.png)
