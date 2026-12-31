# いぼ次元ラッシュ — v0.88

スマートフォン横持ちとPC向けの、ブラウザ2Dアクションゲームです。
リポジトリ一式を配置して `index.html` を開きます。主アトラスは `ibojigen_sprite_atlas.webp`。外部ライブラリは不要で、Cloudflare Pages・GitHub Pages・ローカルでも動作します。

## 操作

- PC: ← → / A D 移動、Space / X ジャンプ
- 声アイテム取得後: P / S / B / V 声攻撃
- 通常弾アイテム取得後: I / Z 通常弾
- Esc または画面の一時停止: ポーズ／再開。ポーズ中の「タイトルに戻る」は確認ダイアログを経て実行。
- 死亡後は1.5秒間、操作・ゲーム進行を停止し、被弾演出を表示してからゲームオーバー画面を開く。
- ゲームオーバー時: C または画面の「コンティニュー」で現在ステージから再開
- クリア画面: I / X または画面ボタンで次のステージへ
- スマートフォン: 横持ち。左側スティックで移動、右側ボタンでジャンプ・声攻撃・通常弾

- ゲームパッド（ブラウザの Standard Gamepad mapping 対応機器）: 左スティック左右／十字キー、下ボタンでジャンプ、左ボタンでSHOT、右ボタンで声／魔法（長押し）、中央右（＋／Options／Menu）でポーズ・再開、タイトル開始、次ステージ、コンティニュー。上ボタンは未使用。SwitchはB/Y/A、PSは×/□/○、XboxはA/X/Bに相当。
- 競合する入力はゲームパッド＞キーボード＞タッチ。異なるアクションは併用可。声攻撃の競合時は下位のチャージをキャンセルし、再押下が必要。ポーズ中のゲーム入力は無効、解除後は押し直す。タイトルに帰ったときは「あそぶ」にキーボードフォーカスを戻す。
- 接続直後に押されているボタン・スティックは一度離す。未標準マッピングのパッドは対象外。機種・OS・ブラウザによって対応状況が異なる。

コンティニューではSCOREが0に戻ります。解禁済みのいぼ弾・おなら攻撃と、取得済みのジャンプ力アップ・いぼ射程アップは維持し、最大HPが5以上の場合だけ1減り、4以下はそのままです。変更後の最大HPまで回復して再開します。「ステージ1から」は別のプレイとして初期装備に戻ります。ハイスコアはブラウザに保存されます。

## アイテムと得点

### SCORE

- 芋取得: +2
- 敵撃破: 敵の種類・攻撃能力に応じて +1〜+4
- ステージクリア: +10

SCOREは10ステージを通して累積し、BEST SCOREとしてブラウザに保存されます。

### 芋

マップ上で拾える得点アイテムです。

- 声アイテム取得後は、声エネルギーを+5回復
- 取得ごとに1%で大きなハートが出現
- 累計10個ごとに50%でスターが出現

### 声アイテム

最初に倒した敵が落とします。取得すると声エネルギーが50になり、最大値は100です。

- プ: 消費8、短射程
- ス〜: 消費12、中射程
- ブリブリ: 消費20、長射程
- ヴリヴリブー: 消費30、最長射程

エネルギーが足りないときは攻撃できず、「プス」という小さな失敗音と白いフォグが出ます。

### 通常弾アイテム

開始時は通常弾を使えません。ステージ2で弾を撃つ敵を倒すと金色の玉が出現し、取得すると通常弾が解禁されます。

通常弾は横方向の射程制限はなく、重力0.20で落下します。

### その他

- ハート: HPが減っているとき、HPを1回復
- 大きなハート: 最大HPを1増やし、全回復
- スター: 約8秒間無敵。敵に触れるだけで通常敵を倒せます

## ステージと敵

全10ステージです。1〜5面の配置と5面のボスは従来どおりです。6〜9面は通常敵のみ、10面にはドウンコスが出現します。

- 通常敵、ツノ付きの跳躍敵、飛行敵が出現
- ツノ付きの敵は踏みつけでは倒せず、接触するとダメージ
- 後半ステージでは敵が通常ビームを撃つ
- 7面と9面に盾ロボット。正面のいぼ弾を弾き、背後からの弾・踏みつけ・おなら攻撃は有効です。
- 8面と9面に急降下する飛行敵。地面に影が出てから、その場所へ降下します。両者とも通常ビームは撃ちません。
- ステージ5にはHP3の青いボスが出現
  - 通常ビームと、赤い長距離レーザーを薙ぎ払う攻撃を使う
  - 撃破するまでゴール前の封鎖が消えず、クリアできない
  - 被ダメージ後は短時間点滅して無敵になる
  - 体当たりではボスはダメージを受けず、主人公が大きくノックバックする

- ステージ10のドウンコスはHP12、HP6で覚醒。杖の発光で予告し、発射の250ms前にプレイヤーの位置へ照準を固定。点線で狙いを示し、杖を振り下ろすとその位置へ回転するウンポミサイルを発射します。発射後の追尾はありません。
  - 通常弾・声攻撃・上からの踏みつけでダメージを与えられます。横からの接触はノックバック。
  - 撃破まではゴールが封鎖され、撃破時に残弾が消えます。

## デバッグモード

タイトルの「テストプレイ」→ 1〜10面を選択 →「ここから開始」。強化ありを外せば初期装備でも試せます。テストランのスコアはBEST SCOREに保存されません。通常の「あそぶ」は1面から始まります。

- Ctrl + D: デバッグモードのON/OFF（HUDに`[DEBUG]`表示）
- デバッグモード中に F: 声攻撃・通常弾を解禁し、HPと声エネルギーを全回復
- デバッグモード中に 1〜9・0（10面）: 対応するステージの最初から開始

## 構造と素材

ゲーム本体は `index.html`、音は `audio.js`。ブラウザのゲーム処理は2D Canvasのままで、3Dモデルは読み込みません。

- `SPRITE_ATLAS`: スプライトアトラス仕様
- `SPRITE_TILES`: 主人公・敵の16フレーム
- `KOE_TILE`: 声エネルギー水筒アイテムの領域
- `SHOT_RANGE_TILE`: 通常弾射程アップアイテムの領域
- `JUMP_UP_TILE`: ジャンプ力アップアイテムの領域
- `DRIED_POTATO_TILE`: 芋（声エネルギー回復）の領域
- `themes`: 各ステージの背景色と音楽
- `buildLevel`: ステージの配置
- `makeEnemy`: 敵・ボスの初期値

ゲーム用アトラスは8列×3行、実画像サイズ1024×576です。3行目の先頭4セルに、声・通常弾射程アップ・ジャンプ力アップ・芋の各アイテムがあります。描画範囲は `index.html` の各 `*_TILE` 定数に記録されています。芋はプレイヤーと同じ描画縮尺の0.5倍（約34×24px）で表示し、表示画像の下半分を取得判定に使います。配置数は1面14個、2面以降7個です。

PowerShellで次を実行すると、アトラスの寸法と使用セルを検証できます。

```powershell
powershell -File tools/repack_sprite_atlas.ps1
```

### 追加の2D素材

- `assets/shield-robot-sprites.png`：キレ次元ラッシュの量産型雑魚ロボ（`noa_biped.glb`）に新規の金属盾を持たせ、Blenderで2D化。128 pxセル、左向き。待機1・歩行6コマ。

- `assets/dounkos-sprites.png`：キレ次元ラッシュのドウンコス（`dounkos-rigged.glb`）を斜め横からBlenderでレンダリング。128 pxセル、左向き、原点 (64,119)。上から待機1・歩行8・詠唱12コマ。詠唱は1.875秒、発射位置は0.875秒時点の `StaffTip` から計算。
- `assets/unpo-crystal.png`：SHOOTの [ウンポク・ワッスのクリスタル](https://github.com/ibojitch/shoot/blob/fc68aa661fe13c771d6893a6c0197d47df4a09d3/crystal_unpo_projectile.glb) をBlenderで8方向レンダリング。64 pxセル。

## 検証

次のコマンドで、ゲームロジックの自動テストを実行できます。

```powershell
node tests/logic.cjs
```

構文、操作、10ステージ進行、SCORE・ハイスコア、アイテム解禁、声エネルギー、敵ビーム、スター、ステージ5・10ボス、発射タイミング、デバッグ操作などを確認します。

自動テストはDOM/Canvasを代替して実行するため、実際のブラウザ描画、スマートフォン操作、音の聞こえ方は保証しません。公開前にはPC・スマートフォンでの試遊確認をおすすめします。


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
