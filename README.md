<div align="center">

<img src="branding/icon-app.png" alt="Wikloom Logo" width="88" height="88" />

# Wikloom

**把零散笔记，织成自己的知识网**

本地优先的 AI 学习与 Markdown 知识库桌面应用

<p>
  <a href="https://wikloom.ghostgjj.workers.dev"><strong>🌐 访问产品官网</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/gjj-star/Wikloom/releases/latest"><strong>📦 下载桌面版 (v0.6.0)</strong></a>
  &nbsp;·&nbsp;
  <a href="#核心功能"><strong>✨ 核心功能</strong></a>
  &nbsp;·&nbsp;
  <a href="#快速开始"><strong>🚀 快速开始</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/gjj-star/Wikloom/issues"><strong>💬 反馈建议</strong></a>
</p>

<p>
  <a href="https://wikloom.ghostgjj.workers.dev">
    <img src="https://img.shields.io/badge/%E4%BA%A7%E5%93%81%E5%AE%98%E7%BD%91-wikloom.ghostgjj.workers.dev-c2633c?style=flat-square&logo=cloudflare&logoColor=white" alt="产品官网" />
  </a>
  <a href="https://github.com/gjj-star/Wikloom/releases/tag/v0.6.0">
    <img src="https://img.shields.io/badge/Release-v0.6.0-2d6a4f?style=flat-square&logo=github" alt="Release v0.6.0" />
  </a>
  <img src="https://img.shields.io/badge/Platform-Windows%20x64-3b82f6?style=flat-square" alt="Platform Windows x64" />
  <img src="https://img.shields.io/badge/Built%20with-Tauri%202%20%2B%20React%2019-6366f1?style=flat-square" alt="Tauri 2 + React 19" />
  <img src="https://img.shields.io/badge/Storage-100%25%20Local%20Markdown-64748b?style=flat-square" alt="Local Markdown" />
</p>

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="website/assets/screen-reading-dark.webp" />
  <source media="(prefers-color-scheme: light)" srcset="website/assets/screen-reading-light.webp" />
  <img src="website/assets/screen-reading-light.webp" alt="Wikloom 桌面端主界面：三栏布局、暖纸阅读体验与实时双向反链" width="100%" />
</picture>

</div>

---

## 为什么选择 Wikloom？

很多笔记软件把你的知识锁在私有数据库里，而很多 AI 工具生成的长文读完就散落在聊天记录里。**Wikloom** 想做一件更克制、更顺手的事——**让每一次阅读、提问和改写，都沉淀为你硬盘上长久拥有的双链 Markdown 笔记**：

- **📄 纯本地 Markdown 原件**：直接打开硬盘里的任意文件夹（兼容已有 Markdown / Obsidian 笔记库），每篇笔记都是标准 `.md` 文件与 YAML frontmatter，不锁库、无云端账号、永不绑架你的数据。
- **🔗 边读边织知识网**：阅读或编辑时划选任意概念词，右键即可让 AI 结合原文上下文生成一篇深度子笔记，并自动把选区变为 `[[双链]]`、建立双向反链。
- **🤖 自带本地 AI 引擎（BYO AI）**：原生接入本机已安装的 Claude Code、Codex CLI、Gemini CLI、Ollama 或自定义 CLI，无中间服务商、无二次订阅。**不配置 AI 也能 100% 离线使用全部笔记、双链、反链、图谱与网页剪藏功能。**
- **🪶 轻量护眼、为长时阅读打磨**：暖纸日间与炭墨夜间双主题、原生 Obsidian Callout 折叠卡片、三栏自由调宽，Windows 单文件绿色版仅约 **15 MB**，双击即用。

> 想先交互式体验选词建链、知识图谱与功能演示？欢迎访问 **[Wikloom 产品官网](https://wikloom.ghostgjj.workers.dev)**。

---

## 核心功能

### 1. 24 种学习模式 + 多模式融合生成

内置 24 种面向深度学习的提示词模式，按 **理解入门**、**深度思辨**、**复习巩固**、**实战结构** 四大场景分类呈现，配有辨识度清晰的图标、中英双语名、一句话说明与实时搜索。

- 支持勾选 **2–3 种风格融合**（例如「费曼讲解 + 思维导图」），也支持「仅保存笔记」或添加**自定义提示词模式**。
- 所有 AI 生成内容均先在预览窗口展示标题、标签与正文，**你确认后才写入磁盘**。

<img src="website/assets/screen-modepicker.webp" alt="Wikloom 模式选择器：分类图标、搜索与多模式融合" width="100%" />

---

### 2. 选词建链：把陌生概念顺手长成子笔记

读到关键术语时，不必切出去开新对话、再手动复制粘贴：

1. 在阅读态或编辑态划选概念词，点击右键「**选词创建双链笔记…**」。
2. AI 自动携带选区前后约 2000 字上下文生成准确贴合当前语境的子笔记。
3. 预览确认后自动落盘、记录来源 `source_note`，并将原选区替换为 `[[概念名]]`（支持 `Ctrl+Z` 撤销）；遇到已有同名笔记可一键复用。

| 生成前预览（确认后才写入） | 落盘效果（原生 Callout + 底部双向反链） |
| :---: | :---: |
| <img src="website/assets/screen-link-preview.webp" alt="选词建链预览窗口" width="100%" /> | <img src="website/assets/screen-agentic-rpa.webp" alt="生成后的子笔记、Obsidian Callout 与反向链接" width="100%" /> |

---

### 3. 右键快捷菜单 & 9 宫格 AI 改写

无论处于**阅读态**还是**编辑态**，划选任意段落后右键悬停「**AI 快捷动作 ▸**」即可直达 9 种常用改写动作（深度展开、精简提炼、补充实例、拆解步骤、生成 Mermaid 流程图、转为代码等），并清晰标注「替换选区」或「插到下方」。

也可以直接打开 **3×3 中文图标卡片面板**，自由补充额外要求并**实时预览改写结果**，满意再一键应用。

| 阅读 / 编辑双态右键一级子菜单 | 9 宫格中文图标快捷改写与实时预览 |
| :---: | :---: |
| <img src="website/assets/screen-submenu.webp" alt="右键悬停展开 AI 快捷动作子菜单" width="100%" /> | <img src="website/assets/screen-inline-cards.webp" alt="9 宫格 AI 快捷改写卡片对话框" width="100%" /> |

---

### 4. 整篇 AI 复盘出题 & 原生 Obsidian Callout

阅读页右上角一键点击「**AI 复盘**」，基于当前整篇笔记自动生成「**复习题**」或「**主动回忆**」练习，预览后追加到文末。

- 原生渲染 Obsidian 风格提示块（`> [!info]`、`[!tip]`、`[!warning]`、`[!danger]`、`[!question]` 等）。
- 支持 `> [!hint]-` **可折叠答案卡**，自测复盘时不剧透，点击即可展开核对。

<img src="website/assets/screen-analyze.webp" alt="整篇笔记 AI 复盘出题对话框" width="100%" />

---

### 5. 全库知识图谱 & 三栏可调宽

内置独立全宽关系图谱，直观展示整个知识库的双链脉络：

- 支持滚轮缩放、拖拽漫游、悬停高亮当前笔记的相邻节点与连线、点击节点直达原文。
- 针对长中文标题专门优化了节点排布与避让，深浅双主题自动适配。
- 三栏工作区支持拖拽与键盘微调栏宽，窄屏窗口下自动优先保证正文阅读宽度。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="website/assets/screen-graph-dark.webp" />
  <source media="(prefers-color-scheme: light)" srcset="website/assets/screen-graph-light.webp" />
  <img src="website/assets/screen-graph-light.webp" alt="Wikloom 全库知识关系图谱" width="100%" />
</picture>

---

### 6. 应用内网页剪藏

无需安装浏览器插件，点击侧栏「**剪藏**」贴入文章链接即可：

- 由 Rust 端安全抓取正文，自动识别 UTF-8 与中文 **GBK** 页面编码，无乱码。
- 自动抽取正文结构、保留标题/列表/表格/代码块、将相对链接与懒加载图片（`data-src` / `data-original`）恢复为完整绝对地址。
- 预览正文后一键保存为带 `source_url`、`clipped_at` 与 `剪藏` 标签的本地 Markdown。

<img src="website/assets/screen-clipper.webp" alt="Wikloom 应用内网页剪藏预览" width="100%" />

---

## 自带 AI 引擎（BYO AI）

Wikloom 不内置收费云端模型，而是直接调用你本机已配置好的 AI 工具：

| AI 引擎 | 调用方式 | 适用场景 |
| --- | --- | --- |
| **Claude Code** | 本机 `claude` CLI | 高质量长文讲解、复杂概念拆解与架构分析 |
| **Codex CLI** | 本机 `codex` CLI | 编程知识学习、代码转换与技术文档整理 |
| **Gemini CLI** | 本机 `gemini` CLI | 多视角调研、知识对比与长上下文归纳 |
| **Ollama** | 本机离线模型 | 完全离线、高隐私场景的本地推理 |
| **自定义 CLI** | 任意命令行程序 | 接入自定义脚本、中转工具或团队内部模型 |

在「设置 → AI」中支持**一键检测本机已安装 CLI**、手动选择可执行文件、连接测试与随时取消运行中的任务。

---

## 快速开始

### 方式一：直接下载桌面版（推荐 · Windows x64）

1. 前往 [**GitHub Releases 最新版本 (v0.6.0)**](https://github.com/gjj-star/Wikloom/releases/latest) 下载 `Wikloom-0.6.0-win-x64.exe`（约 15 MB 绿色便携版，依托 Windows 10/11 内置 WebView2，无需安装）。
2. 双击启动，选择硬盘中任意文件夹作为你的知识库（可新建空目录，也可直接打开已有 Markdown 文件夹）。
3. 开始记笔记；如需 AI 能力，在左侧底部进入「设置」检测或配置你的本地 CLI 即可。

### 方式二：浏览器体验或从源码构建

前置环境：Node.js `>= 20.19`、`pnpm`；构建桌面版需额外安装 [Rust 工具链](https://rustup.rs/)。

```bash
# 克隆仓库并安装依赖
git clone https://github.com/gjj-star/Wikloom.git
cd Wikloom
pnpm install

# 仅在浏览器中运行演示模式（内存文件系统 + localStorage，零配置体验 UI）
pnpm dev

# 启动 Tauri 桌面开发版（读写本机真实知识库目录）
pnpm tauri dev

# 构建 Release 桌面可执行文件
pnpm tauri build --no-bundle
```

<details>
<summary>Windows 受限环境 / 自定义数据目录环境变量（可选）</summary>

在沙箱或受限终端运行桌面版时，如果 WebView2 默认写入 `AppData` 受限，可指定自定义状态目录：

```powershell
$env:WIKLOOM_WEBVIEW_DATA_DIR = "$PWD\.tmp\webview2-data"
$env:WIKLOOM_STATE_DIR = "$PWD\.tmp\state"
pnpm tauri dev
```

</details>

---

## 常用快捷键

| 快捷键 | 功能 |
| --- | --- |
| `Ctrl / Cmd + K` | 打开全局命令面板（切换笔记、新建、AI 生成、复盘、剪藏、切图谱） |
| `Ctrl / Cmd + N` | 新建笔记 |
| `Ctrl / Cmd + E` | 在阅读态与编辑态之间快速切换 |
| `Ctrl / Cmd + S` | 编辑态立即保存（平时也会在停止输入 800ms 后自动保存） |
| `Ctrl / Cmd + Z` | 撤销编辑、AI 内联改写或选词建链替换 |
| `Esc` | 关闭当前弹层、菜单或右侧反链面板 |

---

## 隐私与数据安全

- **文件完全归你所有**：唯一事实源就是硬盘里的 `.md` 文件，随时可用 Obsidian、VS Code、Typora 或 Git 协同管理。
- **原子写与关窗保护**：所有保存都经由「写入临时文件 + 原子重命名」完成，关闭窗口时自动刷盘，防止意外断电或崩溃导致半截损坏文件。
- **最小权限目录沙箱**：Tauri 静态文件权限为空，仅在 Rust 端通过系统目录选择器显式放行你选定的知识库目录，严格拦截路径穿越（`..`）与符号链接越界。
- **安全网页剪藏**：仅允许 `http` / `https` 协议，校验每次重定向并拦截 `localhost` 与内网 IP（防 SSRF 与 DNS Rebinding）；应用全程零云端账号、零遥测上报。

---

## 技术栈与项目文档

- **技术栈**：Tauri 2 (Rust) · React 19 · TypeScript · Tailwind CSS 4 · CodeMirror 6 · Cytoscape · KaTeX · Zustand
- **运行测试**：
  ```bash
  pnpm test              # 运行全部前端与核心逻辑单元测试（Vitest）
  pnpm exec tsc --noEmit # TypeScript 严格类型检查
  cargo test --manifest-path src-tauri/Cargo.toml  # 运行 Rust 端单元测试
  ```
- **深入文档（面向贡献者）**：
  - [项目进度与功能清单 (`docs/PRD-STATUS.md`)](docs/PRD-STATUS.md)
  - [AI 提示词库来源与校验说明 (`docs/README.md`)](docs/README.md)
  - [全库关系图谱设计 (`docs/graph-plan.md`)](docs/graph-plan.md)
  - [三栏可调宽布局设计 (`docs/layout-resize-plan.md`)](docs/layout-resize-plan.md)
  - [产品官网源码 (`website/`)](website/)

---

## 致谢与第三方许可

- 内置学习模式与内联动作提示词参考并提取自 [algometrix/second_brain_builder](https://github.com/algometrix/second_brain_builder)（MIT License），详见 [`docs/README.md`](docs/README.md)。
- 网页正文抽取使用 [`defuddle`](https://github.com/kepano/defuddle)（MIT）与 [`linkedom`](https://github.com/WebReflection/linkedom)（ISC）。
- 交互与界面布局受 [SiYuan](https://github.com/siyuan-note/siyuan)、[Memos](https://github.com/usememos/memos) 与 [Obsidian Web Clipper](https://github.com/obsidianmd/obsidian-clipper) 启发。
