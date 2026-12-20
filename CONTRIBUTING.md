# 参与贡献

英文参考：[docs/en/CONTRIBUTING.md](docs/en/CONTRIBUTING.md)

可以提交代码、原创矢量美术、排版、测试、文档、兼容性记录和新的原生分辨率。

## 基本原则

- 公开内容只用原创或许可明确兼容的素材。不要提交游戏官方插画、描摹件、解包资源、来源不明的同人图，或包含它们的截图。基于官方美术的本地私有版本不进入 PR、公开构建、测试快照或审计白名单。
- 新字体须为 OFL 或其他允许再分发的许可。把许可文本放进 `assets/fonts` 并接入打包，不要删除版权声明。
- 不要提交密钥、Cookie、个人 API 地址、本机绝对路径或私有日志。VM 截图里如有不想公开的真实磁盘名或 ISO 名，先打码。
- 写清官方版本、客户机固件、显示模式和复现步骤。设计渲染图不是运行截图，模拟器结果也不是实机证明。

## 文档约定

- 简体中文是主文档语言，根目录和 `docs/` 下的主文档用中文；英文辅助文档放在 `docs/en/`。两边不必逐句对应，但事实和数值要一致，改一边时确认另一边是否仍然成立。
- 面向开发者写：直接说明行为、限制和失败方式。标题要短，段落用正常陈述句；表格留给参数、对照和兼容性数据。命令、路径、版本号与已知缺陷按原样保留。
- 不写宣传口号、自评式表述、戏剧化对比、成串排比、密集加粗和破折号，也不重复免责声明。范围说一次即可。
- 只写公开仓库里可复现的代码、命令和 Open Edition 结果。个人设备、私有素材和本地操作记录留在被 `.gitignore` 忽略的 `private/`，不要写进文档、Issue 或 PR；本机绝对路径不入文档。未实测的内容标为未验证，不要把推断写成结论。

## 开发环境

需要 Node.js ≥22.18、npm 和 `grub-mkfont`（验证版本 GRUB 2.12）。

```bash
npm ci
npm run check
npm run build:public
npm run verify
npm run audit:public
```

- Linux 安装 `grub-common`。Windows 通过 `wsl.exe -d Ubuntu-24.04 -u root -- grub-mkfont …` 调用，发行版不同时设 `GRUB_ATELIER_WSL_DISTRO`。写明你实际走的路径：只在 Linux 上跑过，就别说 Windows 适配器已验证。
- macOS 不是已验证的构建主机。要补原生 `grub-mkfont` 支持，请附真实命令输出。
- 字体已提交在仓库，构建时不需要联网下载；npm registry 不可达时自选镜像。
- 生成物不进 Git：`.cache/`、`dist/`、`private/`、`.scratch/`、`coverage/` 和 `node_modules/` 已在 `.gitignore` 中。

## 提交改动

1. 先开 Issue 或 Draft PR，说明设计或行为改动及约束。
2. 视觉改动附 Open Edition 截图，注明是矢量渲染还是真实 Ventoy 截图。运行时改动写明 QEMU、固件和 Ventoy 版本，附简短动态测试记录。
3. 设计 token、规格和坐标收在 `src/themes/`、`geometry.ts` 或对应渲染器；三档 edition 共用布局，只有插画槽不同。优先复用纯函数。公开构建路径不得读取私有美术，自备图仅经显式 CLI 进入 `custom`。
4. 改动约定就补测试。只改视觉、不动约定，也要重建 Open Edition 截图并让现有检查保持通过。
5. 跑完上面的门禁，确认 `git status` 中没有意外生成的或私有的文件。
6. 分支保持聚焦，提交信息说明意图（用不用 conventional prefix 都可以）。PR 写清改动、验证和截图。维护者按需 squash 或 rebase。

只改文档时，至少跑 `npm run audit:public`。

## 新增或修改原生分辨率

同时更新 `RESOLUTIONS`、两套主题的布局、该画布上排的标题与正文位置和九宫格切片，以及字体数量、几何测试的期望值。从矢量重新渲染并编译对应字号的 PF2；不要把一种分辨率整体缩略后当作另一种的原生版本。单主题预设的 `gfxmode` 只填实际测过的模式；要在该帧缓冲尺寸上声明支持，需附真实 Ventoy 运行证据。其他宽高比另走设计评审。

## 新增主题

新的公开主题需要原创视觉概念、带类型的调色板与布局、确定性矢量渲染器、导出器接入、文档与图库、单元及完整性检查，以及一次真实运行截图。基于官方美术的变体只属于本地私有流程，不能进入公开构建输入、快照、测试或审计白名单。

## 截图

`docs/screenshots/` 目前只白名单四张图：FROST DOCK（Rhodes）和 SIGNAL FIELD（Endfield）在 1920×1080 与原生 1280×720 下的 Open Edition 截图。提交新的原创美术公开截图时，在同一个 PR 中更新 `scripts/audit-public.mjs` 的显式白名单、对应边界测试和许可文档；不要只是删掉门禁。其他截图、`artwork` 自备图的合成结果都不进公开仓库，也不要贴到 Issue 或 PR。

## 维护者发布清单（Open Edition）

1. 从干净的 `main` 开始：`npm ci && npm run check && npm run build:public && npm run verify && npm run audit:public`。
2. 核对 `dist/public/SHA256SUMS.txt` 的最终哈希，确认版本标签与 `PACKAGE_VERSION` 一致。需要发布来源证明时，从标签重新构建并确认结果可复现。
3. 新建 GitHub Release，只附三个公开 ZIP 和 `SHA256SUMS.txt`。正文概述运行验证与已知限制，并链接中英文文档。
4. 不要附 `private/dist`、官方原图、私有版截图或一次性 VM 镜像。发布工作流不得访问私有素材。

以上是维护者的发布流程。发布前应确认 Actions 中的检查与构建已实际通过；仓库存在 workflow 文件，只说明流程已配置。
