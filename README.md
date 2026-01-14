# Smart Ledger 📊

> プライバシー重視のサーバーレス高機能帳簿アプリケーション

![Smart Ledger Screenshot](https://via.placeholder.com/800x400/1a1a1a/ffffff?text=Smart+Ledger)

## ✨ 特徴

| 機能 | 説明 |
|------|------|
| 💾 **完全ローカル** | localStorage でデータ保存、サーバー送信なし |
| � **PWA対応** | オフラインでも動作、ホーム画面に追加可能 |
| �📈 **高度な分析** | Chart.js による円グラフ・棒グラフ可視化 |
| 📅 **カレンダービュー** | 日別支出の可視化、NMD（No Money Day）表示 |
| 🎯 **予算管理** | 月間予算設定と達成度プログレスバー |
| 🔄 **固定費自動登録** | 毎月の固定費を自動追加 |
| � **タグ・検索** | 取引にタグ付け、詳細検索機能 |
| 🏆 **ゲーミフィケーション** | 26種類の実績バッジで継続をサポート |
| 🌙 **ダークモード** | 目に優しいダークテーマ |

## 🚀 デモ

[Live Demo (GitHub Pages)](https://yourusername.github.io/smart-ledger/)

## 📦 インストール

### 方法1: ブラウザで直接開く
```bash
# リポジトリをクローン
git clone https://github.com/yourusername/smart-ledger.git
cd smart-ledger

# index.html をブラウザで開く
```

### 方法2: ローカルサーバーで起動
```bash
# Python
python -m http.server 8080

# Node.js
npx serve .

# その後 http://localhost:8080 にアクセス
```

## 🎮 使い方

1. **取引追加**: 右下の ＋ ボタンをタップ
2. **検索**: ヘッダーの 🔍 ボタンをタップ
3. **カレンダー**: 日付をタップで詳細表示
4. **設定**: ⚙️ ボタンから予算・カテゴリ・固定費・実績を管理

## 🛠️ 技術スタック

- **HTML5** / **CSS3** / **JavaScript (ES6+)**
- **Chart.js** - データ可視化
- **Service Worker** - PWAオフライン対応
- **localStorage** - クライアントサイドデータ永続化

## 📁 ファイル構成

```
smart-ledger/
├── index.html      # メインHTML
├── styles.css      # スタイルシート
├── app.js          # アプリケーションロジック
├── manifest.json   # PWAマニフェスト
├── sw.js           # Service Worker
└── README.md       # このファイル
```

## 🌐 GitHub Pages デプロイ

1. このリポジトリをフォークまたはクローン
2. GitHubにプッシュ
3. **Settings** → **Pages** → **Branch: main** を選択
4. 数分後に `https://yourusername.github.io/smart-ledger/` で公開

## 🔒 プライバシー

- すべてのデータはブラウザのlocalStorageに保存
- サーバーへのデータ送信は一切なし
- オフラインで完全動作

## 📄 ライセンス

MIT License

---

Made with ❤️ for personal finance management
