# Wikloom 产品官网

零构建依赖的静态官网，可直接部署至 GitHub Pages、Cloudflare Pages、Vercel 或任意静态托管服务，且不影响桌面端与前端应用的依赖和构建流程。

## 本地预览

在仓库根 `source/` 目录执行：

```bash
npx serve website
# 或任意静态文件服务器（如 python -m http.server -d website 4180）
```

## 部署到 Cloudflare（Workers Static Assets）

已配好 [../cloudflare.config.ts](../cloudflare.config.ts)（Worker 名称 `wikloom`）与 `.assetsignore`。在 `source/` 目录执行：

```bash
cf auth login          # 首次授权登录 Cloudflare
cf deploy ./website    # 一键发布静态站点到 *.workers.dev
```

## 目录结构

- `index.html`：单页官网主体（Hero 交互产品画框、选词建链体验台、三栏调宽迷你沙盒、交互式全库关系图、本地安全架构、下载与版本演进、FAQ）
- `styles.css`：与 Wikloom 客户端一致的「暖纸 + 钴蓝」浅色与「暖黑 + 柔蓝」深色双主题
- `app.js`：无外部运行时依赖的轻量交互脚本
- `assets/`：品牌图标与真实应用截图
