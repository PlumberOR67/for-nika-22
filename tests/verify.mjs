import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

test('bundled couple illustration asset exists and is valid', () => {
  const imgPath = path.join(root, 'assets', 'couple-ny.jpg');
  assert.ok(fs.existsSync(imgPath), 'assets/couple-ny.jpg must exist');
  const stat = fs.statSync(imgPath);
  assert.ok(stat.size > 10_000, 'assets/couple-ny.jpg should be a non-empty JPEG');
});

test('index.html has semantic structure, OG tags, required hooks, and 6 gift cards', () => {
  const htmlPath = path.join(root, 'index.html');
  assert.ok(fs.existsSync(htmlPath), 'index.html must exist');
  const html = fs.readFileSync(htmlPath, 'utf8');

  assert.match(html, /<html[^>]+lang="ru"/i, 'HTML must declare Russian language');
  assert.match(html, /property="og:title"/i, 'Must include og:title for Telegram link preview');
  assert.match(html, /property="og:description"/i, 'Must include og:description');
  assert.match(html, /property="og:image"/i, 'Must include og:image');

  const requiredIds = [
    'snow-canvas',
    'confetti-canvas',
    'music-toggle',
    'envelope-screen',
    'envelope-card',
    'open-envelope-btn',
    'main-content',
    'gift-grid',
    'gift-counter',
    'coupon-card',
    'activate-coupon-btn',
    'coupon-stamp',
    'candle-btn',
    'candle-flame',
    'candle-smoke',
    'wish-message',
    'relight-btn',
  ];

  for (const id of requiredIds) {
    assert.match(html, new RegExp(`id="${id}"`), `Missing required element #${id}`);
  }

  const giftMatches = [...html.matchAll(/data-gift-id="(\d+)"/g)].map((m) => m[1]);
  assert.deepEqual(giftMatches, ['1', '2', '3', '4', '5', '6'], 'Must have exactly 6 gift cards numbered 1..6');

  assert.match(
    html,
    /<img[^>]+src="assets\/couple-ny\.jpg"[^>]+width="\d+"[^>]+height="\d+"|<img[^>]+width="\d+"[^>]+height="\d+"[^>]+src="assets\/couple-ny\.jpg"/i,
    'Hero couple image must have explicit width and height to avoid CLS'
  );
});

test('index.html copy respects emotional safety and anti-cliche guardrails', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const banned = [
    /счастья,\s*здоровья/i,
    /успехов\s+в\s+личной\s+жизни/i,
    /похуде/i,
    /калори/i,
    /бывш/i,
    /ссор[аеуы]/i,
    /диет/i,
  ];
  for (const rx of banned) {
    assert.doesNotMatch(html, rx, `Copy must not contain banned/trigger phrase matching ${rx}`);
  }
  assert.match(html, /Никус/i, 'Should address Nika warmly');
  assert.match(html, /Астана/i, 'Should include Astana');
  assert.match(html, /Самара/i, 'Should include Samara');
  assert.match(html, /22/, 'Should celebrate her 22nd birthday');
});

test('styles.css implements winter palette, Telegram 100dvh, safe areas, and reduced motion', () => {
  const cssPath = path.join(root, 'styles.css');
  assert.ok(fs.existsSync(cssPath), 'styles.css must exist');
  const css = fs.readFileSync(cssPath, 'utf8');

  assert.match(css, /#0B1324/i, 'Must include midnight blue #0B1324');
  assert.match(css, /#C4384B/i, 'Must include velvet crimson #C4384B');
  assert.match(css, /#F5CF87/i, 'Must include warm gold #F5CF87');
  assert.match(css, /100dvh/, 'Must use 100dvh for mobile in-app browsers');
  assert.match(css, /env\(safe-area-inset-/i, 'Must handle mobile safe-area insets');
  assert.match(css, /prefers-reduced-motion:\s*reduce/i, 'Must respect prefers-reduced-motion');
});

test('app.js has valid JS syntax and idempotent interactive state transitions', async () => {
  const jsPath = path.join(root, 'app.js');
  assert.ok(fs.existsSync(jsPath), 'app.js must exist');
  execFileSync(process.execPath, ['--check', jsPath], { stdio: 'pipe' });

  const mod = await import(`file://${jsPath.replace(/\\/g, '/')}?v=${Date.now()}`);
  assert.equal(typeof mod.createBirthdayState, 'function', 'app.js must export createBirthdayState');

  const state = mod.createBirthdayState(6);

  // Envelope open is idempotent on rapid double-taps
  assert.equal(state.openEnvelope(), true);
  assert.equal(state.openEnvelope(), false);
  assert.equal(state.isEnvelopeOpened(), true);

  // Gift unwrapping ignores duplicate taps and reports completion once
  const firstTap = state.unwrapGift('1');
  assert.deepEqual(firstTap, { changed: true, count: 1, allUnlocked: false });
  const duplicateTap = state.unwrapGift('1');
  assert.deepEqual(duplicateTap, { changed: false, count: 1, allUnlocked: false });

  for (const id of ['2', '3', '4', '5']) {
    const r = state.unwrapGift(id);
    assert.equal(r.changed, true);
    assert.equal(r.allUnlocked, false);
  }
  const finalGift = state.unwrapGift('6');
  assert.deepEqual(finalGift, { changed: true, count: 6, allUnlocked: true });
  assert.deepEqual(state.unwrapGift('6'), { changed: false, count: 6, allUnlocked: true });

  // Coupon activation is idempotent
  assert.equal(state.activateCoupon(), true);
  assert.equal(state.activateCoupon(), false);

  // Candle blow-out and relight state transitions
  assert.equal(state.blowCandle(), true);
  assert.equal(state.blowCandle(), false);
  assert.equal(state.relightCandle(), true);
  assert.equal(state.relightCandle(), false);
  assert.equal(state.blowCandle(), true);
});

test('app.js exports an audible Happy Birthday music-box sequence', async () => {
  const jsPath = path.join(root, 'app.js');
  const mod = await import(`file://${jsPath.replace(/\\/g, '/')}?v=${Date.now() + 1}`);
  assert.ok(Array.isArray(mod.MUSIC_BOX_SEQUENCE), 'app.js must export MUSIC_BOX_SEQUENCE');
  assert.ok(mod.MUSIC_BOX_SEQUENCE.length >= 24, 'Happy Birthday sequence should have at least 24 notes');
  for (const note of mod.MUSIC_BOX_SEQUENCE) {
    assert.ok(typeof note.beats === 'number' && note.beats > 0, 'Each note must have positive beats');
    if (note.freq !== null) {
      assert.ok(typeof note.freq === 'number' && note.freq >= 200 && note.freq <= 1600, 'Note frequency in audible range');
    }
  }
  const src = fs.readFileSync(jsPath, 'utf8');
  assert.doesNotMatch(src, /volume\s*=\s*0\.032/, 'Old near-silent 0.032 volume must be replaced');
});
