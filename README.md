
# Domain Spider 🕷️ (Cloudflare Workers Edition)

一个运行在 Cloudflare Workers 上的自动监控加密货币项目域名可用性的智能工具。

## 🚀 功能特性

- **Serverless 架构**: 部署在 Cloudflare Workers 上，零维护成本，高可用
- **智能批处理**: 利用 Cron Triggers 分批执行检查，规避 Workers 运行时限制
- **实时监控**: 自动从 RootData 获取项目信息
- **域名检查**: 检查项目相关的 `.io` 和 `.com` 域名注册状态
- **Telegram 通知**: 发现机会或异常时即时推送通知

## 🛠️ 技术栈

- **Cloudflare Workers**: 运行环境
- **Cheerio**: HTML 解析
- **KV Storage**: (可选) 缓存域名状态，减少 API 调用
- **Wrangler**: 开发与部署工具

## ⚡ 快速开始

### 1. 准备工作
- Cloudflare 账号
- Telegram Bot Token & Chat ID
- RapidAPI Key (用于 Domainr API)

### 2. 本地开发
```bash
# 安装依赖
npm install

# 配置环境变量 (在本地创建 .dev.vars)
cp .dev.vars.example .dev.vars
# 编辑 .dev.vars 填入你的密钥

# 启动本地开发服务器
npm run dev
# 或 npx wrangler dev
```

### 3. 本地测试触发
Worker 默认通过 Cron 触发，但在开发模式下可以通过 HTTP 请求手动触发：
```bash
# 触发批次 0 (Minute 0)
curl http://localhost:8787/trigger?batch=0
```

## 🌐 部署

### 1. 配置 Wrangler
使用 `wrangler login` 登录你的 Cloudflare 账号。

### 2. 设置生产环境变量
不要将密钥提交到代码库。使用 `wrangler secret put` 设置：

```bash
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_CHAT_ID
npx wrangler secret put RAPIDAPI_KEY
```

### 3. 发布
```bash
npm run deploy
# 或 npx wrangler deploy
```

## ⚙️ 运行机制

由于 Cloudflare Workers 对 CPU 时间和执行时长有限制，本项目采用 **Cron Trigger 分批执行** 策略：

- **Cron 调度**: `* * * * *` (每分钟触发，但在代码中限制)
- **批次逻辑**: 
    - 分钟 0 -> 执行批次 0 (项目 1-10)
    - 分钟 1 -> 执行批次 1 (项目 11-20)
    - 分钟 2 -> 执行批次 2 (项目 21-30)
- **默认配置**: `wrangler.toml` 中默认配置了每 6 小时触发一次 (`0,1,2 */6 * * *`)。

## 🔧 环境变量说明

| 变量名 | 说明 | 必需 |
|--------|------|------|
| `TELEGRAM_BOT_TOKEN` | Telegram Bot Token | ✓ |
| `TELEGRAM_CHAT_ID` | 接收通知的 Chat ID | ✓ |
| `RAPIDAPI_KEY` | Domainr API Key (RapidAPI) | ✓ |

## 🤝 贡献

欢迎提交 PR 改进代码或增加新功能。

## 📄 许可证

ISC License