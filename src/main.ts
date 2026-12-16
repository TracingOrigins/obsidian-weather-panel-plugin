import { Notice, Plugin, type WorkspaceLeaf } from "obsidian";
import {
  DEFAULT_SETTINGS,
  VIEW_TYPE_WEATHER,
  WeatherSettingTab,
  type WeatherSettings,
} from "./settings/settings";
import { WeatherView } from "./ui/view";
import { t } from "./utils/i18n";
import { statusText } from "./utils/render";
import {
  clearWeatherCaches,
  fetchWeather,
  WeatherConfigError,
  type WeatherData,
} from "./utils/weather";

// ============================================================
// Plugin
// ============================================================

export default class WeatherPanelPlugin extends Plugin {
  settings: WeatherSettings = DEFAULT_SETTINGS;
  dataCache: WeatherData | null = null;
  lastError = "";
  configHint = "";
  loading = false;

  private lastFetchAt = 0;
  private weatherViews = new Set<WeatherView>();
  private statusBarEl: HTMLElement | null = null;
  private refreshTimer: number | null = null;
  private openedOnce = false;

  async onload(): Promise<void> {
    await this.loadSettings();

    this.registerView(VIEW_TYPE_WEATHER, (leaf) => new WeatherView(leaf, this));
    this.addSettingTab(new WeatherSettingTab(this.app, this));

    this.addCommand({
      id: "refresh",
      name: t("command_refresh"),
      callback: () => { void this.refreshWeather(true); },
    });
    this.addCommand({
      id: "open-panel",
      name: t("command_open"),
      callback: () => { void this.activateView(); },
    });

    this.addRibbonIcon("cloud-sun", t("command_open"), () => {
      void this.activateView();
    });

    this.statusBarEl = this.addStatusBarItem();
    this.statusBarEl.setAttribute("title", t("status_bar"));
    this.statusBarEl.addEventListener("click", () => { void this.activateView(); });
    this.updateStatusBar();

    this.registerInterval(window.setInterval(() => this.tick(), 60_000));
    this.app.workspace.onLayoutReady(() => {
      // 只在首次安装时自动打开；后续重载/部署不重复建标签
      if (!this.openedOnce) void this.activateView();
      void this.refreshWeather(false);
    });
  }

  onunload(): void {
    if (this.refreshTimer !== null) {
      window.clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
    this.weatherViews.clear();
    try { this.statusBarEl?.remove(); } catch { /* 忽略已移除的元素 */ }
    this.statusBarEl = null;
  }

  // WeatherView 在构造/析构时登记/注销自己
  registerWeatherView(view: WeatherView): void {
    this.weatherViews.add(view);
  }

  unregisterWeatherView(view: WeatherView): void {
    this.weatherViews.delete(view);
  }

  // 合并磁盘数据与默认值；缓存数据单独取出
  async loadSettings(): Promise<void> {
    const loaded = (await this.loadData()) as
      | (Partial<WeatherSettings> & { cache?: WeatherData; openedOnce?: boolean })
      | null;
    this.settings = { ...DEFAULT_SETTINGS, ...(loaded ?? {}) };
    this.openedOnce = loaded?.openedOnce === true;
    this.dataCache = loaded?.cache?.now ? loaded.cache : null;
    this.lastError = "";
    this.configHint = "";
    this.loading = false;
    this.lastFetchAt = 0;
  }

  async saveSettings(): Promise<void> {
    const data: Record<string, unknown> = { ...this.settings };
    if (this.dataCache) data.cache = this.dataCache;
    data.openedOnce = this.openedOnce;
    await this.saveData(data);
  }

  // 设置变更后清空缓存、重绘视图，并防抖触发一次刷新
  onSettingsChanged(_key: keyof WeatherSettings): void {
    clearWeatherCaches();
    this.refreshViews();
    if (this.refreshTimer !== null) window.clearTimeout(this.refreshTimer);
    this.refreshTimer = window.setTimeout(() => {
      this.refreshTimer = null;
      void this.refreshWeather(true);
    }, 600);
  }

  // 在右侧栏打开面板；已打开时直接显示
  async activateView(): Promise<void> {
    const workspace = this.app.workspace;
    let leaf: WorkspaceLeaf | null = workspace.getLeavesOfType(VIEW_TYPE_WEATHER)[0];
    if (!leaf) {
      leaf = workspace.getRightLeaf(false);
      if (leaf) await leaf.setViewState({ type: VIEW_TYPE_WEATHER, active: true });
    }
    if (leaf) {
      void workspace.revealLeaf(leaf);
      if (!this.openedOnce) {
        this.openedOnce = true;
        void this.saveSettings();
      }
    }
  }

  // 从面板顶部栏打开本插件设置页（app.setting 为 Obsidian 内部 API，类型定义未公开）
  openSettings(): void {
    const app = this.app as unknown as {
      setting?: { open: () => void; openTabById?: (id: string) => void };
    };
    const setting = app.setting;
    if (!setting) return;
    setting.open();
    setting.openTabById?.(this.manifest.id);
  }

  refreshViews(): void {
    for (const view of this.weatherViews) view.refresh();
    this.updateStatusBar();
  }

  private updateStatusBar(): void {
    if (this.statusBarEl) {
      this.statusBarEl.textContent = statusText(this.dataCache, this.settings);
    }
  }

  // 面板打开时按设置间隔刷新
  private tick(): void {
    if (!this.weatherViews.size) return;
    const minutes = Math.max(5, Number(this.settings.refreshMinutes) || 30);
    if (Date.now() - this.lastFetchAt >= minutes * 60_000) {
      void this.refreshWeather(false);
    }
  }

  async refreshWeather(force: boolean): Promise<void> {
    if (this.loading) return;
    this.loading = true;
    this.refreshViews();
    try {
      const data = await fetchWeather(this.settings);
      this.dataCache = data;
      this.lastError = "";
      this.configHint = "";
      this.lastFetchAt = Date.now();
      try { await this.saveSettings(); } catch { /* 缓存写入失败不影响显示 */ }
      if (force) new Notice(t("refreshed"));
    } catch (error) {
      if (error instanceof WeatherConfigError) {
        this.dataCache = null;
        this.lastError = "";
        this.configHint = error.hint || t("not_configured_hint");
      } else {
        this.lastError = error instanceof Error ? error.message : String(error);
        if (force) new Notice(this.lastError);
      }
    } finally {
      this.loading = false;
      this.refreshViews();
    }
  }
}
