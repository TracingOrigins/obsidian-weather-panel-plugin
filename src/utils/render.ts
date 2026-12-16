import { getIcon } from "obsidian";
import type { WeatherSettings } from "../settings/settings";
import { currentLang, t } from "./i18n";
import {
  clothingAdvice,
  indicesList,
  type AirCondition,
  type DailyCondition,
  type IndexItem,
  type WeatherData,
} from "./weather";

// ============================================================
// 基础工具
// ============================================================

function esc(value: string | number | null | undefined): string {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char] ?? char);
}

// 动态文案已在各渲染函数中经 esc 转义，再解析为 DOM 节点，避免直接写 innerHTML
function setHtml(root: HTMLElement, html: string): void {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  while (parsed.body.firstChild) root.appendChild(parsed.body.firstChild);
}

function num(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function fmtTemp(celsius: unknown, settings: WeatherSettings): string {
  const value = num(celsius);
  if (value === null) return "--";
  const converted = settings.unit === "f" ? (value * 9) / 5 + 32 : value;
  return String(Math.round(converted));
}

function fmtHour(iso: string): string {
  const match = /T(\d{2}):/.exec(String(iso ?? ""));
  return `${match ? Number(match[1]) : 0}${t("hour_suffix")}`;
}

function fmtClock(iso: string): string {
  const match = /T(\d{2}):(\d{2})/.exec(String(iso ?? ""));
  return match ? `${match[1]}:${match[2]}` : "--:--";
}

function isNight(iso: string): boolean {
  const match = /T(\d{2}):/.exec(String(iso ?? ""));
  const hour = match ? Number(match[1]) : 12;
  return hour < 6 || hour >= 18;
}

function weekday(dateStr: string, index: number): string {
  if (index === 0) return t("today");
  if (index === 1) return t("tomorrow");
  const date = new Date(`${dateStr}T00:00:00`);
  if (isNaN(date.getTime())) return "";
  return t(["week_sun", "week_mon", "week_tue", "week_wed", "week_thu", "week_fri", "week_sat"][date.getDay()]);
}

function dateLabel(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00`);
  if (isNaN(date.getTime())) return "";
  const locale = currentLang() === "zh" ? "zh-CN" : "en-US";
  return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", weekday: "short" }).format(date);
}

function minutesOf(hhmm: string): number {
  const parts = String(hhmm ?? "").split(":");
  return (Number(parts[0]) || 0) * 60 + (Number(parts[1]) || 0);
}

function weatherIcon(code: unknown, night: boolean): { e: string; kind: string } {
  const value = num(code);
  if (value === null) return { e: "🌤️", kind: "cloudy" };
  if (value === 100) return night ? { e: "🌙", kind: "clear" } : { e: "☀️", kind: "clear" };
  if (value >= 101 && value <= 104) return night ? { e: "☁️", kind: "cloudy" } : { e: "⛅", kind: "cloudy" };
  if (value >= 150 && value <= 154) return { e: night ? "☁️" : "🌤️", kind: "cloudy" };
  if (value >= 200 && value <= 210) return { e: "💨", kind: "wind" };
  if (value === 300 || value === 301) return { e: "🌦️", kind: "rain" };
  if (value >= 302 && value <= 304) return { e: "⛈️", kind: "rain" };
  if (value >= 305 && value <= 318) return { e: "🌧️", kind: "rain" };
  if (value >= 319 && value <= 331) return { e: "❄️", kind: "snow" };
  if (value >= 400 && value <= 405) return { e: "🌫️", kind: "fog" };
  if (value >= 406 && value <= 408) return { e: "🌫️", kind: "haze" };
  if (value === 409) return { e: "🌨️", kind: "fog" };
  if (value >= 500 && value <= 504) return { e: "🌪️", kind: "haze" };
  return { e: "🌤️", kind: "cloudy" };
}

function aqiLevel(aqi: unknown): { cls: string; label: string } {
  const value = num(aqi);
  if (value === null) return { cls: "wpq-none", label: t("aqi_none") };
  if (value <= 50) return { cls: "wpq-good", label: t("aqi_excellent") };
  if (value <= 100) return { cls: "wpq-fair", label: t("aqi_good") };
  if (value <= 150) return { cls: "wpq-light", label: t("aqi_light") };
  if (value <= 200) return { cls: "wpq-moderate", label: t("aqi_moderate") };
  if (value <= 300) return { cls: "wpq-heavy", label: t("aqi_heavy") };
  return { cls: "wpq-severe", label: t("aqi_severe") };
}

function indexEmoji(item: IndexItem): string {
  const name = item.name ?? "";
  if (/穿衣|clothing/i.test(name)) return "👕";
  if (/运动|sport/i.test(name)) return "🏃";
  if (/洗车|car wash/i.test(name)) return "🚗";
  if (/紫外|太阳镜|防晒|uv/i.test(name)) return "☀️";
  if (/钓鱼|fishing/i.test(name)) return "🎣";
  if (/旅游|travel/i.test(name)) return "🧳";
  if (/过敏|allergy/i.test(name)) return "🌿";
  if (/舒适|comfort/i.test(name)) return "😌";
  if (/感冒|cold/i.test(name)) return "🤒";
  if (/污染|空气|air/i.test(name)) return "🌬️";
  if (/空调|ac/i.test(name)) return "❄️";
  if (/化妆|makeup/i.test(name)) return "💄";
  if (/晾晒|dry/i.test(name)) return "🧺";
  return "📋";
}

// ============================================================
// 面板分区
// ============================================================

function stateCard(icon: string, title: string, text: string): string {
  return '<div class="wp-state">' +
    `<div class="wp-state-icon">${icon}</div>` +
    `<div class="wp-state-title">${esc(title)}</div>` +
    `<div class="wp-state-text">${esc(text)}</div>` +
    `<button class="wp-btn wp-refresh" type="button">${esc(t("retry"))}</button>` +
    "</div>";
}

function renderHero(data: WeatherData, settings: WeatherSettings): string {
  const now = data.now?.now ?? {};
  const daily0 = data.daily?.daily?.[0] ?? {};
  const air = data.air?.now ?? null;
  const icon = weatherIcon(now.icon, isNight(now.obsTime ?? ""));
  const high = num(daily0.tempMax);
  const low = num(daily0.tempMin);
  const level = air ? aqiLevel(air.aqi) : null;
  const dateText = String(now.obsTime ?? "").slice(0, 10) || new Date().toISOString().slice(0, 10);

  let html = `<section class="wp-hero wp-kind-${icon.kind}">` +
    '<div class="wp-hero-head">' +
      `<div><div class="wp-city">${esc(data.cityName || settings.city)}</div>` +
      `<div class="wp-date">${esc(dateLabel(dateText))}</div></div>` +
      `<div class="wp-updated">${esc(t("updated"))} ${esc(fmtClock(now.obsTime ?? ""))}</div>` +
    "</div>" +
    '<div class="wp-hero-main">' +
      `<div class="wp-temp">${fmtTemp(now.temp, settings)}<span>°</span></div>` +
      '<div class="wp-cond">' +
        `<div class="wp-cond-icon">${icon.e}</div>` +
        `<div class="wp-cond-text">${esc(now.text ?? "")}</div>` +
        `<div class="wp-feels">${esc(t("feels_like"))} ${fmtTemp(now.feelsLike, settings)}°</div>` +
      "</div>" +
    "</div>" +
    '<div class="wp-hero-pills">' +
      `<span>${esc(t("high"))} ${high === null ? "--" : fmtTemp(high, settings) + "°"} · ${esc(t("low"))} ${low === null ? "--" : fmtTemp(low, settings) + "°"}</span>` +
      (air ? `<span>${esc(t("air_quality"))} ${esc(level?.label ?? "--")} ${esc(String(air.aqi ?? ""))}</span>` : "") +
    "</div>" +
    "</section>";

  const warnings = data.warning?.warning ?? [];
  if (settings.showAlerts !== false && warnings.length) {
    html += `<section class="wp-alerts"><h3 class="wp-card-title">⚠️ ${esc(t("alerts"))}</h3>`;
    warnings.slice(0, 3).forEach((warning) => {
      html += `<div class="wp-alert"><div class="wp-alert-title">⚠️ ${esc(warning.headline || t("alerts"))}</div>` +
        `<div class="wp-alert-text">${esc(warning.description ?? "")}</div></div>`;
    });
    html += "</section>";
  }
  return html;
}

function renderHourly(data: WeatherData, settings: WeatherSettings): string {
  const hourly = data.hourly?.hourly ?? [];
  if (!hourly.length) return "";
  let html = `<section class="wp-card"><h3 class="wp-card-title">${esc(t("hourly"))}</h3><div class="wp-hours">`;
  hourly.forEach((hour, index) => {
    const icon = weatherIcon(hour.icon, true);
    const precip = num(hour.precip);
    html += '<div class="wp-hour">' +
      `<div class="wp-hour-time">${esc(index === 0 ? t("now") : fmtHour(hour.fxTime ?? ""))}</div>` +
      `<div class="wp-hour-icon">${icon.e}</div>` +
      `<div class="wp-hour-temp">${fmtTemp(hour.temp, settings)}°</div>` +
      (precip !== null && precip > 0
        ? `<div class="wp-hour-rain">${precip}${t("unit_mm")}</div>`
        : '<div class="wp-hour-rain"></div>') +
      "</div>";
  });
  return `${html}</div></section>`;
}

function renderDaily(data: WeatherData, settings: WeatherSettings): string {
  const daily = data.daily?.daily ?? [];
  if (!daily.length) return "";
  let low = Infinity;
  let high = -Infinity;
  daily.forEach((day) => {
    const min = num(day.tempMin);
    const max = num(day.tempMax);
    if (min !== null) low = Math.min(low, min);
    if (max !== null) high = Math.max(high, max);
  });
  if (!Number.isFinite(low) || !Number.isFinite(high) || high === low) high = low + 1;

  let html = `<section class="wp-card"><h3 class="wp-card-title">${esc(t("daily"))}</h3><div class="wp-days">`;
  daily.forEach((day, index) => {
    const dayIcon = weatherIcon(day.iconDay, false);
    const nightIcon = weatherIcon(day.iconNight, true);
    const min = num(day.tempMin);
    const max = num(day.tempMax);
    const left = min === null ? 0 : clamp(((min - low) / (high - low)) * 100, 0, 100);
    const width = min === null || max === null ? 10 : clamp(((max - min) / (high - low)) * 100, 4, 100);
    html += '<div class="wp-day">' +
      `<div class="wp-day-name">${esc(weekday(day.fxDate ?? "", index))}</div>` +
      `<div class="wp-day-icons"><span>${dayIcon.e}</span>${day.iconNight && day.iconNight !== day.iconDay ? `<span>${nightIcon.e}</span>` : ""}</div>` +
      `<div class="wp-day-text">${esc(day.textDay ?? "")}</div>` +
      `<div class="wp-day-temp">${min === null ? "--" : fmtTemp(min, settings) + "°"}</div>` +
      `<div class="wp-day-bar"><i style="left:${left.toFixed(1)}%;width:${width.toFixed(1)}%"></i></div>` +
      `<div class="wp-day-temp wp-day-hi">${max === null ? "--" : fmtTemp(max, settings) + "°"}</div>` +
      "</div>";
  });
  return `${html}</div></section>`;
}

function renderSun(data: WeatherData): string {
  const daily0: DailyCondition | undefined = data.daily?.daily?.[0];
  if (!daily0?.sunrise || !daily0.sunset) return "";
  const rise = minutesOf(daily0.sunrise);
  const set = minutesOf(daily0.sunset);
  const current = fmtClock(data.now?.now?.obsTime ?? "").split(":");
  const currentMinute = (Number(current[0]) || 0) * 60 + (Number(current[1]) || 0);
  const progress = set > rise ? clamp(((currentMinute - rise) / (set - rise)) * 100, 0, 100) : 0;

  return '<section class="wp-card wp-sun-card">' +
    `<h3 class="wp-card-title">${esc(t("sunrise"))} / ${esc(t("sunset"))}</h3>` +
    `<div class="wp-sun-row"><span>🌅 ${esc(daily0.sunrise)}</span><span>${esc(t("moon_phase"))} ${esc(daily0.moonPhase ?? "")}</span><span>🌇 ${esc(daily0.sunset)}</span></div>` +
    `<div class="wp-sun-track"><i style="left:${progress.toFixed(1)}%"></i></div>` +
    "</section>";
}

function renderDetails(data: WeatherData): string {
  const now = data.now?.now ?? {};
  const daily0 = data.daily?.daily?.[0] ?? {};
  const wind = [
    now.windDir ?? "",
    now.windScale ? `${now.windScale}${t("unit_level")}` : "",
    now.windSpeed ? `${now.windSpeed}${t("unit_kmh")}` : "",
  ].filter(Boolean).join(" ") || "--";
  const items: Array<{ key: string; value: string }> = [
    { key: t("humidity"), value: now.humidity === undefined ? "--" : `${now.humidity}${t("unit_percent")}` },
    { key: t("wind"), value: wind },
    { key: t("pressure"), value: now.pressure ? `${now.pressure} ${t("unit_hpa")}` : "--" },
    { key: t("visibility"), value: now.vis ? `${now.vis} ${t("unit_km")}` : "--" },
    { key: t("precipitation"), value: now.precip === undefined ? "--" : `${now.precip} ${t("unit_mm")}` },
    { key: t("cloud_cover"), value: now.cloud === undefined ? "--" : `${now.cloud}${t("unit_percent")}` },
    { key: t("dew_point"), value: now.dew === undefined ? "--" : `${now.dew}°` },
    { key: t("uv_index"), value: daily0.uvIndex === undefined ? "--" : String(daily0.uvIndex) },
  ];
  let html = `<section class="wp-card"><h3 class="wp-card-title">${esc(t("details"))}</h3><div class="wp-metrics">`;
  items.forEach((item) => {
    html += `<div class="wp-metric"><div class="wp-metric-k">${esc(item.key)}</div><div class="wp-metric-v">${esc(item.value)}</div></div>`;
  });
  return `${html}</div></section>`;
}

function renderAir(data: WeatherData, settings: WeatherSettings): string {
  if (settings.showAir === false) return "";
  const air: AirCondition | undefined = data.air?.now;
  if (!air) return "";
  const level = aqiLevel(air.aqi);
  const pollutants: Array<[string, string | number | undefined]> = [
    ["PM2.5", air.pm2p5], ["PM10", air.pm10], ["O₃", air.o3],
    ["NO₂", air.no2], ["SO₂", air.so2], ["CO", air.co],
  ];
  let html = `<section class="wp-card"><h3 class="wp-card-title">${esc(t("air_quality"))}</h3>` +
    `<div class="wp-air-head ${level.cls}"><div class="wp-air-aqi">${esc(String(air.aqi ?? "--"))}<small>${esc(t("aqi"))}</small></div>` +
    `<div class="wp-air-level">${esc(level.label)}</div>` +
    `<div class="wp-air-primary">${esc(t("primary_pollutant"))}：${esc(air.primaryPollutant ?? air.primary ?? "--")}</div></div>` +
    '<div class="wp-pollutants">';
  pollutants.forEach(([name, value]) => {
    html += `<div class="wp-pollutant"><span>${name}</span><b>${esc(value ?? "--")}</b></div>`;
  });
  return `${html}</div></section>`;
}

function renderClothing(data: WeatherData, settings: WeatherSettings): string {
  const advice = clothingAdvice(data);
  let html = `<section class="wp-card wp-clothing"><h3 class="wp-card-title">👕 ${esc(t("clothing_reminder"))}</h3>` +
    `<div class="wp-clothing-temp">${esc(t("feels_like"))} ${fmtTemp(advice.temp, settings)}°</div><ul>`;
  advice.lines.forEach((line) => { html += `<li>${esc(line)}</li>`; });
  html += "</ul>";
  if (advice.index) {
    html += `<div class="wp-clothing-index"><b>${esc(advice.index.level ?? "")}</b><span>${esc(advice.index.text ?? "")}</span></div>`;
  }
  return `${html}</section>`;
}

function renderIndices(data: WeatherData, settings: WeatherSettings): string {
  if (settings.showIndices === false) return "";
  const annotations = indicesList(data);
  if (!annotations.length) return "";
  let html = `<section class="wp-card"><h3 class="wp-card-title">${esc(t("life_indices"))}</h3><div class="wp-indices">`;
  annotations.forEach((item) => {
    html += `<div class="wp-index"><div class="wp-index-emoji">${indexEmoji(item)}</div>` +
      `<div class="wp-index-name">${esc(item.name ?? "")}</div>` +
      `<div class="wp-index-level">${esc(item.level ?? "")}</div>` +
      `<div class="wp-index-text">${esc(item.text ?? "")}</div></div>`;
  });
  return `${html}</div></section>`;
}

function renderFooter(data: WeatherData): string {
  const date = new Date(data.fetchedAt || Date.now());
  const hours = `0${date.getHours()}`.slice(-2);
  const minutes = `0${date.getMinutes()}`.slice(-2);
  return `<footer class="wp-footer"><span>${esc(t("source"))} · ${esc(t("updated"))} ${hours}:${minutes}</span>` +
    `<button class="wp-btn wp-refresh" type="button">${esc(t("refresh"))}</button></footer>`;
}

// ============================================================
// 顶部栏（参考 Morz 天气面板）
// ============================================================

type HeaderIcon = "weather" | "refresh" | "settings";

const HEADER_ICONS: Record<HeaderIcon, string> = {
  weather: '<path d="M12 3v2M4.6 5.6 6 7M3 12h2M19 12h2M17.4 7 16 8"/><circle cx="12" cy="12" r="4"/><path d="M6 18h12a3 3 0 0 0 .3-6A5 5 0 0 0 8.6 13 3 3 0 0 0 6 18z"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
};

function iconSvg(name: HeaderIcon, size = 14): string {
  return '<svg xmlns="http://www.w3.org/2000/svg" ' +
    `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" ` +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    HEADER_ICONS[name] + "</svg>";
}

// 顶部栏品牌图标与插件图标保持一致；获取失败时回退到内置天气图标
function headerBrandIcon(): string {
  const pluginIcon = getIcon("cloud-sun");
  return pluginIcon ? pluginIcon.outerHTML : iconSvg("weather", 13);
}

function renderHeader(settings: WeatherSettings): string {
  if (settings.showHeader === false) return "";
  const refreshLabel = esc(t("refresh"));
  const settingsLabel = esc(t("settings"));
  return '<header class="wp-header">' +
    '<div class="wp-header-brand">' +
      headerBrandIcon() +
      `<span class="wp-header-name">${esc(t("panel_name"))}</span>` +
      `<span class="wp-header-sub">${esc(t("source"))}</span>` +
    "</div>" +
    '<div class="wp-header-actions">' +
      `<button class="wp-icon-btn wp-refresh" type="button" title="${refreshLabel}" aria-label="${refreshLabel}">${iconSvg("refresh")}</button>` +
      `<button class="wp-icon-btn wp-settings" type="button" title="${settingsLabel}" aria-label="${settingsLabel}">${iconSvg("settings")}</button>` +
    "</div>" +
    "</header>";
}

// ============================================================
// 对外入口
// ============================================================

export function buildPanel(
  data: WeatherData | null,
  status: "loading" | "refreshing" | "error" | "ready" | "idle",
  settings: WeatherSettings,
  detail: string,
  onRefresh: () => void,
  onSettings: () => void,
): HTMLElement {
  const root = createDiv({ cls: "wp-panel" });
  const header = renderHeader(settings);

  if (!data) {
    if (status === "loading") setHtml(root, header + stateCard("⏳", t("loading"), ""));
    else if (status === "error") setHtml(root, header + stateCard("⚠️", t("error"), detail));
    else setHtml(root, header + stateCard("🌤️", t("not_configured"), detail || t("not_configured_hint")));
  } else {
    setHtml(root, header + renderHero(data, settings) + renderHourly(data, settings) +
      renderDaily(data, settings) + renderSun(data) + renderDetails(data) +
      renderAir(data, settings) + renderClothing(data, settings) +
      renderIndices(data, settings) + renderFooter(data));
  }

  root.querySelectorAll(".wp-refresh").forEach((button) => {
    button.addEventListener("click", onRefresh);
  });
  root.querySelectorAll(".wp-settings").forEach((button) => {
    button.addEventListener("click", onSettings);
  });
  return root;
}

export function statusText(data: WeatherData | null, settings: WeatherSettings): string {
  if (!data?.now?.now) return `☁ ${t("status_bar")}`;
  const now = data.now.now;
  const icon = weatherIcon(now.icon, isNight(now.obsTime ?? ""));
  return `${icon.e} ${data.cityName || settings.city} ${fmtTemp(now.temp, settings)}°`;
}
