import { test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

// Web of Science and APA PsycNet render papers client-side with no citation_* meta;
// the title and DOI exist only as text. Drive the real userscript against stub DOMs
// shaped like the live pages (markup read from both sites on 2026-12-10).
const source = readFileSync(new URL('./zotdot.user.js', import.meta.url), 'utf8');

function el(textContent = '') {
  const kids = [];
  return {
    textContent, kids,
    querySelectorAll: (s) => (s === ':scope > .zotdot' ? kids.filter((k) => k.className === 'zotdot') : []),
    appendChild(k) { kids.push(k); k.parent = this; },
  };
}

function page(hostname, pathname, selectors) {
  const document = {
    body: { querySelectorAll: () => [] },
    querySelector: (s) => selectors[s] || null,
    querySelectorAll: () => [],
    createTreeWalker: () => ({ nextNode: () => null }),
    createElement: () => {
      const d = { dataset: {}, setAttribute() {}, className: '' };
      d.remove = () => { const k = d.parent.kids; k.splice(k.indexOf(d), 1); d.parent = null; };
      Object.defineProperty(d, 'isConnected', { get: () => !!d.parent });
      return d;
    },
  };
  const location = { hostname, pathname, href: `https://${hostname}${pathname}` };
  const context = { module: { exports: {} }, console, location, document, NodeFilter: {} };
  runInNewContext(source, context);
  return { api: context.module.exports, document, location };
}

const WOS_TITLE = 'The Role of Social and Neural Synchrony in Enhancing Learning and Collaboration in VR Serious Games: A Two-Study Protocol';
const wosMeta = (doi) => el(` Vol.15742  (2026)  :465-474  DOI: ${doi} `);

test('Web of Science full record: title card heading and its printed DOI', () => {
  const title = el(WOS_TITLE);
  const { api, document, location } = page('www.webofscience.com', '/wos/woscc/full-record/WOS:001678539100035', {
    'h1.full-record-title-card__title': title,
    '.full-record-title-card__journal-meta': wosMeta('10.1007/978-3-031-97778-7_35'),
  });
  const p = api.sitePaper(document, location);
  expect(p.titleEl).toBe(title);
  expect(p.title).toBe(WOS_TITLE);
  expect(p.doi).toBe('10.1007/978-3-031-97778-7_35');
});

test('Web of Science through an EZproxy hostname still matches', () => {
  const { api, document, location } = page('www-webofscience-com.proxy.example.ca', '/wos/woscc/full-record/WOS:1', {
    'h1.full-record-title-card__title': el(WOS_TITLE),
  });
  expect(api.sitePaper(document, location).doi).toBe('');
});

test('APA PsycNet full text: main h1 and the DOI in the article citation', () => {
  const title = el('It Takes Two to Empathize: Interbrain Coupling Contributes to Distress Regulation');
  const { api, document, location } = page('psycnet.apa.org', '/fulltext/2025-44166-001.html', {
    'main h1': title,
    '.articleCitationText, .citation': el('Avnor, Y., … (2025). It takes two to empathize. Emotion, 25(3), 736–754. https://doi.org/10.1037/emo0001431'),
  });
  const p = api.sitePaper(document, location);
  expect(p.titleEl).toBe(title);
  expect(p.doi).toBe('10.1037/emo0001431');
});

test('APA PsycNet record page: DOI from the Citation block', () => {
  const { api, document, location } = page('psycnet.apa.org', '/record/2014-03483-001', {
    'main h1': el('The ethics of mandatory personal psychotherapy for trainee psychotherapists.'),
    '.articleCitationText, .citation': el('Citation Ivey, G. (2014). … Ethics & Behavior, 24(2), 91–108. https://doi.org/10.1080/10508422.2013.808961'),
  });
  expect(api.sitePaper(document, location).doi).toBe('10.1080/10508422.2013.808961');
});

test('search pages, other hosts and unrendered titles are not papers', () => {
  const h1 = { 'main h1': el('Search Results'), 'h1.full-record-title-card__title': el(WOS_TITLE) };
  for (const [host, path, sel] of [
    ['psycnet.apa.org', '/search/results', h1],
    ['www.webofscience.com', '/wos/woscc/summary/abc/relevance/1', h1],
    ['www.example.org', '/record/1', h1],
    ['psycnet.apa.org', '/record/2014-03483-001', { 'main h1': el('   ') }],
  ]) {
    const { api, document, location } = page(host, path, sel);
    expect(api.sitePaper(document, location)).toBeNull();
  }
});

test('scan badges the WoS title, and in-app navigation leaves one dot for the new paper', () => {
  const title = el(WOS_TITLE);
  const sel = { 'h1.full-record-title-card__title': title, '.full-record-title-card__journal-meta': wosMeta('10.1007/978-3-031-97778-7_35') };
  const { api } = page('www.webofscience.com', '/wos/woscc/full-record/WOS:001678539100035', sel);
  expect(api.scan(null, { builtAt: 0, checkedAt: 0 })).toBe(1);
  expect(title.kids.map((d) => d.dataset.zotdotFor)).toEqual(['10.1007/978-3-031-97778-7_35']);
  expect(title.kids[0].dataset.zotdot).toBe('unknown');

  // Same h1 element, next record: the previous paper's dot must not linger.
  title.textContent = 'Another paper title long enough to be distinctive on its own';
  sel['.full-record-title-card__journal-meta'] = wosMeta('10.1000/next.paper');
  api.scan(null, { builtAt: 0, checkedAt: 0 });
  expect(title.kids.map((d) => d.dataset.zotdotFor)).toEqual(['10.1000/next.paper']);
});
