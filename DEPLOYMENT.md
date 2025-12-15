# Railway 部署指南

这个指南将帮助你将 Domain Spider 部署到 Railway 平台。

## 准备工作

### 1. 获取 Telegram Bot Token
1. 在 Telegram 中找到 @BotFather
2. 发送 `/newbot` 创建新机器人
3. 按提示输入机器人名称和用户名
4. 获取 Bot Token（格式类似：`123456789:ABCDefGhIjKlMnOpQrStUvWxYz`）

### 2. 获取 Telegram Chat ID
1. 向你的机器人发送一条消息
2. 访问：`https://api.telegram.org/bot<你的bot_token>/getUpdates`
3. 在返回的 JSON 中找到 `chat.id` 字段

### 3. 获取 RapidAPI Key
1. 访问 [RapidAPI Domainr](https://rapidapi.com/domainr/api/domainr/)
2. 注册账号并订阅 Domainr API
3. 在 Dashboard 中获取 API Key

## 部署到 Railway

### 方法一：通过 Git 部署

1. 将代码推送到 GitHub 仓库
2. 访问 [Railway](https://railway.app/)
3. 使用 GitHub 账号登录
4. 点击 "New Project" -> "Deploy from GitHub repo"
5. 选择你的仓库

### 方法二：通过 Railway CLI 部署

1. 安装 Railway CLI：
   ```bash
   npm install -g @railway/cli
   ```

2. 登录 Railway：
   ```bash
   railway login
   ```

3. 初始化项目：
   ```bash
   railway init
   ```

4. 部署：
   ```bash
   railway up
   ```

## 配置环境变量

在 Railway 项目设置中添加以下环境变量：

| 变量名 | 说明 | 必需 |
|--------|------|------|
| `TELEGRAM_BOT_TOKEN` | Telegram 机器人 Token | ✓ |
| `TELEGRAM_CHAT_ID` | 接收通知的聊天 ID | ✓ |
| `RAPIDAPI_KEY` | RapidAPI Domainr API 密钥 | ✓ |
| `CHECK_INTERVAL_HOURS` | 检查间隔（小时，默认 6） | ✗ |

## 验证部署

1. 查看 Railway 日志确认应用正常启动
2. 应该会收到 Telegram 启动通知
3. 等待一个检查周期后确认是否正常工作

## 注意事项

- Railway 免费计划有运行时间限制，请根据需要升级计划
- 建议设置合理的检查间隔避免过度使用 API 配额
- 定期检查日志确保应用正常运行
- 如需修改代码，推送到 Git 后 Railway 会自动重新部署

## 故障排除

### 应用无法启动
- 检查所有必需的环境变量是否设置正确
- 查看 Railway 日志获取具体错误信息

### 未收到 Telegram 通知
- 确认 Bot Token 和 Chat ID 正确
- 确认已向机器人发送过至少一条消息

### API 请求失败
- 检查 RapidAPI 密钥是否正确
- 确认 API 配额是否充足