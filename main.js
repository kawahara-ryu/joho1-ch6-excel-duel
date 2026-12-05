/**
 * ============================================================================
 * エクセル猫の電脳決闘 — KOF '98 × ギルティギア風 対戦格闘バトル (main.js)
 * - 情報I 第6章「データの分析と表計算・グラフの印象操作」完全体験バトル
 * - 上段フル幅VS体力バー / TENSION MAX OVERDRIVEゲージ / 必殺技カットイン
 * - 全ステージ中立選択肢化 ＋ 最終試験8問 均等バランスシャッフル＆文長均等化
 * - 誤答のみ再特訓モード ＋ BGMデフォルトOFF（Web Audio API完全合成）
 * ============================================================================
 */
'use strict';

// ============================================================================
// 1. オーディオ管理（BGMデフォルトOFF・効果音ON・Web Audio API完全合成）
// ============================================================================
const legoAudio = new LegoSoundEngine();
let seEnabled = true;
let bgmEnabled = false; // モモ肉マン指定：BGMはデフォルトOFF！
let bgmTimerId = null;
let bgmStep = 0;

function ensureCtx() {
    legoAudio.initCtx();
    return legoAudio.ctx;
}

function playSlashSe() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.14);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.17);
}

function playKoSe() {
    const c = ensureCtx();
    if (!c) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const now = c.currentTime + i * 0.065;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.075, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(g);
        g.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.23);
    });
}

function playSe(type) {
    if (!seEnabled) return;
    legoAudio.isMuted = false;
    switch (type) {
        case 'click':  legoAudio.playClick(); break;
        case 'ok':     legoAudio.playSuccess(); break;
        case 'slash':  playSlashSe(); break;
        case 'laser':  legoAudio.playArpeggio([587.33, 880, 1174.66]); break;
        case 'crack':  legoAudio.playHarisen(); break;
        case 'ko':     playKoSe(); break;
        case 'ng':     legoAudio.playAlert(); break;
        case 'clear':  legoAudio.playFanfare(); break;
        default:       legoAudio.playClick();
    }
}

// 燃える90s格闘チップチューン（BGM ON時のみ再生）
const CYBER_BASS = [110, 110, 130.81, 110, 146.83, 146.83, 130.81, 98, 110, 110, 130.81, 146.83, 164.81, 146.83, 130.81, 196];
const CYBER_LEAD = [440, 0, 523.25, 0, 587.33, 659.25, 523.25, 0, 440, 0, 659.25, 0, 783.99, 659.25, 587.33, 523.25];

function startCyberBgm() {
    stopCyberBgm();
    if (!bgmEnabled) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    bgmTimerId = setInterval(() => {
        if (!bgmEnabled) return;
        const c = ensureCtx();
        if (!c || c.state !== 'running') return;
        const i = bgmStep % CYBER_BASS.length;
        const now = c.currentTime;
        const bOsc = c.createOscillator();
        const bG = c.createGain();
        bOsc.type = 'sawtooth';
        bOsc.frequency.setValueAtTime(CYBER_BASS[i], now);
        bG.gain.setValueAtTime(0.032, now);
        bG.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        bOsc.connect(bG);
        bG.connect(c.destination);
        bOsc.start(now);
        bOsc.stop(now + 0.18);

        const lf = CYBER_LEAD[i];
        if (lf > 0) {
            const lOsc = c.createOscillator();
            const lG = c.createGain();
            lOsc.type = 'square';
            lOsc.frequency.setValueAtTime(lf, now);
            lG.gain.setValueAtTime(0.022, now);
            lG.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
            lOsc.connect(lG);
            lG.connect(c.destination);
            lOsc.start(now);
            lOsc.stop(now + 0.14);
        }
        bgmStep++;
    }, 200);
}

function stopCyberBgm() {
    if (bgmTimerId) {
        clearInterval(bgmTimerId);
        bgmTimerId = null;
    }
}

function toggleBgm() {
    bgmEnabled = !bgmEnabled;
    const btn = document.getElementById('btn-bgm');
    if (btn) {
        btn.textContent = bgmEnabled ? '🎵 BGM: ON' : '🎵 BGM: OFF';
        btn.setAttribute('aria-pressed', bgmEnabled ? 'true' : 'false');
        btn.classList.toggle('bgm-on', bgmEnabled);
    }
    if (bgmEnabled) {
        startCyberBgm();
        playSe('click');
    } else {
        stopCyberBgm();
    }
}

function toggleSe() {
    seEnabled = !seEnabled;
    const btn = document.getElementById('btn-se');
    if (btn) {
        btn.textContent = seEnabled ? '🔊 効果音: ON' : '🔇 効果音: OFF';
        btn.setAttribute('aria-pressed', seEnabled ? 'true' : 'false');
        btn.classList.toggle('active', seEnabled);
    }
    if (seEnabled) playSe('click');
}

// ============================================================================
// 2. 共通ユーティリティ・格闘ゲームHUD・必殺技カットイン
// ============================================================================
function escapeHtml(s) {
    return String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function shuffleArray(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

// 4択の正解位置(0..3)が完全に均等分散するスロット配列を生成
function buildBalancedSlots(count, numChoices = 4) {
    const slots = [];
    for (let i = 0; i < count; i++) {
        slots.push(i % numChoices);
    }
    return shuffleArray(slots);
}

function shuffleQuizQuestion(qObj, targetCorrectSlot) {
    const indexed = qObj.opts.map((text, idx) => ({ text, isCorrect: idx === qObj.answer }));
    const correctItem = indexed.find(x => x.isCorrect);
    const distractors = shuffleArray(indexed.filter(x => !x.isCorrect));
    const ordered = [];
    let dPtr = 0;
    for (let i = 0; i < indexed.length; i++) {
        if (i === targetCorrectSlot) ordered.push(correctItem);
        else ordered.push(distractors[dPtr++]);
    }
    return {
        ...qObj,
        shuffledOpts: ordered.map(x => x.text),
        shuffledAnswer: targetCorrectSlot
    };
}

let calloutTimer = null;
function showCallout(kicker, text, mode = 'normal') {
    const el = document.getElementById('fg-callout');
    const kEl = document.getElementById('fg-callout-kicker');
    const tEl = document.getElementById('fg-callout-text');
    if (!el || !kEl || !tEl) return;
    kEl.textContent = kicker;
    tEl.textContent = text;
    el.classList.remove('show', 'warn', 'overdrive');
    if (mode === 'warn') el.classList.add('warn');
    if (mode === 'overdrive') el.classList.add('overdrive');
    void el.offsetWidth;
    el.classList.add('show');
    if (calloutTimer) clearTimeout(calloutTimer);
    calloutTimer = setTimeout(() => el.classList.remove('show'), 1250);
}

const duelState = {
    stage: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    tension: 0,
    bossHp: 100,
    heroHp: 100,
    stageMisses: 0,
    totalMisses: 0,
    stageStars: {},
    quizResults: [],
    isRetryWrongMode: false
};

const COMMAND_LIST_BY_STAGE = {
    1: '・掛け算 <code>*</code> ／ 割り算 <code>/</code><br>・等しくない <code>&lt;&gt;</code> ／ 以上 <code>&gt;=</code><br>・<code>B2:B5</code>＝連続全セル ／ <code>B2,B5</code>＝2セルのみ',
    2: '・<code>$B$6</code>＝行列とも完全固定（絶対参照）<br>・<code>B$6</code>＝行だけ固定 ／ <code>$A2</code>＝列だけ固定<br>・2次元表は「動かしたくない側」に <code>$</code>！',
    3: '・外れ値に強い代表値＝<code>MEDIAN</code>（中央値）<br>・条件件数＝<code>COUNTIF(範囲, 条件)</code><br>・中身を丸める＝<code>ROUND</code>（表示形式は見た目のみ）',
    4: '・縦軸は <strong>0スタート</strong> か確認せよ<br>・斜め <strong>3D円グラフ</strong> は手前が盛られる<br>・縦横2倍の絵グラフは <strong>面積4倍</strong> 詐欺！',
    5: '・演算子・複合参照・統計関数・印象操作の総力戦！<br>・連続正解で <code>TENSION 100%</code> を維持してK.O.せよ！'
};

const HAMSTER_MUTTERS = [
    '「ほっぺに $B$6 詰めすぎて重いハム…絶対参照忘れるなハム…」',
    '「徹夜3日目ハム…コロン(:)は範囲、カンマ(,)は個別指定ハム…」',
    '「魔王ずっと腕組んで浮いてるだけでずるいハム…ぼくも寝たいハム…」',
    '「縦軸が90から始まる棒グラフに騙されるなハム！」',
    '「ROUND関数と表示形式の違い、テストに超出るハム…」'
];

function setSpeech(html, isWarn = false) {
    const el = document.getElementById('scenario-msg');
    if (!el) return;
    el.innerHTML = html;
    el.classList.toggle('warn-speech', isWarn);
}

function setHamster(text) {
    const el = document.getElementById('hamster-text');
    if (el) el.textContent = text;
}

function rotateHamster() {
    setHamster(HAMSTER_MUTTERS[Math.floor(Math.random() * HAMSTER_MUTTERS.length)]);
}

function setBossStatus(text) {
    const el = document.getElementById('boss-status-lbl');
    if (el) el.textContent = text;
}

function setLog(msg) {
    const el = document.getElementById('log-text');
    if (el) el.textContent = '> ' + msg;
}

function setProgress(pct) {
    const el = document.getElementById('progress-fill');
    if (el) el.style.width = `${Math.max(0, Math.min(100, pct))}%`;
}

function updateCommandList(stageNum) {
    const el = document.getElementById('command-list-body');
    if (el && COMMAND_LIST_BY_STAGE[stageNum]) {
        el.innerHTML = COMMAND_LIST_BY_STAGE[stageNum];
    }
}

function updateStepPills(activeStep) {
    document.querySelectorAll('#step-pills .step-pill').forEach(p => {
        const s = Number(p.dataset.step);
        p.classList.remove('current', 'done');
        if (s === activeStep) p.classList.add('current');
        else if (s < activeStep) p.classList.add('done');
    });
    document.querySelectorAll('#win-lamps .win-lamp').forEach(lamp => {
        const n = Number(lamp.dataset.lamp);
        lamp.classList.toggle('lit', Boolean(duelState.stageStars[n]));
    });
    const lbl = document.getElementById('stage-short-lbl');
    if (lbl) lbl.textContent = activeStep === 5 ? 'FINAL ROUND' : `ROUND ${activeStep}/5`;
    const rNum = document.getElementById('fg-round-num');
    if (rNum) rNum.textContent = activeStep === 5 ? 'FIN' : `R${activeStep}`;
    updateCommandList(activeStep);
}

function updateScore(pts, isOk = true) {
    duelState.score = Math.max(0, duelState.score + pts);
    if (isOk && pts > 0) {
        duelState.combo++;
        if (duelState.combo > duelState.maxCombo) duelState.maxCombo = duelState.combo;
        duelState.tension = Math.min(100, duelState.tension + 20);
    } else if (!isOk) {
        duelState.combo = 0;
        duelState.tension = Math.max(0, duelState.tension - 35);
    }
    const sc = document.getElementById('score-text');
    const cb = document.getElementById('combo-pill');
    const tf = document.getElementById('tension-fill');
    const tl = document.getElementById('tension-label');
    if (sc) sc.textContent = String(duelState.score);
    if (cb) {
        cb.textContent = `${duelState.combo} HITS`;
        cb.classList.toggle('hot', duelState.combo >= 3);
    }
    if (tf) tf.style.width = `${duelState.tension}%`;
    if (tl) {
        const isMax = duelState.tension >= 100;
        tl.textContent = isMax ? '🔥 MAX OVERDRIVE!!' : (duelState.tension >= 60 ? '⚡ HEAT UP!' : '⚡ TENSION');
        tl.classList.toggle('max', isMax);
    }
}

function renderHpBars() {
    const bBar = document.getElementById('boss-hp-bar');
    const bTxt = document.getElementById('boss-hp-text');
    const hBar = document.getElementById('hero-hp-bar');
    const hTxt = document.getElementById('hero-hp-text');
    if (bBar) bBar.style.width = `${duelState.bossHp}%`;
    if (bTxt) bTxt.textContent = `HP ${duelState.bossHp}/100`;
    if (hBar) hBar.style.width = `${duelState.heroHp}%`;
    if (hTxt) hTxt.textContent = `HP ${duelState.heroHp}/100`;
}

function damageBoss(dmg, statusMsg = 'ぐぬぬ…！') {
    duelState.bossHp = Math.max(0, duelState.bossHp - dmg);
    renderHpBars();
    setBossStatus(statusMsg);
    const card = document.getElementById('vs-card');
    const row = document.getElementById('boss-row');
    if (card) {
        card.classList.remove('flash-hit-boss', 'flash-hit-hero');
        void card.offsetWidth;
        card.classList.add('flash-hit-boss');
        setTimeout(() => card.classList.remove('flash-hit-boss'), 420);
    }
    if (row) {
        row.classList.remove('hit-shake');
        void row.offsetWidth;
        row.classList.add('hit-shake');
    }
}

function damageHero(dmg, retryStageFn = null) {
    duelState.heroHp = Math.max(0, duelState.heroHp - dmg);
    duelState.stageMisses++;
    duelState.totalMisses++;
    updateScore(0, false);
    renderHpBars();
    setBossStatus('ふふん、ザコめ！');
    showCallout('COUNTER!!', 'GUARD CRUSHED (-HP)', 'warn');
    const card = document.getElementById('vs-card');
    const row = document.getElementById('hero-row');
    if (card) {
        card.classList.remove('flash-hit-boss', 'flash-hit-hero');
        void card.offsetWidth;
        card.classList.add('flash-hit-hero');
        setTimeout(() => card.classList.remove('flash-hit-hero'), 420);
    }
    if (row) {
        row.classList.remove('hit-shake');
        void row.offsetWidth;
        row.classList.add('hit-shake');
    }
    if (duelState.heroHp <= 0 && typeof retryStageFn === 'function') {
        openEventModal(
            '⚡ シールド破壊！緊急リブート！',
            'ハッカー猫のHPが0になったニャ…！<br>でも徹夜ハムスターの予備バッテリーで<strong>このラウンドからHP全快で即リトライ</strong>できるぞ！',
            'HP全快で今のラウンドを再挑戦 🔄',
            () => {
                duelState.heroHp = 100;
                renderHpBars();
                retryStageFn();
            },
            true
        );
    }
}

function calcStars(misses) {
    if (misses === 0) return 3;
    if (misses <= 2) return 2;
    return 1;
}

function switchScreen(id) {
    document.getElementById('fg-callout')?.classList.remove('show');
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id)?.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'instant' });
}

let eventAction = null;
function openEventModal(title, html, btnTxt, onNext, isWarn = false) {
    const ov = document.getElementById('event-overlay');
    const tEl = document.getElementById('event-title');
    const mEl = document.getElementById('event-msg');
    const bEl = document.getElementById('event-btn');
    if (tEl) {
        tEl.textContent = title;
        tEl.style.color = isWarn ? '#FDA4AF' : '#FDE047';
    }
    if (mEl) mEl.innerHTML = html;
    if (bEl) bEl.textContent = btnTxt || '次へ進む ▶';
    eventAction = onNext;
    if (ov) ov.classList.remove('hidden');
    playSe(isWarn ? 'ng' : 'ko');
}

function closeEventAndProceed() {
    document.getElementById('event-overlay')?.classList.add('hidden');
    playSe('click');
    const fn = eventAction;
    eventAction = null;
    if (typeof fn === 'function') fn();
}

// ============================================================================
// 3. ステージ1：演算子＆範囲記号（: vs ,）の障壁（全6問）
// ============================================================================
const S1_SPELLS = [
    {
        kind: 'op',
        prompt: '「10 × 5 = 50」を計算する掛け算の演算子は？',
        before: '=10', after: '5', answer: '*',
        opts: ['+', '-', '*', '/', '<>', '>='],
        callout: 'MULTIPLY SLASH (*)',
        exp: '表計算の掛け算は半角のアスタリスク <code>*</code> を使うニャ！'
    },
    {
        kind: 'op',
        prompt: '「120 ÷ 4 = 30」を計算する割り算の演算子は？',
        before: '=120', after: '4', answer: '/',
        opts: ['+', '-', '*', '/', '<>', '>='],
        callout: 'DIVIDE BREAKER (/)',
        exp: '表計算の割り算は半角のスラッシュ <code>/</code> を使うニャ！'
    },
    {
        kind: 'op',
        prompt: '「A2 と B2 が等しくない」を表す比較演算子は？',
        before: '=A2', after: 'B2', answer: '<>',
        opts: ['=', '<>', '<=', '>=', '*', '/'],
        callout: 'NOT-EQUAL COUNTER (<>)',
        exp: '表計算の「等しくない」は <code>&lt;&gt;</code> ニャ！（<code>!=</code> じゃない点に注意！）'
    },
    {
        kind: 'op',
        prompt: '「A2 が 80 以上」を表す比較演算子は？',
        before: '=A2', after: '80', answer: '>=',
        opts: ['>', '<', '>=', '<=', '<>', '='],
        callout: 'THRESHOLD GUARD (>=)',
        exp: '「以上」は不等号が左の <code>&gt;=</code>、「以下」は <code>&lt;=</code> ニャ！'
    },
    {
        kind: 'range',
        prompt: 'B2 から B5 までの【全4セル合計 = 100】を求める範囲記号は？',
        before: '=SUM(B2', after: 'B5)', answer: ':',
        opts: [':', ',', ';', '-'],
        callout: 'COLON RANGE SLASH (:)',
        exp: '連続する長方形範囲は半角コロン <code>:</code> ！ <code>SUM(B2:B5)</code> で B2・B3・B4・B5 の4セル合計 100 になるニャ！'
    },
    {
        kind: 'range',
        prompt: 'B2 と B5 の【2セルだけ合計 = 50】を求める区切り記号は？',
        before: '=SUM(B2', after: 'B5)', answer: ',',
        opts: [':', ',', ';', '-'],
        callout: 'COMMA SNIPE (,)',
        exp: '離れた個別セルを並べるのは半角カンマ <code>,</code> ！ <code>SUM(B2,B5)</code> は B2(10)+B5(40)=50 だけ足すニャ！'
    }
];

let s1Idx = 0;
let s1PreviewOp = null;

function setupStage1() {
    duelState.stage = 1;
    duelState.stageMisses = 0;
    s1Idx = 0;
    s1PreviewOp = null;
    updateStepPills(1);
    setProgress(5);
    const tEl = document.getElementById('phase-title');
    const sEl = document.getElementById('phase-sub');
    if (tEl) tEl.textContent = 'ROUND 1：演算子＆範囲記号（: vs ,）の障壁';
    if (sEl) sEl.textContent = '正しい半角記号をはめてバグ魔王の防壁をぶち破れ！';
    setSpeech('魔王がシートにバグ防壁を張ったニャ！<br>正しい<strong>演算子</strong>と<strong>範囲記号（<code>:</code> vs <code>,</code>）</strong>をはめるニャ！');
    setHamster('「式は必ず半角 = から！あと SUM(B2:B5) と SUM(B2,B5) の違いに注意ハム！」');
    setLog('ROUND 1 START: 演算子＆範囲記号チェック（全6問）');
    showCallout('ROUND 1 // FIGHT!!', 'OPERATOR & RANGE BREAK', 'normal');
    renderStage1();
}

function renderStage1() {
    const wa = document.getElementById('work-area');
    if (!wa) return;
    if (s1Idx >= S1_SPELLS.length) {
        const stars = calcStars(duelState.stageMisses);
        duelState.stageStars[1] = stars;
        const bonus = stars * 40;
        updateScore(bonus, true);
        updateStepPills(1);
        damageBoss(20, 'ちっ、小手調べか…');
        playSe('laser');
        setProgress(20);
        setLog(`ROUND 1 CLEAR: 防壁破壊・魔王に20ダメージ (+${bonus}pt)`);
        showCallout('ROUND 1 CLEAR!!', 'BARRIER DESTROYED!!', 'overdrive');
        openEventModal(
            `⚡ ROUND 1 突破！ ${'⭐'.repeat(stars)}`,
            `バグ演算子の障壁を粉砕し、魔王に <strong>20ダメージ</strong>！（ミス ${duelState.stageMisses}回 ／ +${bonus}pt）<br><br>` +
            `<strong>【教科書p.158・160 必出まとめ】</strong><br>` +
            `・掛け算 <code>*</code> ／ 割り算 <code>/</code> ／ 等しくない <code>&lt;&gt;</code> ／ 以上 <code>&gt;=</code><br>` +
            `・<code>B2:B5</code>（コロン）＝<strong>B2〜B5の全セル</strong> ／ <code>B2,B5</code>（カンマ）＝<strong>B2とB5の2セルだけ</strong>！`,
            'ROUND 2：ライブ参照バトルへ ▶',
            setupStage2
        );
        return;
    }

    const sp = S1_SPELLS[s1Idx];
    setProgress(5 + Math.round((s1Idx / S1_SPELLS.length) * 15));

    let rangeTableHtml = '';
    if (sp.kind === 'range') {
        const cells = [
            { r: 2, v: 10 }, { r: 3, v: 20 }, { r: 4, v: 30 }, { r: 5, v: 40 }
        ];
        const litAll = s1PreviewOp === ':';
        const litEnds = s1PreviewOp === ',';
        const previewSum = litAll ? '100（4セル全部）' : (litEnds ? '50（B2とB5だけ）' : '？');
        rangeTableHtml = `
            <div class="sheet-wrap" style="margin-top:10px;">
                <table class="sheet-table">
                    <thead><tr><th></th><th>A:項目</th><th>B:得点</th><th>現在の合計プレビュー</th></tr></thead>
                    <tbody>
                        ${cells.map((c, idx) => {
                            const lit = litAll || (litEnds && (c.r === 2 || c.r === 5));
                            return `<tr>
                                <td class="row-hdr">${c.r}</td>
                                <td>ステージ${idx + 1}</td>
                                <td class="${lit ? 'cell-ref-a' : ''}">${c.v}</td>
                                ${idx === 0 ? `<td rowspan="4" class="${litAll || litEnds ? 'cell-active' : ''}">${previewSum}</td>` : ''}
                            </tr>`;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    wa.innerHTML = `
        <div class="spell-card">
            <div style="display:flex; justify-content:space-between; font-size:0.8rem; color:#A1A1AA; font-weight:800;">
                <span>⚡ コマンド入力 ${s1Idx + 1} / ${S1_SPELLS.length}</span>
                <span>${sp.kind === 'range' ? '📌 範囲指定トラップ' : '📌 演算子チェック'}</span>
            </div>
            <p style="margin:8px 0 4px; font-weight:900; color:#FEF08A;">${escapeHtml(sp.prompt)}</p>
            <div class="spell-formula-big">
                ${escapeHtml(sp.before)}<span class="spell-slot" id="s1-slot">${s1PreviewOp ? escapeHtml(s1PreviewOp) : '?'}</span>${escapeHtml(sp.after)}
            </div>
            <div class="op-grid">
                ${sp.opts.map(op => `<button type="button" class="op-btn" data-s1-op="${escapeHtml(op)}">${escapeHtml(op)}</button>`).join('')}
            </div>
            ${rangeTableHtml}
        </div>
    `;

    wa.querySelectorAll('[data-s1-op]').forEach(btn => {
        btn.addEventListener('click', () => handleStage1Pick(btn.dataset.s1Op, btn));
    });
}

function handleStage1Pick(val, btnEl) {
    const sp = S1_SPELLS[s1Idx];
    if (!sp) return;
    s1PreviewOp = val;
    if (val === sp.answer) {
        playSe('slash');
        updateScore(20, true);
        showCallout(`${duelState.combo} HITS!!`, sp.callout, 'normal');
        setSpeech(`ナイスだニャ！${sp.exp}`);
        setLog(`[HIT] ${sp.before}${val}${sp.after} 修復成功 (+20pt)`);
        btnEl.classList.add('ok');
        s1PreviewOp = null;
        s1Idx++;
        renderStage1();
    } else {
        playSe('ng');
        damageHero(10, setupStage1);
        const extra = (sp.kind === 'range' && (val === ':' || val === ','))
            ? (val === ':' ? ' <code>:</code> は4セル全部(100)になるぞ！' : ' <code>,</code> は2セルだけ(50)になるぞ！')
            : '';
        setSpeech(`ぐはっ！ <code>${escapeHtml(val)}</code> じゃないニャ！${extra} 表のハイライトと問題文を確認するニャ！`, true);
        setLog(`[MISS] ${sp.before}${val}${sp.after} は不正解 (-10HP)`);
        renderStage1();
    }
}

// ============================================================================
// 4. ステージ2：ライブ・オートフィル参照バトル（縦コピー ＋ 2次元複合参照！）
// ============================================================================
let s2Round = 1;
let s2Choice = '';
let s2Copied = false;
let s2CopyBad = false;

const S2A_ITEMS = [
    { row: 2, name: '電脳キャットタワー', price: 10000 },
    { row: 3, name: '高級またたびPro',   price: 1500  },
    { row: 4, name: '極上ひまわりの種',   price: 400   }
];

const S2B_ITEMS = [
    { row: 2, name: 'たこ焼き', price: 300 },
    { row: 3, name: '焼きそば', price: 400 },
    { row: 4, name: 'クレープ', price: 500 }
];
const S2B_RATES = [
    { col: 'B', label: '10%引 (0.9)', rate: 0.9 },
    { col: 'C', label: '20%引 (0.8)', rate: 0.8 }
];

function setupStage2() {
    duelState.stage = 2;
    duelState.stageMisses = 0;
    s2Round = 1;
    s2Choice = 'rel';
    s2Copied = false;
    s2CopyBad = false;
    updateStepPills(2);
    setProgress(22);
    const tEl = document.getElementById('phase-title');
    const sEl = document.getElementById('phase-sub');
    if (tEl) tEl.textContent = 'ROUND 2：ライブ・オートフィル参照バトル (1/2)';
    if (sEl) sEl.textContent = '参照先セルを $ でロックし、オートフィルで正しい数式を展開せよ！';
    setSpeech('魔王が消費税シートの <code>$</code> を抜き取ったニャ！<br>セル <code>C2</code> の数式を選んで<strong>「📋 下へオートフィル」</strong>を実行するニャ！（あえて相対参照のまま試すとズレが見えるぞ）');
    setHamster('「縦方向のコピーなら絶対参照($B$6)でも複合参照(B$6)でもOKハム！」');
    setLog('ROUND 2-A START: 消費税計算シート修復（縦コピー）');
    showCallout('ROUND 2 // FIGHT!!', 'REFERENCE LOCK DUEL', 'normal');
    renderStage2();
}

function renderStage2() {
    const wa = document.getElementById('work-area');
    if (!wa) return;
    if (s2Round === 1) renderStage2A(wa);
    else renderStage2B(wa);
}

function renderStage2A(wa) {
    const formulas = {
        rel: '=B2*B6',
        abs: '=B2*$B$6',
        mix: '=B2*B$6'
    };
    const curF = formulas[s2Choice] || formulas.rel;
    const isLocked = s2Choice === 'abs' || s2Choice === 'mix';

    const rowsHtml = S2A_ITEMS.map((it, idx) => {
        let cellCls = idx === 0 ? 'cell-active' : '';
        let valText = idx === 0 ? '1000' : '（未コピー）';
        let subF = idx === 0 ? curF : '';
        if (s2Copied) {
            if (isLocked) {
                cellCls = 'cell-ok';
                valText = String(Math.round(it.price * 0.1));
                subF = s2Choice === 'abs' ? `=B${it.row}*$B$6` : `=B${it.row}*B$6`;
            } else if (idx > 0) {
                cellCls = 'cell-err';
                valText = idx === 1 ? '#VALUE!' : '0';
                subF = `=B${it.row}*B${6 + idx} 💥ズレ!`;
            }
        }
        return `
            <tr>
                <td class="row-hdr">${it.row}</td>
                <td>${escapeHtml(it.name)}</td>
                <td class="${idx === 0 ? 'cell-ref-a' : ''}">${it.price}</td>
                <td class="${cellCls}">
                    ${escapeHtml(valText)}
                    ${subF ? `<span class="cell-sub-formula">${escapeHtml(subF)}</span>` : ''}
                </td>
            </tr>
        `;
    }).join('');

    wa.innerHTML = `
        <div class="fx-bar">
            <span class="fx-badge">fx</span>
            <span class="fx-cell-addr">C2</span>
            <span class="fx-formula-text">${escapeHtml(curF)}</span>
        </div>
        <div class="sheet-wrap">
            <table class="sheet-table">
                <thead><tr><th></th><th>A:商品名</th><th>B:本体価格</th><th>C:消費税(10%)</th></tr></thead>
                <tbody>
                    ${rowsHtml}
                    <tr><td class="row-hdr">5</td><td style="color:#64748B;">（空行）</td><td></td><td></td></tr>
                    <tr><td class="row-hdr">6</td><td style="color:#FBCFE8;">消費税率</td><td class="cell-ref-b">0.10</td><td></td></tr>
                    ${s2CopyBad ? `<tr><td class="row-hdr">7</td><td style="color:#FDA4AF;">備考（文字）</td><td class="cell-err">"税込" ←ココ参照!</td><td></td></tr>` : ''}
                </tbody>
            </table>
        </div>
        <div class="cmd-grid">
            <button type="button" class="cmd-card-btn ${s2Choice === 'rel' ? 'selected' : ''}" data-s2a="rel">
                <strong>[A] <code>=B2*B6</code>（相対参照）</strong>
                <small>行も列も固定せずにコピーする</small>
            </button>
            <button type="button" class="cmd-card-btn ${s2Choice === 'abs' ? 'selected' : ''}" data-s2a="abs">
                <strong>[B] <code>=B2*$B$6</code>（絶対参照）</strong>
                <small>列Bも行6も両方固定してコピーする</small>
            </button>
            <button type="button" class="cmd-card-btn ${s2Choice === 'mix' ? 'selected' : ''}" data-s2a="mix">
                <strong>[C] <code>=B2*B$6</code>（複合参照・行固定）</strong>
                <small>行番号「6」だけを固定してコピーする</small>
            </button>
            <button type="button" class="btn-cyber" id="btn-s2a-copy" style="display:flex;align-items:center;justify-content:center;">
                📋 C2 → C4 へ下オートフィル！
            </button>
        </div>
        ${s2CopyBad ? `<div class="alert-banner">💥 相対参照のままコピーしたため、C3が <code>=B3*B7</code>（文字と掛け算して <code>#VALUE!</code>）、C4が <code>=B4*B8</code>（空欄で 0）にズレた！<code>$B$6</code> か <code>B$6</code> を選んで再コピーしよう！</div>` : ''}
    `;

    wa.querySelectorAll('[data-s2a]').forEach(btn => {
        btn.addEventListener('click', () => {
            s2Choice = btn.dataset.s2a;
            s2Copied = false;
            s2CopyBad = false;
            playSe('click');
            renderStage2();
        });
    });

    document.getElementById('btn-s2a-copy')?.addEventListener('click', () => {
        s2Copied = true;
        if (s2Choice === 'rel') {
            s2CopyBad = true;
            playSe('ng');
            damageHero(10, setupStage2);
            setSpeech('うわっ！ <code>$</code> が無いからコピー先で <code>B7</code>・<code>B8</code> へズレてエラー爆発ニャ！<br><code>$B$6</code> か <code>B$6</code> で行6を固定するニャ！', true);
            setLog('[ERROR] 相対参照コピーで #VALUE! 発生 (-10HP)');
            renderStage2();
        } else {
            s2CopyBad = false;
            playSe('laser');
            updateScore(60, true);
            damageBoss(10, 'ぐっ…縦コピーは攻略したか…');
            setProgress(32);
            const label = s2Choice === 'abs' ? '絶対参照 ($B$6)' : '複合参照 (B$6)';
            showCallout('SPECIAL MOVE!!', s2Choice === 'abs' ? '$B$6 ABSOLUTE LOCK!!' : 'B$6 ROW LOCK SLASH!!', 'overdrive');
            setSpeech(`完璧ニャ！<strong>${label}</strong>で下方向オートフィル大成功！<br>次は魔王の奥義<strong>「縦×横 2次元コピー（複合参照）」</strong>に挑戦するニャ！`);
            setLog(`[OK] ${label} で縦コピー完全成功！魔王に10ダメージ (+60pt)`);
            renderStage2();
            setTimeout(() => {
                s2Round = 2;
                s2Choice = 'rel2d';
                s2Copied = false;
                s2CopyBad = false;
                const tEl = document.getElementById('phase-title');
                const sEl = document.getElementById('phase-sub');
                if (tEl) tEl.textContent = 'ROUND 2：2次元 複合参照バトル (2/2)';
                if (sEl) sEl.textContent = 'B2の数式1個だけで、縦にも横にも一括コピーして全6マスを正しく埋めろ！';
                setHamster('「列A(価格)は横ズレ禁止→$A2、行1(割引率)は縦ズレ禁止→B$1 ハム！！」');
                renderStage2();
            }, 850);
        }
    });
}

function eval2DFormula(mode, rowIdx, colIdx) {
    const r = rowIdx + 2;
    const c = colIdx === 0 ? 'B' : 'C';
    if (mode === 'mix_ok') {
        const val = Math.round(S2B_ITEMS[rowIdx].price * S2B_RATES[colIdx].rate);
        return { val: `${val}円`, f: `=$A${r}*${c}$1`, ok: true };
    }
    if (mode === 'abs_all') {
        const val = Math.round(S2B_ITEMS[0].price * S2B_RATES[0].rate);
        return { val: `${val}円`, f: '=$A$2*$B$1', ok: rowIdx === 0 && colIdx === 0 };
    }
    if (mode === 'mix_flip') {
        if (rowIdx === 0 && colIdx === 0) return { val: '270円', f: '=A$2*$B1', ok: true };
        return { val: '💥ズレ', f: `=${colIdx === 0 ? 'A' : 'B'}$2*$B${r - 1}`, ok: false };
    }
    if (rowIdx === 0 && colIdx === 0) return { val: '270円', f: '=A2*B1', ok: true };
    return { val: '💥ズレ', f: `=${colIdx === 0 ? 'A' : 'B'}${r}*${c}${r - 1}`, ok: false };
}

function renderStage2B(wa) {
    const fMap = {
        rel2d:    '=A2*B1',
        abs_all:  '=$A$2*$B$1',
        mix_ok:   '=$A2*B$1',
        mix_flip: '=A$2*$B1'
    };
    const curF = fMap[s2Choice] || fMap.rel2d;

    const rowsHtml = S2B_ITEMS.map((it, ri) => {
        const tds = [0, 1].map(ci => {
            if (!s2Copied) {
                if (ri === 0 && ci === 0) return `<td class="cell-active">270円<span class="cell-sub-formula">${escapeHtml(curF)}</span></td>`;
                return `<td style="color:#64748B;">（未コピー）</td>`;
            }
            const res = eval2DFormula(s2Choice, ri, ci);
            return `<td class="${res.ok ? 'cell-ok' : 'cell-err'}">${escapeHtml(res.val)}<span class="cell-sub-formula">${escapeHtml(res.f)}</span></td>`;
        }).join('');
        return `
            <tr>
                <td class="row-hdr">${it.row}</td>
                <td class="${ri === 0 ? 'cell-ref-a' : ''}">${escapeHtml(it.name)} ${it.price}円</td>
                ${tds}
            </tr>
        `;
    }).join('');

    wa.innerHTML = `
        <div class="fx-bar">
            <span class="fx-badge">fx</span>
            <span class="fx-cell-addr">B2</span>
            <span class="fx-formula-text">${escapeHtml(curF)}</span>
        </div>
        <div class="sheet-wrap">
            <table class="sheet-table">
                <thead>
                    <tr>
                        <th></th>
                        <th>A:定価</th>
                        <th class="cell-ref-b">B1: 10%引(0.9)</th>
                        <th>C1: 20%引(0.8)</th>
                    </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
            </table>
        </div>
        <div class="cmd-grid">
            <button type="button" class="cmd-card-btn ${s2Choice === 'rel2d' ? 'selected' : ''}" data-s2b="rel2d">
                <strong>[A] <code>=A2*B1</code>（両方とも相対参照）</strong>
                <small>行・列のどちらも固定しない数式</small>
            </button>
            <button type="button" class="cmd-card-btn ${s2Choice === 'abs_all' ? 'selected' : ''}" data-s2b="abs_all">
                <strong>[B] <code>=$A$2*$B$1</code>（両方とも絶対参照）</strong>
                <small>A2とB1の行列すべてを固定する数式</small>
            </button>
            <button type="button" class="cmd-card-btn ${s2Choice === 'mix_ok' ? 'selected' : ''}" data-s2b="mix_ok">
                <strong>[C] <code>=$A2*B$1</code>（列A固定 × 行1固定）</strong>
                <small>定価は列A固定、割引率は行1固定の数式</small>
            </button>
            <button type="button" class="cmd-card-btn ${s2Choice === 'mix_flip' ? 'selected' : ''}" data-s2b="mix_flip">
                <strong>[D] <code>=A$2*$B1</code>（行2固定 × 列B固定）</strong>
                <small>定価は行2固定、割引率は列B固定の数式</small>
            </button>
        </div>
        <div class="action-bar-row">
            <button type="button" class="btn-cyber" id="btn-s2b-copy">📋 B2 を縦×横の全6マスへ一括オートフィル！</button>
        </div>
        ${s2CopyBad ? `<div class="alert-banner">💥 展開結果を見ろ！${s2Choice === 'abs_all' ? '両方絶対参照だと全6マスが全部「たこ焼き10%引(270円)」になっちゃったぞ！' : '横または縦にコピーした瞬間に参照先がズレたぞ！'} <strong>価格は「列A」を固定（<code>$A2</code>）、割引率は「行1」を固定（<code>B$1</code>）</strong>するんだ！</div>` : ''}
    `;

    wa.querySelectorAll('[data-s2b]').forEach(btn => {
        btn.addEventListener('click', () => {
            s2Choice = btn.dataset.s2b;
            s2Copied = false;
            s2CopyBad = false;
            playSe('click');
            renderStage2();
        });
    });

    document.getElementById('btn-s2b-copy')?.addEventListener('click', () => {
        s2Copied = true;
        if (s2Choice === 'mix_ok') {
            s2CopyBad = false;
            playSe('laser');
            const stars = calcStars(duelState.stageMisses);
            duelState.stageStars[2] = stars;
            const bonus = stars * 50;
            updateScore(80 + bonus, true);
            updateStepPills(2);
            damageBoss(15, 'バカな…2次元複合参照だと！？');
            setProgress(45);
            showCallout('OVERDRIVE!!', '=$A2*B$1 2D COMPOSITE!!', 'overdrive');
            setLog(`ROUND 2 CLEAR: 2次元複合参照 =$A2*B$1 で全6マス完全攻略！ (+${80 + bonus}pt)`);
            renderStage2();
            setTimeout(() => {
                openEventModal(
                    `🔐 ROUND 2 参照バトル完全制覇！ ${'⭐'.repeat(stars)}`,
                    `縦コピーも2次元コピーも完璧に撃破したニャ！（ミス ${duelState.stageMisses}回 ／ ボーナス +${bonus}pt）<br><br>` +
                    `<strong>【共通テスト必勝：参照の極意】</strong><br>` +
                    `・縦だけコピー → 絶対参照 <code>$B$6</code> または 行固定 <code>B$6</code><br>` +
                    `・縦×横の2次元表 → 「動かしたくない列・行」だけ <code>$</code> を付ける複合参照 <code>=$A2*B$1</code> が最強！`,
                    'ROUND 3：統計関数＆条件分岐へ ▶',
                    setupStage3
                );
            }, 600);
        } else {
            s2CopyBad = true;
            playSe('ng');
            damageHero(10, setupStage2);
            setSpeech('むむっ、全6マスが正しく計算できなかったニャ！<br>表に展開された数式を見て「どこを <code>$</code> で固定すべきか」考えるニャ！', true);
            setLog(`[MISS] ${fMap[s2Choice]} は2次元コピーでズレ発生 (-10HP)`);
            renderStage2();
        }
    });
}

// ============================================================================
// 5. ステージ3：統計関数＆条件分岐コンボバトル（3連撃・ネタバレ記号排除済）
// ============================================================================
let s3Wave = 1;

function setupStage3() {
    duelState.stage = 3;
    duelState.stageMisses = 0;
    s3Wave = 1;
    updateStepPills(3);
    setProgress(48);
    const tEl = document.getElementById('phase-title');
    const sEl = document.getElementById('phase-sub');
    if (tEl) tEl.textContent = 'ROUND 3：統計関数＆条件分岐コンボ（3連撃）';
    if (sEl) sEl.textContent = 'MEDIAN・IF・COUNTIF・ROUND を使いこなして魔王を追い詰めろ！';
    setSpeech('魔王が<strong>外れ値爆弾</strong>を混ぜた攻撃データ <code>[10, 8, 12, 1100, 9]</code> を放ってきたニャ！<br>普段の攻撃力（10前後）にピッタリ合う安定したバリア関数を選ぶニャ！');
    setHamster('「1100の外れ値に引っ張られない代表値はどっちだハム！？」');
    setLog('ROUND 3 START: 統計関数コンボバトル Wave 1/3');
    showCallout('ROUND 3 // FIGHT!!', 'STATISTICS COMBO!!', 'normal');
    renderStage3();
}

function drawStage3Wave1Canvas() {
    const cv = document.getElementById('s3-w1-canvas');
    if (!cv) return;
    const c = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#091122';
    c.fillRect(0, 0, W, H);

    c.fillStyle = '#FEF08A';
    c.font = '900 12px "M PLUS Rounded 1c", sans-serif';
    c.fillText('💥 攻撃データ [10, 8, 12, 1100, 9] に対する代表値のブレ比較', 12, 20);

    const bars = [
        { lbl: 'AVERAGE（平均値）= 227.8  ← 外れ値1100に大暴走！', val: 227.8, max: 250, col: '#F43F5E' },
        { lbl: 'MEDIAN（中央値）= 10.0  ← 真ん中の値でド安定！', val: 10.0, max: 250, col: '#10B981' }
    ];
    bars.forEach((b, i) => {
        const y = 44 + i * 48;
        c.fillStyle = '#F8FAFC';
        c.font = '800 11px "M PLUS Rounded 1c", sans-serif';
        c.fillText(b.lbl, 12, y);
        c.fillStyle = '#1E293B';
        c.fillRect(12, y + 6, W - 24, 18);
        c.fillStyle = b.col;
        c.fillRect(12, y + 6, Math.max(18, Math.round((b.val / b.max) * (W - 24))), 18);
        c.strokeStyle = '#94A3B8';
        c.lineWidth = 1.5;
        c.strokeRect(12, y + 6, W - 24, 18);
    });
}

function renderStage3() {
    const wa = document.getElementById('work-area');
    if (!wa) return;

    if (s3Wave === 1) {
        wa.innerHTML = `
            <div class="spell-card" style="text-align:left;">
                <div style="font-size:0.8rem; font-weight:900; color:#FDE047; margin-bottom:6px;">🛡️ Wave 1/3：外れ値爆弾防御（AVERAGE vs MEDIAN）</div>
                <canvas id="s3-w1-canvas" class="live-canvas" width="520" height="130" aria-label="平均値と中央値の比較"></canvas>
                <div class="cmd-grid" style="margin-top:12px;">
                    <button type="button" class="cmd-card-btn" data-s3w1="avg">
                        <strong>[A] <code>=AVERAGE(B2:B6)</code>（平均値）</strong>
                        <small>計算結果：227.8（全データの合計÷個数）</small>
                    </button>
                    <button type="button" class="cmd-card-btn" data-s3w1="med">
                        <strong>[B] <code>=MEDIAN(B2:B6)</code>（中央値）</strong>
                        <small>計算結果：10.0（昇順に並べた真ん中の値）</small>
                    </button>
                </div>
            </div>
        `;
        drawStage3Wave1Canvas();
        wa.querySelectorAll('[data-s3w1]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.dataset.s3w1 === 'med') {
                    playSe('slash');
                    updateScore(50, true);
                    damageBoss(10, 'ぐあっ！外れ値爆弾が効かん！？');
                    setProgress(54);
                    showCallout('JUST GUARD!!', 'MEDIAN BARRIER!!', 'overdrive');
                    setSpeech('完璧ニャ！<strong>中央値 <code>MEDIAN</code> は外れ値の影響を受けにくい</strong>から、1100が混ざっても 10.0 で完全防御できたニャ！<br>次は <code>IF</code> と <code>COUNTIF</code> の2連コンボだニャ！');
                    setLog('[OK] MEDIAN(B2:B6) = 10.0 で外れ値爆弾を無効化 (+50pt)');
                    s3Wave = 2;
                    renderStage3();
                } else {
                    playSe('ng');
                    damageHero(15, setupStage3);
                    setSpeech('グアーッ！<code>AVERAGE</code> は外れ値 1100 に引っ張られて 227.8 まで暴走し、バリアが割れたニャ！外れ値に強い代表値を選ぶニャ！', true);
                    setLog('[MISS] AVERAGEは外れ値に弱い！ (-15HP)');
                }
            });
        });
    } else if (s3Wave === 2) {
        const rows = [
            { r: 2, name: 'ミケ', sc: 85, res: '合格' },
            { r: 3, name: 'タマ', sc: 62, res: '補習' },
            { r: 4, name: 'クロ', sc: 90, res: '合格' },
            { r: 5, name: 'シロ', sc: 78, res: '補習' },
            { r: 6, name: 'ハナ', sc: 80, res: '合格' }
        ];
        wa.innerHTML = `
            <div class="spell-card" style="text-align:left;">
                <div style="font-size:0.8rem; font-weight:900; color:#FDE047; margin-bottom:8px;">🧙 Wave 2/3：IF ＆ COUNTIF 魔法コンボ</div>
                <div class="sheet-wrap" style="margin-bottom:10px;">
                    <table class="sheet-table">
                        <thead><tr><th></th><th>A:名前</th><th>B:情報I得点</th><th>C:判定 (=IF(B2&gt;=80,"合格","補習"))</th></tr></thead>
                        <tbody>
                            ${rows.map(rw => `<tr><td class="row-hdr">${rw.r}</td><td>${rw.name}</td><td>${rw.sc}</td><td class="${rw.res === '合格' ? 'cell-ok' : 'cell-err'}">${rw.res}</td></tr>`).join('')}
                            <tr><td class="row-hdr">7</td><td colspan="2" style="color:#FEF08A;">合格者の人数（答え：3人）</td><td class="cell-active" id="s3-w2-cell">？</td></tr>
                        </tbody>
                    </table>
                </div>
                <p style="margin:0 0 8px; font-size:0.86rem; font-weight:800;">セル <code>C7</code> に入れて<strong>「合格」の人数（3人）</strong>を自動で数える正しい数式はどれ？</p>
                <div class="cmd-grid">
                    <button type="button" class="cmd-card-btn" data-s3w2="sum">
                        <strong>[A] <code>=SUM(C2:C6)</code></strong>
                        <small>範囲内の数値をすべて足し算する</small>
                    </button>
                    <button type="button" class="cmd-card-btn" data-s3w2="countif">
                        <strong>[B] <code>=COUNTIF(C2:C6, "合格")</code></strong>
                        <small>指定範囲で条件に一致するセル数を数える</small>
                    </button>
                    <button type="button" class="cmd-card-btn" data-s3w2="max">
                        <strong>[C] <code>=MAX(C2:C6)</code></strong>
                        <small>範囲内の最大値を求める</small>
                    </button>
                    <button type="button" class="cmd-card-btn" data-s3w2="avg">
                        <strong>[D] <code>=AVERAGE(B2:B6)</code></strong>
                        <small>得点の平均値を求める</small>
                    </button>
                </div>
            </div>
        `;
        wa.querySelectorAll('[data-s3w2]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.dataset.s3w2 === 'countif') {
                    playSe('slash');
                    updateScore(50, true);
                    damageBoss(10, 'ぬおおお…条件カウント斬り！');
                    setProgress(60);
                    showCallout('COMBO LINK!!', 'COUNTIF SLASH!!', 'normal');
                    setSpeech('お見事ニャ！<code>COUNTIF(範囲, 条件)</code> で条件に合うセル数「3人」を一瞬で集計できたニャ！<br>最後は教科書p.161の超頻出トラップ<strong>「表示形式 vs ROUND関数」</strong>だニャ！');
                    setLog('[OK] =COUNTIF(C2:C6, "合格") => 3人 (+50pt)');
                    s3Wave = 3;
                    renderStage3();
                } else {
                    playSe('ng');
                    damageHero(10, setupStage3);
                    setSpeech('違うニャ！文字の「合格」がいくつあるか<strong>条件付きで件数を数える</strong>関数を選ぶニャ！', true);
                    setLog('[MISS] 条件に一致する件数は COUNTIF だ！ (-10HP)');
                }
            });
        });
    } else {
        wa.innerHTML = `
            <div class="spell-card" style="text-align:left;">
                <div style="font-size:0.8rem; font-weight:900; color:#FDE047; margin-bottom:8px;">⚠️ Wave 3/3：教科書p.161の罠「表示形式 vs ROUND関数」</div>
                <div class="sheet-wrap" style="margin-bottom:10px;">
                    <table class="sheet-table">
                        <thead><tr><th>セル</th><th>見た目</th><th>セルの本当の中身</th><th>×100 した結果</th></tr></thead>
                        <tbody>
                            <tr><td class="row-hdr">A2</td><td class="cell-active">3.14（表示形式で丸め）</td><td class="cell-err">3.14159…のまま！</td><td class="cell-err">314.159 💥端数が残る!</td></tr>
                            <tr><td class="row-hdr">B2</td><td class="cell-ok">3.14（関数で丸め）</td><td class="cell-ok">3.14 に書き換え済</td><td class="cell-ok">314（ピッタリ！）</td></tr>
                        </tbody>
                    </table>
                </div>
                <p style="margin:0 0 8px; font-size:0.86rem; font-weight:800;">見た目だけでなく<strong>「セルの中身の数値自体」を小数第2位で四捨五入</strong>する操作はどれ？</p>
                <div class="cmd-grid">
                    <button type="button" class="cmd-card-btn" data-s3w3="fmt">
                        <strong>[A] 表示形式の「小数点以下の桁数を減らす」</strong>
                        <small>画面の表示桁数だけを切り替える設定</small>
                    </button>
                    <button type="button" class="cmd-card-btn" data-s3w3="round">
                        <strong>[B] <code>=ROUND(A2, 2)</code> 関数を使う</strong>
                        <small>指定した桁数で数値そのものを四捨五入する関数</small>
                    </button>
                </div>
            </div>
        `;
        wa.querySelectorAll('[data-s3w3]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.dataset.s3w3 === 'round') {
                    playSe('laser');
                    const stars = calcStars(duelState.stageMisses);
                    duelState.stageStars[3] = stars;
                    const bonus = stars * 50;
                    updateScore(60 + bonus, true);
                    updateStepPills(3);
                    damageBoss(10, 'ぐはっ…ROUNDの罠まで見破るとは…');
                    setProgress(65);
                    showCallout('ROUND 3 CLEAR!!', 'ROUND(A2,2) FINISH!!', 'overdrive');
                    setLog(`ROUND 3 CLEAR: MEDIAN/COUNTIF/ROUND 3連撃完了 (+${60 + bonus}pt)`);
                    openEventModal(
                        `🧙 ROUND 3 関数コンボ完全突破！ ${'⭐'.repeat(stars)}`,
                        `統計関数と引っかけ罠をすべて見抜いたニャ！（ミス ${duelState.stageMisses}回 ／ +${bonus}pt）<br><br>` +
                        `<strong>【教科書p.161 超重要ポイント】</strong><br>` +
                        `・外れ値に強い代表値＝<strong>中央値 <code>MEDIAN</code></strong><br>` +
                        `・条件に合う個数＝<code>COUNTIF(範囲, 条件)</code><br>` +
                        `・<strong>表示形式の丸め</strong>は「見た目だけ」、<strong><code>ROUND</code>関数</strong>は「セルの中身自体」を四捨五入する！`,
                        'ROUND 4：フェイクグラフ粉砕へ ▶',
                        setupStage4
                    );
                } else {
                    playSe('ng');
                    damageHero(10, setupStage3);
                    setSpeech('ひっかかったニャ！表示形式は<strong>見た目だけ</strong>変わるから、後で掛け算すると元の端数 <code>3.14159</code> が復活しちゃうニャ！中身ごと丸める関数を選ぶニャ！', true);
                    setLog('[MISS] 表示形式は見た目のみ！中身を丸めるのは ROUND関数 (-10HP)');
                }
            });
        });
    }
}

// ============================================================================
// 6. ステージ4：フェイクグラフ3連撃を粉砕！（Canvasライブ矯正バトル！）
// ============================================================================
const S4_WAVES = [
    {
        id: 'axis',
        title: 'Wave 1/3：縦軸の途中省略トリック（0から始まらない棒グラフ）',
        desc: '魔王：「見ろ！B店は98点、A店は95点。棒の高さが<strong>2.5倍以上</strong>もあるからB店の圧勝だ！」',
        correctAct: 'fix_axis',
        choices: [
            { id: 'fix_axis', title: '[A] 縦軸を「0」からスタートに矯正する', sub: '92〜100だけ切り取って差を誇張する印象操作を暴く' },
            { id: 'ignore',   title: '[B] 2.5倍の差に見えるのでこのまま採用する', sub: '縦軸の目盛り開始点は気にせず差をそのまま報告する' }
        ],
        okMsg: 'パリンッ！！縦軸を <strong>0からスタート</strong> に直したら、95点と98点はほとんど横並びだったニャ！縦軸の途中省略は一番多い印象操作ニャ！',
        ngMsg: '騙されたニャ！縦軸の目盛りをよく見ろ！92から始まってるせいで、たった3点差が2.5倍以上に見えてるだけニャ！'
    },
    {
        id: 'pie3d',
        title: 'Wave 2/3：斜め3D円グラフの遠近感トリック',
        desc: '魔王：「手前のバグ(15%)が奥の正常(45%)と同じくらい巨大に見えるだろ？もう世界はバグだらけだ！」',
        correctAct: 'fix_2d',
        choices: [
            { id: 'ignore', title: '[A] 立体グラフのまま見栄え重視で採用する', sub: '手前が強調される3Dの厚みを残したまま報告する' },
            { id: 'fix_2d', title: '[B] フラットな2D横棒グラフへ変形して矯正する', sub: '3Dの遠近感と厚みによる面積の錯覚を排除する' }
        ],
        okMsg: 'パリンッ！！フラットな2Dグラフに直したら、<strong>正常(45%)がバグ(15%)のちょうど3倍</strong>だと一目瞭然になったニャ！',
        ngMsg: '3Dグラフの遠近感に騙されたニャ！手前の扇形は側面（厚み）が足されて実際より異常に大きく見える罠があるニャ！'
    },
    {
        id: 'area',
        title: 'Wave 3/3：縦横2倍で「面積4倍」絵グラフ詐欺',
        desc: '魔王：「去年の売上100万→今年200万（2倍）だ！アイコンを縦2倍×横2倍でドーンと大きく描いたぞ！」',
        correctAct: 'fix_width',
        choices: [
            { id: 'fix_width', title: '[A] 横幅を揃えた2D棒グラフ（面積2倍）に矯正する', sub: '縦横2倍にすると面積が 2×2＝4倍 に誇張されるのを防ぐ' },
            { id: 'ignore',    title: '[B] 売上2倍なので縦横2倍拡大のままで採用する', sub: '縦も横も2倍に拡大して見た目の迫力を優先する' }
        ],
        okMsg: 'パリンッ！！幅を揃えた棒グラフで<strong>正しい2倍差</strong>に矯正完了！縦横2倍＝面積4倍の視覚トリックを完全粉砕したニャ！',
        ngMsg: '算数の罠にハマったニャ！縦2倍×横2倍に拡大すると<strong>面積は4倍</strong>になってしまい、実際より2倍も盛った印象操作になるニャ！'
    }
];

let s4Idx = 0;
let s4Fixed = false;

function setupStage4() {
    duelState.stage = 4;
    duelState.stageMisses = 0;
    s4Idx = 0;
    s4Fixed = false;
    updateStepPills(4);
    setProgress(68);
    const tEl = document.getElementById('phase-title');
    const sEl = document.getElementById('phase-sub');
    if (tEl) tEl.textContent = 'ROUND 4：フェイクグラフ3連撃を粉砕！';
    if (sEl) sEl.textContent = 'バグ魔王の印象操作グラフ（教科書p.163）を見破り、正しい2Dグラフへ矯正せよ！';
    setSpeech('魔王が最終防衛<strong>「悪質フェイクグラフ3連撃」</strong>を展開したニャ！<br>見た目の錯覚を見破って、正しいグラフへパリンと矯正するニャ！');
    setHamster('「縦軸の0省略・3D遠近感・面積4倍の3大トリック、全部見抜けハム！」');
    setLog('ROUND 4 START: 印象操作グラフ看破バトル（全3Wave）');
    showCallout('ROUND 4 // FIGHT!!', 'FAKE GRAPH CRUSHER', 'normal');
    renderStage4();
}

function drawStage4Canvas(waveId, fixed) {
    const cv = document.getElementById('s4-graph-canvas');
    if (!cv) return;
    const c = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    c.clearRect(0, 0, W, H);
    c.fillStyle = fixed ? '#071B18' : '#1B0B18';
    c.fillRect(0, 0, W, H);

    c.fillStyle = fixed ? '#10B981' : '#F43F5E';
    c.fillRect(12, 10, fixed ? 190 : 210, 22);
    c.fillStyle = '#041019';
    c.font = '900 11px "M PLUS Rounded 1c", sans-serif';
    c.fillText(fixed ? '✅ 矯正完了：正しい2Dグラフ' : '⚠️ 魔王の印象操作フェイクグラフ', 18, 25);

    if (waveId === 'axis') {
        const x0 = 66, yTop = 46, yBot = H - 30;
        const chartH = yBot - yTop;
        c.strokeStyle = '#94A3B8';
        c.lineWidth = 2;
        c.beginPath(); c.moveTo(x0, yTop); c.lineTo(x0, yBot); c.lineTo(W - 30, yBot); c.stroke();

        const minY = fixed ? 0 : 92;
        const maxY = 100;
        const ticks = fixed ? [0, 50, 100] : [92, 96, 100];
        c.fillStyle = fixed ? '#6EE7B7' : '#FDA4AF';
        c.font = '800 11px "JetBrains Mono", monospace';
        c.textAlign = 'right';
        ticks.forEach(tk => {
            const ty = yBot - ((tk - minY) / (maxY - minY)) * chartH;
            c.fillText(String(tk), x0 - 8, ty + 4);
        });
        c.textAlign = 'left';

        const vals = [{ lbl: 'A店 (95点)', v: 95, col: '#22D3EE' }, { lbl: 'B店 (98点)', v: 98, col: fixed ? '#10B981' : '#F43F5E' }];
        vals.forEach((d, i) => {
            const bx = x0 + 65 + i * 170;
            const bh = Math.round(((d.v - minY) / (maxY - minY)) * chartH);
            c.fillStyle = d.col;
            c.fillRect(bx, yBot - bh, 80, bh);
            c.strokeStyle = '#FFFFFF';
            c.lineWidth = 2;
            c.strokeRect(bx, yBot - bh, 80, bh);
            c.fillStyle = '#F8FAFC';
            c.font = '900 12px "M PLUS Rounded 1c", sans-serif';
            c.fillText(d.lbl, bx - 2, H - 10);
        });
        if (!fixed) {
            c.fillStyle = '#FACC15';
            c.font = '900 12px "M PLUS Rounded 1c", sans-serif';
            c.fillText('← Y軸が「92」スタート！', x0 + 250, 74);
        }
    } else if (waveId === 'pie3d') {
        if (!fixed) {
            const cx = W / 2, cy = 112, rx = 150, ry = 50, depth = 36;
            c.fillStyle = '#0E7490';
            c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2); c.fill();
            c.fillStyle = '#9F1239';
            c.beginPath();
            c.ellipse(cx, cy + depth, rx, ry, 0, 0.15 * Math.PI, 0.85 * Math.PI);
            c.lineTo(cx - rx * Math.cos(0.15 * Math.PI), cy + ry * Math.sin(0.15 * Math.PI));
            c.ellipse(cx, cy, rx, ry, 0, 0.85 * Math.PI, 0.15 * Math.PI, true);
            c.closePath();
            c.fill();
            c.fillStyle = '#FF3B8B';
            c.beginPath();
            c.moveTo(cx, cy);
            c.ellipse(cx, cy, rx, ry, 0, 0.15 * Math.PI, 0.85 * Math.PI);
            c.closePath();
            c.fill();
            c.strokeStyle = '#FFFFFF';
            c.lineWidth = 2;
            c.stroke();
            c.fillStyle = '#FFFFFF';
            c.font = '900 13px "M PLUS Rounded 1c", sans-serif';
            c.fillText('奥：正常 45%（薄く小さく見える）', cx - 105, cy - 16);
            c.fillText('手前：バグ 15%（厚みで超巨大に見える！）', cx - 135, cy + depth + 24);
        } else {
            const bars = [
                { lbl: '正常 45%', v: 45, col: '#10B981' },
                { lbl: 'その他 40%', v: 40, col: '#22D3EE' },
                { lbl: 'バグ 15%', v: 15, col: '#F43F5E' }
            ];
            bars.forEach((b, i) => {
                const y = 60 + i * 48;
                c.fillStyle = '#F8FAFC';
                c.font = '900 12px "M PLUS Rounded 1c", sans-serif';
                c.fillText(b.lbl, 24, y + 16);
                const bw = Math.round((b.v / 50) * 340);
                c.fillStyle = b.col;
                c.fillRect(130, y, bw, 24);
                c.strokeStyle = '#FFFFFF';
                c.lineWidth = 2;
                c.strokeRect(130, y, bw, 24);
            });
        }
    } else {
        if (!fixed) {
            c.fillStyle = '#22D3EE';
            c.fillRect(85, 118, 60, 60);
            c.strokeStyle = '#FFFFFF'; c.lineWidth = 2; c.strokeRect(85, 118, 60, 60);
            c.fillStyle = '#F43F5E';
            c.fillRect(285, 58, 120, 120);
            c.strokeRect(285, 58, 120, 120);
            c.fillStyle = '#FFFFFF';
            c.font = '900 12px "M PLUS Rounded 1c", sans-serif';
            c.fillText('去年：100万円 (1×1)', 62, 198);
            c.fillText('今年：200万円 (縦2×横2＝面積4倍!!)', 235, 198);
        } else {
            c.fillStyle = '#22D3EE';
            c.fillRect(105, 123, 70, 55);
            c.strokeStyle = '#FFFFFF'; c.lineWidth = 2; c.strokeRect(105, 123, 70, 55);
            c.fillStyle = '#10B981';
            c.fillRect(305, 68, 70, 110);
            c.strokeRect(305, 68, 70, 110);
            c.fillStyle = '#FFFFFF';
            c.font = '900 12px "M PLUS Rounded 1c", sans-serif';
            c.fillText('去年：100万円', 95, 198);
            c.fillText('今年：200万円（正しく面積2倍！）', 255, 198);
        }
    }
}

function renderStage4() {
    const wa = document.getElementById('work-area');
    if (!wa) return;
    const w = S4_WAVES[s4Idx];
    setProgress(68 + Math.round((s4Idx / S4_WAVES.length) * 14));

    wa.innerHTML = `
        <div class="spell-card" style="text-align:left;">
            <div style="font-size:0.84rem; font-weight:900; color:#FDE047; margin-bottom:6px;">💥 ${escapeHtml(w.title)}</div>
            <p style="margin:0 0 10px; font-size:0.88rem;">${w.desc}</p>
            <canvas id="s4-graph-canvas" class="live-canvas" width="540" height="210" aria-label="印象操作グラフCanvas"></canvas>
            ${s4Fixed ? `
                <div class="ok-banner" style="margin-top:12px;">✨ ${w.okMsg}</div>
                <div class="action-bar-row" style="margin-top:10px;">
                    <button type="button" class="btn-cyber" id="btn-s4-next">${s4Idx + 1 >= S4_WAVES.length ? 'ROUND 4を完全突破！ ▶' : '次のフェイクグラフへ ▶'}</button>
                </div>
            ` : `
                <div class="cmd-grid" style="margin-top:12px;">
                    ${w.choices.map(ch => `
                        <button type="button" class="cmd-card-btn" data-s4-act="${ch.id}">
                            <strong>${escapeHtml(ch.title)}</strong>
                            <small>${escapeHtml(ch.sub)}</small>
                        </button>
                    `).join('')}
                </div>
            `}
        </div>
    `;
    drawStage4Canvas(w.id, s4Fixed);

    wa.querySelectorAll('[data-s4-act]').forEach(btn => {
        btn.addEventListener('click', () => {
            if (btn.dataset.s4Act === w.correctAct) {
                s4Fixed = true;
                playSe('crack');
                updateScore(50, true);
                damageBoss(8, 'ぐわぁっ！グラフが粉々に…！');
                showCallout('GUARD BREAK!!', 'FAKE GRAPH DESTROYED!!', 'overdrive');
                setSpeech(w.okMsg);
                setLog(`[CRACK] ${w.title} を正しい2Dグラフへ矯正 (+50pt)`);
                renderStage4();
            } else {
                playSe('ng');
                damageHero(15, setupStage4);
                setSpeech(w.ngMsg, true);
                setLog('[MISS] 印象操作トリックに騙された！ (-15HP)');
            }
        });
    });

    document.getElementById('btn-s4-next')?.addEventListener('click', () => {
        playSe('click');
        s4Idx++;
        s4Fixed = false;
        if (s4Idx >= S4_WAVES.length) {
            const stars = calcStars(duelState.stageMisses);
            duelState.stageStars[4] = stars;
            const bonus = stars * 50;
            updateScore(bonus, true);
            updateStepPills(4);
            setProgress(82);
            setLog(`ROUND 4 CLEAR: 3大印象操作グラフを完全粉砕！ (+${bonus}pt)`);
            openEventModal(
                `🔨 ROUND 4 フェイクグラフ全粉砕！ ${'⭐'.repeat(stars)}`,
                `魔王の印象操作3連撃をすべて見破ったニャ！（ミス ${duelState.stageMisses}回 ／ +${bonus}pt）<br><br>` +
                `<strong>【教科書p.163 グラフ読解チェックリスト】</strong><br>` +
                `① 縦軸は <strong>0</strong> から始まっているか？<br>` +
                `② <strong>3D遠近感</strong>で手前が盛られていないか？<br>` +
                `③ 絵グラフで<strong>縦横両方拡大（面積4倍）</strong>されていないか？`,
                'FINAL ROUND：電脳最終試験8問へ ▶',
                setupStage5
            );
        } else {
            renderStage4();
        }
    });
}

// ============================================================================
// 7. ステージ5：共通テスト実戦・電脳最終試験（全8問・文長均等化＆均等シャッフル）
// ============================================================================
const QUIZ_BANK = [
    {
        id: 'eq1', tag: '演算子・基本',
        q: '表計算ソフトの比較演算子で「A2 と B2 が等しくない」を表す正しい書き方は？',
        opts: ['A2 != B2', 'A2 <> B2', 'A2 =/= B2', 'A2 >< B2'],
        answer: 1,
        exp: '表計算ソフトの「等しくない」は <code>&lt;&gt;</code>（小なり＋大なり）を使うニャ！'
    },
    {
        id: 'eq2', tag: '教科書p.160・範囲罠',
        q: 'セルに B2=10, B3=20, B4=30, B5=40 が入っているとき、<code>=SUM(B2,B5)</code> の計算結果は？',
        opts: ['100', '50', '60', 'エラーになる'],
        answer: 1,
        exp: 'カンマ <code>,</code> は個別のセル指定なので B2(10)＋B5(40)＝<strong>50</strong>！全範囲の100にしたいときはコロン <code>:</code> だニャ！'
    },
    {
        id: 'eq3', tag: '相対・絶対参照',
        q: 'セル C2 に <code>=B2*$B$6</code> と入力し、セル C4 にコピーしたとき、C4 の数式はどうなるか？',
        opts: ['=B4*$B$8', '=B2*$B$6', '=B4*$B$6', '=D4*$D$6'],
        answer: 2,
        exp: '相対参照の <code>B2</code> だけ2行下へズレて <code>B4</code> になり、絶対参照の <code>$B$6</code> は固定されたまま！よって <code>=B4*$B$6</code> ニャ！'
    },
    {
        id: 'eq4', tag: '2次元・複合参照',
        q: 'A列(A2:A4)に定価、1行目(B1:C1)に割引率が入った2次元表で、B2 に入れて縦・横すべてのマスへ一括コピーできる数式は？',
        opts: ['=A2*B1', '=$A$2*$B$1', '=$A2*B$1', '=A$2*$B1'],
        answer: 2,
        exp: '定価は横にズレないよう列A固定（<code>$A2</code>）、割引率は縦にズレないよう行1固定（<code>B$1</code>）！よって <code>=$A2*B$1</code> が正解ニャ！'
    },
    {
        id: 'eq5', tag: '基本統計量・外れ値',
        q: 'データ <code>[5, 6, 7, 8, 500]</code> のように極端な外れ値が1つあるとき、影響を受けにくい代表値と関数名の組は？',
        opts: ['平均値：AVERAGE', '中央値：MEDIAN', '分散：VAR.P', '合計：SUM'],
        answer: 1,
        exp: '昇順に並べた真ん中の値を使う<strong>中央値（<code>MEDIAN</code>）</strong>は外れ値 500 の影響を受けにくく、7 のまま安定するニャ！'
    },
    {
        id: 'eq6', tag: '条件分岐・件数集計',
        q: 'C2〜C30 の中から「"合格"」と入力されているセルの個数を数える正しい数式は？',
        opts: ['=SUM(C2:C30, "合格")', '=COUNTIF(C2:C30, "合格")', '=IF(C2:C30, "合格")', '=AVERAGE(C2:C30, "合格")'],
        answer: 1,
        exp: '条件に一致するセルの個数を数えるのは <strong><code>COUNTIF(範囲, 条件)</code></strong> ニャ！'
    },
    {
        id: 'eq7', tag: '教科書p.161・ROUND罠',
        q: 'セル A2（中身 3.14159）の表示形式だけ小数第2位（見た目 3.14）にした場合と、<code>=ROUND(A2, 2)</code> を使った場合の違いとして正しいものは？',
        opts: [
            '表示形式もROUNDも両方ともセルの中身が 3.14 に変わる',
            '表示形式は見た目だけでROUNDは中身が 3.14 になる',
            'ROUND関数は見た目だけ変わり表示形式は中身が書き換わる',
            'どちらも四捨五入ではなく小数第2位で端数が切り捨てになる'
        ],
        answer: 1,
        exp: '教科書p.161の超重要ポイント！表示形式は「見た目だけ」、<strong><code>ROUND</code>関数は「セルの中身の数値そのもの」</strong>を四捨五入するニャ！'
    },
    {
        id: 'eq8', tag: '教科書p.163・印象操作',
        q: 'データの差を実際以上に誇張してしまう「印象操作グラフ」に該当しない（最も公正な）グラフはどれ？',
        opts: [
            '縦軸を 0 ではなく 90 からスタートさせた棒グラフ',
            '手前の項目を厚み付きで斜めに大きく見せた3D円グラフ',
            '値が2倍のデータを縦2倍×横2倍で描いた面積4倍の絵グラフ',
            '縦軸を 0 から始め同じ幅で高さを比べた2D棒グラフ'
        ],
        answer: 3,
        exp: '縦軸を0から始め、幅を揃えたフラットな2D棒グラフこそ、誤解を生まない最も公正な可視化だニャ！'
    }
];

let s5Queue = [];
let s5Idx = 0;
let s5Answered = false;

function setupStage5(customQueue = null) {
    duelState.stage = 5;
    duelState.stageMisses = 0;
    duelState.isRetryWrongMode = Array.isArray(customQueue);
    const sourceList = customQueue ? [...customQueue] : [...QUIZ_BANK];
    const balancedSlots = buildBalancedSlots(sourceList.length, 4);
    s5Queue = sourceList.map((q, idx) => shuffleQuizQuestion(q, balancedSlots[idx]));
    s5Idx = 0;
    s5Answered = false;
    if (!duelState.isRetryWrongMode) duelState.quizResults = [];
    updateStepPills(5);
    setProgress(82);
    const tEl = document.getElementById('phase-title');
    const sEl = document.getElementById('phase-sub');
    if (tEl) tEl.textContent = duelState.isRetryWrongMode ? '🔥 弱点リベンジ：間違えた問題だけ再特訓！' : 'FINAL ROUND：電脳最終試験（全8問）';
    if (sEl) sEl.textContent = duelState.isRetryWrongMode ? '苦手をゼロにして完全勝利をもぎ取れ！' : 'バグ魔王の残りHPをゼロにしてK.O.を叩き込め！';
    setSpeech(duelState.isRetryWrongMode
        ? 'さっき落とした<strong>弱点問題だけ再特訓</strong>だニャ！一発で決めるニャ！'
        : '魔王のHPはあとわずか！<strong>最終試験（全8問）</strong>を突破して完全K.O.するニャ！');
    rotateHamster();
    setLog(`FINAL ROUND START: 最終試験開始（全${s5Queue.length}問）`);
    showCallout('FINAL ROUND!!', 'HEAVEN OR EXCEL — DUEL!!', 'overdrive');
    renderStage5();
}

function renderStage5() {
    const wa = document.getElementById('work-area');
    if (!wa) return;
    if (s5Idx >= s5Queue.length) {
        const okCnt = s5Queue.length - duelState.stageMisses;
        const stars = calcStars(duelState.stageMisses);
        if (!duelState.isRetryWrongMode) {
            duelState.stageStars[5] = stars;
            const perfectBonus = duelState.totalMisses === 0 ? 250 : stars * 50;
            updateScore(perfectBonus, true);
            updateStepPills(5);
            damageBoss(100, 'ぐわぁぁ…コタツへ撤退だ…');
        } else {
            updateScore(okCnt * 10, true);
        }
        setProgress(100);
        playSe('ko');
        showCallout('DESTROYED!!', 'K.O.!! BUG MAOU DEFEATED!!', 'overdrive');
        setLog(`FINAL EXAM CLEAR: ${okCnt}/${s5Queue.length}問正解！バグ魔王完全K.O.！`);
        const isNoMiss = !duelState.isRetryWrongMode && duelState.totalMisses === 0;
        openEventModal(
            isNoMiss ? '💥 ノーミス必殺！神・絶対参照ギガバースト！！' : (duelState.isRetryWrongMode ? '🔥 弱点再特訓 完了！' : `🏆 バグ魔王 完全K.O.撃破！ ${'⭐'.repeat(stars)}`),
            isNoMiss
                ? `全ラウンド総ミス <strong>0回</strong>！！<br><strong>【神・絶対参照ギガバースト】</strong>が炸裂し、バグ魔王を完全に吹っ飛ばしたニャ！（完璧ボーナス +250pt）`
                : `最終試験：<strong>${okCnt} / ${s5Queue.length} 問正解！</strong><br><br>数式・参照・関数・グラフ読解の力で、街のスプレッドシートは完全に平和を取り戻したニャ！`,
            '結果＆あいことばを見る 🏆',
            showClearScreen
        );
        return;
    }

    const q = s5Queue[s5Idx];
    s5Answered = false;
    setProgress(82 + Math.round((s5Idx / s5Queue.length) * 18));
    const labels = ['ア', 'イ', 'ウ', 'エ'];
    wa.innerHTML = `
        <div class="quiz-card">
            <div class="quiz-meta">
                <span class="quiz-tag">📌 ${escapeHtml(q.tag)}</span>
                <strong style="font-size:0.86rem; color:#FDE047;">Q ${s5Idx + 1} / ${s5Queue.length}</strong>
            </div>
            <p class="quiz-q">${q.q}</p>
            <div class="quiz-opts">
                ${q.shuffledOpts.map((opt, idx) => `
                    <button type="button" class="quiz-opt-btn" data-q-opt="${idx}">
                        <strong>${labels[idx]}.</strong> ${escapeHtml(opt)}
                    </button>
                `).join('')}
            </div>
            <div id="quiz-fb-slot"></div>
        </div>
    `;
    wa.querySelectorAll('[data-q-opt]').forEach(btn => {
        btn.addEventListener('click', () => handleStage5Answer(Number(btn.dataset.qOpt)));
    });
}

function handleStage5Answer(chosenIdx) {
    if (s5Answered) return;
    s5Answered = true;
    const q = s5Queue[s5Idx];
    const isOk = chosenIdx === q.shuffledAnswer;
    document.querySelectorAll('[data-q-opt]').forEach((b, idx) => {
        b.disabled = true;
        if (idx === q.shuffledAnswer) b.classList.add('correct');
        else if (idx === chosenIdx && !isOk) b.classList.add('wrong');
    });

    const baseQ = QUIZ_BANK.find(x => x.id === q.id) || q;
    const ex = duelState.quizResults.find(r => r.qObj.id === q.id);
    if (ex) {
        ex.chosenText = q.shuffledOpts[chosenIdx];
        ex.correct = isOk;
    } else {
        duelState.quizResults.push({ qObj: baseQ, chosenText: q.shuffledOpts[chosenIdx], correct: isOk });
    }

    if (isOk) {
        playSe('slash');
        updateScore(30, true);
        if (!duelState.isRetryWrongMode && duelState.bossHp > 4) damageBoss(3, 'ぐっ…効くぜ…');
        showCallout(`${duelState.combo} HITS!!`, duelState.tension >= 100 ? 'OVERDRIVE CRITICAL!!' : 'CRITICAL HIT!!', duelState.tension >= 100 ? 'overdrive' : 'normal');
        setSpeech('ビシッと正解ニャ！その調子でK.O.を叩き込むニャ！');
        setLog(`[PASS] Q${s5Idx + 1} (${q.tag}) 正解 +30pt`);
    } else {
        playSe('ng');
        damageHero(10);
        setSpeech('惜しいニャ！解説を読んで、クリア後の「弱点再特訓」でリベンジするニャ！', true);
        setLog(`[FAIL] Q${s5Idx + 1} (${q.tag}) 不正解 → 復習リスト登録`);
    }

    const slot = document.getElementById('quiz-fb-slot');
    if (slot) {
        slot.innerHTML = `
            <div class="quiz-fb"><strong>${isOk ? '✅ 正解！' : '❌ 不正解…'}</strong> ${q.exp}</div>
            <div style="margin-top:12px; text-align:right;">
                <button type="button" class="btn-cyber" id="btn-quiz-next">
                    ${s5Idx + 1 >= s5Queue.length ? 'とどめを刺す！ 🏆' : '次の問題へ ▶'}
                </button>
            </div>
        `;
        document.getElementById('btn-quiz-next')?.addEventListener('click', () => {
            playSe('click');
            s5Idx++;
            renderStage5();
        });
    }
}

// ============================================================================
// 8. クリア画面・解説レビュー・あいことばコピー
// ============================================================================
function showClearScreen() {
    switchScreen('screen-clear');
    playSe('clear');

    let rank = 'C', stars = 2;
    let comment = '「まだまだ修行が必要ニャ！虎の巻を見て再挑戦するニャ！」';
    let subBadge = '表計算バトル完走！';
    if (duelState.totalMisses === 0) {
        rank = 'S+';
        stars = 5;
        comment = '「ノーミス完全K.O.ニャ！！神・絶対参照ギガバーストの使い手だニャ！やっとコタツで寝られるニャ…」';
        subBadge = '👑 ノーミス完全勝利！神・絶対参照マスター！';
    } else if (duelState.score >= 820) {
        rank = 'S';
        stars = 5;
        comment = '「伝説の表計算ハッカーニャ！魔王もタンコブ作ってふてくされてるニャ！」';
        subBadge = '✨ 表計算＆グラフ読解の達人！';
    } else if (duelState.score >= 640) {
        rank = 'A';
        stars = 4;
        comment = '「なかなかの腕前ニャ！複合参照とROUNDもバッチリだな！」';
    } else if (duelState.score >= 460) {
        rank = 'B';
        stars = 3;
        comment = '「合格ラインニャ！間違えた問題だけ再特訓して完璧を目指すニャ！」';
    }

    const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setT('rank-display', rank);
    setT('stars-display', '⭐'.repeat(stars) + '☆'.repeat(5 - stars));
    setT('score-final', `${duelState.score} pt（MAX ${duelState.maxCombo} HITS ／ ミス ${duelState.totalMisses}回）`);
    setT('clear-comment', comment);
    setT('clear-sub-badge', subBadge);

    const names = { 1: 'R1演算子', 2: 'R2参照', 3: 'R3関数', 4: 'R4グラフ', 5: 'FINAL試験' };
    const sl = document.getElementById('phase-star-list');
    if (sl) {
        sl.innerHTML = [1, 2, 3, 4, 5].map(n => `<span class="phase-star-chip">${names[n]} ${'⭐'.repeat(duelState.stageStars[n] || 1)}</span>`).join('');
    }

    const wrong = duelState.quizResults.filter(r => !r.correct);
    const total = duelState.quizResults.length || QUIZ_BANK.length;
    setT('review-status-text', wrong.length === 0
        ? `🏆 最終試験：${total}/${total}問 パーフェクト達成！`
        : `📋 最終試験：${total - wrong.length}/${total}問 正解（あと ${wrong.length} 問を復習しよう！）`);
    const retryBtn = document.getElementById('btn-retry-wrong');
    if (retryBtn) retryBtn.style.display = wrong.length > 0 ? 'inline-block' : 'none';
}

function openReviewModal() {
    const modal = document.getElementById('review-modal');
    const list = document.getElementById('review-list');
    if (!modal || !list) return;
    const items = duelState.quizResults.length ? duelState.quizResults : QUIZ_BANK.map(q => ({ qObj: q, chosenText: '', correct: false }));
    list.innerHTML = items.map((r, i) => `
        <div class="review-item ${r.correct ? 'ok' : 'ng'}">
            <div style="font-size:0.9rem; font-weight:900; margin-bottom:4px;">${r.correct ? '✅' : '❌'} Q${i + 1} [${escapeHtml(r.qObj.tag)}] ${r.qObj.q}</div>
            <div style="font-size:0.82rem; color:#CBD5E1;">
                <strong style="color:#6EE7B7;">正解：${escapeHtml(r.qObj.opts[r.qObj.answer])}</strong><br>
                ${r.qObj.exp}
            </div>
        </div>
    `).join('');
    modal.classList.remove('hidden');
    playSe('click');
}

function copyKeyword() {
    const el = document.getElementById('keyword-val');
    const btn = document.getElementById('btn-copy-keyword');
    if (!el) return;
    const text = el.textContent.trim();
    const done = () => {
        playSe('ok');
        if (btn) {
            const orig = btn.textContent;
            btn.textContent = '✅ コピー完了！';
            btn.classList.add('copied');
            setTimeout(() => { btn.textContent = orig; btn.classList.remove('copied'); }, 2000);
        }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(() => { fallbackCopy(text); done(); });
    } else {
        fallbackCopy(text);
        done();
    }
}

function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
}

// ============================================================================
// 9. イベント配線・起動
// ============================================================================
function goHome() {
    playSe('click');
    document.getElementById('event-overlay')?.classList.add('hidden');
    switchScreen('screen-title');
}

function startDuel() {
    duelState.score = 0;
    duelState.combo = 0;
    duelState.maxCombo = 0;
    duelState.tension = 0;
    duelState.bossHp = 100;
    duelState.heroHp = 100;
    duelState.totalMisses = 0;
    duelState.stageStars = {};
    duelState.quizResults = [];
    duelState.isRetryWrongMode = false;
    updateScore(0, false);
    renderHpBars();
    setBossStatus('ふてぶてしく腕組み中');
    playSe('click');
    switchScreen('screen-game');
    setupStage1();
}

function bindEvents() {
    document.getElementById('btn-start-game')?.addEventListener('click', startDuel);
    document.getElementById('btn-replay-all')?.addEventListener('click', startDuel);
    document.getElementById('btn-home')?.addEventListener('click', goHome);
    document.getElementById('btn-clear-home')?.addEventListener('click', goHome);
    document.getElementById('event-btn')?.addEventListener('click', closeEventAndProceed);
    document.getElementById('btn-bgm')?.addEventListener('click', toggleBgm);
    document.getElementById('btn-se')?.addEventListener('click', toggleSe);
    document.getElementById('btn-copy-keyword')?.addEventListener('click', copyKeyword);

    const openG = () => { playSe('click'); document.getElementById('guide-modal')?.classList.remove('hidden'); };
    const closeG = () => { playSe('click'); document.getElementById('guide-modal')?.classList.add('hidden'); };
    document.getElementById('btn-guide')?.addEventListener('click', openG);
    document.getElementById('btn-title-guide')?.addEventListener('click', openG);
    document.getElementById('btn-close-guide')?.addEventListener('click', closeG);
    document.getElementById('btn-close-guide-foot')?.addEventListener('click', closeG);

    document.getElementById('btn-open-review')?.addEventListener('click', openReviewModal);
    const closeR = () => { playSe('click'); document.getElementById('review-modal')?.classList.add('hidden'); };
    document.getElementById('btn-close-review')?.addEventListener('click', closeR);
    document.getElementById('btn-close-review-foot')?.addEventListener('click', closeR);

    document.getElementById('btn-retry-wrong')?.addEventListener('click', () => {
        const wrong = duelState.quizResults.filter(r => !r.correct).map(r => r.qObj);
        if (!wrong.length) return;
        playSe('click');
        switchScreen('screen-game');
        setupStage5(wrong);
    });

    ['guide-modal', 'review-modal'].forEach(id => {
        const m = document.getElementById(id);
        m?.addEventListener('click', e => { if (e.target === m) m.classList.add('hidden'); });
    });
}

document.addEventListener('DOMContentLoaded', bindEvents);
