import { requestUrl } from "obsidian";
import type { AuthMode, WeatherSettings } from "../settings/settings";
import { t } from "./i18n";

// ============================================================
// 类型与常量
// ============================================================

export interface LocationItem {
  id: string;
  name?: string;
}

export interface NowCondition {
  obsTime?: string;
  temp?: string | number;
  feelsLike?: string | number;
  icon?: string;
  text?: string;
  humidity?: string | number;
  windDir?: string;
  windScale?: string | number;
  windSpeed?: string | number;
  pressure?: string | number;
  vis?: string | number;
  precip?: string | number;
  cloud?: string | number;
  dew?: string | number;
}

export interface HourlyCondition {
  fxTime?: string;
  temp?: string | number;
  icon?: string;
  precip?: string | number;
}

export interface DailyCondition {
  fxDate?: string;
  tempMax?: string | number;
  tempMin?: string | number;
  iconDay?: string;
  iconNight?: string;
  textDay?: string;
  uvIndex?: string | number;
  sunrise?: string;
  sunset?: string;
  moonPhase?: string;
}

export interface AirCondition {
  aqi?: string | number;
  pm2p5?: string | number;
  pm10?: string | number;
  o3?: string | number;
  no2?: string | number;
  so2?: string | number;
  co?: string | number;
  primaryPollutant?: string;
  primary?: string;
}

export interface IndexItem {
  type?: string;
  name?: string;
  level?: string;
  text?: string;
}

export interface WarningItem {
  headline?: string;
  description?: string;
}

// 和风天气各接口共用的响应外壳
export interface ApiResult<T> {
  code?: string;
  now?: T;
  hourly?: T[];
  daily?: T[];
  warning?: T[];
  location?: T[];
  annotation?: T[];
}

export interface WeatherData {
  fetchedAt: number;
  authMode: AuthMode;
  cityName?: string;
  now?: ApiResult<NowCondition>;
  hourly?: ApiResult<HourlyCondition>;
  daily?: ApiResult<DailyCondition>;
  air?: ApiResult<AirCondition>;
  indices?: ApiResult<IndexItem>;
  warning?: ApiResult<WarningItem>;
}

export interface ClothingAdvice {
  lines: string[];
  index?: IndexItem;
  temp: number;
}

export class WeatherConfigError extends Error {
  readonly code = "config";
  readonly hint: string;

  constructor(message: string, hint: string) {
    super(message);
    this.name = "WeatherConfigError";
    this.hint = hint;
  }
}

const GEO_HOST = "geoapi.qweather.com";
const DEFAULT_API_HOST = "devapi.qweather.com";
const INDEX_TYPES = "1,2,3,4,5,6,7,8,9,10,11,12,13,14";

const CLOTHING_RULES: Array<{ min: number; key: string }> = [
  { min: 30, key: "clothing_30" },
  { min: 25, key: "clothing_25" },
  { min: 20, key: "clothing_20" },
  { min: 15, key: "clothing_15" },
  { min: 10, key: "clothing_10" },
  { min: 5, key: "clothing_5" },
  { min: 0, key: "clothing_0" },
  { min: -999, key: "clothing_minus" },
];

let jwtCache: { token: string; exp: number } | null = null;
let cityCache: Record<string, { id: string; name: string }> = {};

// 凭据或城市变化时丢弃缓存
export function clearWeatherCaches(): void {
  jwtCache = null;
  cityCache = {};
}

// ============================================================
// 认证
// ============================================================

function normalizePem(pem: string): string {
  return pem.replace(/\\n/g, "\n").trim();
}

function extractKeyBase64(pem: string): string {
  return normalizePem(pem)
    .replace(/-----(BEGIN|END) PRIVATE KEY-----/g, "")
    .replace(/\s/g, "");
}

function str2ab(value: string): ArrayBuffer {
  const bytes = new Uint8Array(value.length);
  for (let i = 0; i < value.length; i++) bytes[i] = value.charCodeAt(i);
  return bytes.buffer;
}

function b64urlRaw(bytes: Uint8Array): string {
  let text = "";
  for (let i = 0; i < bytes.length; i++) text += String.fromCharCode(bytes[i]);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64url(obj: object): string {
  return b64urlRaw(new TextEncoder().encode(JSON.stringify(obj)));
}

async function generateJWT(settings: WeatherSettings): Promise<{ token: string; exp: number }> {
  const raw = atob(extractKeyBase64(settings.privateKeyPem));
  const key = await crypto.subtle.importKey(
    "pkcs8",
    str2ab(raw),
    { name: "Ed25519" },
    false,
    ["sign"],
  );
  const now = Math.floor(Date.now() / 1000);
  const header = b64url({ alg: "EdDSA", kid: settings.kid });
  const payload = b64url({ sub: settings.projectId, iat: now - 30, exp: now + 900 });
  const input = `${header}.${payload}`;
  const signature = await crypto.subtle.sign(
    { name: "Ed25519" },
    key,
    new TextEncoder().encode(input),
  );
  return {
    token: `${input}.${b64urlRaw(new Uint8Array(signature))}`,
    exp: now + 840,
  };
}

async function authFor(settings: WeatherSettings, mode: AuthMode): Promise<Record<string, string>> {
  if (mode !== "jwt") return {};
  if (jwtCache && jwtCache.exp > Date.now() / 1000 + 60) {
    return { Authorization: `Bearer ${jwtCache.token}` };
  }
  if (!settings.kid || !settings.projectId || !settings.privateKeyPem || !settings.jwtHost) {
    throw new WeatherConfigError(t("jwt_incomplete"), t("jwt_incomplete_hint"));
  }
  jwtCache = await generateJWT(settings);
  return { Authorization: `Bearer ${jwtCache.token}` };
}

function apiHost(settings: WeatherSettings, mode: AuthMode): string {
  const host = mode === "jwt" ? settings.jwtHost : settings.apiHost || DEFAULT_API_HOST;
  return String(host).replace(/^https?:\/\//, "").replace(/\/+$/, "");
}

function buildUrl(
  host: string,
  path: string,
  params: Record<string, string>,
  settings: WeatherSettings,
  mode: AuthMode,
): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    let encoded = encodeURIComponent(value);
    if (key === "type") encoded = encoded.replace(/%2C/g, ",");
    parts.push(`${encodeURIComponent(key)}=${encoded}`);
  }
  if (mode !== "jwt" && settings.apiKey) {
    parts.push(`key=${encodeURIComponent(settings.apiKey)}`);
  }
  return `https://${host}${path}?${parts.join("&")}`;
}

// Obsidian 的 requestUrl 自动解压 gzip，并支持跨域请求
async function httpJson(
  url: string,
  headers: Record<string, string>,
): Promise<unknown> {
  const res = await requestUrl({ url, method: "GET", headers, throw: false });
  const text = String(res.text ?? "").replace(/^\uFEFF/, "").trim();
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`HTTP ${res.status} ${text.slice(0, 120)}`);
  }
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error(t("invalid_json") + text.slice(0, 120));
  }
}

// ============================================================
// 数据获取
// ============================================================

async function resolveCity(
  settings: WeatherSettings,
  headers: Record<string, string>,
  mode: AuthMode,
): Promise<{ id: string; name: string }> {
  const city = String(settings.city || "").trim();
  if (!city) throw new WeatherConfigError(t("not_configured"), t("not_configured_hint"));
  if (/^\d{6,}$/.test(city)) return { id: city, name: city };

  const cacheKey = [mode, city, settings.apiKey.slice(-6), settings.kid].join("|");
  const cached = cityCache[cacheKey];
  if (cached) return cached;

  const host = mode === "jwt" ? apiHost(settings, mode) : GEO_HOST;
  const path = mode === "jwt" ? "/geo/v2/city/lookup" : "/v2/city/lookup";
  const url = buildUrl(host, path, { location: city }, settings, mode);
  const data = (await httpJson(url, headers)) as ApiResult<LocationItem> | null;
  if (!data || String(data.code) !== "200" || !data.location?.length) {
    throw new Error(t("city_not_found") + city);
  }
  const loc = data.location[0];
  const result = { id: loc.id, name: loc.name || city };
  cityCache[cacheKey] = result;
  return result;
}

async function fetchOne<T>(
  settings: WeatherSettings,
  mode: AuthMode,
  path: string,
  extra?: Record<string, string>,
): Promise<{ data: ApiResult<T>; cityName: string }> {
  const headers = await authFor(settings, mode);
  const city = await resolveCity(settings, headers, mode);
  const params: Record<string, string> = { location: city.id, ...(extra ?? {}) };
  const url = buildUrl(apiHost(settings, mode), path, params, settings, mode);
  const json = (await httpJson(url, headers)) as ApiResult<T> | null;
  if (!json || String(json.code) !== "200") throw new Error(`code ${json?.code}`);
  return { data: json, cityName: city.name };
}

async function fetchWithMode(settings: WeatherSettings, mode: AuthMode): Promise<WeatherData> {
  const defs = [
    { key: "now", path: "/v7/weather/now" },
    { key: "hourly", path: "/v7/weather/24h" },
    { key: "daily", path: "/v7/weather/7d" },
    { key: "air", path: "/v7/air/now" },
    { key: "indices", path: "/v7/indices/1d", extra: { type: INDEX_TYPES } },
    { key: "warning", path: "/v7/warning/now" },
  ] as const;

  const out: WeatherData = { fetchedAt: Date.now(), authMode: mode };
  let nowError: Error | null = null;

  await Promise.all(defs.map(async (def) => {
    try {
      const result = await fetchOne(settings, mode, def.path, "extra" in def ? def.extra : undefined);
      if (def.key === "now") out.now = result.data as ApiResult<NowCondition>;
      else if (def.key === "hourly") out.hourly = result.data as ApiResult<HourlyCondition>;
      else if (def.key === "daily") out.daily = result.data as ApiResult<DailyCondition>;
      else if (def.key === "air") out.air = result.data as ApiResult<AirCondition>;
      else if (def.key === "indices") out.indices = result.data as ApiResult<IndexItem>;
      else out.warning = result.data as ApiResult<WarningItem>;
      if (!out.cityName) out.cityName = result.cityName;
    } catch (error) {
      if (def.key === "now") nowError = error as Error;
    }
  }));

  if (!out.cityName) {
    try {
      const city = await resolveCity(settings, await authFor(settings, mode), mode);
      out.cityName = city.name;
    } catch {
      out.cityName = settings.city;
    }
  }
  if (!out.now?.now) throw nowError ?? new Error(t("error"));
  return out;
}

export async function fetchWeather(settings: WeatherSettings): Promise<WeatherData> {
  const mode: AuthMode = settings.authMode === "apiKey" ? "apiKey" : "jwt";
  if (mode === "apiKey" && !settings.apiKey) {
    throw new WeatherConfigError(t("api_key_missing"), t("api_key_missing_hint"));
  }
  return fetchWithMode(settings, mode);
}

// ============================================================
// 穿衣建议
// ============================================================

export function indicesList(data: WeatherData): IndexItem[] {
  const indices = data.indices;
  if (!indices) return [];
  return indices.daily ?? indices.annotation ?? [];
}

export function clothingAdvice(data: WeatherData): ClothingAdvice {
  const now = data.now?.now ?? {};
  const daily0 = data.daily?.daily?.[0] ?? {};
  const air = data.air?.now ?? {};
  const feelsLike = Number(now.feelsLike);
  const temp = Number.isFinite(feelsLike)
    ? feelsLike
    : Number.isFinite(Number(now.temp))
      ? Number(now.temp)
      : 20;

  const rule = CLOTHING_RULES.find((item) => temp >= item.min) ?? CLOTHING_RULES[CLOTHING_RULES.length - 1];
  const lines = [t(rule.key)];

  if (/(雨|雪|雷|冰雹)/.test(now.text ?? "") || Number(now.precip ?? 0) > 0) lines.push(t("tip_rain"));
  if (Number(now.windScale ?? 0) >= 5) lines.push(t("tip_wind"));
  if (Number(daily0.uvIndex ?? 0) >= 6) lines.push(t("tip_uv"));
  if (Number(air.aqi ?? 0) > 100) lines.push(t("tip_mask"));

  const index = indicesList(data).find(
    (item) => String(item.type) === "3" || /穿衣|clothing/i.test(item.name ?? ""),
  );
  return { lines, index, temp };
}
