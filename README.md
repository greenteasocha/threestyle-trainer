# threestyle-trainer

3-style（ルービックキューブ目隠しの解法）の手順をスマホで練習するページ。コーナー（バッファ UFR）とエッジ（バッファ UF）の 2 種類。サーバーなしで、ブラウザだけで動く。

## できること
- 出題「バッファ → 1 → 2」を 3D キューブの上に表示（バッファと 2 つのターゲットだけ色付き）、タイマー付き
- わかる／わからない／次へ。成績はブラウザに保存し、苦手な組を多めに出す
- 手順カード：コミュテータ記法と展開形。開閉は問題をまたいで保持。見本の 3D 再生はセットアップ（A:B の A）の後で一時停止、手順を最初に戻すボタンあり
- 設定：持ち方（上の面と手前の面の色。最初は白上・緑前）。色を変えると再生中の手順は最初に戻る

## 構成
| パス | 中身 |
|---|---|
| `src/index.html` | 画面と動き（コーナー版・エッジ版共通。`/*KIND*/` で切り替え） |
| `src/top.html` | トップページ（コーナーとエッジを選ぶ。練習した回数も出す） |
| `src/cube.js` | キューブの論理モデル（26 ピースの位置と回転、センターも追う） |
| `src/trainer.js` | 出題の組と手順・記法（記法の展開、手順表との動きの照合） |
| `data/` | 手順表。[bld_simulator](https://github.com/greenteasocha/bld_simulator) の resources からの写し（出どころは `data/SOURCE.md`） |
| `scripts/sync_tables.py` | bld_simulator から `data/` を取り込み直す |
| `infra/template.yaml` | 配信基盤の CloudFormation（S3・CloudFront・ACM・Route 53） |
| `scripts/deploy.py` | 基盤の作成・更新からアップロードまでを 1 回で行う |
| `build.py` | `dist/index.html`（トップ）、`dist/corner.html`、`dist/edge.html` を作る（1 ファイルで完結、three.js r128 だけ CDN） |
| `archive/` | 答え合わせ（色入力で間違えた手を探す）があった頃の版 |

## 使い方
```
python3 build.py                                  # dist/ を作る
python3 scripts/sync_tables.py ../bld_simulator   # 手順表を更新したとき
```
手順表は bld_simulator 側で直し、このリポジトリでは `sync_tables.py` で取り込むだけにする（二重に編集しない）。

## 公開（AWS）
https://threestyletrainer.sochadev.click/ に、S3（非公開）+ CloudFront + ACM + Route 53 で置く。トップは `/`、練習ページは `/corner` と `/edge`。

必要なもの：AWS CLI v2（`aws configure` 済み）、Python 3、Route 53 にある sochadev.click のホストゾーン。

```
python scripts/deploy.py                 # 基盤の作成・更新 → ビルド → アップロード → キャッシュ削除
python scripts/deploy.py --skip-infra    # ページだけ上げ直す
python scripts/deploy.py --profile 名前  # AWS CLI のプロファイルを指定
```
- スタックは us-east-1 に作る（CloudFront 用の証明書がそこにしか置けないため）。スタック名は `threestyle-trainer`
- 初回は証明書の発行と CloudFront の作成で 10〜20 分ほどかかる
- 消すときは S3 バケットを空にしてからスタックを削除する
