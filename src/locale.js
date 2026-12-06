/* global GHT_DICTIONARY, GHT_DESCRIPTIONS, GHT_LOCALE, GHT_DEFAULT_LOCALE, GHT_LOCALE_OPTIONS, ghtIsLocaleEnabled, ghtEnsureLocale, ghtBuildMap, ghtLocaleReady */

var GHT_DICTIONARY = {};
var GHT_DESCRIPTIONS = {};

/** 選択中のパックを辞書へ反映し終えたら true。読み込み中は注釈を走らせない。 */
var ghtLocaleReady = false;

var ghtLoadSeq = 0;

/** 英語キーは全言語で共通。言語を切り替えてもこの配列だけ残し、訳の配列は捨てる。 */
var ghtKeyCache = {
  dictionary: { value: null, pending: null },
  descriptions: { value: null, pending: null },
};

function ghtLocalePackId(locale) {
  var code = locale == null ? "" : String(locale);
  if (!code || code === "off" || code.indexOf("/") !== -1 || code.indexOf("..") !== -1) {
    return null;
  }
  for (var i = 0; i < GHT_LOCALE_OPTIONS.length; i++) {
    if (GHT_LOCALE_OPTIONS[i].value === code) return code;
  }
  return null;
}

function ghtFetchJson(url) {
  return fetch(url).then(function (res) {
    if (!res.ok) throw new Error("ght locale " + res.status);
    return res.json();
  });
}

function ghtCachedKeys(slot, fileName) {
  if (slot.value) return Promise.resolve(slot.value);
  if (!slot.pending) {
    var url = chrome.runtime.getURL("src/locales/" + fileName);
    slot.pending = ghtFetchJson(url).then(
      function (data) {
        slot.value = data;
        slot.pending = null;
        return data;
      },
      function (err) {
        slot.pending = null;
        throw err;
      }
    );
  }
  return slot.pending;
}

/**
 * 共有キー配列と、今の言語の訳配列だけから引き当て表を作る。
 * 空文字は未訳として載せず、前の言語の表は参照を切って捨てる。
 * @param {string[]} keys
 * @param {string[]} values
 * @returns {Record<string, string>}
 */
function ghtBuildMap(keys, values) {
  var map = {};
  if (!Array.isArray(keys) || !Array.isArray(values)) return map;
  var n = keys.length < values.length ? keys.length : values.length;
  for (var i = 0; i < n; i++) {
    var value = values[i];
    if (typeof value === "string" && value) map[keys[i]] = value;
  }
  return map;
}

/**
 * 選択中の言語パックだけを読み、GHT_DICTIONARY / GHT_DESCRIPTIONS を入れ替える。
 * 他の言語の訳は保持しない。
 * @param {string} locale
 * @returns {Promise<string>}
 */
function ghtEnsureLocale(locale) {
  var seq = ++ghtLoadSeq;
  var code = locale || GHT_DEFAULT_LOCALE;
  GHT_LOCALE = code;
  GHT_DICTIONARY = {};
  GHT_DESCRIPTIONS = {};
  ghtLocaleReady = false;

  var pack = ghtLocalePackId(code);
  if (!ghtIsLocaleEnabled(code) || !pack) {
    return Promise.resolve(code);
  }

  var dictUrl = chrome.runtime.getURL("src/locales/" + pack + "/dictionary.json");
  var descUrl = chrome.runtime.getURL("src/locales/" + pack + "/descriptions.json");

  return Promise.all([
    ghtCachedKeys(ghtKeyCache.dictionary, "dictionary-keys.json"),
    ghtCachedKeys(ghtKeyCache.descriptions, "description-keys.json"),
    ghtFetchJson(dictUrl),
    ghtFetchJson(descUrl),
  ]).then(
    function (parts) {
      if (seq !== ghtLoadSeq) return code;
      GHT_DICTIONARY = ghtBuildMap(parts[0], parts[2]);
      GHT_DESCRIPTIONS = ghtBuildMap(parts[1], parts[3]);
      ghtLocaleReady = true;
      return code;
    },
    function () {
      if (seq !== ghtLoadSeq) return code;
      GHT_DICTIONARY = {};
      GHT_DESCRIPTIONS = {};
      ghtLocaleReady = false;
      return code;
    }
  );
}
