# Domain Spider 🕷️

一个自动监控加密货币项目域名可用性的智能工具，帮助发现有价值的域名注册机会。

## 🚀 功能特性

- **智能监控**: 自动从 CoinMarketCap 和 RootData 获取热门加密货币项目信息
- **域名检查**: 实时检查项目相关的 `.io` 和 `.com` 域名是否可注册
- **即时通知**: 通过 Telegram 机器人发送可用域名发现通知
- **定时运行**: 可配置的检查间隔，持续监控域名状态
- **云端部署**: 支持 Railway、Heroku 等云平台一键部署

## 📊 数据源

- **CoinMarketCap**: 获取最受关注和趋势项目列表
- **RootData**: 获取详细的项目信息和网站数据
- **Domainr API**: 查询域名注册状态

## 🛠️ 技术栈

- **Node.js**: 运行环境
- **Cheerio**: HTML 解析和 DOM 操作
- **node-fetch**: HTTP 请求处理
- **Selenium WebDriver**: 浏览器自动化支持（可选）

## ⚡ 快速开始

### 1. 克隆项目
```bash
git clone https://github.com/dsy86/domain_spider.git
cd domain_spider
```

### 2. 安装依赖
```bash
npm install
```

### 3. 配置环境变量
复制 `.env.example` 为 `.env` 并填入配置：
```bash
cp .env.example .env
```

编辑 `.env` 文件：
```env
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
TELEGRAM_CHAT_ID=your_chat_id_here
RAPIDAPI_KEY=your_rapidapi_key_here
CHECK_INTERVAL_HOURS=6
```

### 4. 运行应用
```bash
# 开发环境
npm run dev

# 生产环境
npm start
```

## 🔧 环境变量配置

| 变量名 | 说明 | 必需 | 获取方式 |
|--------|------|------|----------|
| `TELEGRAM_BOT_TOKEN` | Telegram 机器人 Token | ✓ | 从 [@BotFather](https://t.me/botfather) 创建机器人获取 |
| `TELEGRAM_CHAT_ID` | 接收通知的聊天 ID | ✓ | 向机器人发送消息后访问 `https://api.telegram.org/bot<token>/getUpdates` |
| `RAPIDAPI_KEY` | Domainr API 密钥 | ✓ | 在 [RapidAPI](https://rapidapi.com/domainr/api/domainr/) 订阅获取 |
| `CHECK_INTERVAL_HOURS` | 检查间隔（小时） | ✗ | 默认 6 小时 |

## 🎯 使用场景

- **域名投资**: 发现热门加密货币项目的潜在域名机会
- **品牌保护**: 监控竞争对手或相关项目的域名状态
- **市场研究**: 分析加密货币行业的项目趋势和发展

## 📱 通知示例

当发现可用域名时，你会收到类似这样的 Telegram 通知：

```
Project Name: ExampleCoin
Website: https://example-coin.com
Most Viewed Rank: 15
Trending Rank: 8
Watch List Rank: 12
example-coin.io → available
```

## 🌐 部署到云平台

### Railway 部署
1. Fork 这个仓库
2. 在 [Railway](https://railway.app/) 创建新项目
3. 连接你的 GitHub 仓库
4. 配置环境变量
5. 自动部署

详细部署指南请查看 [DEPLOYMENT.md](./DEPLOYMENT.md)

### 其他平台
- Heroku
- DigitalOcean App Platform
- Google Cloud Run
- AWS Lambda

## 📈 运行流程

```
1. 获取项目列表 → 2. 提取域名信息 → 3. 检查域名状态 → 4. 发送通知 → 5. 等待下次检查
     ↓                    ↓                    ↓                  ↓              ↑
CoinMarketCap/       解析网站URL          Domainr API        Telegram Bot        定时循环
RootData            正则表达式匹配        状态查询           消息推送           (可配置间隔)
```

## 🔍 监控内容

- **项目排名**: Most Viewed Rank, Trending Rank, Watch List Rank
- **域名状态**: available, active, unknown
- **特殊关注**: `.ai`, `.fi` 等热门后缀的项目

## ⚠️ 注意事项

- 请遵守各平台的 API 使用条款
- 合理设置检查间隔，避免过度请求
- 保护好你的 API 密钥，不要提交到公开仓库
- 域名注册需要及时行动，热门域名可能很快被抢注

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

ISC License

## 🆘 问题排查

### 常见问题
1. **未收到通知**: 检查 Bot Token 和 Chat ID 是否正确
2. **API 请求失败**: 确认 RapidAPI 密钥有效且配额充足
3. **应用崩溃**: 查看日志确认环境变量配置正确

### 获取帮助
- 查看 [Issues](https://github.com/dsy86/domain_spider/issues)
- 阅读 [部署文档](./DEPLOYMENT.md)
- 查看运行日志排查问题

---

⭐ 如果这个项目对你有帮助，请给个 Star 支持！