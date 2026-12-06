/* global GHT_LOCALE, GHT_DEFAULT_LOCALE, GHT_STORAGE_KEY, GHT_LOCALE_OPTIONS, GHT_ANNOT_COLOR, GHT_ANNOT_COLOR_KEY, GHT_ANNOT_COLOR_LIGHT_KEY, GHT_ANNOT_COLOR_DARK_KEY, GHT_ANNOT_COLOR_DEFAULT, GHT_ANNOT_COLOR_DEFAULT_LIGHT, GHT_ANNOT_COLOR_DEFAULT_DARK, GHT_ANNOT_COLOR_OPTIONS, GHT_ANNOT_COLOR_LIGHT, GHT_ANNOT_COLOR_DARK, GHT_ANNOT_OPACITY, GHT_ANNOT_OPACITY_KEY, GHT_ANNOT_OPACITY_LIGHT_KEY, GHT_ANNOT_OPACITY_DARK_KEY, GHT_ANNOT_OPACITY_DEFAULT, GHT_ANNOT_OPACITY_LIGHT, GHT_ANNOT_OPACITY_DARK, GHT_ANNOT_OPACITY_MIN, GHT_ANNOT_OPACITY_MAX, ghtFormatTitleSuffix, ghtIsLocaleEnabled, ghtAnnotColorDefaultForMode, ghtAnnotColorValueForMode, ghtNormalizeAnnotColor, ghtClampAnnotOpacity, ghtGetGithubColorMode, ghtResolveAnnotColor, ghtResolveAnnotOpacity, ghtMigrateAnnotColors, ghtMigrateAnnotOpacities, ghtHexToRgba, ghtApplyAnnotStyle */

/** chrome.storage に保存する言語設定のキー */
var GHT_STORAGE_KEY = "ghtLocale";

/** 旧・単一注釈色キー（移行用に読み取る） */
var GHT_ANNOT_COLOR_KEY = "ghtAnnotColor";

/** chrome.storage に保存するライト／ダーク注釈色のキー */
var GHT_ANNOT_COLOR_LIGHT_KEY = "ghtAnnotColorLight";
var GHT_ANNOT_COLOR_DARK_KEY = "ghtAnnotColorDark";

/** 旧・単一注釈濃さキー（移行用に読み取る） */
var GHT_ANNOT_OPACITY_KEY = "ghtAnnotOpacity";

/** chrome.storage に保存するライト／ダーク注釈濃さのキー */
var GHT_ANNOT_OPACITY_LIGHT_KEY = "ghtAnnotOpacityLight";
var GHT_ANNOT_OPACITY_DARK_KEY = "ghtAnnotOpacityDark";

/** 未設定時の言語（日本語） */
var GHT_DEFAULT_LOCALE = "ja";

/** 注釈色のデフォルト（ライト／ダーク）※グレー */
var GHT_ANNOT_COLOR_DEFAULT_LIGHT = "#8b949e";
var GHT_ANNOT_COLOR_DEFAULT_DARK = "#b1bac4";

/** 後方互換: 旧デフォルトはライトと同じ */
var GHT_ANNOT_COLOR_DEFAULT = GHT_ANNOT_COLOR_DEFAULT_LIGHT;

/** 注釈の濃さのデフォルト（従来の見た目） */
var GHT_ANNOT_OPACITY_DEFAULT = 0.65;

/** 注釈の濃さの下限・上限 */
var GHT_ANNOT_OPACITY_MIN = 0.2;
var GHT_ANNOT_OPACITY_MAX = 1;

/**
 * ポップアップで選べる言語。
 * value は src/locales/<value>/ のディレクトリ名、または off。
 * ここに無いコードはパックを読まない。
 */
var GHT_LOCALE_OPTIONS = [
  { value: "ja", label: "日本語" },
  { value: "zh-CN", label: "简体中文" },
  { value: "es", label: "Español" },
  { value: "de", label: "Deutsch" },
  { value: "pt-BR", label: "Português (Brasil)" },
  { value: "fr", label: "Français" },
  { value: "ko", label: "한국어" },
  { value: "off", label: "なし" },
];

/** ポップアップの注釈色パレット（グレーがデフォルト）。id は options.json の color* キーと対応 */
var GHT_ANNOT_COLOR_OPTIONS = [
  { id: "black", label: "黒", light: "#000000", dark: "#ffffff" },
  { id: "blue", label: "ブルー", light: "#0969da", dark: "#2f81f7" },
  { id: "green", label: "グリーン", light: "#1a7f37", dark: "#3fb950" },
  { id: "amber", label: "アンバー", light: "#9a6700", dark: "#d29922" },
  // グレーは中間色。黒(#000)/白(#fff)とスウォッチ・実表示で差が付くようにする
  { id: "gray", label: "グレー", light: "#8b949e", dark: "#b1bac4" },
  { id: "red", label: "レッド", light: "#cf222e", dark: "#f85149" },
  { id: "purple", label: "パープル", light: "#8250df", dark: "#a371f7" },
  { id: "pink", label: "ピンク", light: "#bf3989", dark: "#db61a2" },
];

/** 実行中の言語コード（storage から上書きされる） */
var GHT_LOCALE = GHT_DEFAULT_LOCALE;

/** 実行中のライト／ダーク注釈色（storage から上書きされる） */
var GHT_ANNOT_COLOR_LIGHT = GHT_ANNOT_COLOR_DEFAULT_LIGHT;
var GHT_ANNOT_COLOR_DARK = GHT_ANNOT_COLOR_DEFAULT_DARK;

/** 実行中の実効注釈色（現在のモードに応じた値） */
var GHT_ANNOT_COLOR = GHT_ANNOT_COLOR_DEFAULT_LIGHT;

/** 実行中のライト／ダーク注釈の濃さ（storage から上書きされる） */
var GHT_ANNOT_OPACITY_LIGHT = GHT_ANNOT_OPACITY_DEFAULT;
var GHT_ANNOT_OPACITY_DARK = GHT_ANNOT_OPACITY_DEFAULT;

/** 実行中の実効注釈の濃さ（現在のモードに応じた値） */
var GHT_ANNOT_OPACITY = GHT_ANNOT_OPACITY_DEFAULT;

/**
 * @param {string} mode "light" | "dark"
 * @returns {string}
 */
function ghtAnnotColorDefaultForMode(mode) {
  return mode === "dark" ? GHT_ANNOT_COLOR_DEFAULT_DARK : GHT_ANNOT_COLOR_DEFAULT_LIGHT;
}

/**
 * @param {string} mode "light" | "dark"
 * @param {{ light: string, dark: string }} option
 * @returns {string}
 */
function ghtAnnotColorValueForMode(mode, option) {
  return mode === "dark" ? option.dark : option.light;
}

/**
 * @param {string|null|undefined} color
 * @param {string} [mode] "light" | "dark"（省略時は light）
 * @returns {string}
 */
function ghtNormalizeAnnotColor(color, mode) {
  var resolvedMode = mode === "dark" ? "dark" : "light";
  var fallback = ghtAnnotColorDefaultForMode(resolvedMode);
  var value = color == null ? fallback : color;
  // 旧「継承」設定はグレーに寄せる
  if (!value || value === "default") return fallback;
  // 旧グレー（#656d76 / 旧ダーク #8b949e）も現行グレーへ
  if (resolvedMode === "light" && value === "#656d76") return GHT_ANNOT_COLOR_DEFAULT_LIGHT;
  if (resolvedMode === "dark" && value === "#8b949e") return GHT_ANNOT_COLOR_DEFAULT_DARK;
  var allowed = GHT_ANNOT_COLOR_OPTIONS.some(function (option) {
    return ghtAnnotColorValueForMode(resolvedMode, option) === value;
  });
  return allowed ? value : fallback;
}

/**
 * 旧単一色からライト／ダークへ移行する。
 * @param {object} result chrome.storage.sync.get の結果
 * @returns {{ light: string, dark: string }}
 */
function ghtMigrateAnnotColors(result) {
  var stored = result || {};
  var hasLight = Object.prototype.hasOwnProperty.call(stored, GHT_ANNOT_COLOR_LIGHT_KEY);
  var hasDark = Object.prototype.hasOwnProperty.call(stored, GHT_ANNOT_COLOR_DARK_KEY);
  var legacy = stored[GHT_ANNOT_COLOR_KEY];

  var light;
  if (hasLight) {
    light = ghtNormalizeAnnotColor(stored[GHT_ANNOT_COLOR_LIGHT_KEY], "light");
  } else if (legacy != null) {
    light = ghtNormalizeAnnotColor(legacy, "light");
  } else {
    light = GHT_ANNOT_COLOR_DEFAULT_LIGHT;
  }

  var dark;
  if (hasDark) {
    dark = ghtNormalizeAnnotColor(stored[GHT_ANNOT_COLOR_DARK_KEY], "dark");
  } else if (legacy != null && legacy !== "default") {
    var pair = null;
    var legacyLight = legacy === "#656d76" ? GHT_ANNOT_COLOR_DEFAULT_LIGHT : legacy;
    for (var i = 0; i < GHT_ANNOT_COLOR_OPTIONS.length; i++) {
      if (GHT_ANNOT_COLOR_OPTIONS[i].light === legacyLight) {
        pair = GHT_ANNOT_COLOR_OPTIONS[i];
        break;
      }
    }
    dark = pair ? pair.dark : GHT_ANNOT_COLOR_DEFAULT_DARK;
  } else {
    dark = GHT_ANNOT_COLOR_DEFAULT_DARK;
  }

  return { light: light, dark: dark };
}

/**
 * 旧単一濃さからライト／ダークへ移行する。
 * @param {object} result chrome.storage.sync.get の結果
 * @returns {{ light: number, dark: number }}
 */
function ghtMigrateAnnotOpacities(result) {
  var stored = result || {};
  var hasLight = Object.prototype.hasOwnProperty.call(stored, GHT_ANNOT_OPACITY_LIGHT_KEY);
  var hasDark = Object.prototype.hasOwnProperty.call(stored, GHT_ANNOT_OPACITY_DARK_KEY);
  var legacy = stored[GHT_ANNOT_OPACITY_KEY];
  var legacyValue = legacy == null ? GHT_ANNOT_OPACITY_DEFAULT : ghtClampAnnotOpacity(legacy);

  return {
    light: hasLight
      ? ghtClampAnnotOpacity(stored[GHT_ANNOT_OPACITY_LIGHT_KEY])
      : legacyValue,
    dark: hasDark
      ? ghtClampAnnotOpacity(stored[GHT_ANNOT_OPACITY_DARK_KEY])
      : legacyValue,
  };
}

function ghtClampAnnotOpacity(opacity) {
  var value = Number(opacity);
  if (!Number.isFinite(value)) return GHT_ANNOT_OPACITY_DEFAULT;
  if (value < GHT_ANNOT_OPACITY_MIN) return GHT_ANNOT_OPACITY_MIN;
  if (value > GHT_ANNOT_OPACITY_MAX) return GHT_ANNOT_OPACITY_MAX;
  return Math.round(value * 100) / 100;
}

/**
 * GitHub の html[data-color-mode] から実効モードを返す。
 * @returns {"light"|"dark"}
 */
function ghtGetGithubColorMode() {
  var root = document.documentElement;
  if (!root) return "light";
  var mode = root.getAttribute("data-color-mode");
  if (mode === "dark") return "dark";
  if (mode === "light") return "light";
  // auto または未設定: OS の prefers-color-scheme に従う
  if (typeof window !== "undefined" && window.matchMedia) {
    try {
      if (window.matchMedia("(prefers-color-scheme: dark)").matches) return "dark";
    } catch (_err) {
      /* ignore */
    }
  }
  return "light";
}

/**
 * @param {string} light
 * @param {string} dark
 * @returns {string}
 */
function ghtResolveAnnotColor(light, dark) {
  return ghtGetGithubColorMode() === "dark" ? dark : light;
}

/**
 * @param {number} light
 * @param {number} dark
 * @returns {number}
 */
function ghtResolveAnnotOpacity(light, dark) {
  return ghtGetGithubColorMode() === "dark" ? dark : light;
}

/**
 * HEX 色と不透明度を rgba() に変換する（color は効くが opacity プロパティが上書きされる場合があるため）。
 * @param {string} hex
 * @param {number} alpha
 * @returns {string}
 */
function ghtHexToRgba(hex, alpha) {
  var raw = String(hex == null ? "" : hex).replace("#", "").trim();
  if (raw.length === 3) {
    raw = raw.charAt(0) + raw.charAt(0) + raw.charAt(1) + raw.charAt(1) + raw.charAt(2) + raw.charAt(2);
  }
  var n = parseInt(raw, 16);
  var a = ghtClampAnnotOpacity(alpha);
  if (!Number.isFinite(n) || raw.length !== 6) {
    return "rgba(139, 148, 158, " + a + ")";
  }
  var r = (n >> 16) & 255;
  var g = (n >> 8) & 255;
  var b = n & 255;
  return "rgba(" + r + ", " + g + ", " + b + ", " + a + ")";
}

/**
 * @param {string|null|undefined} lightColor
 * @param {string|null|undefined} darkColor
 * @param {number|null|undefined} lightOpacity
 * @param {number|null|undefined} darkOpacity
 */
function ghtApplyAnnotStyle(lightColor, darkColor, lightOpacity, darkOpacity) {
  GHT_ANNOT_COLOR_LIGHT = ghtNormalizeAnnotColor(
    lightColor == null ? GHT_ANNOT_COLOR_LIGHT : lightColor,
    "light"
  );
  GHT_ANNOT_COLOR_DARK = ghtNormalizeAnnotColor(
    darkColor == null ? GHT_ANNOT_COLOR_DARK : darkColor,
    "dark"
  );
  GHT_ANNOT_OPACITY_LIGHT = ghtClampAnnotOpacity(
    lightOpacity == null ? GHT_ANNOT_OPACITY_LIGHT : lightOpacity
  );
  GHT_ANNOT_OPACITY_DARK = ghtClampAnnotOpacity(
    darkOpacity == null ? GHT_ANNOT_OPACITY_DARK : darkOpacity
  );
  GHT_ANNOT_COLOR = ghtResolveAnnotColor(GHT_ANNOT_COLOR_LIGHT, GHT_ANNOT_COLOR_DARK);
  GHT_ANNOT_OPACITY = ghtResolveAnnotOpacity(GHT_ANNOT_OPACITY_LIGHT, GHT_ANNOT_OPACITY_DARK);

  var root = document.documentElement;
  if (!root || !root.style) return;

  // 濃さは color の alpha に焼き込む（単独の opacity はページ側スタイルで潰されることがある）
  root.style.setProperty("--ght-annot-opacity", String(GHT_ANNOT_OPACITY));
  root.style.setProperty(
    "--ght-annot-color",
    ghtHexToRgba(GHT_ANNOT_COLOR, GHT_ANNOT_OPACITY)
  );
}

function ghtIsLocaleEnabled(locale) {
  var code = locale == null ? GHT_LOCALE : locale;
  return Boolean(code) && code !== "off";
}

function ghtFormatTitleSuffix(original, translation) {
  if (GHT_LOCALE === "ja" || GHT_LOCALE === "zh-CN") {
    return `${original}（${translation}）`;
  }
  return `${original} (${translation})`;
}

/** ソースリポジトリ（未訳の報告・訳の修正提案の送り先） */
var GHT_REPO_URL = "https://github.com/tau-leap/github-translate";

/** popup → content script の問い合わせ種別 */
var GHT_MSG_REPORT_CONTEXT = "ght:report-context";
