<p align="center">
  <a href="https://chenqiuyugerenwangzhan.asia"><img src="./docs/face-aura-cover.svg" width="100%" alt="映相 Face Aura：从一张照片，发现风格灵感。"></a>
</p>

<h1 align="center">映相 · Face Aura</h1>

<p align="center">开源的中文照片美学实验室。看看五官、轮廓与整体气质在照片里如何呈现，再找一点适合自己的风格灵感。</p>

<p align="center">
  <strong><a href="https://chenqiuyugerenwangzhan.asia">打开线上演示</a></strong> ·
  <a href="#本地运行">本地运行</a> ·
  <a href="./LICENSE">MIT 许可证</a>
</p>

## 可以体验什么

| 体验 | 内容 |
| :--- | :--- |
| **美学报告** | 从五官、轮廓和整体气质等角度解读一张照片，也可以先看示例报告。 |
| **风格灵感** | 把观察变成日常可试的建议，涵盖妆容、发型、穿搭配色与拍照技巧。 |
| **预览与导出** | 支持手机和电脑。照片先在本地预览；报告可以打印或保存。 |

> 分数是 AI 对这张照片的主观参考，不是科学颜值测量，也不定义一个人的价值。

## 照片如何处理

选图只会在本地预览。确认并点击分析后，照片会发送给 DeepSeek 处理；映相本身不把照片或报告写入数据库。请只使用你有权上传的照片。D1 只记录请求次数用于限流：每个网络每日 5 次，全站每日 50 次（UTC）。

## 技术与部署

**Vinext · Cloudflare Workers · D1 · DeepSeek**

## 源码结构

- `public/experience.html`、`style.css`、`app.js`：前端页面
- `app/api/analyze/route.ts`：分析接口与限额
- `lib/analyze.mjs`：模型请求与报告结构校验
- `db/schema.ts`、`drizzle/`：数据库结构与迁移
- `tests/analyze.test.mjs`：接口核心逻辑测试
- `DEVELOPMENT.md`：底层 Vinext / Cloudflare / Sites 运行说明

## 本地运行

需要 Node.js 22.13 或更新版本。

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_real_captain_stacy.sql
npm run dev
```

在本地 Cloudflare 开发环境的 `.dev.vars` 中配置 `DEEPSEEK_API_KEY`。该文件已加入 Git 忽略，不要提交、公开或放入 `public/`。参考 `.env.example` 查看变量名。开发页面使用终端显示的本地地址。

```sh
node --test tests/analyze.test.mjs
```

## 部署

项目基于 Vinext 与 Cloudflare Workers，默认集成 ChatGPT Sites。

1. 创建自己的 Sites 项目，配置自己的 `project_id`；公开源码包不包含原站项目身份。
2. 保留 `.openai/hosting.json` 中的 D1 绑定 `DB`，由 Sites 创建资源。
3. 在 Sites 运行时秘密配置中设置 `DEEPSEEK_API_KEY`，不要写入代码或浏览器。
4. 构建、保存并部署，发布流程会执行 D1 迁移。
5. 在你自己的部署中检查同源校验，并按预算调整每日调用次数。

如果直接部署到 Cloudflare，需要自行配置 Workers、静态资源、D1 绑定及数据库迁移；本项目不包含已配置好的独立 Cloudflare 账户部署脚本。

## 源码包与运行成本

开源包排除 API 密钥、运行数据、Git 历史、依赖目录和原站项目 ID。API 使用费用由部署者承担。限额按请求计数，包括失败请求；公网部署者应结合自己的需求补充访问控制和费用管理。

## 许可证

本项目原创代码采用 MIT 许可证，见 `LICENSE`。随附第三方代码、模板与依赖继续遵循它们各自的许可证；已保留 `build/sites-vite-plugin.LICENSE` 与 `vendor/` 许可证文件。
