# Bookshelf

自分専用の本棚Webサイト。蔵書と読書記録を一箇所に集約し、書店でバーコードを読み取って、同じ本を持っているかをその場で確認できる。

> 仕様は [docs/spec/](docs/spec/) にある。実装済みは、本の登録・一覧・詳細・編集・削除（読書ステータス・評価・レビューを含む）、登録画面での ISBN 取得・バーコード読み取り、所有確認（下部ナビゲーション中央のボタン）。

## 目的

所有している本と読んだ本が、紙のメモ・記憶・購入履歴に散らばっている。これを1つのサイトに集約し、「何を持っているか」「何を読んだか」を確認できるようにする。主な利用場面は、書店や古書店での購入前の重複確認（二重購入の防止）。

## 主な機能

| 機能 | 内容 | 仕様 |
|---|---|---|
| 本の管理 | 本の登録・閲覧・編集・削除。表紙中心のグリッド一覧で、絞り込み・検索・並べ替えができる。所有の有無は読書ステータスと独立して持つ。 | [book-management.md](docs/spec/book-management.md) |
| 読書記録 | ステータス（読みたい・読書中・読了・積読）、読了日、星1〜5の評価、レビュー、タグを本ごとに記録する。 | [reading-record.md](docs/spec/reading-record.md) |
| ISBN・バーコード取得 | ISBN入力またはカメラのバーコード読み取りで書誌情報を取得し、登録フォームに入力する。所有確認では、読み取った本が「所有しています」「登録済み・未所有」「未登録」のどれかを、登録せずに表示する。 | [isbn-lookup.md](docs/spec/isbn-lookup.md) |
| 画面デザイン | 表紙を主役にしたダークテーマ。アクセントカラーはアンバー（#F5A524）。スマートフォンを基準画面（幅375px）とし、PC幅（1280px）にも対応する。ホーム画面に追加してアプリのように起動できる。 | [design.md](docs/spec/design.md) |

## 前提・制約

- 利用者は自分1人。アプリ自体はログイン機能・複数ユーザー・他人への公開機能を持たない。
- 自宅サーバー（NUC）で稼働し、データも自宅サーバーに保存する。インターネット経由でスマートフォンとPCから使う。
- 本人以外のアクセスは、アプリの外側（公開経路の入口）で遮断する。
- バックアップの取得と復元ができる。
- ホーム画面からの起動は、オフライン動作を含まない。

## 開発

Node.js 24 以上が必要。技術スタックは Next.js（App Router）と SQLite（Node.js 標準の `node:sqlite`）。

```bash
npm install
npm run dev        # 開発サーバー（http://localhost:3000）
npm run build && npm run start   # 本番起動
```

| 環境変数 | 内容 |
|---|---|
| `BOOKSHELF_DB` | データの保存先。省略時は `data/bookshelf.db` |
| `GOOGLE_BOOKS_API_KEY` | Google Books の API キー（任意）。キー無しでは利用回数の上限に達することがある |

バーコード読み取りはカメラを使うため、HTTPS（または localhost）で開く必要がある。

```bash
npm test           # 単体テスト
```

## 自宅サーバーで動かす（Docker）

仕様は [docs/spec/deployment.md](docs/spec/deployment.md)。

```bash
mkdir -p data                  # 蔵書データの置き場所（先に作らないと、Docker が root の持ち主で作る）
docker compose up -d --build   # 起動・更新
```

`http://127.0.0.1:8095/` で開く。ポートを変える場合は `HOST_PORT`、待ち受けアドレスを変える場合は `HOST_BIND` を指定する。API キーは `.env.local` に書く。

スマートフォンのカメラを使うには HTTPS が必要。アプリにはログイン機能が無いため、インターネットには公開せず、自宅 LAN と VPN（Tailscale）から使う。Docker で動かしているリバースプロキシは、ネットワーク `bookshelf_default` に接続し、`bookshelf:3000` へ転送する。

## 書誌情報の取得元（API）

ISBN から書誌情報を取得するために、次の4つの API を使う。いずれもサーバー側（Next.js のサーバー処理）から呼び出す。

| 取得元 | 呼び出し先 | API キー | 取得できる項目 |
|---|---|---|---|
| [openBD](https://openbd.jp/) | `https://api.openbd.jp/v1/get?isbn=<ISBN>` | 不要 | タイトル・著者・出版社・出版日・表紙・あらすじ（版元が登録した分のみ） |
| [Google Books](https://developers.google.com/books/docs/v1/using) | `https://www.googleapis.com/books/v1/volumes?q=<ISBN>` | 推奨（下記） | タイトル・著者・出版社・出版日・ページ数・表紙・あらすじ |
| [国立国会図書館サーチ](https://ndlsearch.ndl.go.jp/help/api/specifications) | `https://ndlsearch.ndl.go.jp/api/opensearch?isbn=<ISBN>` | 不要 | タイトル・著者・出版社・出版日・ページ数（表紙・あらすじは無い） |
| [Open Library](https://openlibrary.org/dev/docs/api/books) | `https://openlibrary.org/api/books?bibkeys=ISBN:<ISBN>&format=json&jscmd=data` | 不要 | タイトル・著者・出版社・出版年・ページ数・表紙（洋書に強い。日本の本は一部） |

### 問い合わせの順と補完

1. openBD → Google Books → 国立国会図書館 → Open Library の順に問い合わせ、書誌情報が最初に見つかった取得元を「主」とする。接続できなかった取得元は飛ばす。
2. 主で表紙画像またはあらすじが空なら、主より後ろの取得元で、空の項目だけを補う。主の値は上書きしない。
3. 国立国会図書館は、表紙もあらすじも無く応答も遅い（5〜10秒かかることがある）ため、取得時に補うための問い合わせには使わない。
4. **本を登録した後**、ISBN が入っている本について、サーバーが裏で、使えるすべての取得元に問い合わせ、**空の項目だけ**を補う（著者・出版社・出版日・ページ数・表紙・あらすじ・別タイトル）。ページ数は、国立国会図書館や Open Library が持つ。タイトルは変えず、入力済みの値は上書きしない。登録の操作は、補完の完了を待たない。

詳細は [docs/spec/isbn-lookup.md](docs/spec/isbn-lookup.md) を参照。

### Google Books の API キー

キー無しでも呼び出せるが、キー無しの共有枠は利用回数の上限（429 エラー）に達することがあり、動作が安定しない。キーを設定すると、自分専用の枠（1日1,000件前後）を使える。

1. Google Cloud Console でプロジェクトを作成する。
2. 「Books API」を有効にする。
3. 「認証情報」から API キーを作成し、API の制限を「Books API」のみにする。
4. `.env.example` をコピーして `.env.local` を作り、`GOOGLE_BOOKS_API_KEY=` の右辺にキーを書く。
5. サーバーを再起動する。

`.env.local` は `.gitignore` で除外されており、コミットされない。キーをコードやチャットに書かないこと。画面の項目名は変わることがあるため、最新の手順は [Google の公式ドキュメント](https://developers.google.com/books/docs/v1/using) を確認する。

### 利用上の注意

- **国立国会図書館**: 短時間に連続してリクエストすると 429（リクエスト過多）が返る。1冊ずつ登録する通常の使い方では問題にならない。大量の本をまとめて取り込む機能を作るときは、間隔をあける。
- **Google Books**: ISBN をそのままキーワードにした検索と、`isbn:` を付けた検索は、どちらか一方でだけ0件になることがある。そのため ISBN だけで検索し、一致する本が無ければ `isbn:` を付けて検索し直す。返ってきた本の ISBN が一致するものだけを使う。日本の本は、ISBN で見つからないことがある。
- **障害時**: 接続できなかった取得元は、サーバーのログ（`[lookup] ...`）に残る。すべて接続できなければ「取得に失敗しました」と表示し、手入力に切り替えられる。

## 開発方針

仕様駆動開発（SDD）で進める。コードを書く前に仕様を読み、コードを変えたら仕様も同時に更新する。仕様には Why と What を書き、実装方法（How）は書かない。
