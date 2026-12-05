<p align="center">
  <a href="https://chenqiuyugerenwangzhan.asia"><img src="./docs/face-aura-cover.svg" width="100%" alt="映相 Face Aura：从一张照片，发现风格灵感。"></a>
</p>

<h1 align="center">✳ 映相 · Face Aura</h1>

<p align="center">开源的中文 AI 照片美学实验室。看看五官、骨相、皮相与整体气质在照片里如何呈现，再找一点适合自己的日常风格灵感。</p>

<p align="center">
  <a href="https://chenqiuyugerenwangzhan.asia"><img src="https://img.shields.io/badge/Live_Demo-chenqiuyugerenwangzhan.asia-7954d4?style=for-the-badge" alt="Live Demo"></a>
  <a href="https://675310997.github.io/"><img src="https://img.shields.io/badge/Portfolio-675310997.github.io-5eead4?style=for-the-badge" alt="Portfolio"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-94a3b8?style=for-the-badge" alt="MIT License"></a>
</p>

<p align="center">
  <strong><a href="https://chenqiuyugerenwangzhan.asia">打开线上演示 ↗</a></strong> ·
  <a href="https://675310997.github.io/">作品集总门面</a> ·
  <a href="#-本地运行">本地运行</a> ·
  <a href="./LICENSE">MIT 许可证</a>
</p>

## 📸 界面预览

<p align="center">
  <a href="https://chenqiuyugerenwangzhan.asia">
    <img src="./docs/face-aura-preview.png" width="100%" alt="映相 Face Aura 优化后界面预览">
  </a>
</p>

## ✨ 可以体验什么

| 体验 | 内容 |
| :--- | :--- |
| **多维美学报告** | 从五官、骨相和皮相三个维度解读一张照片，配套动态评分圆环与 **原生 SVG 六维轮廓雷达图**，也可先看示例报告。 |
| **风格画像与灵感** | 把观察变成日常可试的建议，涵盖日常妆容、发型灵感、穿搭配色与拍照技巧，支持细节一键展开/收起。 |
| **本地预览与长图导出** | 支持手机和电脑。选图仅在本地压缩预览，分析过程提供分步进度与取消；支持 **一键导出高清报告长图 (PNG)** 与打印保存。 |

> 分数是 AI 对这张照片的主观参考，不是科学颜值测量，也不定义一个人的价值。

## 使用自己的 DeepSeek API Key

1. 打开体验页，在顶部填写自己的 DeepSeek API Key（以 `sk-` 开头）。查看示例不需要密钥。
2. 选择照片，勾选授权，再开始 AI 分析。本站仅在当次请求中将密钥与照片转发给 DeepSeek；API 费用由该密钥所属账户承担，不会使用站长的密钥。
3. 可随时点击「清除」。本站代码不会把密钥写入浏览器持久存储、数据库或日志。请不要把密钥贴到 GitHub 或聊天群。

## 🔒 照片如何处理

选图只会在本地预览。确认并点击分析后，照片会发送给 DeepSeek 处理；映相本身不把照片或报告写入数据库。请只使用你有权上传的照片。D1 只记录请求次数用于限流：每个网络每日 5 次，全站每日 50 次（UTC）。

## 🛠️ 技术与部署

**Vinext · Cloudflare Workers · D1 · DeepSeek · Vanilla SVG / Canvas 2D**

## 📁 源码结构

- `public/experience.html`、`public/style.css`、`public/app.js`：响应式美学体验页（含原生 SVG 雷达图与报告 PNG 导出）
- `public/source.html`：开源代码与快速上手说明页
- `app/api/analyze/route.ts`：分析接口与限额
- `lib/analyze.mjs`：模型请求与报告结构校验
- `db/schema.ts`、`drizzle/`：数据库结构与迁移
- `tests/analyze.test.mjs`：接口核心逻辑测试
- `DEVELOPMENT.md`：底层 Vinext / Cloudflare / Sites 运行说明

## 🚀 本地运行

需要 Node.js 22.13 或更新版本。

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_real_captain_stacy.sql
npm run dev
```

打开本地体验页后，可在顶部填写自己的 DeepSeek API Key。服务端无需配置 DeepSeek 分析密钥。

```sh
node --test tests/*.test.mjs
```

## ☁️ 部署

项目基于 Vinext 与 Cloudflare Workers，默认集成 ChatGPT Sites。

1. 创建自己的 Sites 项目，配置自己的 `project_id`；公开源码包不包含原站项目身份。
2. 保留 `.openai/hosting.json` 中的 D1 绑定 `DB`，由 Sites 创建资源。
3. 不需要设置站长的 DeepSeek API Key。访客在体验页顶部输入自己的密钥。
4. 构建、保存并部署，发布流程会执行 D1 迁移。
5. 在你自己的部署中检查同源校验，并按预算调整每日调用次数。

如果直接部署到 Cloudflare，需要自行配置 Workers、静态资源、D1 绑定及数据库迁移；本项目不包含已配置好的独立 Cloudflare 账户部署脚本。

## 📦 源码包与运行成本

开源包排除 API 密钥、运行数据、Git 历史、依赖目录和原站项目 ID。DeepSeek API 调用计入提交密钥的账户；网站托管费用另计。限额按请求计数，包括失败请求；公网部署者应结合自己的需求补充访问控制和费用管理。

## 📄 许可证

本项目原创代码采用 MIT 许可证，见 `LICENSE`。随附第三方代码、模板与依赖继续遵循它们各自的许可证；已保留 `build/sites-vite-plugin.LICENSE` 与 `vendor/` 许可证文件。
