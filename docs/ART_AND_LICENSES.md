# 素材与许可

英文参考：[Artwork and licences](en/ART_AND_LICENSES.md)。项目把来源和许可分层，不用“仓库是 MIT”概括全部内容。

## 三类内容

1. **原创代码与原创美术（MIT）**：TypeScript 源码、生成脚本、测试、安装器、文档，以及 Open Edition 的背景和切片图形。包括 FROST DOCK 的六节点轨道/心电脉冲/等距网格与晶格图形，SIGNAL FIELD 的观测盘、四角星、山脊、行星、轨道、网格与几何文字编排。它们由本仓库渲染器绘制，可按根 [LICENSE](../LICENSE) 复用、修改和再分发。
2. **用户自备插画（不自动获得许可）**：`artwork --image` 读取的源归原权利人；项目只提供读写合成工具，不授予版权。生成 PNG 已嵌入插画像素，ZIP 的 `ARTWORK.txt` 与 manifest 把其从 MIT 范围排除。是否公开或分享由使用者核查授权。`dist/custom/`、`private/` 与源图不入库；从公开仓库跑构建也不会自动取得这些素材。
3. **OFL 字体**：发行包带下列许可文本与 OFL 字体/衍生使用。GRUB 实际加载的 PF2 位图由 Noto Sans SC 生成；其余是渲染器烘焙标题牌/微字的字体。字体本身仍受其 OFL 约束，不因嵌入或转位图变成普通 MIT 装饰。

| 字体 | 仓库源文件 | 当前用途 | 许可文本与来源 |
| --- | --- | --- | --- |
| Archivo Black | `ArchivoBlack-Regular.ttf` | Endfield 大标题、编号 | `assets/fonts/OFL-ArchivoBlack.txt`；Google Fonts `ofl/archivoblack`；版权声明保留在 OFL 文件中 |
| Rajdhani | SemiBold、Medium、Regular | 两套背景的辅助标题、英文小标、罗马标注 | `OFL-Rajdhani.txt`；Indian Type Foundry，Google Fonts `ofl/rajdhani` |
| IBM Plex Mono | Medium、Regular | Endfield/部分 Rhodes 背景技术微字；不据其名字认定存在真实遥测 | `OFL-IBMPlexMono.txt`；IBM Corp.，保留字体名 “Plex”，Google Fonts `ofl/ibmplexmono` |
| Noto Sans SC | Bold、Medium、Regular 源字重 | GRUB 实际菜单、信息、热键 PF2；也用于背景中文大字 | `OFL-NotoSansSC.txt`；Google Fonts `ofl/notosanssc` |
| Barlow Condensed | Bold、SemiBold、Medium | 当前 v2 不引用；保留的 OFL 资源，不进入成品 | `OFL-BarlowCondensed.txt`；保留上游声明 |

根目录字体均在 `assets/fonts/`，许可原文随仓库及发行包 `licenses/` 提供。旧一代 V1 曾使用不同字体组合，现已不参与构建；保留未选字重不等于它们被主题引用。

## Archive 与官方素材

官方角色插画、历史归档或其他用户私材属于受限内容，绝不提交到公开仓库、Release、Issue 或 PR。公开发行版固定只构造 `edition: "open"`；archive 读取材料由构建者在本机提供，本页不列出素材身份或私有成品清单。用户自备图也同理：可公开的是工具、空白契约和原创 Open 样张，而不是带他人插画的合成结果。

本项目的 Rhodes Island / PRTS 与 ENDFIELD / SIGNAL FIELD 标题、字标式排版、界面图元与色调是为 GRUB 场景重新设计的原创粉丝表达，不是 Hypergryph/Gryphline 官方 UI 素材、logo 矢量或解包资源。没有把任何第三方角色图或游戏图标作为项目标识、仓库插图或审计白名单图。

## 运行软件与商标

Ventoy、GNU GRUB、Sharp、libvips、resvg、fflate、jsonc-parser 等各自遵循自身许可；本仓库不分发 Ventoy 二进制。`《明日方舟》《明日方舟：终末地》`、Hypergryph、Gryphline、Ventoy 及相关名称和标识归各自权利人。本项目非官方，无隶属、赞助或背书关系。

公开截图只含 Open Edition 原创渲染：

- [Rhodes 1920×1080](screenshots/open-rhodes-1920x1080.png)
- [Endfield 1920×1080](screenshots/open-endfield-1920x1080.png)
- [Rhodes 1280×720](screenshots/open-rhodes-1280x720.png)
- [Endfield 1280×720](screenshots/open-endfield-1280x720.png)
