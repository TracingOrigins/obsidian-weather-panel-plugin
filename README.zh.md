<div align="center">
    <h1>Weather Panel</h1>
    <p>
        <img src="https://img.shields.io/badge/dynamic/json?logo=obsidian&color=%23483699&label=downloads&query=%24%5B%22weather-panel%22%5D.downloads&url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json" alt="Obsidian Downloads">
        <img src="https://img.shields.io/github/downloads/TracingOrigins/obsidian-weather-panel-plugin/total?logo=github" alt="GitHub Downloads">
    </p>
    <p>[中文 | <a href="https://github.com/TracingOrigins/obsidian-weather-panel-plugin/blob/main/README.md">English</a> | <a href="https://github.com/TracingOrigins/obsidian-weather-panel-plugin/blob/main/README.ru.md">Русский</a>]</p>
    <p><a href="https://community.obsidian.md/account/plugins/weather-panel" target="_blank">Weather Panel</a> 是一个用于在 Obsidian 右侧栏显示手机天气应用风格天气面板的插件。点击右侧栏图标即可查看实时天气、逐时与未来 7 天预报、空气质量、生活指数与穿衣提醒，数据来自和风天气。

</p>
</div>

## 功能特性

- **右侧栏面板**：实时天气、24 小时逐时预报、未来 7 天、日出日落进度与天气预警
- **天气详情**：湿度、风力风向、气压、能见度、降水量、云量、露点、紫外线指数
- **空气质量**：AQI 分级、首要污染物与六项常见污染物
- **穿衣提醒**：按体感温度给出建议，并结合雨雪、大风、紫外线与空气质量追加提示
- **生活指数**：和风天气提供的 14 项每日生活指数
- **主题自适应**：跟随 Obsidian 明暗主题与自定义配色
- **声明式设置**：使用 Obsidian 1.13+ 设置 API，支持原生搜索
- **零运行时依赖**：仅使用 Obsidian API，不打包第三方库

## 环境要求

- Obsidian `1.13.0` 或更高版本
- 一个可用的和风天气开发者账号，以及对应的 API Key 或 JWT 凭据

## 使用方法

1. 安装并启用插件，在 **设置 → Weather Panel** 中填写城市与凭据。
2. 插件加载后会在右侧栏打开面板；点击侧栏天气图标可重新打开。
3. 命令面板可执行「打开天气面板」与「刷新天气」。
4. 点击状态栏天气项或面板底部「刷新」按钮可手动刷新。

> 天气数据来自[和风天气](https://dev.qweather.com/)。插件代码中不包含任何凭据。

## 设置

| 设置项 | 默认值 | 说明 |
| --- | --- | --- |
| 城市名称或城市 ID | 北京 | 城市名称（中文或英文）、Location ID 或 `经度,纬度` 坐标 |
| 认证方式 | JWT / Ed25519 | 只使用选中的方式，不会自动切换 |
| API Key / API 主机 | 空 / devapi.qweather.com | 免费订阅的 API Key 凭据 |
| kid / 项目 ID / API 主机 / 私钥 | 空 | JWT / Ed25519 凭据 |
| 自动刷新间隔 | 30 分钟 | 5–180 分钟，仅在面板打开时刷新 |
| 温度单位 | 摄氏度 | 摄氏度 / 华氏度 |
| 显示空气质量 / 生活指数 / 天气预警 | 开启 | 各分区开关 |
| 显示顶部栏（刷新与设置按钮） | 开启 | 控制面板顶部的插件名称、刷新按钮和设置按钮 |

> **隐私：** 设置（含凭据）以明文保存在仓库的 `data.json`。包含凭据时请勿分享该仓库或该文件。

## 下载安装

### 通过官方插件市场安装（推荐）

1. 打开 Obsidian，进入 **设置 → 第三方插件**
2. 关闭**安全模式**
3. 点击**浏览**，搜索「Weather Panel」
4. 点击**安装**，然后**启用**

### 手动安装

1. 从 [Releases](https://github.com/TracingOrigins/obsidian-weather-panel-plugin/releases) 下载最新版本的 `main.js`、`manifest.json`、`styles.css`
2. 在 Obsidian 插件目录下创建 `weather-panel` 文件夹（如 `你的库/.obsidian/plugins/weather-panel/`），将上述三个文件放入其中
3. 在 Obsidian **设置 → 第三方插件** 中启用本插件

### 通过 BRAT 安装（推荐给测试用户）

1. 安装 [BRAT](https://github.com/TfTHacker/obsidian42-brat) 插件
2. 在 BRAT 设置中点击 **Add Beta plugin**（添加测试插件）
3. 输入 `TracingOrigins/obsidian-weather-panel-plugin`
4. 启用插件

## 开发指南

1. 克隆仓库：

    ```bash
    git clone https://github.com/TracingOrigins/obsidian-weather-panel-plugin.git
    cd obsidian-weather-panel-plugin
    ```

2. 将 `.env.example` 复制为 `.env`，并设置 `VAULT_PATH` 为你的 Obsidian Vault 路径：

    ```
    VAULT_PATH=C:/Users/YourName/Documents/MyVault
    ```

3. 安装依赖并开始开发：

    ```bash
    npm install          # 安装依赖
    npm run dev          # 监听模式（自动部署到 Vault）
    npm run build        # 生产构建（自动部署到 Vault）
    npm run lint         # 运行 eslint
    ```

## 支持与帮助

如果这个插件对您有帮助，请考虑：

- ⭐ **给仓库“点星”**
- 🐛 使用 [bug 报告模板](https://github.com/TracingOrigins/obsidian-weather-panel-plugin/issues/new?template=bug_report.md) 提交错误报告
- 💡 使用 [功能请求模板](https://github.com/TracingOrigins/obsidian-weather-panel-plugin/issues/new?template=feature_request.md) 提交功能建议
- ❓ 在 [GitHub Issues](https://github.com/TracingOrigins/obsidian-weather-panel-plugin/issues) 提问或分享想法
- 📝 参阅 [贡献指南](https://github.com/TracingOrigins/obsidian-weather-panel-plugin/blob/main/docs/contributing/contributing.zh.md)，为本项目贡献代码或文档
- 💰 为开发者提供[赞助](https://support.tracingorigins.top/zh)（如果可用）
