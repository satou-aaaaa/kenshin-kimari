# AGENTS.md

健康診断のきまり：場面から、健康診断の種類（雇入時・定期・特定業務・海外派遣・給食従業員の検便・歯科医師）を当てる1日5問の学習ゲーム。ふつう・むずかしいは正解のあとに「いつ行う？」（6つ）も選ぶ。期間・保存年数など、条文の決まりの問題も出る。`index.html` と `data.js`（問題の種類）を GitHub Pages で公開する。

## 準備（最初に一度）

```bash
bash scripts/setup.sh   # Node.js（版は .nvmrc）を確かめ、検査の依存とブラウザを入れる。何度実行してもよい
```

Claude Code のクラウドセッションでは `.claude/settings.json` のフックが自動で実行する。

## push する前の確認

```bash
node qa/run.mjs   # 問題（13種類×3000問：選び肢・答えは1つ・答えと2段目が出典の決め方どおり・出典）・今日の5問と上級（3年分）・とことん・通しで遊ぶ・続きから・2段目・復習・幅320px・PWA・引き継ぎ・見やすさ（CI の QA と同じ）
```

## このリポジトリの決まり

- 中身は労働安全衛生規則（昭和47年労働省令第32号。e-Gov法令検索 <https://laws.e-gov.go.jp/law/347M50002000032>）と、歯科医師の健診の対象を決める施行令第22条第3項（<https://laws.e-gov.go.jp/law/347CO0000000318>）の条文だけ。URL は `data.js` の `SRC`。2026-12-25 に規則の第13・43〜45条の2・47・48・51・51条の2・52条と施行令第22条第3項、法第66条・第66条の4・第66条の6を読んだ。法令が変わったら（規則は改正が多い）条文を読み直す。
- 扱うのは雇入時・定期・特定業務・海外派遣の健診、給食従業員の検便、歯科医師の健診の6つと、期間・保存年数・条文の言葉だけ。ストレスチェック・面接指導・特殊健康診断（有機溶剤・鉛・放射線など）・会社の規模や業種ごとの細かい例外は出さない。場面には時期の言葉（半年・1年ごと）を入れず、「だれに行うか」だけで1つに決まる言い方にする（QA が別の表で「ちょうど1つに当たる」ことを確かめる）。
- 言い方：遊び方と「このゲームについて」と README に、実際の職場の判断や労務の相談には使わず、社会保険労務士や労働基準監督署などに相談することを置く（QA が見る）。
- 問題は2つの形。健診の種類の問題（場面から6つを選ぶ）と決まりの問題（期間・条文の言葉・期間くらべ）。やさしいは選び肢3つ、ふつう・むずかしいは4つ（むずかしいはまぎらわしい相手を必ず入れる）。やさしいの「基本の3つ」・ふつう・むずかしいの種類の問題は、正解したら2段目「いつ行う？」（6つ）を選ぶ。決まりの問題とほかのやさしい問題に2段目は無い。2回目のヒントはまちがいを消して2つにしぼり、要点（`key`）も見せる。
- 今日の5問（やさしい2・ふつう2・むずかしい1、種類は重ねない）・上級（むずかしい3、今日のむずかしいと別）は日本時間の日付の種で決まり、だれでも同じ。`Math.random()` は練習・とことんの種だけ。乱数は `sort` の比較の中で引かない。`KINDS`・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる。公開後は変えず、変えるときは QA の `PINS`・`PINQ` を作り直して理由を PR に書く。`data.js` を変える PR は自動ではマージされない（`hold_paths`）。
- 上級の種類は `hardPick`（`data.js` の部品。shared-workflows `template/parts/data/hardPick.js` の写しで、ここでは直さない）で回して選び、前の日の上級と重ならない（QA が見る）。
- ★はまちがい＋ヒントの数（0で★3・1で★2・2以上で★1）。上級はヒントなし。時間制限なし。
- 好きなだけ遊べる：チケット・ライフ・回数制限・🔒で開くモードを入れない（shared-workflows `routines/game-dev.md` F1〜F7。QA が見る）。とことん（`runs.e`）はまちがえても続き、「ここで降りる」で終わる。
- 1問を深くする：`depth.js` と `qa/depth-check.mjs` は shared-workflows `template/` の写しで、ここでは直さない。自信あり・2段目「いつ行う？」・復習（1→3→7日後）。記録 `ksn-v1`・文字 `ksn-fs`・復習 `ksn-depth`。
- 共有は遊ぶ人が押したときに開くリンクだけ。シェアの文に問題・答えを出さない。感想は Issue フォーム（`.github/ISSUE_TEMPLATE/feedback.yml`）を開くだけ。応援は Ko-fi へのただのリンクだけ。
- 外へ通信しない（CSP の `connect-src 'self'` を広げない）。見やすさ（`<!-- a11y:begin -->`〜`end`・`qa/a11y.mjs`）と引き継ぎ（`transfer.js`・`qa/transfer-check.mjs`）は shared-workflows `template/` の写しで、ここでは直さない。
- 画面の土台は雪よみ（yuki-yomi）から写した（ひな形の部品は `node scripts/new-game.mjs` で入れた）。写し元の言葉が残っていないかを QA が見る。保存の読み直しは共通部品 GameStore（`<!-- store:begin -->`〜`end`。shared-workflows `template/store/store.js` の写しで、ここでは直さない）。
- PWA：画面のファイルを足したら `sw.js` の `SHELL` にも足し、中身を大きく変えたら `CACHE` の版を上げる。アイコンは `node tools/make-icons.cjs`、`og.png` は `node tools/make-og.cjs`。
- 公開リポジトリなので、個人情報・鍵を入れない。

## 公開

- GitHub Pages は `main` のルート（`/`）を公開する。PR の QA と Secret scan が ✅ になると `automerge.yml` が自動でマージする。止めたいときは下書きにするか、ラベル「自動マージしない」を付ける。
- `sw.js`・`manifest.webmanifest`・`data.js` を変える PR は自動ではマージされない（`hold_paths`）。CodeRabbit のレビューを読み、手でマージする直前に今の head へのレビューを読み直す。CodeRabbit は PR に `@coderabbitai review` とコメントして頼む。

## 共通のきまり

- PR の作り方・マージの仕方は satou-aaaaa/shared-workflows の `routines/pr.md`、全体のきまりは `routines/common.md` に従う。
- CI の部品は shared-workflows の共通部品を呼ぶ。リポジトリ側の .github/workflows には呼び出しと設定値だけを書く。
- Claude 以外の AI・人が作業するときは、shared-workflows の `routines/tool-map.md` と `routines/without-claude.md` を読む。
