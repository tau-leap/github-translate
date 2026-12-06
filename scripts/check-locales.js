#!/usr/bin/env node
/**
 * ロケールパックの形を確認する。
 *
 *   node scripts/check-locales.js
 *   node scripts/check-locales.js --lookup "Pull requests"
 *
 * 英語キーは src/locales/*-keys.json に 1 回だけある。
 * 各言語の配列はその順番と同じ長さでなければならない。
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const localesDir = path.join(root, "src", "locales");

const LANGS = ["ja", "zh-CN", "es", "de", "pt-BR", "fr", "ko"];

const DICT_ANCHORS = {
  Issues: "課題",
  "Pull requests": "プルリクエスト",
  Blame: "責任者",
  Write: "書き込み",
  Actions: "アクション",
  Dependabot: "依存関係の自動更新",
  Settings: "設定",
  Star: "Star",
};

const DESC_ANCHORS = {
  Issues: "バグ報告やタスクなど、作業項目を管理する機能",
  "Pull requests": "コード変更のレビューと取り込みを行う機能",
  Settings: "アカウント・Organization・リポジトリの各種設定",
};

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function fail(message) {
  console.error(message);
  process.exitCode = 1;
}

function lookup(query) {
  const dictKeys = readJson(path.join(localesDir, "dictionary-keys.json"));
  const descKeys = readJson(path.join(localesDir, "description-keys.json"));
  const dictIndex = dictKeys.indexOf(query);
  const descIndex = descKeys.indexOf(query);
  if (dictIndex === -1 && descIndex === -1) {
    fail("キーが見つかりません: " + query);
    return;
  }
  if (dictIndex !== -1) {
    console.log("dictionary[" + dictIndex + "]");
    for (const lang of LANGS) {
      const values = readJson(path.join(localesDir, lang, "dictionary.json"));
      console.log("  " + lang + "\t" + values[dictIndex]);
    }
  }
  if (descIndex !== -1) {
    console.log("descriptions[" + descIndex + "]");
    for (const lang of LANGS) {
      const values = readJson(path.join(localesDir, lang, "descriptions.json"));
      console.log("  " + lang + "\t" + values[descIndex]);
    }
  }
}

function tagCount(text, tag) {
  const re = new RegExp("<" + tag + "\\b", "gi");
  const matches = String(text).match(re);
  return matches ? matches.length : 0;
}

function checkPack(kind, keys, anchors) {
  if (!Array.isArray(keys) || keys.length === 0) {
    fail(kind + ": キー配列が空です");
    return;
  }
  const seen = new Set();
  for (const key of keys) {
    if (typeof key !== "string" || !key) {
      fail(kind + ": 空のキーがあります");
      return;
    }
    if (seen.has(key)) {
      fail(kind + ": キーが重複しています: " + key);
      return;
    }
    seen.add(key);
  }

  const byLang = {};
  for (const lang of LANGS) {
    const file = path.join(localesDir, lang, kind + ".json");
    if (!fs.existsSync(file)) {
      fail("ファイルがありません: " + file);
      return;
    }
    const values = readJson(file);
    byLang[lang] = values;
    if (!Array.isArray(values) || values.length !== keys.length) {
      fail(
        lang +
          "/" +
          kind +
          ": 長さがキーと違います (" +
          (Array.isArray(values) ? values.length : "not-array") +
          " != " +
          keys.length +
          ")"
      );
      return;
    }
    for (let i = 0; i < values.length; i++) {
      if (typeof values[i] !== "string" || !values[i]) {
        fail(lang + "/" + kind + ": 空の訳です index=" + i + " key=" + keys[i]);
        return;
      }
    }
  }

  for (const [key, expected] of Object.entries(anchors)) {
    const index = keys.indexOf(key);
    if (index === -1) {
      fail(kind + ": 定点キーがありません: " + key);
      continue;
    }
    if (byLang.ja[index] !== expected) {
      fail(kind + ": 日本語が変わっています " + key + " => " + byLang.ja[index]);
    }
  }

  let tagMismatches = 0;
  for (let i = 0; i < keys.length; i++) {
    const jaA = tagCount(byLang.ja[i], "a");
    const jaCode = tagCount(byLang.ja[i], "code");
    if (!jaA && !jaCode) continue;
    for (const lang of LANGS) {
      if (lang === "ja") continue;
      if (tagCount(byLang[lang][i], "a") !== jaA || tagCount(byLang[lang][i], "code") !== jaCode) {
        tagMismatches++;
        if (tagMismatches <= 8) {
          console.error(
            "タグ数が日本語と違います " + lang + " " + kind + " key=" + keys[i].slice(0, 80)
          );
        }
      }
    }
  }
  if (tagMismatches) {
    fail(kind + ": タグ不一致 " + tagMismatches + " 件");
  }
}

const OPTIONS_REQUIRED_KEYS = [
  "opacityLighter",
  "opacityDarker",
  "opacityAriaLight",
  "opacityAriaDark",
  "reportUntranslated",
  "reportFix",
  "reportHint",
  "localeOff",
  "colorBlack",
  "colorBlue",
  "colorGreen",
  "colorAmber",
  "colorGray",
  "colorRed",
  "colorPurple",
  "colorPink",
];

function checkOptionsUi() {
  const byLang = {};
  for (const lang of LANGS) {
    const file = path.join(localesDir, lang, "options.json");
    if (!fs.existsSync(file)) {
      fail("ファイルがありません: " + file);
      return;
    }
    const data = readJson(file);
    byLang[lang] = data;
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      fail(lang + "/options.json: オブジェクトではありません");
      return;
    }
    for (const key of OPTIONS_REQUIRED_KEYS) {
      if (typeof data[key] !== "string" || !data[key]) {
        fail(lang + "/options.json: 空または欠落: " + key);
      }
    }
    for (const key of Object.keys(data)) {
      if (!OPTIONS_REQUIRED_KEYS.includes(key)) {
        fail(lang + "/options.json: 未知のキー: " + key);
      }
    }
  }

  const ja = byLang.ja;
  if (ja) {
    const anchors = {
      opacityLighter: "薄く",
      opacityDarker: "濃く",
      opacityAriaLight: "ライトモードの注釈の濃さ",
      opacityAriaDark: "ダークモードの注釈の濃さ",
      reportUntranslated: "未訳を報告",
      reportFix: "訳の修正を提案",
      reportHint:
        "テキストを選択してボタンをクリックすると、\nGitHub の Issue の画面で報告できます。",
      localeOff: "なし",
      colorBlack: "黒",
      colorBlue: "ブルー",
      colorGreen: "グリーン",
      colorAmber: "アンバー",
      colorGray: "グレー",
      colorRed: "レッド",
      colorPurple: "パープル",
      colorPink: "ピンク",
    };
    for (const [key, expected] of Object.entries(anchors)) {
      if (ja[key] !== expected) {
        fail("options.json: 日本語が変わっています " + key + " => " + ja[key]);
      }
    }
  }
}

function checkMapBuilder() {
  const sandbox = {
    chrome: { runtime: { getURL: (p) => p } },
    GHT_DEFAULT_LOCALE: "ja",
    GHT_LOCALE: "ja",
    GHT_LOCALE_OPTIONS: [{ value: "ja", label: "日本語" }, { value: "off", label: "なし" }],
    ghtIsLocaleEnabled(locale) {
      return Boolean(locale) && locale !== "off";
    },
    fetch() {
      return Promise.reject(new Error("unused"));
    },
    console,
  };
  vm.runInNewContext(fs.readFileSync(path.join(root, "src", "locale.js"), "utf8"), sandbox);
  const map = sandbox.ghtBuildMap(["Issues", "Star"], ["課題", ""]);
  if (map.Issues !== "課題" || Object.prototype.hasOwnProperty.call(map, "Star")) {
    fail("ghtBuildMap の結果が想定と違います");
  }
  if (sandbox.ghtLocalePackId("zh-CN")) {
    fail("オプションに無い言語コードを受け付けています");
  }
  if (sandbox.ghtLocalePackId("../ja") || sandbox.ghtLocalePackId("ja/dictionary")) {
    fail("パスを含む言語コードを受け付けています");
  }
}

function checkLazyLoad() {
  const fetched = [];
  const options = LANGS.map((value) => ({ value })).concat([{ value: "off" }]);
  const sandbox = {
    chrome: {
      runtime: {
        getURL(file) {
          return file;
        },
      },
    },
    GHT_DEFAULT_LOCALE: "ja",
    GHT_LOCALE: "ja",
    GHT_LOCALE_OPTIONS: options,
    ghtIsLocaleEnabled(locale) {
      return Boolean(locale) && locale !== "off";
    },
    fetch(url) {
      fetched.push(url);
      const file = path.join(root, url);
      return Promise.resolve({
        ok: true,
        json() {
          return Promise.resolve(JSON.parse(fs.readFileSync(file, "utf8")));
        },
      });
    },
    console,
  };
  vm.runInNewContext(fs.readFileSync(path.join(root, "src", "locale.js"), "utf8"), sandbox);
  return sandbox.ghtEnsureLocale("zh-CN").then(() => {
    if (sandbox.GHT_DICTIONARY.Issues !== "议题") fail("zh-CN の Issues が違います");
    if (sandbox.GHT_DICTIONARY["Pull requests"] !== "拉取请求") {
      fail("zh-CN の Pull requests が違います");
    }
    if (sandbox.GHT_DESCRIPTIONS.Issues !== "バグ報告やタスクなど、作業項目を管理する機能" && !sandbox.GHT_DESCRIPTIONS.Issues) {
      fail("zh-CN の説明が空です");
    }
    if (!sandbox.ghtLocaleReady) fail("読み込み後に ready になっていません");
    if (fetched.some((url) => url.includes("/es/") || url.includes("/ja/"))) {
      fail("選択中以外の言語を読みました: " + fetched.join(", "));
    }
    const zhMap = sandbox.GHT_DICTIONARY;
    return sandbox.ghtEnsureLocale("es").then(() => {
      if (sandbox.GHT_DICTIONARY === zhMap) fail("言語を切り替えても同じ表を使っています");
      if (sandbox.GHT_DICTIONARY.Issues !== "incidencias") fail("es の Issues が違います");
      if (sandbox.GHT_DICTIONARY["存储库"]) fail("前の言語の訳が残っています");
      const keyFetches = fetched.filter((url) => url.endsWith("dictionary-keys.json"));
      if (keyFetches.length !== 1) fail("英語キーを言語の数だけ読みました");
      const valueFetches = fetched.filter((url) => url.endsWith("/dictionary.json"));
      if (valueFetches.length !== 2) fail("訳ファイルの読み込み回数が違います: " + valueFetches.join(", "));
      return sandbox.ghtEnsureLocale("off").then(() => {
        if (sandbox.ghtLocaleReady) fail("オフなのに ready です");
        if (Object.keys(sandbox.GHT_DICTIONARY).length) fail("オフなのに辞書が残っています");
      });
    });
  });
}

const lookupFlag = process.argv.indexOf("--lookup");
if (lookupFlag !== -1) {
  lookup(process.argv[lookupFlag + 1] || "");
} else {
  checkPack("dictionary", readJson(path.join(localesDir, "dictionary-keys.json")), DICT_ANCHORS);
  checkPack(
    "descriptions",
    readJson(path.join(localesDir, "description-keys.json")),
    DESC_ANCHORS
  );
  checkOptionsUi();
  checkMapBuilder();
  checkLazyLoad().then(() => {
    if (!process.exitCode) {
      const n = readJson(path.join(localesDir, "dictionary-keys.json")).length;
      const d = readJson(path.join(localesDir, "description-keys.json")).length;
      console.log(
        "ok dictionary=" +
          n +
          " descriptions=" +
          d +
          " options=" +
          OPTIONS_REQUIRED_KEYS.length +
          " langs=" +
          LANGS.join(",")
      );
    }
  });
}
