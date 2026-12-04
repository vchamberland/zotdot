import { test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

// Exercise the actual preference wiring without starting its Zotero client.
const source = readFileSync(new URL('./zotdot.user.js', import.meta.url), 'utf8');
const visibility = source.slice(
  source.indexOf('  // The visibility toggle lives on <html>'),
  source.indexOf('  function injectCss()'),
);

function apply(hide) {
  const root = { dataset: {} };
  runInNewContext(`${visibility}\nHIDE_ABSENT = ${hide};\napplyHideAbsent(HIDE_ABSENT);`, {
    document: { documentElement: root },
  });
  return root.dataset;
}

test('hiding absent dots sets the attribute the stylesheet reads', () => {
  expect(apply(true)).toEqual({ zotdotHideAbsent: '1' });
});

test('showing absent dots removes the attribute', () => {
  expect(apply(false)).toEqual({});
});

test('the attribute maps to the rule that hides only red dots', () => {
  const [key] = Object.keys(apply(true));
  const attr = `data-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
  const rule = source.match(new RegExp(`html\\[${attr}="1"\\][^{]*\\{[^}]*\\}`));
  expect(rule).not.toBeNull();
  expect(rule[0]).toContain('.zotdot[data-zotdot="miss"]');
  for (const state of ['hit', 'title', 'unknown']) {
    expect(rule[0]).not.toContain(`data-zotdot="${state}"`);
  }
});

test('no documentElement is a no-op, not a crash', () => {
  expect(() => runInNewContext(`${visibility}\napplyHideAbsent(true);`, { document: {} })).not.toThrow();
});
