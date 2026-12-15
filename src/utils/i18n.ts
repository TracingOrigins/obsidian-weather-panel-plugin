// 轻量 i18n：根据 Obsidian 界面语言返回对应文案
import { getLanguage } from "obsidian";
import zh from "../locales/zh.json";
import en from "../locales/en.json";

const locales: Record<string, Record<string, string>> = { zh, en };

// 取当前语言：仅识别 zh，其余回退 en；getLanguage 异常时同样回退
export function currentLang(): "zh" | "en" {
  try {
    if (getLanguage()?.startsWith("zh")) return "zh";
  } catch {
    // 取语言失败，回退 en
  }
  return "en";
}

// 翻译：命中当前语言则用当前语言，否则回退 en，最后兜底返回 key（便于排查缺失文案）
export function t(key: string): string {
  const lang = currentLang();
  return locales[lang]?.[key] || locales.en[key] || key;
}
