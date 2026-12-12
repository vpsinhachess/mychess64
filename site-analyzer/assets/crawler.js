/* MyChess64 Site Analyzer - crawler and rules engine. Runs in the browser, same-origin only. */
(function () {
'use strict';
var MC = window.MC = window.MC || {};
var FILE = /\.(png|jpe?g|gif|webp|avif|svg|ico|bmp|pdf|zip|rar|7z|apk|aab|exe|msi|dmg|mp3|mp4|webm|mov|woff2?|ttf|otf|eot|css|js|mjs|json|xml|txt|csv|xlsx?|docx?|pptx?|map|webmanifest)$/i;
var HDRS = ['content-length','content-encoding','cache-control','strict-transport-security','content-security-policy','x-content-type-options','x-frame-options','referrer-policy','permissions-policy','x-robots-tag','server'];
var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
function norm(u) { try { var x = new URL(u); if (!/^https?:$/.test(x.protocol)) return null; x.hash = ''; return x.href; } catch (e) { return null; } }
function fam(u) { var x = new URL(u); return x.host + x.pathname.replace(/(\/index)?(\.html?)?\/*$/i, '').toLowerCase() + x.search; }

async function req(url, method) {
  var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 20000), t0 = performance.now();
  try {
    var r = await fetch(url, { method: method || 'GET', redirect: 'follow', cache: 'no-store', signal: c.signal });
    var o = { status: r.status, final: r.url || url, redirected: r.redirected, ct: (r.headers.get('content-type') || '').toLowerCase(), h: {}, text: '', bytes: 0 };
    HDRS.forEach(function (k) { var v = r.headers.get(k); if (v) o.h[k] = v; });
    if (method !== 'HEAD' && (!o.ct || /html|xml|text|json|javascript/.test(o.ct))) {
      o.text = await r.text(); o.bytes = new TextEncoder().encode(o.text).length;
    } else {
      if (method !== 'HEAD' && r.body) { try { await r.body.cancel(); } catch (e) {} }
      o.bytes = +(o.h['content-length'] || 0);
    }
    o.ms = Math.round(performance.now() - t0);
    return o;
  } catch (e) {
    return { status: 0, final: url, ct: '', h: {}, text: '', bytes: 0, ms: Math.round(performance.now() - t0), error: (e && e.name === 'AbortError') ? 'timeout' : 'unreachable or blocked (CORS)' };
  } finally { clearTimeout(t); }
}

MC.extract = function (html, url) {
  var d = new DOMParser().parseFromString(html, 'text/html');
  var qa = function (s) { return Array.prototype.slice.call(d.querySelectorAll(s)); };
  var q = function (s) { return d.querySelector(s); };
  var abs = function (h) { try { return new URL(h, url).href; } catch (e) { return null; } };
  var m = {};
  qa('meta').forEach(function (e) { var k = (e.getAttribute('name') || e.getAttribute('property') || e.getAttribute('http-equiv') || '').toLowerCase(); if (k && !(k in m)) m[k] = e.getAttribute('content') || ''; });
  var body = d.body ? d.body.cloneNode(true) : null;
  if (body) body.querySelectorAll('script,style,noscript,template').forEach(function (n) { n.remove(); });
  var text = body ? (body.textContent || '').replace(/\s+/g, ' ').trim() : '';
  var links = qa('a[href]').map(function (a) {
    var raw = (a.getAttribute('href') || '').trim(), im = a.querySelector('img[alt]');
    return { raw: raw, abs: /^(#|javascript:|mailto:|tel:|data:|sms:|whatsapp:)/i.test(raw) ? null : abs(raw),
      text: (a.textContent || '').replace(/\s+/g, ' ').trim() || a.getAttribute('aria-label') || a.getAttribute('title') || (im ? im.getAttribute('alt') : '') || '' };
  });
  var ids = qa('[id]').map(function (e) { return e.id; }).concat(qa('a[name]').map(function (e) { return e.getAttribute('name'); }));
  var imgs = qa('img');
  var res = [];
  var push = function (h) { if (!h || /^(data:|blob:|#)/i.test(h)) return; var a = abs(h); if (a) res.push(a); };
  qa('script[src]').forEach(function (e) { push(e.getAttribute('src')); });
  qa('link[rel~=stylesheet],link[rel~=icon],link[rel~=apple-touch-icon],link[rel=manifest]').forEach(function (e) { push(e.getAttribute('href')); });
  imgs.forEach(function (e) { push(e.getAttribute('src')); });
  qa('iframe[src],source[src],video[src],audio[src]').forEach(function (e) { push(e.getAttribute('src')); });
  var mixed = url.indexOf('https:') === 0 ? res.filter(function (u) { return u.indexOf('http://') === 0; }).length : 0;
  var inputs = qa('input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=image]),select,textarea');
  var unlabeled = inputs.filter(function (i) {
    return !(i.getAttribute('aria-label') || i.getAttribute('aria-labelledby') || i.getAttribute('title') || (i.id && d.querySelector('label[for="' + CSS.escape(i.id) + '"]')) || i.closest('label'));
  }).length;
  var emptyBtn = qa('button,[role=button]').filter(function (b) { return !((b.textContent || '').trim() || b.getAttribute('aria-label') || b.getAttribute('title') || b.querySelector('img[alt]')); }).length;
  var ld = qa('script[type="application/ld+json"]').map(function (s) {
    try { var j = JSON.parse(s.textContent); var t = []; (j['@graph'] || [j]).forEach(function (x) { t = t.concat(x['@type'] || []); }); return { ok: true, types: t }; } catch (e) { return { ok: false, types: [] }; }
  });
  var hl = qa('link[rel=alternate][hreflang]').map(function (e) { return e.getAttribute('hreflang'); });
  var mf = q('link[rel=manifest]'), cv = q('link[rel=canonical]'), h1 = q('h1'), html = d.documentElement;
  return {
    title: ((d.title) || '').trim(), desc: m['description'] || '', canon: cv ? abs(cv.getAttribute('href') || '') : '', robots: (m['robots'] || '').toLowerCase(),
    viewport: m['viewport'] || '', lang: html ? (html.getAttribute('lang') || '') : '', charset: !!(q('meta[charset]') || /charset/i.test(m['content-type'] || '')),
    h1: qa('h1').length, h1t: h1 ? (h1.textContent || '').replace(/\s+/g, ' ').trim() : '', h2: qa('h2').length, words: text ? text.split(' ').length : 0,
    og: { title: m['og:title'] || '', image: m['og:image'] || '', desc: m['og:description'] || '' }, tw: m['twitter:card'] || '',
    ld: ld, hreflang: hl, links: links, ids: ids, res: res, mixed: mixed,
    img: { n: imgs.length, noAlt: imgs.filter(function (i) { return !i.hasAttribute('alt'); }).length, noDim: imgs.filter(function (i) { return !(i.hasAttribute('width') && i.hasAttribute('height')); }).length },
    unlabeled: unlabeled, emptyBtn: emptyBtn, emptyLinks: links.filter(function (l) { return !l.text; }).length,
    main: !!q('main,[role=main]'), scripts: qa('script[src]').length, favicon: !!q('link[rel~=icon]'), apple: !!q('link[rel=apple-touch-icon]'),
    manifest: mf ? abs(mf.getAttribute('href') || '') : '', theme: m['theme-color'] || '', sw: /serviceWorker/.test(html ? html.innerHTML : ''),
    zoomBlocked: /user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/i.test(m['viewport'] || ''), metaKeys: Object.keys(m)
  };
};

MC.crawl = async function (o, h) {
  var base = new URL(o.base), origin = base.origin;
  var R = { base: origin, started: Date.now(), opts: o, pages: {}, assets: {}, inl: {}, files: {}, robots: null, sitemap: { found: false, files: [], urls: [] }, manifest: null, soft404: null, https: base.protocol === 'https:', truncated: 0 };
  var seen = new Set(), queue = [], active = 0, count = 0;
  var addInl = function (t, s, txt) { (R.inl[t] = R.inl[t] || []).push({ s: s, t: txt }); };
  var enq = function (u, depth) {
    u = norm(u); if (!u || seen.has(u)) return;
    var x = new URL(u); if (x.origin !== origin || FILE.test(x.pathname)) return;
    seen.add(u); queue.push({ u: u, depth: depth });
  };
  h.progress({ phase: 'Reading robots.txt and sitemaps', done: 0, total: 0 });
  var rb = await req(origin + '/robots.txt');
  R.robots = { status: rb.status, text: rb.status === 200 ? rb.text : '', sitemaps: [], disallowAll: false };
  if (rb.status === 200) {
    var ua = '';
    rb.text.split(/\r?\n/).forEach(function (l) {
      var mm = l.replace(/#.*/, '').match(/^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*$/); if (!mm) return;
      var k = mm[1].toLowerCase(), v = mm[2];
      if (k === 'sitemap') R.robots.sitemaps.push(v);
      if (k === 'user-agent') ua = v;
      if (k === 'disallow' && ua === '*' && v === '/') R.robots.disallowAll = true;
    });
  }
  var smq = R.robots.sitemaps.length ? R.robots.sitemaps.slice() : [origin + '/sitemap.xml'], sms = new Set(), smu = new Set();
  while (smq.length && sms.size < 40 && !h.stopped()) {
    var su = smq.shift(); if (sms.has(su)) continue; sms.add(su);
    var sr = await req(su); R.sitemap.files.push({ url: su, status: sr.status });
    if (sr.status !== 200) continue;
    R.sitemap.found = true;
    var sd = new DOMParser().parseFromString(sr.text, 'text/xml');
    sd.querySelectorAll('sitemap > loc').forEach(function (l) { smq.push(l.textContent.trim()); });
    sd.querySelectorAll('url > loc').forEach(function (l) { var n = norm(l.textContent.trim()); if (n) smu.add(n); });
  }
  R.sitemap.urls = Array.from(smu);
  var s4 = await req(origin + '/mc64-audit-' + Math.random().toString(36).slice(2) + '-missing');
  R.soft404 = { status: s4.status };

  async function doPage(it) {
    var r = await req(it.u); count++;
    var p = { url: it.u, depth: it.depth, status: r.status, final: r.final, redirected: !!r.redirected && norm(r.final) !== it.u, ct: r.ct, ms: r.ms, bytes: r.bytes, h: r.h, error: r.error, html: false };
    if (r.status === 200 && (/html/.test(r.ct) || (!r.ct && /<html|<!doctype/i.test(r.text.slice(0, 600))))) {
      try { Object.assign(p, MC.extract(r.text, r.final || it.u)); p.html = true; } catch (e) { p.parseError = String(e); }
    }
    R.pages[it.u] = p;
    if (p.html) p.links.forEach(function (l) {
      if (!l.abs) return; var t = norm(l.abs); if (!t) return;
      var x = new URL(t); if (x.origin !== origin) return;
      addInl(t, it.u, l.text);
      if (FILE.test(x.pathname)) R.files[t] = 1; else enq(t, it.depth == null ? null : it.depth + 1);
    });
    h.progress({ phase: 'Crawling pages', done: count, total: count + queue.length, url: it.u });
  }
  async function pool(n, fn, next) {
    var ws = [];
    for (var i = 0; i < n; i++) ws.push((async function () {
      while (!h.stopped()) {
        var it = next();
        if (!it) { if (active === 0) break; await sleep(25); continue; }
        active++;
        try { await fn(it); } catch (e) { /* keep going */ } finally { active--; }
        if (o.delay) await sleep(o.delay);
      }
    })());
    await Promise.all(ws);
  }
  enq(origin + '/', 0);
  await pool(o.conc, doPage, function () { return count + active < o.max ? queue.shift() : null; });
  if (!h.stopped()) {
    R.sitemap.urls.forEach(function (u) { enq(u, null); });
    await pool(o.conc, doPage, function () { return count + active < o.max ? queue.shift() : null; });
  }
  R.truncated = queue.length;
  var home = R.pages[origin + '/'];
  if (home && home.manifest && !h.stopped()) {
    var mr = await req(home.manifest), mj = null;
    try { mj = JSON.parse(mr.text); } catch (e) {}
    R.manifest = { url: home.manifest, status: mr.status, json: mj };
  }
  if (o.assets && !h.stopped()) {
    var refs = {};
    Object.keys(R.pages).forEach(function (u) { var p = R.pages[u]; if (p.html) p.res.forEach(function (a) { var n = norm(a); if (n && new URL(n).origin === origin) (refs[n] = refs[n] || []).push(u); }); });
    Object.keys(R.files).forEach(function (f) { (refs[f] = refs[f] || []).push((R.inl[f] || [{ s: '' }])[0].s); });
    var list = Object.keys(refs).slice(0, 700), ai = 0, done = 0;
    await pool(o.conc + 2, async function (u) {
      var r = await req(u, 'HEAD');
      if (r.status === 405 || r.status === 501 || r.status === 0) { var g = await req(u, 'GET'); if (g.status) r = g; }
      R.assets[u] = { status: r.status, bytes: r.bytes, ct: r.ct, refs: Array.from(new Set(refs[u])).slice(0, 6), error: r.error };
      h.progress({ phase: 'Checking assets and files', done: ++done, total: list.length, url: u });
    }, function () { return ai < list.length ? list[ai++] : null; });
  }
  R.finished = Date.now(); R.stopped = h.stopped();
  return R;
};

MC.analyze = function (R) {
  var all = Object.keys(R.pages).map(function (u) { return R.pages[u]; });
  var ok = all.filter(function (p) { return p.html; });
  var home = R.pages[R.base + '/'];
  var issues = [];
  function add(id, sev, cat, title, urls, why, fix) {
    var u = urls.map(function (x) { return typeof x === 'string' ? { u: x, n: '' } : x; });
    var seenU = {}; u = u.filter(function (x) { var k = x.u + '|' + x.n; if (seenU[k]) return false; seenU[k] = 1; return true; });
    if (u.length) issues.push({ id: id, sev: sev, cat: cat, title: title, urls: u, why: why, fix: fix });
  }
  function pg(fn, note) { return ok.filter(fn).map(function (p) { return { u: p.url, n: note ? (typeof note === 'function' ? note(p) : note) : '' }; }); }
  function dupes(key) { var g = {}; ok.forEach(function (p) { var k = key(p); if (k) (g[k] = g[k] || []).push(p); }); var o = []; Object.keys(g).forEach(function (k) { if (g[k].length > 1) g[k].forEach(function (p) { o.push({ u: p.url, n: '"' + k.slice(0, 70) + '" shared by ' + g[k].length + ' pages' }); }); }); return o; }
  var short = function (s) { return String(s).slice(0, 80); };

  /* Technical */
  add('http-err', 'High', 'Technical', 'Pages return errors (4xx, 5xx or unreachable)', all.filter(function (p) { return p.status !== 200; }).map(function (p) { var s = (R.inl[p.url] || []); return { u: p.url, n: (p.status || p.error || 'no response') + (s.length ? ', linked from ' + s.slice(0, 3).map(function (x) { return x.s; }).join(', ') : '') }; }), 'Visitors and search engines hit dead ends.', 'Fix or redirect the page, or remove the links that point to it.');
  add('redir', 'Low', 'Technical', 'Internal links point to URLs that redirect', all.filter(function (p) { return p.redirected; }).map(function (p) { return { u: p.url, n: 'redirects to ' + p.final }; }), 'Each redirect adds delay and splits link value.', 'Link straight to the final URL.');
  add('noindex', 'Medium', 'Technical', 'Pages are set to noindex', pg(function (p) { return /noindex/.test(p.robots) || /noindex/i.test((p.h || {})['x-robots-tag'] || ''); }), 'These pages will not appear in search results.', 'Remove noindex on pages you want found.');
  add('lang', 'Medium', 'Technical', 'Missing html lang attribute', pg(function (p) { return !p.lang; }), 'Screen readers and search engines guess the language.', 'Add lang="en" (or the right code) to the html tag.');
  add('charset', 'Low', 'Technical', 'No character set declared', pg(function (p) { return !p.charset; }), 'Browsers may misread special characters.', 'Add <meta charset="utf-8"> as the first tag in head.');
  add('mixed', 'High', 'Security', 'Mixed content: http resources on https pages', pg(function (p) { return p.mixed > 0; }, function (p) { return p.mixed + ' http resources'; }), 'Browsers block or warn about insecure resources.', 'Change every http:// resource to https://.');
  if (!R.https) add('https', 'High', 'Security', 'Site is not served over HTTPS', [R.base + '/'], 'Browsers mark the site "Not secure" and logins are exposed.', 'Install a certificate and redirect all http traffic to https.');
  if (R.robots.status !== 200) add('robots-missing', 'Medium', 'Technical', 'robots.txt not found', [R.base + '/robots.txt'], 'Crawlers get no guidance and no sitemap pointer.', 'Add robots.txt with a Sitemap: line.');
  else {
    if (R.robots.disallowAll) add('robots-block', 'High', 'Technical', 'robots.txt blocks all crawlers', [R.base + '/robots.txt'], 'Search engines are told not to crawl the whole site.', 'Remove Disallow: / for User-agent: *.');
    if (!R.robots.sitemaps.length) add('robots-nosm', 'Low', 'Technical', 'robots.txt has no Sitemap line', [R.base + '/robots.txt'], 'Crawlers must guess where the sitemap is.', 'Add Sitemap: https://your-site/sitemap.xml');
  }
  if (!R.sitemap.found) add('sm-missing', 'Medium', 'Technical', 'No readable sitemap.xml', [R.base + '/sitemap.xml'], 'Search engines find pages more slowly without one.', 'Publish sitemap.xml and list it in robots.txt.');
  else {
    var smSet = {}; R.sitemap.urls.forEach(function (u) { smSet[fam(u)] = 1; });
    add('sm-bad', 'Medium', 'Technical', 'Sitemap lists URLs that fail or redirect', all.filter(function (p) { return R.sitemap.urls.indexOf(p.url) > -1 && (p.status !== 200 || p.redirected); }).map(function (p) { return { u: p.url, n: p.status !== 200 ? 'status ' + p.status : 'redirects to ' + p.final }; }), 'Sitemaps should list only final, working URLs.', 'Remove or correct these entries.');
    add('sm-orphan', 'Low', 'Links', 'Pages in the sitemap that no page links to (orphans)', ok.filter(function (p) { return p.depth == null; }).map(function (p) { return p.url; }), 'Pages without internal links get little traffic or ranking.', 'Link to them from menus, hubs or related pages.');
    add('sm-notlisted', 'Low', 'Technical', 'Crawled pages missing from the sitemap', ok.filter(function (p) { return !smSet[fam(p.url)]; }).map(function (p) { return p.url; }), 'Important pages should be listed.', 'Add them to the sitemap, or noindex them if they are not meant for search.');
  }
  if (R.soft404 && R.soft404.status === 200) add('soft404', 'High', 'Technical', 'Missing pages return 200 (soft 404)', [R.base + '/mc64-audit-test-missing'], 'Search engines index empty pages and report errors.', 'Make your 404 page send a real 404 status.');
  /* SEO and content */
  add('title-missing', 'High', 'SEO', 'Missing page title', pg(function (p) { return !p.title; }), 'The title is the main ranking and click signal.', 'Add a unique <title> of 30 to 60 characters.');
  add('title-len', 'Low', 'SEO', 'Title length outside 15-65 characters', pg(function (p) { return p.title && (p.title.length < 15 || p.title.length > 65); }, function (p) { return p.title.length + ' chars'; }), 'Long titles are cut off in results and short ones waste space.', 'Aim for 30 to 60 characters.');
  add('title-dup', 'Medium', 'SEO', 'Duplicate page titles', dupes(function (p) { return p.title; }), 'Search engines cannot tell the pages apart.', 'Give every page its own title.');
  add('desc-missing', 'Medium', 'SEO', 'Missing meta description', pg(function (p) { return !p.desc; }), 'Google writes its own snippet, often a poor one.', 'Write a 70 to 155 character description per page.');
  add('desc-len', 'Low', 'SEO', 'Meta description length outside 70-160', pg(function (p) { return p.desc && (p.desc.length < 70 || p.desc.length > 160); }, function (p) { return p.desc.length + ' chars'; }), 'Long descriptions get truncated.', 'Keep it near 150 characters, key message first.');
  add('desc-dup', 'Medium', 'SEO', 'Duplicate meta descriptions', dupes(function (p) { return p.desc; }), 'Repeated snippets look like duplicate pages.', 'Write unique descriptions.');
  add('canon-missing', 'Medium', 'SEO', 'No canonical tag', pg(function (p) { return !p.canon; }), 'Duplicate URLs can compete with each other.', 'Add <link rel="canonical"> pointing to the preferred URL.');
  add('canon-other', 'Low', 'SEO', 'Canonical points to a different URL', pg(function (p) { return p.canon && norm(p.canon) !== norm(p.final || p.url) && norm(p.canon) !== p.url; }, function (p) { return 'canonical: ' + p.canon; }), 'Confirm this is intended.', 'Point the canonical at the page itself unless it is a deliberate duplicate.');
  add('h1-missing', 'Medium', 'SEO', 'Page has no H1', pg(function (p) { return p.h1 === 0; }), 'The H1 tells visitors and crawlers what the page is about.', 'Add one clear H1.');
  add('h1-multi', 'Low', 'SEO', 'Page has more than one H1', pg(function (p) { return p.h1 > 1; }, function (p) { return p.h1 + ' H1 tags'; }), 'A single H1 keeps the outline clear.', 'Keep one H1 and demote others to H2.');
  add('og-missing', 'Low', 'SEO', 'Missing Open Graph title or image', pg(function (p) { return !p.og.title || !p.og.image; }), 'Shared links show a plain or empty preview.', 'Add og:title, og:description and a 1200x630 og:image.');
  add('tw-small', 'Low', 'SEO', 'Twitter card is "summary" or missing', pg(function (p) { return p.tw !== 'summary_large_image'; }, function (p) { return p.tw || 'none'; }), 'Shares show a small icon instead of a large preview.', 'Use twitter:card = summary_large_image.');
  add('ld-missing', 'Low', 'SEO', 'No JSON-LD structured data', pg(function (p) { return !p.ld.length; }), 'Rich results (FAQ, app, breadcrumb) need structured data.', 'Add Organization, FAQPage, SoftwareApplication or BreadcrumbList markup.');
  add('ld-bad', 'Medium', 'SEO', 'JSON-LD cannot be parsed', pg(function (p) { return p.ld.some(function (l) { return !l.ok; }); }), 'Broken markup is ignored.', 'Validate the JSON in Google\'s Rich Results Test.');
  add('thin', 'Low', 'Content', 'Thin content (under 150 words)', pg(function (p) { return p.words < 150; }, function (p) { return p.words + ' words'; }), 'Very short pages rarely rank. Tool pages may be fine.', 'Add a short explanation, FAQ and examples.');
  /* Links */
  add('dead-links', 'High', 'Links', 'Links that go nowhere (href "#" or empty)', pg(function (p) { return p.links.some(function (l) { return ['', '#', 'javascript:void(0)', 'javascript:;', 'javascript:void(0);'].indexOf(l.raw) > -1; }); }, function (p) { return p.links.filter(function (l) { return ['', '#', 'javascript:void(0)', 'javascript:;', 'javascript:void(0);'].indexOf(l.raw) > -1; }).slice(0, 5).map(function (l) { return l.text || '(no text)'; }).join(', '); }), 'Visitors click and nothing happens.', 'Link to a real page or remove the link.');
  add('anchor-missing', 'High', 'Links', 'Anchor links with no matching element (placeholders such as #app)', pg(function (p) { return p.links.some(function (l) { return /^#./.test(l.raw) && l.raw !== '#top' && p.ids.indexOf(decodeURIComponent(l.raw.slice(1))) < 0; }); }, function (p) { return p.links.filter(function (l) { return /^#./.test(l.raw) && l.raw !== '#top' && p.ids.indexOf(decodeURIComponent(l.raw.slice(1))) < 0; }).slice(0, 6).map(function (l) { return l.raw + (l.text ? ' (' + short(l.text) + ')' : ''); }).join(', '); }), 'The click scrolls nowhere, which usually means an unfinished feature.', 'Add the target element or point the link to a real page.');
  add('http-link', 'Medium', 'Links', 'Internal links use http:// instead of https://', !R.https ? [] : pg(function (p) { return p.links.some(function (l) { return l.abs && l.abs.indexOf('http://') === 0 && new URL(l.abs).origin.replace('http:', 'https:') === R.base.replace('http:', 'https:'); }); }), 'Causes redirects and mixed-content warnings.', 'Use https:// or relative links.');
  var GEN = /^(click here|here|read more|more|link|learn more|this)$/i;
  add('link-text', 'Low', 'Accessibility', 'Generic link text (click here, read more)', pg(function (p) { return p.links.some(function (l) { return GEN.test(l.text); }); }), 'Screen-reader users and search engines get no context.', 'Describe the destination in the link text.');
  var famMap = {};
  Object.keys(R.pages).forEach(function (u) { if (R.pages[u].status === 200) { var f = fam(u); (famMap[f] = famMap[f] || []).push(u); } });
  var vars = [];
  Object.keys(famMap).forEach(function (f) { if (famMap[f].length > 1) famMap[f].forEach(function (u) { vars.push({ u: u, n: 'same page as ' + famMap[f].filter(function (x) { return x !== u; }).map(function (x) { return x.replace(R.base, ''); }).join(', ') }); }); });
  add('url-variants', 'Medium', 'SEO', 'One page reachable at several URLs (trailing slash, .html)', vars, 'Search engines may split ranking between copies.', 'Choose one URL style, 301 redirect the rest and link consistently.');
  add('deep', 'Low', 'Links', 'Pages more than 3 clicks from the homepage', ok.filter(function (p) { return p.depth > 3; }).map(function (p) { return { u: p.url, n: p.depth + ' clicks' }; }), 'Deep pages are crawled less and found less.', 'Link them from hub pages.');
  /* Mobile, UX, accessibility */
  add('viewport', 'High', 'Mobile', 'No viewport meta tag', pg(function (p) { return !p.viewport; }), 'The page will not scale on phones.', 'Add <meta name="viewport" content="width=device-width, initial-scale=1">.');
  add('zoom', 'Medium', 'Accessibility', 'Pinch zoom is blocked', pg(function (p) { return p.zoomBlocked; }), 'People with low vision cannot enlarge text.', 'Remove user-scalable=no and maximum-scale=1.');
  add('img-dim', 'Low', 'Performance', 'Images without width and height', pg(function (p) { return p.img.noDim > 0; }, function (p) { return p.img.noDim + ' of ' + p.img.n; }), 'The layout jumps while images load.', 'Set width and height attributes (or CSS aspect-ratio).');
  add('favicon', 'Low', 'Mobile', 'No favicon link', pg(function (p) { return !p.favicon; }), 'Browser tabs and bookmarks show a blank icon.', 'Add <link rel="icon">.');
  add('img-alt', 'Medium', 'Accessibility', 'Images without alt text', pg(function (p) { return p.img.noAlt > 0; }, function (p) { return p.img.noAlt + ' of ' + p.img.n; }), 'Screen readers and image search get nothing.', 'Add alt text, or alt="" for decorative images.');
  add('labels', 'Medium', 'Accessibility', 'Form fields without labels', pg(function (p) { return p.unlabeled > 0; }, function (p) { return p.unlabeled + ' fields'; }), 'Assistive tools cannot name the field.', 'Add <label for> or aria-label.');
  add('empty-btn', 'Medium', 'Accessibility', 'Buttons or links with no accessible name', pg(function (p) { return p.emptyBtn + p.emptyLinks > 0; }, function (p) { return p.emptyBtn + ' buttons, ' + p.emptyLinks + ' links'; }), 'Icon-only controls are announced as "button" or "link".', 'Add visible text or aria-label.');
  add('main', 'Low', 'Accessibility', 'No <main> landmark', pg(function (p) { return !p.main; }), 'Keyboard and screen-reader users cannot jump to content.', 'Wrap the main content in <main>.');
  /* Performance */
  add('slow', 'Medium', 'Performance', 'Slow responses (over 1.5 seconds)', ok.filter(function (p) { return p.ms > 1500; }).map(function (p) { return { u: p.url, n: p.ms + ' ms' }; }), 'Slow servers hurt rankings and visitors.', 'Check hosting, caching and server-side work.');
  add('heavy', 'Low', 'Performance', 'Large HTML (over 300 KB)', pg(function (p) { return p.bytes > 300000; }, function (p) { return Math.round(p.bytes / 1024) + ' KB'; }), 'Heavy pages load slowly on mobile data.', 'Move inline data and scripts into cached files.');
  add('scripts', 'Low', 'Performance', 'Many script files (over 15)', pg(function (p) { return p.scripts > 15; }, function (p) { return p.scripts + ' scripts'; }), 'Each file adds a request.', 'Bundle and defer scripts.');
  var ba = Object.keys(R.assets).filter(function (u) { return R.assets[u].status !== 200 && R.assets[u].status !== 206; });
  add('asset-broken', 'High', 'Performance', 'Broken images, scripts, styles or linked files', ba.map(function (u) { return { u: u, n: (R.assets[u].status || R.assets[u].error) + ', used on ' + R.assets[u].refs.slice(0, 2).join(', ') }; }), 'Missing files break layout, features or downloads.', 'Upload the file or fix the path.');
  add('asset-big', 'Medium', 'Performance', 'Very large files (over 500 KB)', Object.keys(R.assets).filter(function (u) { return R.assets[u].bytes > 500000 && R.assets[u].status === 200 && !/\.(apk|zip|pdf|mp4|aab)$/i.test(u); }).map(function (u) { return { u: u, n: Math.round(R.assets[u].bytes / 1024) + ' KB' }; }), 'Large images and scripts slow every visit.', 'Compress images (WebP) and minify scripts.');
  if (home && home.html) {
    if (home.bytes > 10000 && !home.h['content-encoding']) add('gzip', 'Medium', 'Performance', 'Homepage is not compressed (no gzip or brotli)', [home.url], 'Uncompressed HTML is several times larger.', 'Enable gzip or brotli on the server.');
    var miss = [];
    if (R.https && !home.h['strict-transport-security']) miss.push('Strict-Transport-Security');
    if (!home.h['content-security-policy']) miss.push('Content-Security-Policy');
    if (!home.h['x-content-type-options']) miss.push('X-Content-Type-Options');
    if (!home.h['referrer-policy']) miss.push('Referrer-Policy');
    if (!home.h['x-frame-options'] && !/frame-ancestors/.test(home.h['content-security-policy'] || '')) miss.push('X-Frame-Options');
    add('sec-headers', R.https && miss.indexOf('Strict-Transport-Security') > -1 ? 'Medium' : 'Low', 'Security', 'Missing security headers', miss.length ? [{ u: home.url, n: miss.join(', ') }] : [], 'These headers block common attacks (clickjacking, sniffing, downgrade).', 'Add them in your server or .htaccess configuration.');
    var odd = (home.metaKeys || []).filter(function (k) { return /site-id|server|vps|build|host|internal/.test(k); });
    add('meta-leak', 'Low', 'Security', 'Meta tags that look like internal identifiers', odd.length ? [{ u: home.url, n: odd.join(', ') }] : [], 'Internal IDs give outsiders hints about your setup.', 'Remove them from public HTML.');
    /* PWA */
    if (!home.manifest) add('pwa-manifest', 'Medium', 'PWA', 'No web app manifest linked', [home.url], 'Browsers cannot offer "Install app".', 'Link a manifest.webmanifest with name, icons and start_url.');
    else if (R.manifest) {
      var mj = R.manifest.json, mp = [];
      if (R.manifest.status !== 200 || !mj) mp.push('manifest not readable (status ' + R.manifest.status + ')');
      else {
        if (!(mj.name || mj.short_name)) mp.push('name'); if (!mj.start_url) mp.push('start_url'); if (!mj.display) mp.push('display');
        var sizes = (mj.icons || []).map(function (i) { return i.sizes || ''; }).join(' ');
        if (!/192x192/.test(sizes)) mp.push('192x192 icon'); if (!/512x512/.test(sizes)) mp.push('512x512 icon');
      }
      add('pwa-fields', 'Low', 'PWA', 'Web app manifest is incomplete', mp.length ? [{ u: R.manifest.url, n: 'missing: ' + mp.join(', ') }] : [], 'Installability checks need these fields.', 'Complete the manifest.');
    }
    if (!ok.some(function (p) { return p.sw; })) add('pwa-sw', 'Low', 'PWA', 'No service worker registration found', [home.url], 'Offline use and installability need a service worker.', 'Register a service worker from your main script.');
    add('apple-icon', 'Low', 'PWA', 'No apple-touch-icon', pg(function (p) { return !p.apple; }).slice(0, 1).length ? [home.url] : [], 'iPhone home-screen icons look blank.', 'Add <link rel="apple-touch-icon">.');
  } else if (!home) add('home-unreachable', 'High', 'Technical', 'Homepage could not be read', [R.base + '/'], 'The analyzer must run on the same domain it audits (browser security rule).', 'Upload this folder to the site you are analyzing and open it there.');
  /* Scores */
  var BASE = { High: 14, Medium: 7, Low: 2.5 }, CATS = ['Technical', 'SEO', 'Content', 'Links', 'Mobile', 'Accessibility', 'Performance', 'Security', 'PWA'];
  var pen = {}; CATS.forEach(function (c) { pen[c] = 0; });
  issues.forEach(function (i) {
    var site = i.urls.length <= 1 && ok.length > 1 && !/^(title|desc|h1|og|tw|ld|thin|lang|charset|viewport|favicon|img|labels|empty|main|canon|noindex|slow|heavy|scripts|dead|anchor|http-link|link-text|zoom|mixed)/.test(i.id);
    var ratio = site ? 1 : Math.min(1, i.urls.length / Math.max(1, ok.length));
    i.penalty = BASE[i.sev] * (0.35 + 0.65 * ratio); pen[i.cat] = (pen[i.cat] || 0) + i.penalty;
  });
  var scores = {}; CATS.forEach(function (c) { scores[c] = Math.max(0, Math.round(100 - pen[c])); });
  var overall = Math.round(CATS.reduce(function (a, c) { return a + scores[c]; }, 0) / CATS.length);
  /* Stats */
  var st = {}, depth = {}; all.forEach(function (p) { var k = p.status ? Math.floor(p.status / 100) + 'xx' : 'failed'; st[k] = (st[k] || 0) + 1; var d = p.depth == null ? 'not linked' : String(p.depth); if (p.html) depth[d] = (depth[d] || 0) + 1; });
  var ms = ok.map(function (p) { return p.ms; });
  var stats = { pages: all.length, ok: ok.length, errors: all.filter(function (p) { return p.status !== 200; }).length, redirects: all.filter(function (p) { return p.redirected; }).length, avgMs: ms.length ? Math.round(ms.reduce(function (a, b) { return a + b; }, 0) / ms.length) : 0, avgWords: ok.length ? Math.round(ok.reduce(function (a, p) { return a + p.words; }, 0) / ok.length) : 0, status: st, depth: depth, assets: Object.keys(R.assets).length };
  /* Feature detection */
  var langs = {}; ok.forEach(function (p) { (p.hreflang || []).forEach(function (l) { langs[l] = 1; }); });
  var features = MC.F.map(function (f, i) {
    var rx = new RegExp(f[2], 'i'), hits = ok.filter(function (p) { return rx.test((new URL(p.url).pathname + ' ' + p.title + ' ' + p.h1t).toLowerCase()); });
    var n = hits.length;
    if (i === 12) n += (R.manifest && R.manifest.status === 200 ? 1 : 0) + Object.keys(R.files).filter(function (u) { return /\.(apk|aab)$/i.test(u); }).length;
    if (i === 14) n = Math.max(n, Object.keys(langs).length > 1 ? Object.keys(langs).length : n);
    return { n: f[0], pages: n, score: n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : 3, examples: hits.slice(0, 3).map(function (p) { return p.url; }) };
  });
  return { issues: issues, scores: scores, overall: overall, cats: CATS, stats: stats, features: features };
};
})();
