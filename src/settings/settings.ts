import {
  App,
  Plugin,
  PluginSettingTab,
  SettingDefinition,
  SettingDefinitionItem,
  SettingGroup,
} from "obsidian";
import { t } from "../utils/i18n";

// 认证方式与温度单位
export type AuthMode = "jwt" | "apiKey";
export type TemperatureUnit = "c" | "f";

export interface WeatherSettings {
  city: string;
  authMode: AuthMode;
  apiKey: string;
  apiHost: string;
  kid: string;
  projectId: string;
  jwtHost: string;
  privateKeyPem: string;
  refreshMinutes: number;
  unit: TemperatureUnit;
  showAir: boolean;
  showIndices: boolean;
  showAlerts: boolean;
  showHeader: boolean;
}

export const DEFAULT_SETTINGS: WeatherSettings = {
  city: "北京",
  authMode: "jwt",
  apiKey: "",
  apiHost: "devapi.qweather.com",
  kid: "",
  projectId: "",
  jwtHost: "",
  privateKeyPem: "",
  refreshMinutes: 30,
  unit: "c",
  showAir: true,
  showIndices: true,
  showAlerts: true,
  showHeader: true,
};

// 本插件视图的唯一类型标识，注册视图与侧栏目标共用
export const VIEW_TYPE_WEATHER = "weather-panel";

// 设置面板所需的插件能力接口（结构化子集），避免与 main.ts 循环依赖
interface WeatherPluginLike extends Plugin {
  settings: WeatherSettings;
  saveSettings: () => Promise<void>;
  onSettingsChanged: (key: keyof WeatherSettings) => void;
}

export class WeatherSettingTab extends PluginSettingTab {
  plugin: WeatherPluginLike;
  icon = "cloud-sun";

  constructor(app: App, plugin: WeatherPluginLike) {
    super(app, plugin);
    this.plugin = plugin;
  }

  // 声明式 API 没有密码控件，用 render 定义绘制遮挡输入的凭据行
  private secret(
    key: keyof WeatherSettings,
    name: string,
    desc?: string,
  ): SettingDefinition {
    return {
      name,
      desc: desc ?? t("set_secret_desc"),
      render: (setting: import("obsidian").Setting, _group: SettingGroup) => {
        const stored = this.getControlValue(key);
        setting.addText((text) => {
          text.inputEl.type = "password";
          text.inputEl.autocomplete = "off";
          text.setPlaceholder("••••••••")
            .setValue(typeof stored === "string" ? stored : "")
            .onChange((value) => {
              void this.setControlValue(key, value);
            });
        });
      },
    };
  }

  // 用 Obsidian 原生设置定义描述界面，文案统一走 i18n
  getSettingDefinitions(): SettingDefinitionItem[] {
    return [
      {
        name: t("set_privacy"),
        desc: t("set_privacy_desc"),
      },
      {
        type: "group",
        heading: t("set_general"),
        items: [
          {
            name: t("set_city"),
            desc: t("set_city_desc"),
            control: {
              type: "text" as const,
              key: "city",
              placeholder: "北京 / 101010100",
              defaultValue: DEFAULT_SETTINGS.city,
            },
          },
          {
            name: t("set_auth_mode"),
            desc: t("set_auth_mode_desc"),
            control: {
              type: "dropdown" as const,
              key: "authMode",
              defaultValue: DEFAULT_SETTINGS.authMode,
              options: {
                jwt: t("auth_jwt"),
                apiKey: t("auth_api_key"),
              },
            },
          },
          {
            name: t("set_refresh_minutes"),
            control: {
              type: "slider" as const,
              key: "refreshMinutes",
              min: 5,
              max: 180,
              step: 5,
              defaultValue: DEFAULT_SETTINGS.refreshMinutes,
            },
          },
          {
            name: t("set_unit"),
            control: {
              type: "dropdown" as const,
              key: "unit",
              defaultValue: DEFAULT_SETTINGS.unit,
              options: {
                c: t("set_celsius"),
                f: t("set_fahrenheit"),
              },
            },
          },
          {
            name: t("set_show_air"),
            control: {
              type: "toggle" as const,
              key: "showAir",
              defaultValue: DEFAULT_SETTINGS.showAir,
            },
          },
          {
            name: t("set_show_indices"),
            control: {
              type: "toggle" as const,
              key: "showIndices",
              defaultValue: DEFAULT_SETTINGS.showIndices,
            },
          },
          {
            name: t("set_show_alerts"),
            control: {
              type: "toggle" as const,
              key: "showAlerts",
              defaultValue: DEFAULT_SETTINGS.showAlerts,
            },
          },
          {
            name: t("set_show_header"),
            control: {
              type: "toggle" as const,
              key: "showHeader",
              defaultValue: DEFAULT_SETTINGS.showHeader,
            },
          },
        ],
      },
      {
        type: "group",
        heading: t("set_api_key_group"),
        items: [
          this.secret("apiKey", t("set_api_key")),
          {
            name: t("set_api_host"),
            control: {
              type: "text" as const,
              key: "apiHost",
              placeholder: DEFAULT_SETTINGS.apiHost,
              defaultValue: DEFAULT_SETTINGS.apiHost,
            },
          },
        ],
      },
      {
        type: "group",
        heading: t("set_jwt_group"),
        items: [
          this.secret("kid", t("set_kid")),
          this.secret("projectId", t("set_project_id")),
          this.secret("jwtHost", t("set_jwt_host")),
          this.secret("privateKeyPem", t("set_private_key"), t("set_private_key_desc")),
        ],
      },
    ];
  }

  getControlValue(key: keyof WeatherSettings): unknown {
    return this.plugin.settings[key];
  }

  // 写入单个设置项并落盘；随后清空缓存并通知插件刷新视图
  async setControlValue(
    key: keyof WeatherSettings,
    value: unknown,
  ): Promise<void> {
    (this.plugin.settings as unknown as Record<string, unknown>)[key] = value;
    await this.plugin.saveSettings();
    this.plugin.onSettingsChanged(key);
  }
}
