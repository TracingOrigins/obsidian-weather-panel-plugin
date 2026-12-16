import { ItemView, WorkspaceLeaf } from "obsidian";
import { VIEW_TYPE_WEATHER } from "../settings/settings";
import { buildPanel } from "../utils/render";
import { t } from "../utils/i18n";
import type WeatherPanelPlugin from "../main";

// WeatherView：右侧栏天气面板，数据与状态由插件持有，视图只负责呈现
export class WeatherView extends ItemView {
  private plugin: WeatherPanelPlugin;

  constructor(leaf: WorkspaceLeaf, plugin: WeatherPanelPlugin) {
    super(leaf);
    this.plugin = plugin;
    this.plugin.registerWeatherView(this);
  }

  getViewType(): string {
    return VIEW_TYPE_WEATHER;
  }

  getDisplayText(): string {
    return t("panel_name");
  }

  getIcon(): string {
    return "cloud-sun";
  }

  onOpen(): Promise<void> {
    this.contentEl.empty();
    this.contentEl.addClass("weather-panel-host");
    this.refresh();
    if (!this.plugin.dataCache && !this.plugin.loading) {
      void this.plugin.refreshWeather(false);
    }
    return Promise.resolve();
  }

  onClose(): Promise<void> {
    this.plugin.unregisterWeatherView(this);
    this.contentEl.empty();
    return Promise.resolve();
  }

  // 设置变更或数据刷新时重建面板内容
  refresh(): void {
    const plugin = this.plugin;
    const status = plugin.loading
      ? plugin.dataCache ? "refreshing" : "loading"
      : plugin.lastError ? "error"
      : plugin.dataCache ? "ready" : "idle";

    this.contentEl.empty();
    this.contentEl.appendChild(buildPanel(
      plugin.dataCache,
      status,
      plugin.settings,
      plugin.lastError || plugin.configHint,
      () => void plugin.refreshWeather(true),
      () => plugin.openSettings(),
    ));
  }
}
