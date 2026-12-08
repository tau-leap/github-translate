# Chrome ウェブストア掲載文

Chrome ウェブストアの開発者ダッシュボードで、言語ごとにコピー＆ペーストするための原稿です。

## 使い方

1. [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) を開く
2. 対象のアイテム → **Store listing**（ストアの掲載情報）を開く
3. 言語を追加または選択する
4. 各 `*.md` の次の欄を、ダッシュボードの同名に近い欄へ貼り付ける
   - **概要（短い説明）** → Short description（132 文字以内）
   - **詳細説明** → Detailed description（概要欄の長い本文）

ファイル先頭の「Chrome ウェブストアの言語」は、ダッシュボードで選ぶ言語名の目安です。

## ファイル一覧

| ファイル | ロケール | ストアの言語名（目安） |
|---|---|---|
| [en.md](en.md) | en | English |
| [ja.md](ja.md) | ja | Japanese |
| [zh-CN.md](zh-CN.md) | zh-CN | Chinese (Simplified) |
| [es.md](es.md) | es | Spanish |
| [de.md](de.md) | de | German |
| [pt-BR.md](pt-BR.md) | pt-BR | Portuguese (Brazil) |
| [fr.md](fr.md) | fr | French |
| [ko.md](ko.md) | ko | Korean |

ロケール名は `src/locales/<locale>/` と同じです。

## ストア用画像

プロモーションタイル（小）は [`../images/promo-small-440x280.png`](../images/promo-small-440x280.png) です。

- サイズ: 440×280
- 形式: 24ビット PNG（透過なし）

作り直し用の HTML / CSS は [`../images/src/`](../images/src/) にあります。

## 注意

- このフォルダはストア掲載用の原稿だけです。拡張機能の `_locales` や `manifest.json` の name / description とは別です
- 改行や箇条書きはダッシュボードに貼ったあと、プレビューで崩れていないか確認してください
