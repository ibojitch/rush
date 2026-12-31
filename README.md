# いぼ次元ラッシュ — v0.98

スマートフォン横持ちとPC向けのブラウザ2Dアクションゲームです。全10面、無料・登録不要。

- 公開版: https://ibo-jigen.pages.dev/
- GitHub: https://github.com/ibojitch/rush
- ローカル: リポジトリ一式を配置して `index.html` を開きます。外部ライブラリ・ビルド処理は不要。主アトラスは `ibojigen_sprite_atlas.webp` です。

以下はv0.98の実装仕様です。末尾のバージョン別変更履歴には当時の仕様が含まれます。

## 操作

| 操作 | キーボード | 標準ゲームパッド | タッチ |
| --- | --- | --- | --- |
| 移動 | ← → / A D | 左スティック左右・十字キー | 左スティック |
| ジャンプ | Space / X | 下ボタン | ジャンプ |
| いぼ弾（解禁後） | I / Z | 左ボタン | SHOT |
| 声・くそまほう（解禁後） | P / S / B / V | 右ボタン | 声・まほう（長押し） |
| ポーズ／再開 | Esc | Start / ＋ / Options / Menu | 一時停止／再開 |

- ゲームパッドの物理ボタン位置を使用。SwitchはB/Y/A、PSは×/□/○、XboxはA/X/Bに相当。ブラウザのStandard Gamepad mappingが条件。
- 入力競合はゲームパッド＞キーボード＞タッチ。異なるアクションは併用可。声攻撃の競合時には下位のチャージを解除し、再押下が必要。ポーズ解除、モード遷移、フォーカス喪失時は入力をリセット。
- ステージクリア: Enterまたは画面の中央ボタンで次の面へ。I/Z/X/Space・ゲームパッドの上ボタンまたはStartは1秒の連打ガード後に押し直す。ステージ6の寸劇終了後はすべての遷移操作に1秒のガードがある。最終面のクリア後は最初から遊べる。
- ゲームオーバー: 死亡演出を1.5秒表示してから選択画面へ。2面以降は「コンティニュー」が既定選択。矢印/WASD、左スティック・十字キーで選択、Enter/X/Spaceまたはパッド上ボタン・Startで決定。Cは現在面のリトライ。
- ポーズ中は通常ゲーム操作を無効化。「タイトルに戻る」は確認画面を経由し、連打での誤操作を防止する。
- 横向きでプレイ。ステージ6だけ専用の操作・HUDに切り替わる。ステージ7から通常の操作に戻る。

## HP・ENERGY・アイテム・得点

通常面の初期HPは3、最大HPの上限は8。ENERGYの上限は100。ハイスコアはブラウザに保存される（テストプレイのスコアは保存しない）。

- コンティニュー: SCOREを0にし、現在面を再開。取得済みの恒久強化とまほうは維持。最大HPが5以上なら1減り、4以下なら不変（3は4にならない）。変更後の最大HPまで回復。ステージ6では最大HP・装備を維持し、専用ENERGYを100に戻す。
- 「ステージ1から」は新しいプレイとして初期装備に戻す。
- 芋: +2点、声・まほう利用可能時はENERGY +5（バリア使用中を除く）。累計10個ごとに50%でスター、芋取得時に最大HPが上限未満なら1%でハートのメダルが出現。
- ハート: HPを1回復。満タン時は残る。通常敵撃破時の追加ドロップ率は5%。
- ハートのメダル: 最大HP+1、HP全回復。スター: 約8秒間無敵。
- 敵撃破: 通常面では敵の種類に応じて+1〜+4点。ステージ6は専用の得点ルール。ステージクリア+10点。
- 固定配置の芋は1面14個、2〜5・7〜10面は各7個。ステージ6の固定配置はなし。通常面では敵が重要アイテム・まほうを落とさない場合に芋を落とす。撃破自体によるENERGY自動回復はなし。
- 敵からのドロップは撃破地点に現れて落下し、地形に着地。恒久強化アイテムは同じステージで未取得のままリトライしても再配置される。

### 恒久強化

| アイテム | 出現条件 | 効果 |
| --- | --- | --- |
| 声アイテム | 初めて倒した敵 | 声攻撃解禁、取得時ENERGY 50 |
| 通常弾アイテム（金色の玉） | ステージ2以降の通常面で弾を撃つ敵を倒す | いぼ弾解禁 |
| いぼ射程アップ | ステージ3以降の通常面で敵を倒す | いぼ弾射程強化 |
| ジャンプ力アップ | ステージ4以降の通常面で敵を倒す | ジャンプ力強化 |

重要アイテムをドロップさせたまま面をクリアすると、その未取得アイテムだけを破棄し未出現状態に戻す。後の通常面で出現条件を満たせば再ドロップする。取得済み強化、まほう固有報酬、通常回復アイテムは対象外。

### 声・くそまほう

声攻撃はプ（消費8）、ス〜（12）、ブリブリ（20）、ヴリヴリブー（30）。タッチ・パッドは押下時間で強さを変える。ENERGY不足時は失敗音とフォグのみ。出現文字は1文字ずつ表示される。

- くそまほうは1スロット。別のまほうと交換すると以前の装備がその位置に残る。
- ハゲダッシュ: ステージ2の中ボス報酬。SHOTの長押し。
- うん◯チャージ: ステージ3の中ボス報酬。声の長押し。
- くそバリア: ステージ4のボス報酬。声の長押しでENERGYを消費して防御。
- ステージ9には3種類の選択アイテム。ステージ1はテストプレイで指定した場合のみ配置。ステージ6では利用不可だが、装備は次の通常面まで維持。

## ステージと敵

| 面 | 名称 | ボス・特徴 |
| --- | --- | --- |
| 1 | はじまりの草原 | ボスなし |
| 2 | 夕焼けの遺跡 | お花畑（6体） |
| 3 | 星あかりの森 | デカうん◯（HP16）、歌唱・文字演出 |
| 4 | 紅蓮の峡谷 | 運命の糞漏士（HP10）・逃げ回る便器（HP12） |
| 5 | 次元の最深部 | きれじっち（HP3） |
| 6 | 火山戦線 | 車両ステージ。敵のボス（HP100）、空中の敵、火山 |
| 7 | 群青の谷 | ウンコプターロボ（HP12） |
| 8 | 月虹の回廊 | ボスなし、急降下する敵など |
| 9 | 雷雲の境界 | ボスなし、まほう選択 |
| 10 | ドウンコスの魔術塔 | ドウンコス（HP12、HP6で覚醒） |

- 通常敵・ツノ付き跳躍敵・飛行敵、7/9面の盾ロボット、8/9面の急降下する敵など。ステージ7以降はコウモリ型の飛行敵も登場。
- ボスゲートは2・3・4・5・6・7・10面にあり、ボス撃破または対象の撃破演出完了まで通過不可。
- 通常アクション面のボスは被弾後0.5秒無敵。踏みつけ可能なボスの正しい踏みつけでは主人公は無傷（ステージ5のボスには従来どおり踏みつけダメージなし）。接触時は重ならない位置へ退避し、左右が塞がれていれば左上、そこも塞がれていれば安全地点へ退避。ステージ6の独自ルールは変更なし。
- ステージ4は片方を倒すと両方の撃破演出が発生し、ハートのメダルとくそバリアをドロップ。紙くずに触れるとENERGYが5減る（HPは減らない）。演出中は操作を停止し、カメラが主人公に戻ってから再開。
- ステージ6はHPではなく専用ENERGY（100）で進行。移動や被害で減少し、補給箱で+10（上限100）。0でゲームオーバー。火山の噴火はボス撃破後も続く。タッチ操作では防御1.25倍、仲間の支援が強化され、ボス半分HP時の追加出現を省略。タッチHUDは下中央、PCのHUDは従来位置。
- ステージ6終盤の焚き火の寸劇で、きれじっちが仲間になる。Enter等の決定操作・画面タッチで台詞送り。ステージ7〜10では主人公に追従する仲間として登場、HPなし。通常の敵の弾で1秒、ウンコプター接触で3秒スタンする。
- ステージ7のウンコプターは初期待機3体、最大20体、通常出現後120秒で消滅。ボスにはくそバリア演出あり。
- ステージ10のドウンコスはHP6で覚醒し、クリスタルの演出が加わる。撃破時は残存する魔法効果を消去。

## 音楽と素材

- 通常BGM・SEは `audio.js` のWeb Audio。ステージ3「うん、この鳴き声」、4「拭いても拭いても」、6の仲間参戦後「いぼじっち！きれじっち！」、7のGame Loopは収録音源（64kbps Opus）を面ごとに再生。
- ステージ3は録音の再生位置と歌詞表示を同期。音源が再生できない場合は合成BGMにフォールバック。新たなステージ試行（コンティニューを含む）では失敗した音源のロードを1回再試行する。ポーズ解除では失敗を再試行しない。ミュート時も歌詞同期に必要な音源時計は維持する。
- ステージ6の救援時にはイボジッチボイスを再生。寸劇中はステージ3の音源を通常の60%で再生。
- ステージ7は撃破時にサウンドロゴを1回再生し、2秒の間隔を置いて通常の合成BGMへ2.4秒間フェードイン。
- 画像・フォント・音声はリポジトリ同梱。Dela Gothic One（SIL OFL）、ラノベPOP（M+ FONTS系）の許諾文は `assets/fonts/` に収録。

## デバッグモード

タイトルの「テストプレイ」→ 1〜10面を選択 →「ここから開始」。強化ありを外せば初期装備でも試せる。テストランのスコアはBEST SCOREに保存されない。通常の「あそぶ」は1面から始まる。

- Ctrl+D: デバッグモードON/OFF。
- F: 恒久強化を全解禁、HPとENERGYを全回復。
- 1〜9・0（10面）: デバッグモード中に対応ステージを開始。

## 構造と素材

ゲーム本体は `index.html`（Canvas 2D・ゲームループ・入力・進行・描画）、音声は `audio.js`。3Dモデルを実行時には読み込まない。

- `assets/stage03-lyrics.js`: ステージ3の歌詞同期データ。
- `assets/kire-companion.js`: ステージ7以降のきれじっち。
- `assets/tanks/`: ステージ6専用の画面・背景・アニメーション・寸劇。
- `ibojigen_sprite_atlas.webp`: 1024×576の主アトラス。8列×3行、主人公・敵の16フレームと各アイテム。座標は本体の `SPRITE_TILES`、`*_TILE` に記録。
- `assets/shield-robot-sprites.webp`、`assets/dounkos-sprites.webp`、`assets/unpo-crystal.webp`: 3D素材から変換した追加2Dスプライト。
- `assets/stage04-runner.png`・`assets/stage04-toilet.png`（各JSONあり）、`assets/stage07-robot-walk.png`・`assets/stage07-robot-deploy.png`・`assets/stage07-copter.png`: ボスのアニメーション素材。
- 芋の表示は約34×24px、画像の下半分が取得判定。

## 検証

Node.js 22以降とChromeを用いたテスト。Chromeの場所が既定と異なる場合は環境変数 `RUSH_CHROME` を設定する。

```powershell
node --test tests/review-fixes.cjs tests/audio.cjs tests/campfire.cjs tests/energy-amount.cjs tests/song-sync.cjs tests/sprite-layout.cjs tests/stage7-robot.cjs tests/volcano.cjs
node tests/logic.cjs
node tests/visual-smoke.mjs
node tests/input-smoke.mjs
node tests/stage7-visual.mjs
node tests/stage7-audio-browser.mjs
```

- ロジックテストのDOM/Canvasは代替環境であり、実ブラウザ表示・スマートフォン操作性・音の聞こえ方を保証しない。
- 6面・10面の旧固定入力クリア検査は、実機クリアの証跡がある場合に限り `$env:RUSH_MANUAL_CLEAR_STAGES='6,10'` で代替可。SKIPは自動テスト合格と数えない。変更後に証跡が無効になった場合は再検証する。
- v0.97公開時はステージ7の実機通しクリア未確認を明示し、オーナー承認を得て公開。公開前に必要なテストを実施し、未検証事項は報告する。
- CI第1段階: `.github/workflows/rush-regression.yml` でmainへのPush、main向けPR、手動実行時に構文・素材参照・単体テストを実行する。Node.js 24 / GitHub-hosted Linux runner / 読み取り専用権限。ローカルでも同じコマンドを使用できる（下記）。CIの合格は全ブラウザ・全ステージ・実機の合格を意味しない。
- フルロジック、Chrome・スマートフォン実機検証は公開前に別途実行する。旧固定入力のStage 6クリア検査をCIで黙って除外する設定はしない。
- 本番運用の目標：Cloudflare Pagesの本番ブランチはmain、プレビュー自動Deployは無効。CIの初回成功と確認後、GitHubのmainをPR必須・ステータスチェック必須にする。設定が有効になるまでは直接mainへのPushでもDeployされるため注意。

```powershell
node --test tests/static.cjs tests/review-fixes.cjs tests/audio.cjs tests/campfire.cjs tests/energy-amount.cjs tests/song-sync.cjs tests/sprite-layout.cjs tests/stage7-robot.cjs tests/volcano.cjs
```

## 変更履歴（当時の仕様）

## v0.68 — ビジュアル刷新（COLOR TRAIL）

- タイトル：既存のスプライトを参考に描き直したベクターのキービジュアル、タイトルロゴ、操作ボタン。
- ステージ1〜10：専用の配色、背景・地形の陰影、視差レイヤー、視認性を意識した粒子・リング演出。
- HUD：HP、スコア、声エネルギー、進行度、ステージ名、近接時のボスHPを統一したパネルで表示。
- 両ゲームキャラクターの実行時スプライト、操作体系、当たり判定、物理、ステージ配置、ゲームバランス、音源はv0.67から維持。
- タイトル／見出しには [Dela Gothic One](https://github.com/syakuzen/DelaGothic)（SIL OFL）、操作・説明には [ラノベPOP](https://www.fontna.com/blog/1706.html)（M+ FONTSライセンス準拠）。同一作者の \`rush-quarter-play\` に収録済みのWOFF2と許諾文を同梱。ゲーム実行時に外部CDNへ接続しない。
- 回帰テスト：\`node tests/logic.cjs\`。ブラウザテスト：Node.js 22以降、Chromeを利用し \`node tests/visual-smoke.mjs <出力フォルダ>\`（必要に応じて環境変数 \`RUSH_CHROME\` でChrome実行ファイルを指定）。テストはPC入力、スマホ相当タッチ、デバッグ画面、10面描画、クリア・ゲームオーバー、縦持ち案内、フォント、外部通信・JSエラーを検査する。


## v0.69.1 — 音声キャッシュの互換性修正

- v0.69のHTMLとv0.68の音声スクリプトが混在したとき、覚醒時に未定義SEを呼び出してゲームループが停止する問題を再現。音声URLをバージョン化し、覚醒SEが未定義・失敗でも演出を継続するよう修正。
- ロジックとChromeで旧API相当（覚醒SE未実装）、新API、音声例外時の再開を検証。

## v0.69 — ドウンコス覚醒

- 10面ドウンコスのHPが6のうち3に達すると一度だけ「ウンコ覚醒」。2.6秒間、戦闘時間・操作・ダメージを停止。既存の第2段階の詠唱間隔への切替を維持する。
- 頭上オブジェはSHOOTの既存 `crystal_unpo_projectile.glb` の形状を正立させ、金色の多面体として12方向（160px）に再レンダリング。元のGLBと従来の攻撃用スプライトは変更しない。接続部品は追加せず、浮遊リングと星形のきらめきを描画。
- 再生成: `python tools/render-awakening-crystal.py <SHOOTのGLB> assets/awakening-crystal.png`（Python標準ライブラリのみ）。
- 覚醒専用SEあり。BGMは既存のまま。

## v0.70 — IMPACT EFFECTS

- 撃破時に短いヒットストップ、衝撃波・光片、着地速度相当の砂煙と地面の波紋、被弾時に淡い赤の周辺光と火花を追加。
- 声（おなら）攻撃は文字を維持し、黄緑のガス雲、移動中の残煙、命中時の拡散を追加。
- 新規演出パーティクルは120個まで・ガス48個まで。判定、HP、攻撃範囲、敵配置、操作、音楽は維持。

## v0.71 — 地形の傾斜

- 10面の床に緩い上り坂・下り坂・浅い窪地を追加。地形頂点データを描画・足元追従・落下着地・弾判定で共有。
- 足場端75px、浮き足場周囲、ボスエリアは平坦を維持。元のギャップ幅・足場位置・敵数を変更しない。地上アイテムと敵の初期高さは地面に合わせて調整。
- この版ではおならの地上追従は未実装（v0.72で追加）。アイテム取り忘れ救済は引き続き未実装。

## v0.72 — 声攻撃の地形追従

- 地上発射の声攻撃は地形に沿う弧長で移動。文字別に位置と接線の角度を描画して、坂・足場側面を蛇行。上り最大90°、下り最大20°、穴と急な下りは水平維持。
- 空中発射は従来の水平移動・足場衝突消滅。地上型も登れない衝突で消滅し、敵に当たると1攻撃1ヒット。コスト・速度・射程・地形は維持。

## v0.73 — くそまほう
- ステージ3・6・9の序盤に3種類の装備を配置。ジャンプで取得、別の装備に触れると交換（旧装備はその場所に残る）。通常ルート・永久強化・地形は変更せず、魔法なしでも進行可能。スロットは1個、ステージ間・コンティニューで維持、最初から遊ぶと初期化。
- くそバリア：声ボタン（PC P/S/B/V）を押している間無敵、声残を毎秒14消費。最大チャージ550ms後は移動・ジャンプ・ショット無効。解除後、声残8未満なら0。0で解除。防御中の芋による声回復なし。解除時は端数を切り上げて消費。
- うん◯チャージ：「うん◯」ボタンの押下時間で従来の声攻撃4段階の消費・飛翔距離を適用。最寄りの敵を狙い、地形形状を避ける経路を計算し、迂回を含む実移動距離で失効。敵に当たると1ダメージ。
- ハゲダッシュ：ショットボタン（PC I/Z）長押し180msで加速開始、最大通常速度2倍。ジャンプ強化は移動速度に応じ最大1.3倍。離すと通常速度。通常のショットは保持。
- 移動足場・永久強化アイテム取り忘れ救済は未実装。

- ゲームオーバー時にくそまほう3種と総合ヒントを追加。進行度グラフを撤去し、同位置に装備スロット・チャージゲージ・1.5秒の取得カットインを表示。取得時もゲームは停止しない。

## v0.74 — お花畑
- 2面末尾に色違いの花6体（主人公描画高96pxに対し48px）。移動・射撃なし、横から触れるとダメージ。踏みつけや既存攻撃で撃破可能。全滅でゴール解放、手前にハゲダッシュを1個ドロップ。当時は取り忘れても3面で再選択可能だった（v0.75から3面は中ボス報酬に変更）。
- テストプレイの「1面に魔法3種」をONにすると最初に3種を配置。通常開始では配置しない。既存の強化ありとは独立。

## v0.75 — うんこ中ボス
- 3面末尾にうんこ中ボス（HP3、当たり判定高117px、描画高144px＝主人公の1.5倍）。通常の踏みつけ・ショット・声攻撃で倒せる。ジャンプは戦闘開始後1〜5秒間隔の乱数、主人公の現在の通常ジャンプ力と共通の重力。
- 声エネルギー無制限。主人公が近づくと2.5秒ごとに茶色の「ヴリヴリブー」を主人公へ発射。文字・当たり判定は半分、速度・最大移動距離は主人公のヴリヴリブーと同じ。地上は地形追従、空中は水平、命中で1ダメージ。バリア・無敵も有効。主人公の声・魔法発射を妨げず、敵には命中しない。
- 3面開始時の3種選択を撤去。撃破時にゴール前へうん◯チャージを1個ドロップ。6・9面の装備選択、1面のデバッグ用3種は維持。アイテム未取得でもクリア可能。

## v0.76 — 3面BGM
- 3面通常時のBGMをマサキ制作「うん、この鳴き声」に差し替え。ゲーム専用のOgg Opusステレオ48kHz・64kbps設定（制約付きVBR）、原音263.56秒 / 5,949,559 bytes → 2,142,349 bytes（約64%削減）。records側の原曲は変更なし。
- 3面のみ遅延ロードしてループ。音OFF・一時停止・ゲームオーバー・クリア・ステージ変更で停止し、再開時は継続（ステージ再開始時は頭出し）。スター中は既存のスター曲。Opus非対応・再生失敗時は従来の3面合成BGMにフォールバック。効果音・他面BGMは変更なし。
- 再生成: `ffmpeg -i <原曲MP3> -map 0:a:0 -map_metadata -1 -vn -c:a libopus -b:a 64k -vbr constrained -application audio -compression_level 10 assets/stage03-bgm.ogg`

## v0.77 — 芋ドロップ
- 敵撃破時、既存の永久強化アイテム・くそまほうなどを落とさなかった敵は芋を1個ドロップ。飛行敵・穴の上でも最寄りの安全な足場上に置く。花の最後の1体や3面中ボスが魔法を落とす場合は芋を重複ドロップしない。
- 2〜10面のマップ固定配置は14→7個。1面14個は維持。芋の取得スコア+2・声回復+5・既存のボーナス抽選は変更なし。リトライ時は通常の初期配置に戻る。

## v0.78 — 3面中ボス強化
- うんこ中ボスHP3→10。ジャンプ間隔1〜2秒、声攻撃間隔1〜3秒（初回・以降ともランダム、ゲーム進行時間基準）。
- 声攻撃を茶色・半サイズの「ｳﾝｺｰ」に変更。既存ヴリヴリブーと同じ速度・最大射程・地形追従。文字データは半角のまま、描画時は既存の日本語グリフを横方向に縮め、OS依存の半角フォント代替を回避。声エネルギーは無制限。

## v0.79 — 素材整理と小規模リファクタ
- v0.78の未参照旧画像3枚を現行ツリーから除去。Git履歴に残す。PNG主アトラスは完全可逆再圧縮を中間コミットに保存した上で、現役PNG5枚をロスレスWebPへ変換し、配信ツリーに二重保持しない。
- FFmpeg復号RGBA比較では全てのαとα>0のRGBが一致。Chrome Canvasではα一致・不透明元画素一致。背景合成・縮小・反転時の8bit各色差は最大1（半透明画素の丸め差）。寸法・タイル座標・アニメーション・ゲームロジック・BGM・フォントは維持。
- 声ボタン長押し分類、弾の衝突矩形、2面/3面報酬処理の重複だけを共通化。ゲームバランス変更なし。
- PNG原本は v0.78（ecab494）から復元可能。主アトラスを更新する場合は `powershell -File tools/repack_sprite_atlas.ps1 -Source <original.png>` で検証し、`ffmpeg -i <original.png> -frames:v 1 -c:v libwebp -lossless 1 -compression_level 6 -quality 100 -pix_fmt bgra <new.webp>` で別名出力、画素比較・実ブラウザテスト後に差し替える。覚醒素材などの既存PNG生成ツールは入力素材作成用として維持。
- v0.78との素材比較: `node tests/asset-equivalence.mjs`（ローカルGit履歴・Chromeを使用。このセットの作画を変更する場合は意図した更新として新基準を設定する）。

## v0.80 MVP — 3面 歌唱同期型の中ボス

- 既存Opus音源（263.56秒）と事前取得した歌詞タイミングを使用。72語句の攻撃・93区間の口パクを `assets/stage03-lyrics.js` に格納。実行時に外部APIは使わない。
- 1語句につき1発、2〜7文字、最短1.4秒間隔、最大同時2発。従来の茶色・半サイズ・射程・地形追従・空中水平・1発1ヒット・バリア・撃破時消去を維持。口元から発射し、楽曲中は既存の声SEを重ねない。
- BGMの `HTMLMediaElement.currentTime` が正本。ゲームのヒットストップ中もBGMは進行し、450msを超える進み・シーク・再開・ループでは過ぎた攻撃を捨てる。ミュートは音量だけを消し、攻撃のタイミングは変えない。スター・ポーズ中はBGMと歌唱発射を一時停止。旧音声API・音源非対応・読込異常・音源長不一致時は従来の声攻撃へフォールバック。
- インスト区間では歌詞弾を撃たず、既存ジャンプと接触ダメージを維持。全歌詞の攻撃化はしない。口形状は簡易開閉で、母音認識は実施しない。
- テスト：`node --test tests/audio.cjs tests/song-sync.cjs`、`node tests/logic.cjs`、`node tests/visual-smoke.mjs`。

## v0.81 — デカうんこ 全歌詞攻撃

- 全40行・42発（カタログ全歌詞と文字単位で一致）を発声開始に合わせて1行ずつ1発。構成指示[Chorus]等は除外、行内の全角スペースを保持。最短1595ms。「ウンコー　ウンコー」の2行だけは一語ずつ2発、旧クールダウン・同時発射上限による歌詞欠落を廃止。戦闘範囲外とシーク等で過ぎた歌詞は再送しない。
- 茶色の文字弾を24px→36px（1.5倍）に拡大。当たり判定・地形追従も比例拡大。射程・速度・HPは維持。
- 中ボスの表示名を「デカうんこ」に変更。

- 歌詞カードにないアウトロの歌唱は、Sunoの音源聴取解析の概算時刻を使って別配列に6発追加（全48発）。時刻・音節は暫定推定であり、実際の耳による同期確認後に微調整可能。

## v0.82 — 配信音源とリズムジャンプ

- Cloudflare PagesでOggがRange非対応のため曲長Infinityとなり、再生中でも同期待ちになる不具合を修正。固定バージョンの音源長263.56sで補完し、有限の曲長が取得できる場合は実値を優先。
- Sunoの音楽解析317拍（平均72.3BPM）を使用。地上にいるデカうんこが拍で描画高の1/10（約14.4px）小ジャンプ。既存大ジャンプ優先、空中・ポーズ・シークで拍の繰り返しはしない。

- Test: `node tests/stream-sync.mjs` (Range-free HTTP, real mobile Chrome; Infinity, first lyric, beat hops).

## v0.83 — 文字攻撃の視認性と逐字発射

- デカうんこの歌詞は歌詞カードの空白で分割（繰り返しの例外と暫定アウトロは維持）。フレーズ内部の開始時刻は既存の発声区間に基づく推定。主人公の声と同じ48px、明るい茶色の塗りと濃茶の縁取り。
- 主人公の声は移動距離に応じて一文字ずつ出現。地上の地形追従、空中直進、消費エネルギーと一攻撃一ヒットを維持し、発射済み文字だけ衝突判定。主人公より背面に描画。

## v0.84 — 敵ドロップの落下と声攻撃の地形追従

- 敵を倒すと、芋・永久強化4種・中ボスの魔法報酬が撃破位置の中心から重力で落下。床・足場・坂の上面に画像下端を合わせて停止する。穴に落ちた場合は近くの安全な地面または足場へ救済する。固定配置アイテム、排他的魔法スロット、取得済みの強化、撃破報酬数は従来通り。
- 中ボスの表示名を「デカうん◯」、HPを16に変更。
- 主人公・中ボスとも空中発射は発射時の高さから水平に進み、壁に当たると地上発射同様に最大90°を上り、下り20°・穴は従来のルールに従う。壁際の発射開始位置を補正し、通過不能な障害のみで消滅。主人公の射程・消費は維持、中ボスは1.5画面を最大とする（スクロール外でも消滅）。
- 16回の踏みつけによる撃破、通常装備を用いた操作による撃破、全歌詞同期の回帰テストを追加・更新。
- 声・魔法共通の残量ゲージ名称は「ENERGY」に統一。装備に応じた発射ボタンの名称とチャージ量表示は維持。
- 敵撃破時のENERGY自動+1回復を廃止。芋の取得で+5回復（バリア中は回復なし）は維持。

## v0.85 — HUD・操作案内・安全なタイトル復帰

- 操作案内を画面上部の余白に移動し、右下の重複バージョン表示を廃止。ゲーム中のコンティニュー・Rの案内は非表示。Rの即時リスタートを廃止し、ポーズ専用のタイトル復帰にはキャンセルが初期フォーカスの独立確認画面と350msの連打ガードを設ける。ゲームオーバー時のコンティニューは従来通り。
- HP・ENERGY・スコアと魔法スロットのHUDを一枠に統合。ステージと中ボスHUDを右側に配置。最大HPアップは金縁メダルとハート＋プラス印に刷新。取得条件、最大HP増加・全回復の効果、スマホの操作ボタン配置は維持。
- 敵撃破時は通常報酬とは独立して5%の確率で1HP回復ハートを追加ドロップ。撃破位置から自然落下し、HP満タン時は取得せず残る。最大HPアップや既存の芋・強化報酬とは別。
- コンティニュー時は最大HP5以上なら−1、4以下なら不変（3は増えない）。初期値3・上限8は維持。HUDと回復ハートは白い輪郭と立体的な色合いで明瞭化。


## v0.86 — 入力競合制御・ゲームパッド

- 入力状態をデバイス別に分離し、競合する方向・チャージの優先順位を明示。ポーズ中の入力と古いキャプチャを遮断。
- HUDの有効HPを #ff0000 に変更し白縁を維持。
- 追加回帰: Node.js 22以降とChromeで node tests/input-smoke.mjs。Chromeのタッチ・キーイベントと標準Gamepad APIのモックを組み合わせて検証する。実機コントローラーのOS／ブラウザ接続検証は別途必要。

## v0.87 — 死亡演出・歌詞弾

- 死亡した時点でゲーム進行と入力を止め、被弾演出を1.5秒表示してからゲームオーバー画面に切り替える。
- デカうん◯の歌詞弾を主人公の声攻撃と同様に逐字表示する。フレーズごとの発射タイミングと1.5画面の文字到達範囲は維持。

## v0.88 — ホッパーのツノ

- ホッパーのツノを固定三角形から曲線・陰影付きCanvas描画に変更。8アニメーションフレームの頭頂座標および反転に追従し、当たり判定・移動仕様は変更しない。

### v0.89

- Stage 4 linked defeat: freeze gameplay and input, pan to runner centered in the viewport, accident (0.45s) then soul/fade (1.3s total), spawn both rewards, hold briefly and pan back before unlocking input. Pause freezes the sequence; retry resets it.
- Paper piles: maximum 100 simultaneously present (not total throws); pickup/fall frees a slot. Paper sprite and collision size increased 1.2x.

Stage 4: linked runner (10 HP) and runaway toilet (12 HP), chase/jump/sky respawn, wipe/throw at damage or catch, paper contact drains 5 ENERGY (no HP damage), paper falls into holes, both disappear when either is defeated. Rewards: barrier and MAX HP+1. Stage 4 uses local Ogg Opus 64 kbps music. The two sprite atlases preserve their approved cell sizes, pivots and paper crop. Initial chase activates near the encounter; movement and timings remain subject to playtesting.

## v0.90 - Clear screen input

- Clear screen has one action only (next stage, or restart after the final stage); the game-over Continue option is unchanged.
- Enter and the central pointer/touch action advance immediately. Standard gamepad upper face and Start/Options, keyboard Z/I/X/Space advance after a 1000 ms guard. Early or held/repeated presses are discarded, not queued. The upper face button remains unused during gameplay.

## v0.91 - Game-over menu navigation

- Continue is initially selected on stages 2-10; stage 1 has only restart. Visible focus follows keyboard arrows/WASD/Tab or the standard gamepad left stick/D-pad. Enter/X/Space and the upper face button or Start/Options confirm the selected button. Held stick input across death is ignored until a new direction; touch/click and C continue retain their behavior.

## v0.92 - Dounkos phase II crystal

- Final boss HP 12; awakening triggers at HP 6. The original phase I staff attack remains.
- Phase II alternates the normal aimed shot with a crystal charge: crystal rises 84 px over 1 second, fan telegraph, then seven separated gravity-affected cartoon projectiles. Aim locks before release, crystal regenerates over 2 seconds. Projectiles disappear on player/terrain contact or timeout; barrier, invulnerability, pause and boss defeat retain their existing behavior.

## v0.93 - Goal art

- All stages use the same gold-mounted, animated swallowtail GOAL flag with the stage accent and a portal halo. Boss-locked stages show a luminous, gold-edged red barrier with a lock emblem.
- Display only: goal positions, gate collision coordinates, boss conditions, score, and stage transitions are unchanged.

## v0.94 - Bats from stage 6

- Existing flyers on stages 6–10 get procedurally animated scalloped bat wings, pointed ears and a bat face; their movement, hitbox, HP and beam behavior are unchanged. Earlier stages retain the old design.
- One new screw bat per stage 6–10: HP 1, score 4, no beams. It telegraphs a fixed diagonal dive with a ground/ledge shadow (850 ms), spins down (540 ms), rests (700 ms) and returns (650 ms). The selected trajectory must be terrain-clear and land on a real surface; no target in a hole. Stomp/shot/voice and standard drop rules apply.


## v0.95 — ステージ6車両ステージ
- ステージ6のみIBO-06搭乗。連続した起伏地形に車体傾斜が追従、小岩・樹木で装飾、丘を挟むボス戦。浮き床は撤去。紫の無人機とWispはミアのCanvas素材を使用。
- 左右移動、上下で砲塔表示角、I/ZでSHOT、P/S/B/Vまたは右側のSAMボタンで対空アクション。ステージ6ではくそまほう・ジャンプ操作を無効とする。ゲームパッドは左スティック上下左右、既存のSHOT/声/ジャンプ位置を再利用。
- 画面縮小・カメラ移動はステージ6専用。ステージ7から従来操作・描画に復帰。ゲーム独自の演出であり物理シミュレーションではない。

- ステージ6の地形はゲーム内の接地エフェクトで浅く変化する。描画と足元は同一地形データを参照し、リトライで初期化。

- 地形の起伏を増やし、主砲の描画と弾体の出現位置を整合。ミアの弾体・SAM・命中/大爆発のCanvas素材を使用。Wispの落下攻撃は予告付き。SAMは固定カーブのゲーム演出で飛行敵を1機ずつ対象とし、1画面ぶんで消える。

- ステージ6「火山戦線」では ENERGY 100 で開始し、移動・被害で減少する。補給箱は敵撃破時に稀に出現し ENERGY を10回復（上限100）。0でゲームオーバー、リトライ時に100へ復帰。通常HPは維持する。
- 噴火による自然落下岩は敵味方に一度ずつ接触ダメージを与え、地上の岩・残骸はゲーム内で踏み固められる。
- 前半の敵5体出現・1秒後の5体増援から2秒後に制作者の録音を加工した「イボジッチボイス」（Opus 32kbps・モノラル、2.70秒）を一度再生。ポーズ・ミュート・リトライに対応し、音声終了の5秒後にキレジッチが参戦し、敵が10体未満なら3体増援。その後は既存の楽曲へ切り替える。トランシーバーは廃止。原録音はリポジトリに含めない。

- Stage 6: flying sprite crowds use multiple rows, variant spark art, volcano debris (up to four per eruption, first landing at 3.6 seconds, existing debris cap), smaller wreck terrain rise, and continued eruptions after boss defeat. Death stops gameplay updates before a supply can be collected.
- Campfire ending: eight lines with color/alignment by speaker, joyful hops, Stage 3 recording at 60% of its usual game volume, skip controls and clear guard. Stage 7 onward, Kire follows as a separate companion; shared enemy damage eligibility prevents false hit effects.
- Release QA (2026-12-31): owner completed PC playtests of Stages 6 and 10 and approved release after the two review fixes. The old fixed-input clear routines are retained as automated diagnostics; they previously failed with the new stage/companion design. The explicit PowerShell setting `$env:RUSH_MANUAL_CLEAR_STAGES='6,10'` substitutes the owner's manual QA for only those two routines; they print SKIP, never PASS. All remaining logic assertions and individual visual/audio tests must pass. Without manual evidence, leave the variable unset.


## v0.96 - Stage 6 gameplay polish

- Reuse the existing golden impact artwork as a brief player vehicle flash.
- UFO light effects use three existing screen lanes simultaneously. The half-health boss event introduces one UFO and one Wisp only once from the left.
- Kire's Stage 6 support cooldown is 2.016 seconds and the in-game damage value is 3; Stage 7 onward is unchanged.
- Falling volcanic obstacles disappear when they overlap the existing action sprites. No change to the existing selection logic. Wreck terrain rise is 5 pixels; ordinary rocks and terrain limits are unchanged.
- Versioned Stage 6 script links prevent older cached artwork from mixing with this release.
- Release QA (2026-12-31): the owner confirmed the newest local Stage 6 clear and approved publishing. Stage 10 gameplay source is unchanged from the previously owner-verified v0.95. Both old fixed-input clear diagnostics remain failing when run without substitution; `RUSH_MANUAL_CLEAR_STAGES=6,10` explicitly skips only those two checks and does not count them as automated passes.


## v0.97 - Stage 6 touch accessibility and Stage 7 boss

### Stage 6 touch-interface layout and accessibility

- Keep the existing 960 x 540 logical canvas. On coarse-pointer/touch screens, reserve the left and right bottom corners for the existing controls and place both status panels in the bottom-center gap (x=270..690, y=380..522). Keep desktop HUD positions unchanged.
- Use `tank6ViewY(zoom, touch)` as the single vertical projection for the main scene and sprite entrances. Touch offset is 120 logical pixels; desktop has no subtraction. Changing camera zoom, offset, HUD size or CSS controls independently can hide airborne sprites or cover controls. Check both .78 and .58 zoom, including dense three-row sprite scenes and 932x430 / 480x270 landscape viewports.
- The Stage 6 companion support interval is 1.5 seconds for touch operation only, 2.016 seconds for keyboard/connected standard gamepad. Touch-only defense is 1.25x (damage divided by 1.25; precise tenths of ENERGY, integer HUD). Movement energy cost is unchanged. The single boss half-health reinforcement event is consumed without spawning on touch operation, even if input later switches. The Stage 7 onward companion logic is not modified.
- A desktop-sized screenshot alone is not a mobile visibility test. `tests/input-smoke.mjs` checks actual Chrome layout and input substitutes. Real-phone playability still needs manual QA.

- Stage 6 boss arcade scoring for all input types: core 10, side module 5, hull and remaining parts 3.

### Stage 7 boss
- Unkocopter Robot: 12 HP; 4-frame left/right walk and 6-frame hatch animation. The supplied 128x192 and 192x192 cells use the same 0.66 draw scale. The supplied 128x128 propeller atlas is drawn at 50.82px per cell (+10% over 46.2px).
- Stage-specific authored cartoon paths, up to twenty cartoon sprites (including off-screen sprites); Kire companion is stunned for 3 seconds on contact. The gate is locked until the boss is defeated. No changes to other stages' characters.

- Robot reuses the player barrier visual: blocks game damage for 1.2s when approached, with 2.8s recovery. Guard interrupts an unfinished hatch animation when the player gets close; 2.8s recovery remains. Stun stars orbit above the companion.

- Stage 7 uses authored two-dimensional art regions for varied curved sprite animation; an ibo shot overlapping a flying sprite removes it. The robot barrier itself still expires by time.

- Three standby sprites wait in the stage 7 sky once per attempt; their 120-second lifetime begins when the encounter starts. Timed expiry displays a cartoon burst.

- From stage 7 onward, ordinary enemy sprite contact with Kire causes a 1-second stun; copter contact causes 3 seconds. Existing longer stun time is retained. Stage 6 remains unchanged.

- Stage 7 music: supplied Game Loop MP3 trimmed to 1.600–34.000s (32.4s loop); supplied victory logo (10.68s) plays once on boss defeat; 2s gap and 2.4s fade into procedural stage music. Both assets Opus 64kbps. Pause/retry/stage transition retain the existing music lifecycle.

- Close-range front-side panic animation uses 600ms hatch timing and a straight, non-rising cartoon sprite sequence. Global sprite cap 20 checked both before and after hatch animation.

- On reaching the boss-side stretch, pre-existing left-side airborne sprites can take a staged rear sweep (up to two at once, staggered by 1.2s), then return to their normal cartoon animation. No extra sprites are spawned by the cue.

- Release QA (2027-01-01): 22 individual tests, general logic regression, Chrome input/visual regression and dedicated Stage 7 visual/audio browser suites passed. The legacy Stage 6 and 10 fixed-input clear checks used the previously approved manual QA substitution; they reported SKIP. A complete unassisted Stage 7 human clear of this exact revision was not confirmed; the owner was informed and explicitly approved this Push.


## v0.98 — コードレビューに伴う修正

- 恒久強化の取り逃し救済、ボス被弾後500msの無敵と接触分離、録音BGMの次回試行限定再ロード。
- README冒頭を最新仕様に整理し、過去の変更履歴は維持。
- 追加回帰テストは tests/review-fixes.cjs と tests/audio.cjs。ステージ3・7・10の通常入力によるボス撃破検査に合格（残HP 2・3・1）。実Chromeの描画・入力・ステージ7描画/音声の4スイートも合格。ステージ6の旧固定入力クリアのみ、既存の実機確認による明示的なSKIP。
