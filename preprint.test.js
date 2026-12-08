import { test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('./zotdot.user.js', import.meta.url), 'utf8');
const title = 'Classifying Interpersonal Synchrony in VR Joint Actions: Human-Human versus Human-Bot Interactions';
const pre = { data: { key: 'PREPRINT', itemType: 'preprint', title, DOI: '10.21203/rs.3.rs-5846894/v2', creators: [{ lastName: 'Arima' }] } };
const pub = { data: { key: 'PUBLISHED', itemType: 'journalArticle', title, DOI: '10.1007/s10055-026-01502-3' } };
function harness() {
  const store = new Map();
  let request = () => { throw new Error('Unexpected request'); };
  const context = {
    module: { exports: {} }, console,
    GM_getValue: (key, fallback) => store.has(key) ? structuredClone(store.get(key)) : fallback,
    GM_setValue: (key, value) => { store.set(key, structuredClone(value)); },
    GM_xmlhttpRequest: (opts) => {
      try {
        const r = request(new URL(opts.url));
        opts.onload({ status: 200, responseHeaders: 'Last-Modified-Version: 2\nZotero-Schema-Version: 42', ...r, responseText: JSON.stringify(r.body) });
      } catch (error) { opts.onerror({ error: error.message }); }
    },
    location: { href: '' },
  };
  runInNewContext(source, context);
  const api = context.module.exports;
  const index = { doiMap: {}, titleMap: {}, creatorMap: {}, itemMap: {} };
  return { api, index, store, context, respond: fn => { request = fn; }, fold(items) {
    api.foldItems(items, index.doiMap, index.titleMap, index.creatorMap, index.itemMap);
  } };
}
function dot() { return { dataset: {}, isConnected: true, setAttribute() {} }; }

test('preprint-only DOI and distinctive title matches are light blue and clickable', () => {
  const h = harness(); h.fold([pre]);
  for (const doi of [pre.data.DOI, pub.data.DOI, '']) {
    const v = h.api.decide(doi, title, h.index);
    expect(v.state).toBe('preprint'); expect(v.key).toBe('PREPRINT');
    const d = dot(); h.api.paintDot(d, v.state, v);
    expect(d.title).toContain('Preprint in Zotero');
    expect(d.title).toContain('published version not confirmed');
    d.onclick(); expect(h.context.location.href).toBe('zotero://select/library/items/PREPRINT');
  }
  expect(h.api.CSS).toContain('background-color: #93c5fd');
});

for (const order of [[pre, pub], [pub, pre]]) {
  test(`published title wins with order ${order.map(i => i.data.key).join(',')}, including separate batches`, () => {
    const h = harness();
    for (const item of order) h.fold([item]);
    for (const doi of ['', pub.data.DOI, pre.data.DOI]) {
      const v = h.api.decide(doi, title, h.index);
      expect(v.state).toBe('hit'); expect(v.key).toBe('PUBLISHED');
    }
  });
  test(`same DOI publication wins with order ${order.map(i => i.data.key).join(',')}`, () => {
    const h = harness(); h.fold(order.map(i => ({ data: { ...i.data, DOI: pub.data.DOI } })));
    expect(h.api.decide(pub.data.DOI, '', h.index).key).toBe('PUBLISHED');
  });
}

test('ambiguous preprint title stays amber unless an author corroborates', () => {
  const h = harness(); h.fold([{ data: { ...pre.data, title: 'Joint actions' } }]);
  expect(h.api.decide('', 'Joint actions', h.index).state).toBe('title');
  expect(h.api.decide('', 'Joint actions', h.index, 'Yoshiko Arima').state).toBe('preprint');
});

test('unrelated published generic title cannot hide an author-confirmed preprint', () => {
  const h = harness();
  h.fold([{ data: { ...pre.data, title: 'Joint actions' } },
    { data: { ...pub.data, title: 'Joint actions', creators: [{ lastName: 'Smith' }] } }]);
  const v = h.api.decide('', 'Joint actions', h.index, 'Yoshiko Arima');
  expect(v.state).toBe('preprint'); expect(v.key).toBe('PREPRINT');
  expect(h.api.decide('', 'Joint actions', h.index, 'Jane Smith').key).toBe('PUBLISHED');
});

test('evicting or editing the preferred publication reveals its preprint twin', () => {
  const h = harness(); h.fold([pub, pre]);
  h.api.evictItemKeys(['PUBLISHED'], h.index.doiMap, h.index.titleMap, h.index.creatorMap, h.index.itemMap);
  expect(h.api.decide(pub.data.DOI, title, h.index).state).toBe('preprint');
  h.fold([{ data: { ...pub.data, title: 'An unrelated published paper with a different title' } }]);
  expect(h.api.decide('', title, h.index).key).toBe('PREPRINT');
});

test('missing, unknown, published and skipped/deleted item behavior is retained', () => {
  const h = harness(); h.fold([pub, { data: { ...pre.data, key: 'TRASHED', deleted: 1 } }, { data: { ...pre.data, key: 'ATTACHMENT', itemType: 'attachment' } }]);
  expect(Object.keys(h.index.itemMap)).toEqual(['PUBLISHED']);
  expect(h.api.decide('', title, h.index).state).toBe('hit');
  expect(h.api.decide('', 'Missing paper', h.index).state).toBe('miss');
  expect(h.api.decide('', title, null).state).toBe('unknown');
  expect(h.api.decide('', 'Missing paper', { ...h.index, unusable: true }).state).toBe('unknown');
  expect(h.api.decide('10.1000/missing', 'Constructor', h.index).state).toBe('miss');
});

test('old caches and caches missing item metadata are rejected', async () => {
  const h = harness(); h.store.set('zotdot.meta', { cacheVersion: 6 });
  expect((await h.api.loadIndex()).index).toBeNull();
  h.store.set('zotdot.meta', { cacheVersion: 7 }); h.store.set('zotdot.doi', {});
  expect((await h.api.loadIndex()).index).toBeNull();
});

for (const change of ['add', 'convert', 'delete']) {
  test(`full build and incremental ${change} preserve version-aware verdicts`, async () => {
    const h = harness();
    h.respond(() => ({ body: change === 'delete' ? [pub, pre] : [pre] }));
    const built = await h.api.buildIndex();
    expect(built.meta.cacheVersion).toBe(7);
    h.respond(url => {
      if (url.pathname.endsWith('/items/top')) return { body: change === 'delete' ? {} : { [change === 'convert' ? 'PREPRINT' : 'PUBLISHED']: 3 }, responseHeaders: 'Last-Modified-Version: 3\nZotero-Schema-Version: 42' };
      if (url.pathname.endsWith('/items/trash')) return { body: change === 'delete' ? { PUBLISHED: 3 } : {} };
      if (url.pathname.endsWith('/items')) return { body: [{ data: { ...pub.data, key: change === 'convert' ? 'PREPRINT' : 'PUBLISHED' } }] };
      throw new Error(url.pathname);
    });
    const refreshed = await h.api.refreshIndex(built.meta);
    const index = h.api.makeIndex(refreshed.meta, refreshed.doiMap, refreshed.titleMap, refreshed.creatorMap, refreshed.itemMap);
    const v = h.api.decide(pub.data.DOI, title, index);
    expect(v.state).toBe(change === 'delete' ? 'preprint' : 'hit');
    expect((await h.api.loadIndex()).index.itemMap).toEqual(refreshed.itemMap);
  });
}

test('dead published candidate falls back to live preprint and persists eviction', async () => {
  const h = harness(); h.fold([pub, pre]);
  h.respond(url => url.pathname.includes('PUBLISHED') ? { status: 404, body: {} } : { body: pre });
  const v = h.api.decide(pub.data.DOI, title, h.index);
  const d = dot(); h.api.paintDot(d, v.state, v);
  h.api.verifyAndCorrect(d, v, v, h.index);
  await new Promise(resolve => setTimeout(resolve, 10));
  expect(d.dataset.zotdot).toBe('preprint');
  expect(d.dataset.zotdotKey).toBe('PREPRINT');
  expect(h.store.get('zotdot.items').PUBLISHED).toBeUndefined();
});

test('dead preprint is verified too and becomes absent', async () => {
  const h = harness(); h.fold([pre]);
  h.respond(() => ({ status: 404, body: {} }));
  const v = h.api.decide(pub.data.DOI, title, h.index);
  const d = dot(); h.api.paintDot(d, v.state, v);
  h.api.verifyAndCorrect(d, v, v, h.index);
  await new Promise(resolve => setTimeout(resolve, 10));
  expect(d.dataset.zotdot).toBe('miss'); expect(d.onclick).toBeNull();
});
