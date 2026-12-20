# 素材与许可

英文版：[ART_AND_LICENSES.md](en/ART_AND_LICENSES.md)

项目按三类素材处理许可，不能用“仓库采用 MIT”一概而论。

## 项目代码、工具、文档与原创装饰美术

根目录 [LICENSE](../LICENSE) 的 MIT 许可覆盖原创 TypeScript 源码、构建与测试工具、安装器、Markdown 文档，以及 Open Edition 渲染器生成的装饰美术，例如 PRTS 的信号环与心电波形、Talos-II 的测绘徽记、扫描纹理、边框和图形点缀。这些内容可以按 MIT 复用、修改和再分发。

Open Edition 的源码常量和构建路径不引用官方游戏插画。`npm run build:public` 不需要私有素材，只写入 `dist/public/`。`npm run audit:public` 拒绝公开树中的私有或官方位图；位图白名单只包含四张 Open Edition 运行截图。

## 字体：SIL Open Font License 1.1

字体文件位于 `assets/fonts/`，随附完整 OFL 文本。由 `grub-mkfont` 生成的 PF2 位图字体是这些字体的衍生文件，按相同 OFL 条款分发；每个发布 ZIP 都带许可全文。

| 字体 | 仓库内文件 | 用途 | 版权与上游 |
| --- | --- | --- | --- |
| Rajdhani | `Rajdhani-SemiBold.ttf`，另有 Medium、Regular 源字重 | Rhodes 刊头、标题与显示数字 | Copyright © 2014 Indian Type Foundry；Google Fonts `ofl/rajdhani` |
| Barlow Condensed | `BarlowCondensed-Bold.ttf`，另有 SemiBold、Medium | Talos-II 刊头与标题 | Copyright 2017 The Barlow Project Authors（https://github.com/jpt/barlow）；Google Fonts `ofl/barlowcondensed` |
| IBM Plex Mono | `IBMPlexMono-Medium.ttf`，另有 Regular | 遥测小字与紧凑技术标签 | Copyright © 2017 IBM Corp.，保留字体名 “Plex”；Google Fonts `ofl/ibmplexmono` |
| Noto Sans SC | `NotoSansSC-Medium.otf`，另有 Regular、Bold | 中英文启动菜单标签、状态信息、编译后的热键字体 | Google Fonts / Noto CJK `Sans/SubsetOTF/SC`；SIL OFL 1.1 |

仓库内的许可文本：[Rajdhani](../assets/fonts/OFL-Rajdhani.txt)、[Barlow Condensed](../assets/fonts/OFL-BarlowCondensed.txt)、[IBM Plex Mono](../assets/fonts/OFL-IBMPlexMono.txt)、[Noto Sans SC](../assets/fonts/OFL-NotoSansSC.txt)。上游声明保留在文件中。部分字重当前主题规范未选用，仍按 OFL 提供；未被引用时不会进入成品。

字体上游是 `google/fonts` 和 `notofonts/noto-cjk`，字体文件未改动。Node 依赖的许可记录在各包的元数据中。主要构建依赖为 Sharp（Apache-2.0）、resvg-js（MPL-2.0）、fflate（MIT）、jsonc-parser（MIT）；打包后的安装器运行时只使用 Node 内置模块。

## Archive Edition 与官方插画

Archive Edition 不是开源素材。其中使用的第三方官方插画及相关衍生素材，版权及相关权利仍归各自权利人所有；MIT 许可、公开仓库和构建工具都不授予这些素材的再分发权。

这些素材及其衍生物仅限本地使用，不进入公开仓库或公开成品，也不应公开或再分发。

## 公开位图白名单

`npm run audit:public` 只放行以下四张 Open Edition 运行截图；除此之外的位图会被拒绝：

- [docs/screenshots/open-rhodes-1920x1080.png](screenshots/open-rhodes-1920x1080.png)
- [docs/screenshots/open-talos-1920x1080.png](screenshots/open-talos-1920x1080.png)
- [docs/screenshots/open-rhodes-1280x720.png](screenshots/open-rhodes-1280x720.png)
- [docs/screenshots/open-talos-1280x720.png](screenshots/open-talos-1280x720.png)

这些截图均为 QEMU/OVMF 下 Ventoy 1.1.19 UEFI 菜单的帧缓冲画面。1280×720 两张通过测试盘 `gfxmode` 得到，不改变发布预设，也不代表已测试物理 720p 显示器。详见 [验证记录](VERIFICATION.md) 与 [兼容性记录](COMPATIBILITY.md)。

## 公开边界检查

- `.gitignore` 排除 `private/`、`.scratch/`、`.cache/`、`dist/`、`coverage/`、`node_modules/` 及日志文件。
- `npm run audit:public` 枚举已跟踪加上未忽略的未跟踪文件。它拒绝私有或生成目录中的路径、ZIP、已知的私有文件名、内容哈希与已知官方原图匹配的字节、未批准的位图名称或类型、常见凭据模式，以及本机工作站路径。位图白名单只有上面四张截图。
- 该检查是提交前筛查，不能替代人工审阅与 Git 历史清理。若私有材料已经公开，按 [SECURITY.md](../SECURITY.md) 处理。

## 第三方名称

GRUB 是 GNU 项目的一部分。Ventoy 是独立的开源项目。《明日方舟》《明日方舟：终末地》、Rhodes Island、Talos-II 及相关标志、角色归各自权利人所有。字体保留作者声明。项目没有把任何第三方标志用作项目标识；主题中的刊头与遥测字形是原创的同人排版，不是复制的官方标志。
