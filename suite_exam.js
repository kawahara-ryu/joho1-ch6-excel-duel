/**
 * 共通テスト実戦演習 ＆ LegoSuite 全マシマシ統合モジュール
 * 対象: （6章体験型）エクセル猫の電脳決闘
 * ポータルID: ch6-duel（完全同期）
 */
(function initCh6DuelSuite() {
    if (typeof LegoSuite === 'undefined') return;

    const sound = (typeof LegoSoundEngine !== 'undefined') ? new LegoSoundEngine() : null;
    const APP_ID = 'ch6-duel';
    const PASSCODE = '絶対参照を付け忘れて宇宙まで吹っ飛んだ数式';

    let suiteScore = 0;
    const syncStampIfReady = () => {
        if (typeof LegoUI !== 'undefined' && LegoUI.recordStamp) {
            LegoUI.recordStamp(APP_ID, {
                title: 'エクセル猫の電脳決闘',
                chapter: 6,
                charName: '電脳格闘エクセル猫',
                bestScore: Math.max(1800, suiteScore),
                rank: suiteScore >= 2400 ? 'SSS' : 'AAA',
                passcode: PASSCODE
            });
        }
    };

    const suite = LegoSuite.create({
        appId: APP_ID,
        appTitle: 'エクセル猫の電脳決闘',
        chapter: 6,
        unitTitle: '表計算（関数・絶対参照・複合参照＆IF分岐）',
        charName: '1P ハッカー猫＆徹夜ハムスター',
        mascotSrc: './fighter_hacker.jpg',
        mascotQuote: 'オートフィルする前に固定したい列・行へ $ をロックしろニャ！',
        passcode: PASSCODE,
        sound,
        getScore: () => suiteScore,
        addScore: (pts) => {
            suiteScore += pts;
            if (suiteScore >= 1200) syncStampIfReady();
        },
        onMiss: () => {},
        jobLadder: [
            { minScore: 0, title: '相対参照ビギナー猫' },
            { minScore: 1000, title: 'ドル記号コンボ使い' },
            { minScore: 2200, title: '複合参照マスター' },
            { minScore: 3400, title: '電脳シート格闘王' }
        ],
        cramFormulas: [
            { head: '範囲記号 : と ,', body: 'A1:A5 ＝ A1からA5の連続5セル ／ A1,A5 ＝ A1とA5の2セルのみ！' },
            { head: '相対 vs 絶対参照', body: 'B6＝コピーで自動移動 ／ $B$6＝列も行も完全固定（税率・定数セルに必須！）' },
            { head: '複合参照の極意', body: '$A2＝列Aだけ固定（右コピーOK） ／ B$1＝行1だけ固定（下コピーOK）' },
            { head: '主要関数の書き方', body: 'IF(条件, 真, 偽) ／ COUNTIF(範囲, 条件) ／ AVERAGE は空欄を除外し0は含む！' }
        ],
        diagnoseMistake: (q) => {
            if (['ア', 'イ', 'ウ'].includes(q.label)) {
                return { id: 'range_op', name: 'コロン・カンマ＆関数記号うっかり症', tip: '連続範囲は「:（コロン）」、飛び地指定は「,（カンマ）」！数式先頭は半角 =！' };
            }
            if (['エ', 'オ'].includes(q.label)) {
                return { id: 'abs_ref', name: 'ドル記号ロック忘れ爆発病', tip: 'コピーしても動かしたくない列文字・行番号の「直前」に $ を付ける！' };
            }
            return { id: 'if_mix', name: '複合参照・IF条件読み違え症', tip: '2次元表の左上セルは「左見出し＝$列」「上見出し＝$行」をロック！' };
        },
        problemSets: [
            {
                shortName: '類題1（基本）：スプレッドシート数式・範囲指定 ＆ 絶対参照',
                badge: 'シート画面モック表・主要関数早見表（全7空欄）',
                rescueSteps: [
                    { head: 'STEP 1：範囲指定の鉄則', body: '数式先頭は半角 <b>=</b>。連続範囲はコロン <b>:</b>、飛び地2セルだけはカンマ <b>,</b>！' },
                    { head: 'STEP 2：絶対参照 $B$6', body: 'C2をC3・C4へ下コピーするとき、税率セルB6だけ動かしたくないので <b>$B$6</b> で固定！' },
                    { head: 'STEP 3：関数の重要挙動', body: '条件一致の件数は <b>COUNTIF</b>。AVERAGEは<b>空白セル除外・数値0は含む</b>！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        表計算ソフトで数式を入力するときは、必ず先頭に半角の <span class="ls-blank-chip" id="ls-chip-0">ア</span> を付ける。<strong>図1</strong>のセルB5で「B2からB4までの連続した3セルの合計」を求めるには、範囲指定記号として <span class="ls-blank-chip" id="ls-chip-1">イ</span> を用いて <code>=SUM(B2:B4)</code> と記述する（カンマで区切るとB2とB4の2セルだけの合計になる）。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">⚔️ 図1：決闘用スプレッドシート画面モック（セルC2をC3〜C4へ複写）＆ 表1：主要関数</div>
                        <div class="ls-img-figure">
                            <img src="./hero_duel.jpg" alt="エクセル猫の電脳決闘" class="ls-img-thumb">
                            <div style="flex:1;min-width:220px;">
                                <div class="ls-mini-note" style="margin-bottom:5px;font-family:monospace;">fx 数式バー(C2): =B2*(1+［ウ］)</div>
                                <table class="ls-table">
                                    <thead><tr><th>行＼列</th><th>A（商品名）</th><th>B（税抜円）</th><th>C（税込円）</th></tr></thead>
                                    <tbody>
                                        <tr><td>1</td><td>商品名</td><td>単価</td><td>税込価格</td></tr>
                                        <tr><td>2</td><td>ちくわ</td><td>100</td><td class="hl-blank">110 (式入力)</td></tr>
                                        <tr><td>3</td><td>またたび</td><td>300</td><td>(C2を複写)</td></tr>
                                        <tr><td>4</td><td>高級缶</td><td>500</td><td>(C2を複写)</td></tr>
                                        <tr><td>5</td><td>合計</td><td>=SUM(B2［イ］B4)</td><td>=SUM(C2:C4)</td></tr>
                                        <tr><td>6</td><td>消費税率</td><td class="hl-blank">0.10</td><td>← 固定セル!</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <table class="ls-table" style="margin-top:8px;">
                            <thead><tr><th>関数名</th><th>役割と注意点</th></tr></thead>
                            <tbody>
                                <tr><td>AVERAGE(範囲)</td><td>平均を計算（<strong>空白セルは除外</strong>、数値の0は個数に含む！）</td></tr>
                                <tr><td class="hl-blank">［カ］(範囲, 条件)</td><td>指定範囲の中で条件を満たすセルの<strong>個数</strong>を数える</td></tr>
                                <tr><td>ROUND(数値, 0)</td><td>小数第1位を四捨五入して整数へ丸める</td></tr>
                            </tbody>
                        </table>
                    </div>

                    <p class="ls-passage-text">
                        次に、セルC2に税込価格の数式を入れ、C3・C4へコピー（オートフィル）する。各商品の単価B2は行に合わせてB3・B4へ変化させる一方、セルB6の消費税率は固定するため、C2には <code>=B2*(1+</code> <span class="ls-blank-chip" id="ls-chip-2">ウ</span> <code>)</code> と入力する。このように列と行の両方を固定する指定を <span class="ls-blank-chip" id="ls-chip-3">エ</span> という。仮にC2へ <code>=B2*(1+B6)</code> と誤記したままC3へコピーすると、参照先は <code>B6</code> から <span class="ls-blank-chip" id="ls-chip-4">オ</span> へずれてしまう。また<strong>表1</strong>のとおり、条件を満たすセル個数を数える関数は <span class="ls-blank-chip" id="ls-chip-5">カ</span> であり、<code>AVERAGE</code> 関数は範囲内の <span class="ls-blank-chip" id="ls-chip-6">キ</span> を母数から除外する。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：表計算ソフトで数式を入力する際、先頭に必ず付ける半角記号', opts: ['=', ':', '#', '@'], ans: 0, hint: 'イコール記号を先頭に書かないとただの文字列扱いになるよ！', exp: '表計算の数式は必ず半角の <strong>=</strong> から始めます。' },
                    { label: 'イ', title: '空欄［イ］：「B2からB4まで」の連続したセル範囲を指定する記号', opts: [':', ',', ';', '/'], ans: 0, hint: 'コロン（:）が連続範囲、カンマ（,）が個別列挙！', exp: 'B2<strong>:</strong>B4 はB2〜B4の連続範囲、B2,B4 はB2とB4の2セルのみを指します。' },
                    { label: 'ウ', title: '空欄［ウ］：C2の数式をC3・C4へコピーしても常にセルB6（税率）を参照させる表記', opts: ['$B$6', 'B6', 'B:6', '#B#6'], ans: 0, hint: '列Bと行6の両方の前にドル記号を付けるよ！', exp: '列B・行6の双方を固定する <strong>$B$6</strong> を使えばコピー後も税率セルを参照し続けます。' },
                    { label: 'エ', title: '空欄［エ］：セルをコピーしても参照先が変化しない指定方法（$B$6）の名称', opts: ['絶対参照', '相対参照', '循環参照', '間接参照'], ans: 0, hint: '場所が「絶対」に動かない参照方式！', exp: '行と列の両方を $ で固定する参照を<strong>絶対参照</strong>といいます。' },
                    { label: 'オ', title: '空欄［オ］：C2に相対参照 =B2*(1+B6) と書いたまま1行下のC3へコピーしたときのB6の変化先', opts: ['B7', 'B5', 'C6', 'C7'], ans: 0, hint: '下に1行コピーしたので、行番号だけが +1 されるよ！', exp: '1行下へコピーすると行番号が1増えて <strong>B7</strong>（空欄＝0扱い）へズレてしまいます。' },
                    { label: 'カ', title: '空欄［カ］：指定範囲の中から条件を満たすセルの個数を数える関数（表1）', opts: ['COUNTIF', 'SUMIF', 'VLOOKUP', 'MAX'], ans: 0, hint: '条件(IF)に合うものを数える(COUNT)関数！', exp: '条件に一致するセルの件数を数えるのは <strong>COUNTIF</strong>(範囲, 条件) です。' },
                    { label: 'キ', title: '空欄［キ］：AVERAGE関数で平均を計算するとき、母数（個数）から除外されるもの', opts: ['空白セル', '数値の 0', '負の数値', '小数点数'], ans: 0, hint: '数値の「0」はデータとして数えられるが、未入力の空セルは無視される！', exp: 'AVERAGEは<strong>空白セル</strong>や文字列を母数から除外しますが、数値の0は個数に含めます。' }
                ]
            },
            {
                shortName: '類題2（応用）：2次元複合参照（$A2*B$1）＆ IF分岐フロー',
                badge: '2次元掛け算シート表・IF関数フローSVG（全6空欄）',
                rescueSteps: [
                    { head: 'STEP 1：複合参照の極意', body: '左見出し(人数)は列A固定で <b>$A2</b>、上見出し(単価)は行1固定で <b>B$1</b>！' },
                    { head: 'STEP 2：コピー後の値を検算', body: 'C4へコピーされると <code>=$A4*C$1</code> → 5人 × 竹プラン300円 ＝ <b>1500円</b>！' },
                    { head: 'STEP 3：IF(条件, 真, 偽)', body: '図1のとおり第1引数が条件、真なら第2引数("割引")、偽なら第3引数("通常")！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        <strong>表1</strong>のセルB2に1つの数式を入力し、右と下の全セル（B2:D4）へ一括コピーして「人数 × プラン単価」の料金表を完成させたい。左端の人数（A2）は右へコピーしても列Aを固定し、下へコピーしたときだけ行番号が変わるよう <span class="ls-blank-chip" id="ls-chip-0">ア</span> と書く。同様に上端の単価（B1）は下へコピーしても行1を固定し、右へコピーしたときだけ列文字が変わるよう <span class="ls-blank-chip" id="ls-chip-1">イ</span> と書く。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">🧮 表1：2次元料金表シート（B2をB2:D4へ一括コピー）＆ 図1：IF判定フロー</div>
                        <div class="ls-fig-grid2">
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">表1：人数 × プラン単価 料金表</div>
                                <table class="ls-table">
                                    <thead><tr><th>行＼列</th><th>A(人数)</th><th>B(松)</th><th>C(竹)</th><th>D(梅)</th></tr></thead>
                                    <tbody>
                                        <tr><td>1(単価)</td><td>単価→</td><td>500</td><td>300</td><td>200</td></tr>
                                        <tr><td>2</td><td>1人</td><td class="hl-blank">［ア］*［イ］</td><td>300</td><td>200</td></tr>
                                        <tr><td>3</td><td>2人</td><td>1000</td><td>600</td><td>400</td></tr>
                                        <tr><td>4</td><td>5人</td><td>2500</td><td class="hl-blank">［エ］</td><td>1000</td></tr>
                                    </tbody>
                                </table>
                            </div>
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">図1：割引判定 =IF(C4>=1000, "割引", "通常")</div>
                                <svg class="ls-svg-light" viewBox="0 0 250 124" aria-label="IF関数分岐フロー">
                                    <polygon points="125,10 212,42 125,74 38,42" fill="#fef3c7" stroke="#d97706" stroke-width="1.8"/>
                                    <text x="125" y="40" text-anchor="middle" font-size="9.5" font-weight="800" fill="#92400e">条件: C4 ≧ 1000 ?</text>
                                    <text x="125" y="53" text-anchor="middle" font-size="8.5" font-weight="700" fill="#b45309">(第1引数)</text>
                                    <line x1="62" y1="52" x2="62" y2="88" stroke="#16a34a" stroke-width="2"/>
                                    <line x1="188" y1="52" x2="188" y2="88" stroke="#dc2626" stroke-width="2"/>
                                    <text x="54" y="75" text-anchor="end" font-size="9" font-weight="800" fill="#15803d">真(YES)</text>
                                    <text x="196" y="75" text-anchor="start" font-size="9" font-weight="800" fill="#dc2626">偽(NO)</text>
                                    <rect x="14" y="88" width="96" height="28" rx="6" fill="#dcfce7" stroke="#16a34a" stroke-width="1.6"/>
                                    <text x="62" y="106" text-anchor="middle" font-size="9.5" font-weight="800" fill="#14532d">第2引数: "割引"</text>
                                    <rect x="140" y="88" width="96" height="28" rx="6" fill="#fee2e2" stroke="#dc2626" stroke-width="1.6"/>
                                    <text x="188" y="106" text-anchor="middle" font-size="9.5" font-weight="800" fill="#991b1b">第3引数: "通常"</text>
                                </svg>
                            </div>
                        </div>
                    </div>

                    <p class="ls-passage-text">
                        このように列または行の片方だけを固定する参照方式を <span class="ls-blank-chip" id="ls-chip-2">ウ</span> という。正しく数式をコピーしたとき、セルC4に表示される金額は <span class="ls-blank-chip" id="ls-chip-3">エ</span> 円である。さらに<strong>図1</strong>の判定式 <code>=IF(C4&gt;=1000, "割引", "通常")</code> の結果は <span class="ls-blank-chip" id="ls-chip-4">オ</span> となる。また、同じ条件式でセルB4（2500円）とセルD2（200円）を判定したとき、結果が「通常」になるのは <span class="ls-blank-chip" id="ls-chip-5">カ</span> である。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：人数セルA2を「列Aだけ固定・行は可変」にする複合参照', opts: ['$A2', 'A$2', '$A$2', 'A2'], ans: 0, hint: '列文字 A の直前だけに $ を付けるよ！', exp: '右コピーでも列Aを固定し、下コピーで A3, A4 に変わる <strong>$A2</strong> が正解です。' },
                    { label: 'イ', title: '空欄［イ］：単価セルB1を「行1だけ固定・列は可変」にする複合参照', opts: ['B$1', '$B1', '$B$1', 'B1'], ans: 0, hint: '行番号 1 の直前だけに $ を付けるよ！', exp: '下コピーでも行1を固定し、右コピーで C$1, D$1 に変わる <strong>B$1</strong> が正解です。' },
                    { label: 'ウ', title: '空欄［ウ］：列または行の片方だけを $ で固定する参照方式の名称', opts: ['複合参照', '絶対参照', '相対参照', '直接参照'], ans: 0, hint: '絶対参照と相対参照を「複合」させた指定方法！', exp: '列または行の片方だけを $ 固定する方式を<strong>複合参照</strong>といいます。' },
                    { label: 'エ', title: '空欄［エ］：表1でB2の数式 =$A2*B$1 をコピーした後のセルC4の計算結果（円）', opts: ['1500', '600', '1000', '2500'], ans: 0, hint: 'C4では =$A4*C$1 となり、5人 × 竹プラン300円！', exp: 'C4は 5 × 300 ＝ <strong>1500円</strong> となります。' },
                    { label: 'オ', title: '空欄［オ］：C4=1500のとき、図1の式 =IF(C4>=1000, "割引", "通常") が返す文字', opts: ['割引', '通常', '1000', 'ERROR'], ans: 0, hint: '1500 >= 1000 は真（YES）なので第2引数が選ばれるよ！', exp: '条件 C4>=1000 が真(TRUE)となるため、第2引数の <strong>割引</strong> が返ります。' },
                    { label: 'カ', title: '空欄［カ］：条件 >=1000 に対してB4(2500)とD2(200)で結果が「通常」になるセル', opts: ['D2のみ', 'B4のみ', 'B4とD2の両方', 'どちらでもない'], ans: 0, hint: '1000未満で偽(NO)→第3引数「通常」になるセルを選ぼう！', exp: 'B4(2500)は「割引」、D2(200)は1000未満で偽となるため <strong>D2のみ</strong>「通常」です。' }
                ]
            }
        ],
        redPenCases: [
            {
                id: 'duel-rp1', tab: '答案1：SUMのカンマ地雷', student: '👿 うっかりバグ魔王の答案',
                intro: 'A1〜A5の5セルすべての合計を求める数式に致命的バグ！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: 'A1からA5までの5日間の売上合計をセルA6に出したいぞ。', isWrong: false },
                    { text: '=SUM(A1, A5) と入力すればA1からA5まで5セル全部足せるぞガハハ！', isWrong: true },
                    { text: '実際にはA2〜A4が丸ごと無視されて2セル分しか足されていなかったぞ…。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ コロンとカンマの違いを叩き込め！',
                tsukkomiOpts: [
                    'カンマは飛び地指定！連続範囲は必ずコロンを使って =SUM(A1:A5) と書け！',
                    'SUM関数は2セルまでしか足せないので =A1+A5 が正しい！',
                    '連続範囲はハイフンを使って =SUM(A1-A5) と書くのが正解だ！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'range_op', name: 'コロン⇔カンマ混同バグ', tip: '「:」は連続範囲、「,」は個別指定！' },
                exp: '「:」は始点から終点までの連続範囲、「,」は指定セルだけの個別列挙です！'
            },
            {
                id: 'duel-rp2', tab: '答案2：絶対参照忘れ爆発', student: '🐹 徹夜ハムスターの答案',
                intro: '単価(B2:B5)に共通税率セル(B8)を掛けてオートフィルしたら全部0円に！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: 'セルB8に共通の税率 0.10 を入力し、C2へ税額の式を書いたハム。', isWrong: false },
                    { text: 'C2に =B2*B8 と書いて$を付けずにC3〜C5へ下コピーしたら全部正しく動くはずハム！', isWrong: true },
                    { text: 'C3では =B3*B9（空欄＝0）へズレてしまい全商品が0円になったハム…。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 正しい絶対参照コンボを伝授せよ！',
                tsukkomiOpts: [
                    '固定したい税率セルには $ を付けて =B2*$B$8（絶対参照）にしてコピーせよ！',
                    '単価側のB2にも $ を付けて =$B$2*$B$8 にしないとコピーできない！',
                    'オートフィルは数式を壊すので1000行でも必ず手入力すべきだ！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'abs_ref', name: 'ドル記号ロック忘れ爆発病', tip: '定数セルだけ $B$8 でロックしてオートフィル！' },
                exp: '共通定数セル（B8）だけ <strong>$B$8</strong> でロックし、単価（B2）は相対参照のままにします。'
            },
            {
                id: 'duel-rp3', tab: '答案3：複合参照の$位置逆転', student: '🐱 あわてんぼう猫の答案',
                intro: '2次元掛け算表（左見出しA2:A4 × 上見出しB1:D1）の数式が壊滅！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: '列Aに縦の見出し(A2:A4)、行1に横の見出し(B1:D1)が並んでいるニャ。', isWrong: false },
                    { text: 'セルB2へ =A$2*$B1 と入力して全範囲へコピーすれば完成するはずニャ！', isWrong: true },
                    { text: '右へ動かすと列AがB,Cへズレ、下へ動かすと行1が2,3へズレて全滅したニャ…。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ $を置く正しい位置へ直せ！',
                tsukkomiOpts: [
                    '左見出しは列A固定で $A2、上見出しは行1固定で B$1 → =$A2*B$1 が正解！',
                    'どちらも完全固定して =$A$2*$B$1 にすれば全マス違う値が出る！',
                    '掛け算表は絶対参照も複合参照も不要で =A2*B1 で完成する！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'if_mix', name: '複合参照$位置あべこべ病', tip: '固定したい「列A」や「行1」の直前に $ を置く！' },
                exp: '動かしたくない方の直前に $ を置く → <strong>=$A2*B$1</strong> が複合参照の必殺技です！'
            }
        ],
        generateSpeedQ: () => {
            const pool = [
                { tag: '範囲記号', text: '連続範囲「A1からA5」を表す正しい記号は？', o: ['A1:A5', 'A1,A5', 'A1-A5', 'A1/A5'], a: 0 },
                { tag: '範囲記号', text: '「A1とA5の2セルだけ」を指定する書き方は？', o: ['A1,A5', 'A1:A5', 'A1;A5', 'A1..A5'], a: 0 },
                { tag: '絶対参照', text: '列も行も完全固定する絶対参照の表記は？', o: ['$B$6', '$B6', 'B$6', 'B6'], a: 0 },
                { tag: '複合参照', text: '列Aだけ固定し行番号は動かしたいときの表記は？', o: ['$A2', 'A$2', '$A$2', 'A2'], a: 0 },
                { tag: '複合参照', text: '行1だけ固定し列文字は動かしたいときの表記は？', o: ['B$1', '$B1', '$B$1', 'B1'], a: 0 },
                { tag: '関数', text: '条件に合うセルの個数を数える関数は？', o: ['COUNTIF', 'SUMIF', 'AVERAGE', 'MAX'], a: 0 },
                { tag: 'AVERAGE罠', text: 'AVERAGE(10, 空白, 20) の計算結果は？', o: ['15', '10', '30', 'ERROR'], a: 0 },
                { tag: 'IF関数', text: '=IF(80>=60, "合格", "再試") の結果は？', o: ['合格', '再試', '80', '60'], a: 0 }
            ];
            const p = pool[Math.floor(Math.random() * pool.length)];
            const ansTxt = p.o[p.a];
            const sh = [...p.o].sort(() => Math.random() - 0.5);
            return { tag: p.tag, text: p.text, opts: sh, ans: sh.indexOf(ansTxt) };
        },
        projectorQuestions: [
            { badge: 'LIVE Q1 // : vs ,', q: '=SUM(A1:A5) と =SUM(A1,A5) の違いはどれ？', choices: ['① : は連続5セル、, は2セルのみ', '② , は連続5セル、: は2セルのみ', '③ どちらも全く同じ', '④ , は引き算になる'], ans: 0, exp: 'コロン(:)＝連続範囲、カンマ(,)＝個別指定！' },
            { badge: 'LIVE Q2 // オートフィル', q: 'C2の =B2*B6 を1行下のC3へコピーすると B6 は何に変わる？', choices: ['① B5', '② B7', '③ C6', '④ 変わらず B6'], ans: 1, exp: '相対参照は下コピーで行番号が+1 → B7！固定したいなら $B$6！' },
            { badge: 'LIVE Q3 // 複合参照', q: '左見出し「列A」だけを固定し、行番号は可変にする複合参照は？', choices: ['① A$2', '② $A2', '③ $A$2', '④ A2'], ans: 1, exp: '固定したい文字「A」の直前に $ を置く → $A2！' },
            { badge: 'LIVE Q4 // AVERAGEの罠', q: 'AVERAGE(10, 空白, 0, 20) の答えはいくつ？', choices: ['① 7.5', '② 10', '③ 15', '④ 30'], ans: 1, exp: '空白は除外・数値0は含む → (10+0+20)÷3 ＝ 10！' },
            { badge: 'LIVE Q5 // IF分岐', q: '=IF(A1>=80, "A", "B") で A1=80 のとき表示されるのは？', choices: ['① A', '② B', '③ 80', '④ ERROR'], ans: 0, exp: '>= は「以上」なので 80 も真となり第2引数の A が表示！' }
        ]
    });

    window.appExamSuite = suite;
    const bindBtns = () => {
        document.getElementById('btn-suite-mock')?.addEventListener('click', () => suite.openMock());
        document.getElementById('btn-suite-hub')?.addEventListener('click', () => suite.openHub());
    };
    if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', bindBtns);
    else bindBtns();
})();
