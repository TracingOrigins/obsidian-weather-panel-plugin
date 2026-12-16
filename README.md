<div align="center">
    <h1>Weather Panel</h1>
    <p>
        <img src="https://img.shields.io/badge/dynamic/json?logo=obsidian&color=%23483699&label=downloads&query=%24%5B%22weather-panel%22%5D.downloads&url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json" alt="Obsidian Downloads">
        <img src="https://img.shields.io/github/downloads/TracingOrigins/obsidian-weather-panel-plugin/total?logo=github" alt="GitHub Downloads">
    </p>
    <p>[<a href="https://github.com/TracingOrigins/obsidian-weather-panel-plugin/blob/main/README.zh.md">中文</a> | English | <a href="https://github.com/TracingOrigins/obsidian-weather-panel-plugin/blob/main/README.ru.md">Русский</a>]</p>
    <p><a href="https://community.obsidian.md/account/plugins/weather-panel" target="_blank">Weather Panel</a> is an Obsidian plugin that shows a phone-like weather panel in the right sidebar. Click the weather icon in the sidebar to see current conditions, hourly and 7-day forecasts, air quality, lifestyle indices and clothing advice. Weather data is provided by QWeather.</p>
</div>

## Features

- **Right sidebar panel** — current conditions, 24-hour hourly forecast, 7-day forecast, sunrise/sunset progress and weather alerts
- **Weather details** — humidity, wind direction and speed, pressure, visibility, precipitation, cloud cover, dew point and UV index
- **Air quality** — AQI level, primary pollutant and six common pollutants
- **Clothing advice** — suggestions based on feels-like temperature, with extra tips for rain/snow, strong wind, UV and air quality
- **Lifestyle indices** — 14 daily indices provided by QWeather
- **Theme aware** — follows Obsidian's light/dark themes and custom colors
- **Declarative settings** — uses the Obsidian 1.13+ settings API with native search
- **Zero runtime dependencies** — only Obsidian APIs, no third-party libraries bundled

## Requirements

- Obsidian 1.13.0 or later
- A working [QWeather](https://dev.qweather.com/) developer account with the corresponding API Key or JWT credentials

## Usage

1. Install and enable the plugin, then enter the city and credentials in **Settings → Weather Panel**.
2. The panel opens in the right sidebar when the plugin loads; click the weather icon in the sidebar to reopen it.
3. Use the command palette to run **Open weather panel** or **Refresh weather**.
4. Click the weather item in the status bar or the **Refresh** button at the bottom of the panel to refresh manually.

> Weather data comes from [QWeather](https://dev.qweather.com/). No credentials are embedded in the plugin code.

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| City name or city ID | Beijing (北京) | City name (Chinese or English), Location ID, or `longitude,latitude` coordinates |
| Authentication | JWT / Ed25519 | Only the selected mode is used; no automatic fallback |
| API Key / API host | Empty / devapi.qweather.com | Credentials for the free API Key plan |
| kid / project ID / API host / private key | Empty | JWT / Ed25519 credentials |
| Auto-refresh interval | 30 minutes | 5–180 minutes; refreshes only while the panel is open |
| Temperature unit | Celsius | Celsius / Fahrenheit |
| Show air quality / indices / alerts | On | Toggle each section |
| Show panel header | On | Show the plugin name, refresh button and settings button at the top of the panel |

> **Privacy:** Settings (including credentials) are stored as plain text in `data.json` inside your vault. Do not share the vault or that file if it contains credentials.

## Installation

### From the official community plugin market (recommended)

1. Open Obsidian and go to **Settings → Community plugins**.
2. Turn off **Safe mode**.
3. Click **Browse** and search for "Weather Panel".
4. Click **Install**, then **Enable**.

### Manual installation

1. Download the latest `main.js`, `manifest.json` and `styles.css` from [Releases](https://github.com/TracingOrigins/obsidian-weather-panel-plugin/releases).
2. Create a `weather-panel` folder in your plugin directory (for example `YourVault/.obsidian/plugins/weather-panel/`) and place the three files inside.
3. Enable the plugin in **Settings → Community plugins**.

### Install via BRAT (recommended for testers)

1. Install the [BRAT](https://github.com/TfTHacker/obsidian42-brat) plugin.
2. In BRAT settings, click **Add Beta plugin**.
3. Enter `TracingOrigins/obsidian-weather-panel-plugin`.
4. Enable the plugin.

## Development Guide

1. Clone the repository:

    ```bash
    git clone https://github.com/TracingOrigins/obsidian-weather-panel-plugin.git
    cd obsidian-weather-panel-plugin
    ```

2. Copy `.env.example` to `.env` and set `VAULT_PATH` to your Obsidian vault path:

    ```
    VAULT_PATH=C:/Users/YourName/Documents/MyVault
    ```

3. Install dependencies and start developing:

    ```bash
    npm install          # install dependencies
    npm run dev          # watch mode (auto-deploys to the vault)
    npm run build        # production build (auto-deploys to the vault)
    npm run lint         # run eslint
    ```

## Support & Feedback

If this plugin helps you, please consider:

- ⭐ **Star the repository**
- 🐛 Report bugs using the [bug report template](https://github.com/TracingOrigins/obsidian-weather-panel-plugin/issues/new?template=bug_report.md)
- 💡 Request features using the [feature request template](https://github.com/TracingOrigins/obsidian-weather-panel-plugin/issues/new?template=feature_request.md)
- ❓ Ask questions or share ideas in [GitHub Issues](https://github.com/TracingOrigins/obsidian-weather-panel-plugin/issues)
- 📝 Read the [contributing guide](https://github.com/TracingOrigins/obsidian-weather-panel-plugin/blob/main/docs/contributing/contributing.md) and contribute code or docs
- 💰 Support the developer at the [support page](https://support.tracingorigins.top/) (if available)
