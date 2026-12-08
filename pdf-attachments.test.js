import { test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('./zotdot.user.js', import.meta.url), 'utf8');
const title = 'Classifying interpersonal synchrony in VR joint actions: human-human versus human-bot interactions';
const article = { data: { key: 'PUBLISHED', itemType: 'journalArticle', title, DOI: '10.1007/s10055-026-01502-3' } };
const pdf = (mode = 'imported_file', extra = {}) => ({ data: { itemType: 'attachment', parentItem: 'PUBLISHED', contentType: 'application/pdf', linkMode: mode, ...extra } });
const dot = () => ({ dataset: {}, isConnected: true, setAttribute() {} });
const settle = () => new Promise(r => setTimeout(r, 5));
function harness() {
  let now = 100000;
  let response = () => ({ body: [] });
  const requests = [];
  const context = {
    module: { exports: {} }, console, location: { href: '' },
    Date: class extends Date { static now() { return now; } },
    GM_getValue: (_, fallback) => fallback, GM_setValue() {},
    GM_xmlhttpRequest(opts) {
      const url = new URL(opts.url); requests.push(url.pathname + url.search.replace(/&_=.*/, ''));
      Promise.resolve().then(() => response(url)).then(r => opts.onload({ status: 200, responseHeaders: '', ...r, responseText: JSON.stringify(r.body) })).catch(error => opts.onerror({ error: error.message }));
    },
  };
  runInNewContext(source, context);
  const api = context.module.exports;
  const index = { doiMap: {}, titleMap: {}, creatorMap: {}, itemMap: {} };
  api.foldItems([article], index.doiMap, index.titleMap, index.creatorMap, index.itemMap);
  return { api, index, context, requests, advance() { now += 16000; }, respond(fn) { response = fn; },
    render(d = dot()) {
      const v = api.decide(article.data.DOI, title, index);
      api.paintDot(d, v.state, v); api.verifyAndCorrect(d, v, v, index); return d;
    } };
}

test('only PDF file attachment records count, not links, HTML, notes or deleted items', () => {
  const { api } = harness();
  for (const mode of ['imported_file', 'imported_url', 'linked_file']) expect(api.isPdfAttachment(pdf(mode), 'PUBLISHED')).toBe(true);
  for (const item of [pdf('linked_url'), pdf('embedded_image'), pdf('imported_file', { contentType: 'text/html' }), pdf('imported_file', { deleted: 1 }), pdf('imported_file', { parentItem: 'OTHER' }), pdf('imported_file', { itemType: 'note' }), { data: {} }, null]) {
    expect(api.isPdfAttachment(item, 'PUBLISHED')).toBe(false);
  }
});

for (const [name, children, state] of [['PDF', [pdf()], 'hit'], ['none', [], 'no-pdf'], ['snapshot only', [pdf('imported_file', { contentType: 'text/html' })], 'no-pdf']]) {
  test(`${name}: correct rendered shade, explicit tooltip, same item click`, async () => {
    const h = harness(); h.respond(url => ({ body: url.pathname.endsWith('/children') ? children : article }));
    const d = h.render(); expect(d.dataset.zotdot).toBe('pdf-unknown');
    await settle(); expect(d.dataset.zotdot).toBe(state);
    expect(d.title).toContain(state === 'hit' ? 'PDF attached' : 'no PDF attachment');
    d.onclick(); expect(h.context.location.href).toBe('zotero://select/library/items/PUBLISHED');
    expect(h.api.CSS).toMatch(/\[data-zotdot="no-pdf"\]\s*\{\s*background-color: #f97116;/);
  });
}

test('attachment errors and invalid responses never assert absence or PDF presence', async () => {
  for (const bad of [() => { throw Error('offline'); }, () => ({ status: 404, body: {} }), () => ({ body: { unexpected: true } })]) {
    const h = harness(); h.respond(url => url.pathname.endsWith('/children') ? bad() : { body: article });
    const d = h.render(); await settle();
    expect(d.dataset.zotdot).toBe('pdf-unknown'); expect(d.title).toContain('In Zotero — PDF attachment status unknown');
    expect(typeof d.onclick).toBe('function');
  }
});

test('pagination checks later children and never declares a truncated query absent', async () => {
  const h = harness(); let calls = 0;
  h.respond(() => ({ body: ++calls === 1 ? [pdf('linked_url')] : [pdf()], responseHeaders: 'Total-Results: 2' }));
  expect(await h.api.checkPdf('PUBLISHED')).toBe('present');
  expect(h.requests[1]).toContain('start=1');
  const incomplete = harness(); incomplete.respond(() => ({ body: [], responseHeaders: 'Total-Results: 10' }));
  expect(await incomplete.api.checkPdf('PUBLISHED')).toBe('unknown');
  const capped = harness(); capped.respond(() => ({ body: [pdf('linked_url')], responseHeaders: 'Total-Results: 10000' }));
  expect(await capped.api.checkPdf('PUBLISHED')).toBe('unknown'); expect(capped.requests).toHaveLength(20);
});

test('concurrent dots share checks, warm scans stay bounded, TTL detects add/remove', async () => {
  const h = harness(); let children = [];
  h.respond(url => ({ body: url.pathname.endsWith('/children') ? children : article }));
  const dots = Array.from({ length: 8 }, () => h.render()); await settle();
  expect(dots.every(d => d.dataset.zotdot === 'no-pdf')).toBe(true);
  expect(h.requests.filter(r => r.includes('/children'))).toHaveLength(1);
  for (const d of dots) h.render(d); await settle();
  expect(h.requests).toHaveLength(2); // one liveness GET, one children GET
  children = [pdf()]; h.advance(); h.render(dots[0]); await settle(); expect(dots[0].dataset.zotdot).toBe('hit');
  children = []; h.advance(); h.render(dots[0]); await settle(); expect(dots[0].dataset.zotdot).toBe('no-pdf');
  h.respond(url => { if (url.pathname.endsWith('/children')) throw Error('offline'); return { body: article }; });
  h.advance(); h.render(dots[0]); await settle(); expect(dots[0].dataset.zotdot).toBe('pdf-unknown');
});

test('selected publication uses its own attachments, never the preprint twin PDFs', async () => {
  const h = harness();
  h.api.foldItems([{ data: { ...article.data, key: 'PREPRINT', itemType: 'preprint', DOI: '10.21203/preprint' } }], h.index.doiMap, h.index.titleMap, h.index.creatorMap, h.index.itemMap);
  h.respond(url => ({ body: url.pathname.endsWith('/children') ? [] : article }));
  const d = h.render(); await settle(); expect(d.dataset.zotdot).toBe('no-pdf');
  expect(h.requests.every(r => !r.includes('PREPRINT'))).toBe(true);
});

test('preprint, amber, miss and unknown states never request attachment status', async () => {
  const h = harness();
  h.respond(() => ({ body: article }));
  for (const state of ['preprint', 'title', 'miss', 'unknown']) {
    const d = dot(); const v = { state, key: state === 'preprint' || state === 'title' ? 'PUBLISHED' : undefined };
    h.api.paintDot(d, state, v); h.api.verifyAndCorrect(d, v, v, h.index);
    expect(d.dataset.zotdot).toBe(state);
  }
  await settle(); expect(h.requests.some(r => r.includes('/children'))).toBe(false);
});

test('late attachment result cannot repaint a dot whose verdict changed', async () => {
  const h = harness(); let finish;
  h.respond(url => url.pathname.endsWith('/children') ? new Promise(resolve => { finish = resolve; }) : { body: article });
  const d = h.render(); await settle();
  h.api.paintDot(d, 'preprint', { key: 'PUBLISHED' });
  finish({ body: [] }); await settle(); expect(d.dataset.zotdot).toBe('preprint');
});

test('no-op membership refresh still rescans to notice child-only changes', async () => {
  const start = source.indexOf('    async function liveRefresh()');
  const end = source.indexOf("    document.addEventListener('visibilitychange'", start);
  let scans = 0;
  const context = { document: { visibilityState: 'visible' }, index: {}, meta: {}, Date, refreshIndex: async () => null, rescan: () => { scans++; } };
  await runInNewContext(`let refreshing = false; ${source.slice(start, end)}; liveRefresh()`, context);
  expect(scans).toBe(1);
  context.refreshIndex = async () => { throw Error('offline'); };
  await runInNewContext('liveRefresh()', context); expect(scans).toBe(2);
});
