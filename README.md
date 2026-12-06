# GitHub Translate

github.com の UI ラベル（メニュー・ボタン・タブなど）の横に、
小さな訳を並べて表示する Chrome 拡張です。

初期の言語は日本語です。
简体中文、Español、Deutsch、Português (Brasil)、Français、한국어も選べます。

英語の表示はそのまま残すので、英語の UI に慣れながら使えます。  
README やコメント、Issue / PR 本文、コード、ユーザー名は翻訳しません。

**インストール:** [Chrome ウェブストア](https://chromewebstore.google.com/detail/github-translate/ignplaeoffkjaffgbhclflhmegllfipm)

## できること

- ヘッダー、リポジトリタブ、Issue / PR、Actions、Settings などの定型 UI に訳を並記
- GitHub 内の画面遷移後も、追加された UI に自動で訳を付ける
- メニュー・タブ・機能名などにホバーすると、その機能が「何か」を説明する吹き出しを表示  
  （GitHub 側にツールチップがあるときは出さない）
- ポップアップで翻訳言語を選ぶ（ページ再読み込み不要）。
  日本語、简体中文、Español、Deutsch、Português (Brasil)、Français、한국어、なし
- ポップアップのカラーパレットと濃さスライダーで注釈の見た目を調整
  （初期色は中央のブラック、濃さの初期値は 65%）
- ポップアップの「未訳を報告」「訳の修正を提案」から、このリポジトリの Issue 作成画面を開ける
- 通信なし（翻訳 API は使いません。データの収集もしません）

## 翻訳されないもの

- 辞書に無い文言（GitHub 側のラベル変更を含む）
- 数字が入った文言（例: `16 repositories`）。辞書は完全一致のため
- ユーザーが書いたタイトル・本文・コメント
- ファイル名・コード・差分

## しくみ

翻訳 API や機械翻訳は使わず、拡張機能に同梱した辞書だけで動きます。
ページを開いたときに読むのは、選択中の言語の訳だけです。

- **英語キー（`src/locales/dictionary-keys.json`）**: 画面の文言を 1 回だけ並べた配列です。
  画面のテキスト（と `aria-label`）の前後の空白を除き、連続する空白を 1 つにまとめたうえで、
  キーと **完全一致** したときだけ訳を横に付けます。部分一致や大文字・小文字の無視はしません。
- **各言語の訳（`src/locales/<言語コード>/dictionary.json`）**: 英語キーと同じ順の訳の配列です。
  日本語は `ja`、简体中文は `zh-CN`、Español は `es`、Deutsch は `de`、
  Português (Brasil) は `pt-BR`、Français は `fr`、한국어は `ko` です。
- **機能説明**: 英語キーは `src/locales/description-keys.json`、
  ホバー時の説明は `src/locales/<言語コード>/descriptions.json` です。
  メニューやタブが「何か」を説明する文体（操作手順は書かない）で、
  サービス名・ナビ・タブ・設定セクションなどに限定します。  
- **対象範囲（`src/selectors.js`）**: どの要素に訳を付けるかを決めます。  
  リポジトリ内のページと設定ページは本文のテキストも対象、それ以外のページは  
  見出し・ナビ・ボタン・メニューだけが対象です。  

## 開発用に読み込む

1. このリポジトリを clone する
2. Chrome で `chrome://extensions` を開き、右上の「デベロッパー モード」を ON にする
3. 「パッケージ化されていない拡張機能を読み込む」から、  
このリポジトリのフォルダ（`manifest.json` がある場所）を選ぶ
4. 辞書などを編集したら、`chrome://extensions` で拡張機能の再読み込みボタンを押し、  
GitHub のページも再読み込みする

## 翻訳を追加・修正する

いちばん簡単なのは、拡張機能のポップアップの **「未訳を報告」** から Issue を作ることです。  
表示中のページパス（例: /settings）と、ページで選択していたテキストが入った状態で Issue 作成画面が開きます。  
（[Issue から直接報告](https://github.com/tau-leap/github-translate/issues/new/choose)することもできます）  

自分で辞書を直して Pull Request を送ってくれる場合は、
`src/locales/dictionary-keys.json` と各言語の `dictionary.json` に同じ順で足してください。  

注意点:  
- **完全一致**: キーは画面の表示どおりに書きます。前後の空白は無視されますが、  
それ以外は 1 文字でも違うと一致しません
- **アポストロフィ**: GitHub はまっすぐな `'` と曲がった `’` の両方を使います。  
画面と同じ方を使い、両方出る場合は両方のキーを入れます
- **大文字・小文字**: `Settings` と `SETTINGS` は別のキーです。  
大文字の見出しなどは、そのキーも追加します
- **製品名**: GitHub Copilot、GitHub Skills、MCP、AI などの製品名・固有名詞そのものには訳を付けません

用語の決まりと PR の流れは [CONTRIBUTING.md](CONTRIBUTING.md) にあります。

## 言語を追加する

英語のキーは全言語で共有し、訳だけを言語ごとの配列にします。
実行時は選択中の言語の配列だけを読みます。

1. `src/locales/<言語コード>/dictionary.json` と `descriptions.json` を追加する。
   中身は共有キーと同じ長さ・同じ順の文字列配列です
2. `src/config.js` の `GHT_LOCALE_OPTIONS` に選択肢を追加する
3. キーを増やすときは `dictionary-keys.json`（または `description-keys.json`）の末尾と、
   すべての言語の配列の末尾に同時に足す
4. `node scripts/check-locales.js` で長さと日本語の定点を確認する

## リリース

Chrome ウェブストアへの公開はメンテナー（TauLeap）だけが行います。  
Pull Request がマージされても、ストア版に反映されるのは次のリリースのときです。

メンテナー向け: `./packaging.sh` を実行すると `dist/` を作り直し、  
`github-translator-<version>.zip` を作成します。  
言語切替は拡張機能内の設定で行うため、ZIP には利用可能な全ロケールを含めます。

## プライバシー

この拡張機能はデータを収集・送信しません。外部サーバーとの通信もありません。  
保存するのは選んだ翻訳言語の設定だけです（`chrome.storage.sync`）。  
「未訳を報告」は、押したときに github.com の Issue 作成画面を新しいタブで開くだけで、  
Issue を送信するかどうかはその画面で利用者が決めます。

## ライセンス

[MIT License](LICENSE) © 2026 TauLeap

フィードバック: [GitHub Issues](https://github.com/tau-leap/github-translate/issues/new/choose)  
問い合わせ: support@tauleap.com

---

## English

GitHub Translate is a Chrome extension that shows short translations next to
github.com menus, buttons, and tabs.
Japanese is the default.
Simplified Chinese, Spanish, German, Brazilian Portuguese, French, and Korean are included.
The English UI stays as-is. User content
(READMEs, comments, issue/PR bodies, code, usernames) is never translated.

- **Install:** [Chrome Web Store](https://chromewebstore.google.com/detail/github-translate/ignplaeoffkjaffgbhclflhmegllfipm)
- **How it works:** shared English keys in `src/locales/dictionary-keys.json`,
  with one translation array per language under `src/locales/<code>/`.
  Only the selected language is fetched.
  UI text is whitespace-normalized and trimmed,
  then matched **exactly** against the dictionary keys.
  Hover descriptions use `description-keys.json` and `descriptions.json`.
  No translation API, no network requests, no data collection.
- **Develop:** open `chrome://extensions`, turn on Developer mode, click "Load unpacked", and pick this folder.
- **Contribute:** use "未訳を報告" (report untranslated text) in the extension popup,  
open an [issue](https://github.com/tau-leap/github-translate/issues/new/choose),  
or send a PR that edits the locale arrays.  
Keys must match the on-screen text exactly  
 (straight `'` vs curly `’` and upper-case variants are separate keys).  
Product names such as GitHub Copilot or MCP are not translated. See [CONTRIBUTING.md](CONTRIBUTING.md) (Japanese).  
- **Releases:** only the maintainer (TauLeap) publishes to the Chrome Web Store.
- **License:** [MIT](LICENSE)
