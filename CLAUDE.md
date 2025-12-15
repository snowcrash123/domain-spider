# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

Domain Spider 是一个加密货币项目域名监控工具，用于自动检测热门加密货币项目相关域名的可用性。

## 开发命令

### 启动应用
```bash
node index.js
```

### 安装依赖
```bash
npm install
```

### 启动（生产环境）
```bash
npm start
```

### 开发环境运行
```bash
npm run dev
```

### 构建
```bash
npm run build
```
注意：构建命令只是一个占位符，实际不执行任何构建操作。

### 测试
```bash
npm test
```
注意：当前没有配置测试，运行会提示错误。

## 核心架构

### 主要功能模块
- **数据抓取模块**：从 CoinMarketCap 和 RootData 获取项目信息
- **域名检查模块**：使用 Domainr API 检查域名可用性  
- **通知模块**：通过 Telegram Bot API 发送通知
- **调度模块**：每6小时执行一次完整检查循环

### 关键函数
- `checkTrendProjectDomainStatus()` - 检查 CoinMarketCap 项目域名状态
- `checkRootDataProject()` - 检查 RootData 项目域名状态（当前启用）
- `getProjectsFromListPage()` - 从 CoinMarketCap 获取项目列表
- `getProjectUrlsFromRootData()` - 从 RootData 获取项目链接
- `checkDomainStatus()` - 检查特定域名的注册状态
- `tgSend()` - 发送 Telegram 通知

### 依赖说明
- **cheerio**: HTML 解析和 DOM 操作
- **node-fetch**: HTTP 请求处理
- **selenium-webdriver**: 浏览器自动化（当前被注释，但保留支持）
- **chromedriver**: Chrome 浏览器驱动

### 环境变量配置
项目使用环境变量管理敏感信息，参考 `.env.example` 文件：

| 变量名 | 说明 | 必需 |
|--------|------|------|
| `TELEGRAM_BOT_TOKEN` | Telegram 机器人 Token | ✓ |
| `TELEGRAM_CHAT_ID` | 接收通知的聊天 ID | ✓ |
| `RAPIDAPI_KEY` | RapidAPI Domainr API 密钥 | ✓ |
| `CHECK_INTERVAL_HOURS` | 检查间隔（小时，默认 6） | ✗ |

### 部署配置
- 支持 Railway、Heroku 等云平台部署
- 包含优雅关闭处理（SIGTERM/SIGINT）
- 自动错误恢复机制
- 启动和错误通知

### 数据流
1. 从数据源（CoinMarketCap/RootData）获取项目列表
2. 提取每个项目的网站域名
3. 检查对应 .io 和 .com 域名的可用性
4. 将可用域名信息发送到 Telegram
5. 等待6小时后重复循环