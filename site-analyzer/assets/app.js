/* MyChess64 Site Analyzer - user interface. */
(function () {
'use strict';
var MC = window.MC;
var $ = function (s) { return document.querySelector(s); };
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var store = { get: function (k) { try { return JSON.parse(localStorage.getItem('mc64an_' + k)); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem('mc64an_' + k, JSON.stringify(v)); } catch (e) {} } };
var shortU = function (u) { try { var x = new URL(u); return (x.pathname + x.search) || '/'; } catch (e) { return u; } };
var link = function (u, t) { return /^https?:\/\//i.test(u) ? '<a href="' + esc(u) + '" target="_blank" rel="noopener" title="' + esc(u) + '">' + esc(t || shortU(u)) + '</a>' : esc(u); };
var RANK = { High: 0, Medium: 1, Low: 2 };
var S = { R: null, A: null, stop: false, running: false };
var TABS = [['overview', 'Overview'], ['issues', 'Issues'], ['pages', 'Pages'], ['links', 'Links'], ['structure', 'Structure'], ['technical', 'Technical'], ['compare', 'Competitors'], ['export', 'Export']];
var cur = 'overview', IS = { sev: 'All', cat: 'All', q: '' };
var mx = store.get('mx') || {}, aud = 'Everyone', on = [1, 2, 3, 4, 5];

function banner(msg, err) { $('#banner').innerHTML = msg ? '<div class="note ' + (err ? 'err' : '') + '" role="alert">' + msg + '</div>' : ''; }
function placeholder() { return '<div class="card"><p class="mut" style="margin:0">Run the analysis to see this section.</p></div>'; }
function showTab(t) {
  cur = t;
  TABS.forEach(function (x) { $('#tab-' + x[0]).hidden = x[0] !== t; });
  $('#tabs').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.t === t ? 'true' : 'false'); });
  $('#pdetail').hidden = true;
}
function download(name, mime, txt) {
  var a = document.createElement('a'), u = URL.createObjectURL(new Blob([txt], { type: mime + ';charset=utf-8' }));
  a.href = u; a.download = name; document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 800);
}
function csvCell(c) { c = c == null ? '' : String(c); if (/^[=+@\t\r]/.test(c)) c = "'" + c; return /[",\n\r]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }
var toCsv = function (rows) { return '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n'); };
function copyText(t, done) {
  var ok = function () { if (done) done(true); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { fb(); }); else fb();
  function fb() { var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); ok(); }
}

/* Generic sortable, searchable, paged table */
function table(host, cols, rows, o) {
  o = o || {}; var sort = o.sort || null, dir = o.dir || 1, q = '', page = 0, PS = o.size || 100;
  host.innerHTML = '<div class="chips"><input type="search" class="tq" placeholder="Search this table" aria-label="Search this table"></div><div class="wrap"><table></table></div><div class="pg chips"></div>';
  var tb = host.querySelector('table'), pg = host.querySelector('.pg');
  var get = function (c, r) { return c.v ? c.v(r) : r[c.k]; };
  function draw() {
    var L = rows;
    if (q) { var s = q.toLowerCase(); L = L.filter(function (r) { return cols.some(function (c) { var v = get(c, r); return String(v == null ? '' : v).toLowerCase().indexOf(s) > -1; }); }); }
    if (sort) { var c0 = cols.filter(function (c) { return c.k === sort; })[0]; L = L.slice().sort(function (a, b) { var x = get(c0, a), y = get(c0, b); if (x == null) x = ''; if (y == null) y = ''; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * dir; }); }
    var pages = Math.max(1, Math.ceil(L.length / PS)); if (page >= pages) page = pages - 1;
    tb.innerHTML = '<thead><tr>' + cols.map(function (c) { return '<th><button type="button" class="th" data-k="' + esc(c.k) + '">' + esc(c.h) + (sort === c.k ? (dir > 0 ? ' \u25B2' : ' \u25BC') : '') + '</button></th>'; }).join('') + '</tr></thead><tbody>' +
      (L.slice(page * PS, (page + 1) * PS).map(function (r) { return '<tr' + (o.click ? ' data-i="' + rows.indexOf(r) + '" tabindex="0"' : '') + '>' + cols.map(function (c) { return '<td class="' + (c.cls || '') + '">' + (c.f ? c.f(r) : esc(r[c.k] == null ? '' : r[c.k])) + '</td>'; }).join('') + '</tr>'; }).join('') || '<tr><td colspan="' + cols.length + '">Nothing to show.</td></tr>') + '</tbody>';
    pg.innerHTML = '<small>' + L.length + ' rows</small>' + (pages > 1 ? ' <button type="button" class="btn" data-p="-1">Previous</button><small>' + (page + 1) + ' / ' + pages + '</small><button type="button" class="btn" data-p="1">Next</button>' : '');
  }
  host.querySelector('.tq').addEventListener('input', function (e) { q = e.target.value; page = 0; draw(); });
  tb.addEventListener('click', function (e) {
    var b = e.target.closest('.th'); if (b) { if (sort === b.dataset.k) dir = -dir; else { sort = b.dataset.k; dir = 1; } draw(); return; }
    var tr = e.target.closest('tr[data-i]'); if (tr && o.click && !e.target.closest('a')) o.click(rows[+tr.dataset.i]);
  });
  tb.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var tr = e.target.closest('tr[data-i]'); if (tr && o.click) o.click(rows[+tr.dataset.i]); } });
  pg.addEventListener('click', function (e) { var b = e.target.closest('button[data-p]'); if (b) { page += +b.dataset.p; draw(); } });
  draw();
}
function bars(obj, total, cls) {
  return Object.keys(obj).map(function (k) { var v = obj[k]; return '<div class="rk"><span>' + esc(k) + '</span><div class="bar ' + (cls && cls(k) || '') + '"><i style="width:' + Math.round(v / Math.max(1, total) * 100) + '%"></i></div><b>' + v + '</b></div>'; }).join('');
}

/* Overview */
function overview() {
  var A = S.A, R = S.R, st = A.stats, prev = store.get('last');
  var sevN = { High: 0, Medium: 0, Low: 0 }; A.issues.forEach(function (i) { sevN[i.sev]++; });
  var h = '<div class="grid g4"><div class="card"><small style="display:block">Overall health</small><span class="big">' + A.overall + '<small>/100</small></span><div class="bar ' + (A.overall < 70 ? 'low' : '') + '"><i style="width:' + A.overall + '%"></i></div>' + (prev && prev.t !== R.started ? '<small>' + (A.overall - prev.overall >= 0 ? '+' : '') + (A.overall - prev.overall) + ' since ' + new Date(prev.t).toLocaleDateString() + '</small>' : '<small>First run saved for comparison</small>') + '</div>' +
    A.cats.map(function (c) { var v = A.scores[c]; return '<div class="card"><div class="row"><b>' + c + '</b><b>' + v + '</b></div><div class="bar ' + (v < 70 ? 'low' : '') + '"><i style="width:' + v + '%"></i></div></div>'; }).join('') + '</div>';
  h += '<h2>Crawl summary</h2><div class="grid g6">' + [['Pages crawled', st.pages], ['Readable pages', st.ok], ['Errors', st.errors], ['Redirects', st.redirects], ['Avg response', st.avgMs + ' ms'], ['Avg words', st.avgWords], ['Files checked', st.assets], ['High issues', sevN.High], ['Medium issues', sevN.Medium], ['Low issues', sevN.Low]].map(function (x) { return '<div class="card"><span class="num">' + x[1] + '</span><small>' + x[0] + '</small></div>'; }).join('') + '</div>';
  if (R.truncated) h += '<div class="note">Stopped at the page limit with about ' + R.truncated + ' more pages waiting. Raise "Max pages" to cover them.</div>';
  if (R.stopped) h += '<div class="note">The analysis was stopped early, so results are partial.</div>';
  if (prev && prev.ids) {
    var now = {}; A.issues.forEach(function (i) { now[i.id] = i.urls.length; });
    var fixed = Object.keys(prev.ids).filter(function (k) { return !now[k]; }).length, added = Object.keys(now).filter(function (k) { return !prev.ids[k]; }).length;
    if (prev.t !== R.started) h += '<div class="note">Compared with the previous run (' + new Date(prev.t).toLocaleString() + '): ' + fixed + ' issue types gone, ' + added + ' new.</div>';
  }
  var top = A.issues.slice().sort(function (a, b) { return RANK[a.sev] - RANK[b.sev] || b.penalty - a.penalty; }).slice(0, 8);
  h += '<h2>Fix these first</h2>' + (top.map(function (i) { return '<details><summary><span class="sev ' + i.sev + '">' + i.sev + '</span><b>' + esc(i.title) + '</b><small>' + i.urls.length + ' affected, ' + i.cat + '</small> <button type="button" class="btn goissue" data-id="' + i.id + '">Open in Issues</button></summary><div class="db"><p><b>Why:</b> ' + esc(i.why) + '</p><p><b>Fix:</b> ' + esc(i.fix) + '</p></div></details>'; }).join('') || '<div class="card">No issues found.</div>');
  h += '<div class="grid g2"><div class="card"><h3>Response status</h3>' + bars(st.status, st.pages, function (k) { return k === '2xx' ? '' : 'bad'; }) + '</div><div class="card"><h3>Clicks from the homepage</h3>' + bars(st.depth, st.ok) + '</div></div>';
  $('#tab-overview').innerHTML = h;
}

/* Issues */
function issues() {
  var A = S.A, h = '<h2>Issues</h2><p class="mut">Each issue lists every affected URL. Open one for the reason and the fix.</p><div class="chips" id="isev"></div><div class="chips" id="icat"></div><div class="chips"><input type="search" id="iq" placeholder="Search issues and URLs" aria-label="Search issues"></div><div id="ilist"></div>';
  $('#tab-issues').innerHTML = h;
  function chips(id, list, key) { $(id).innerHTML = list.map(function (x) { return '<button type="button" aria-pressed="' + (IS[key] === x) + '" data-v="' + esc(x) + '">' + esc(x) + '</button>'; }).join(''); $(id).onclick = function (e) { var b = e.target.closest('button'); if (b) { IS[key] = b.dataset.v; draw(); } }; }
  function draw() {
    chips('#isev', ['All', 'High', 'Medium', 'Low'], 'sev'); chips('#icat', ['All'].concat(A.cats), 'cat');
    var q = IS.q.toLowerCase();
    var L = A.issues.filter(function (i) { return (IS.sev === 'All' || i.sev === IS.sev) && (IS.cat === 'All' || i.cat === IS.cat) && (!q || (i.title + i.why + i.fix).toLowerCase().indexOf(q) > -1 || i.urls.some(function (u) { return (u.u + u.n).toLowerCase().indexOf(q) > -1; })); }).sort(function (a, b) { return RANK[a.sev] - RANK[b.sev] || b.urls.length - a.urls.length; });
    $('#ilist').innerHTML = L.map(function (i) {
      return '<details id="iss-' + i.id + '"><summary><span class="sev ' + i.sev + '">' + i.sev + '</span><b>' + esc(i.title) + '</b><small>' + i.urls.length + ' affected, ' + i.cat + '</small></summary><div class="db"><p><b>Why it matters:</b> ' + esc(i.why) + '</p><p><b>How to fix:</b> ' + esc(i.fix) + '</p><button type="button" class="btn cp" data-id="' + i.id + '">Copy URLs</button><div class="ul">' +
        i.urls.slice(0, 200).map(function (u) { return '<div>' + link(u.u) + (u.n ? '<small>' + esc(u.n) + '</small>' : '') + '</div>'; }).join('') + (i.urls.length > 200 ? '<div><small>' + (i.urls.length - 200) + ' more in the CSV export.</small></div>' : '') + '</div></div></details>';
    }).join('') || '<div class="card">No issues match.</div>';
  }
  $('#iq').value = IS.q; $('#iq').oninput = function (e) { IS.q = e.target.value; draw(); };
  $('#ilist').onclick = function (e) { var b = e.target.closest('.cp'); if (!b) return; var i = A.issues.filter(function (x) { return x.id === b.dataset.id; })[0]; copyText(i.urls.map(function (u) { return u.u; }).join('\n'), function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy URLs'; }, 1500); }); };
  draw();
}
function gotoIssue(id) { IS = { sev: 'All', cat: 'All', q: '' }; issues(); showTab('issues'); var d = document.getElementById('iss-' + id); if (d) { d.open = true; d.scrollIntoView({ block: 'center' }); } }

/* Pages */
function pages() {
  var R = S.R, A = S.A, per = {};
  A.issues.forEach(function (i) { i.urls.forEach(function (u) { (per[u.u] = per[u.u] || []).push(i); }); });
  var rows = Object.keys(R.pages).map(function (u) { var p = R.pages[u]; return { p: p, url: u, status: p.status || 0, depth: p.depth == null ? -1 : p.depth, ms: p.ms, words: p.words || 0, tl: p.title ? p.title.length : 0, dl: p.desc ? p.desc.length : 0, h1: p.h1 || 0, inl: (R.inl[u] || []).length, iss: (per[u] || []).length }; });
  $('#tab-pages').innerHTML = '<h2>All pages</h2><p class="mut">Click a column to sort, click a row for full details.</p><div id="ptab"></div>';
  table($('#ptab'), [
    { k: 'url', h: 'URL', cls: 'm', f: function (r) { return link(r.url); } },
    { k: 'status', h: 'Status', f: function (r) { return r.status === 200 ? '200' : '<b class="bad">' + (r.status || 'failed') + '</b>'; } },
    { k: 'depth', h: 'Depth', cls: 'n', f: function (r) { return r.depth < 0 ? 'none' : r.depth; } }, { k: 'ms', h: 'ms', cls: 'n' }, { k: 'words', h: 'Words', cls: 'n' },
    { k: 'tl', h: 'Title', cls: 'n' }, { k: 'dl', h: 'Desc', cls: 'n' }, { k: 'h1', h: 'H1', cls: 'n' }, { k: 'inl', h: 'Inlinks', cls: 'n' }, { k: 'iss', h: 'Issues', cls: 'n' }
  ], rows, { click: function (r) { detail(r.p, per[r.url] || []); }, sort: 'iss', dir: -1 });
}
function detail(p, iss) {
  var R = S.R, inl = R.inl[p.url] || [], d = $('#pdetail');
  var f = function (k, v) { return '<dt>' + k + '</dt><dd>' + (v === '' || v == null ? '<span class="mut">none</span>' : v) + '</dd>'; };
  d.innerHTML = '<button type="button" class="btn" id="dclose">Close</button><h3 style="margin-top:12px">' + link(p.url) + '</h3><dl>' +
    f('Status', esc(p.status || p.error || 'failed')) + (p.redirected ? f('Redirects to', link(p.final)) : '') + f('Response', p.ms + ' ms, ' + Math.round((p.bytes || 0) / 1024) + ' KB') + f('Content type', esc(p.ct)) +
    (p.html ? f('Title', esc(p.title) + ' <small>(' + p.title.length + ')</small>') + f('Description', esc(p.desc) + ' <small>(' + p.desc.length + ')</small>') + f('H1', esc(p.h1t) + ' <small>(' + p.h1 + ' on page)</small>') + f('Canonical', p.canon ? link(p.canon) : '') + f('Robots', esc(p.robots)) + f('Language', esc(p.lang)) +
      f('Words', p.words) + f('Images', p.img.n + ' (' + p.img.noAlt + ' without alt, ' + p.img.noDim + ' without size)') + f('Links', p.links.length + ' total, ' + p.links.filter(function (l) { return l.abs; }).length + ' to pages or files') + f('Open Graph', p.og.title ? esc(p.og.title) + (p.og.image ? ' with image' : ' without image') : '') + f('Twitter card', esc(p.tw)) +
      f('Structured data', p.ld.length ? esc(p.ld.map(function (l) { return l.ok ? l.types.join('/') || 'ok' : 'invalid'; }).join(', ')) : '') + f('Hreflang', esc(p.hreflang.join(', '))) : '') +
    f('Issues (' + iss.length + ')', iss.map(function (i) { return '<div><span class="sev ' + i.sev + '">' + i.sev + '</span>' + esc(i.title) + '</div>'; }).join('')) +
    f('Linked from (' + inl.length + ')', inl.slice(0, 40).map(function (x) { return '<div>' + link(x.s) + (x.t ? ' <small>"' + esc(x.t.slice(0, 40)) + '"</small>' : '') + '</div>'; }).join('')) + '</dl>';
  d.hidden = false; d.scrollIntoView({ block: 'start', behavior: 'smooth' }); $('#dclose').focus({ preventScroll: true }); $('#dclose').onclick = function () { d.hidden = true; };
}

/* Links */
function links() {
  var R = S.R, A = S.A, broken = [], an = [], fl = [];
  Object.keys(R.pages).forEach(function (u) { var p = R.pages[u]; if (p.status !== 200) (R.inl[u] || [{ s: '(start page)', t: '' }]).forEach(function (x) { broken.push({ from: x.s, to: u, status: p.status || p.error || 'failed', text: x.t }); }); });
  Object.keys(R.assets).forEach(function (u) { var a = R.assets[u]; if (a.status !== 200 && a.status !== 206) a.refs.forEach(function (s) { broken.push({ from: s, to: u, status: a.status || a.error || 'failed', text: '(file or resource)' }); }); });
  A.issues.filter(function (i) { return i.id === 'dead-links' || i.id === 'anchor-missing'; }).forEach(function (i) { i.urls.forEach(function (u) { an.push({ page: u.u, kind: i.id === 'dead-links' ? 'Dead link' : 'Missing anchor', detail: u.n }); }); });
  Object.keys(R.files).forEach(function (u) { var a = R.assets[u]; fl.push({ file: u, status: a ? (a.status || a.error) : 'not checked', size: a ? Math.round(a.bytes / 1024) : 0, from: (R.inl[u] || [{ s: '' }])[0].s }); });
  var h = '<h2>Broken links and files</h2><div id="lb"></div><h2>Dead links and placeholder anchors</h2><div id="la"></div><h2>Redirecting and duplicate URLs</h2><div id="lr"></div><h2>Linked downloads and files</h2><div id="lf"></div>';
  $('#tab-links').innerHTML = h;
  table($('#lb'), [{ k: 'from', h: 'Found on', cls: 'm', f: function (r) { return link(r.from); } }, { k: 'to', h: 'Broken target', cls: 'm', f: function (r) { return link(r.to); } }, { k: 'status', h: 'Status' }, { k: 'text', h: 'Link text' }], broken);
  table($('#la'), [{ k: 'page', h: 'Page', cls: 'm', f: function (r) { return link(r.page); } }, { k: 'kind', h: 'Type' }, { k: 'detail', h: 'Links affected' }], an);
  var rr = []; A.issues.filter(function (i) { return i.id === 'redir' || i.id === 'url-variants'; }).forEach(function (i) { i.urls.forEach(function (u) { rr.push({ url: u.u, kind: i.id === 'redir' ? 'Redirect' : 'URL variant', note: u.n }); }); });
  table($('#lr'), [{ k: 'url', h: 'URL', cls: 'm', f: function (r) { return link(r.url); } }, { k: 'kind', h: 'Type' }, { k: 'note', h: 'Detail' }], rr);
  table($('#lf'), [{ k: 'file', h: 'File', cls: 'm', f: function (r) { return link(r.file); } }, { k: 'status', h: 'Status' }, { k: 'size', h: 'KB', cls: 'n' }, { k: 'from', h: 'Linked from', cls: 'm', f: function (r) { return r.from ? link(r.from) : ''; } }], fl);
}

/* Structure */
function structure() {
  var R = S.R, A = S.A, sec = {}, per = {};
  A.issues.forEach(function (i) { i.urls.forEach(function (u) { per[u.u] = (per[u.u] || 0) + 1; }); });
  Object.keys(R.pages).forEach(function (u) { var seg = new URL(u).pathname.split('/').filter(Boolean)[0] || '(home)'; var s = sec[seg] = sec[seg] || { section: seg, pages: [], ok: 0, err: 0, words: 0, ms: 0, iss: 0 }; var p = R.pages[u]; s.pages.push(u); if (p.html) { s.ok++; s.words += p.words; s.ms += p.ms; } if (p.status !== 200) s.err++; s.iss += per[u] || 0; });
  var rows = Object.keys(sec).map(function (k) { var s = sec[k]; return { section: k, n: s.pages.length, ok: s.ok, err: s.err, words: s.ok ? Math.round(s.words / s.ok) : 0, ms: s.ok ? Math.round(s.ms / s.ok) : 0, iss: s.iss, urls: s.pages }; });
  $('#tab-structure').innerHTML = '<h2>Site sections</h2><p class="mut">Pages grouped by the first folder in the URL.</p><div id="st"></div><h2>URLs by section</h2>' +
    rows.sort(function (a, b) { return b.n - a.n; }).map(function (r) { return '<details><summary><b>/' + esc(r.section) + '</b><small>' + r.n + ' pages</small></summary><div class="db"><div class="ul">' + r.urls.slice(0, 300).map(function (u) { return '<div>' + link(u) + '</div>'; }).join('') + '</div></div></details>'; }).join('');
  table($('#st'), [{ k: 'section', h: 'Section', f: function (r) { return '/' + esc(r.section); } }, { k: 'n', h: 'Pages', cls: 'n' }, { k: 'ok', h: 'Readable', cls: 'n' }, { k: 'err', h: 'Errors', cls: 'n' }, { k: 'words', h: 'Avg words', cls: 'n' }, { k: 'ms', h: 'Avg ms', cls: 'n' }, { k: 'iss', h: 'Issue hits', cls: 'n' }], rows, { sort: 'n', dir: -1 });
}

/* Technical */
function technical() {
  var R = S.R, home = R.pages[R.base + '/'], h = '';
  var row = function (a, b, c) { return '<tr><td>' + a + '</td><td>' + b + '</td><td>' + (c || '') + '</td></tr>'; };
  var t = function (head, body) { return '<div class="wrap"><table><thead><tr>' + head.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' + body + '</tbody></table></div>'; };
  var yn = function (v) { return v ? '<b class="good">Yes</b>' : '<b class="bad">No</b>'; };
  h += '<h2>Basics</h2>' + t(['Check', 'Result', 'Detail'],
    row('HTTPS', yn(R.https), '') + row('robots.txt', yn(R.robots.status === 200), R.robots.status === 200 ? (R.robots.disallowAll ? '<b class="bad">Blocks everything</b>' : esc(R.robots.sitemaps.length + ' sitemap line(s)')) : 'status ' + R.robots.status) +
    row('sitemap.xml', yn(R.sitemap.found), esc(R.sitemap.urls.length + ' URLs in ' + R.sitemap.files.length + ' file(s)')) +
    row('Missing pages send 404', yn(R.soft404 && R.soft404.status === 404), 'test URL returned ' + (R.soft404 ? R.soft404.status : '?')) +
    row('Compression on homepage', yn(home && home.h && home.h['content-encoding']), esc(home && home.h['content-encoding'] || '')) + row('Service worker referenced', yn(Object.keys(R.pages).some(function (u) { return R.pages[u].sw; })), '') +
    row('Web app manifest', yn(R.manifest && R.manifest.status === 200), R.manifest ? esc(R.manifest.json ? (R.manifest.json.name || R.manifest.json.short_name || 'unnamed') : 'unreadable') : 'not linked'));
  var HD = ['strict-transport-security', 'content-security-policy', 'x-content-type-options', 'referrer-policy', 'x-frame-options', 'permissions-policy', 'cache-control', 'server'];
  h += '<h2>Homepage headers</h2>' + t(['Header', 'Present', 'Value'], HD.map(function (k) { var v = home && home.h[k]; return row(k, yn(!!v), '<span class="m">' + esc(v || '') + '</span>'); }).join(''));
  if (R.robots.text) h += '<h2>robots.txt</h2><pre>' + esc(R.robots.text.slice(0, 4000)) + '</pre>';
  h += '<h2>Sitemap files</h2>' + t(['File', 'Status', ''], R.sitemap.files.map(function (f) { return row(link(f.url), f.status, ''); }).join('') || row('none', '', ''));
  if (R.manifest && R.manifest.json) { var mj = R.manifest.json; h += '<h2>Manifest</h2>' + t(['Field', 'Value', ''], ['name', 'short_name', 'start_url', 'display', 'theme_color', 'background_color'].map(function (k) { return row(k, mj[k] ? esc(mj[k]) : '<b class="bad">missing</b>', ''); }).join('') + row('icons', esc((mj.icons || []).map(function (i) { return i.sizes; }).join(', ') || 'none'), '')); }
  h += '<h2>Files and resources</h2><div id="as"></div>';
  $('#tab-technical').innerHTML = h;
  var ar = Object.keys(R.assets).map(function (u) { var a = R.assets[u]; return { url: u, status: a.status || a.error || 'failed', kb: Math.round(a.bytes / 1024), ct: a.ct.split(';')[0], used: a.refs[0] || '' }; });
  table($('#as'), [{ k: 'url', h: 'File', cls: 'm', f: function (r) { return link(r.url); } }, { k: 'status', h: 'Status' }, { k: 'kb', h: 'KB', cls: 'n' }, { k: 'ct', h: 'Type' }, { k: 'used', h: 'Used on', cls: 'm', f: function (r) { return r.used ? link(r.used) : ''; } }], ar, { sort: 'kb', dir: -1 });
}

/* Competitors */
var gv = function (f, s) { return mx[f + ',' + s] != null ? mx[f + ',' + s] : MC.F[f][1][s]; };
function fit(s) { var w = MC.AUD[aud], n = 0, d = 0; MC.F.forEach(function (f, k) { n += w[k] * gv(k, s); d += w[k] * 3; }); return d ? Math.round(n / d * 100) : 0; }
function compare(focus) {
  var cols = [0].concat(on), det = S.A ? S.A.features : null, ids = Object.keys(MC.AUD);
  var h = '<h2>Competitor comparison</h2><p class="mut">Click a score to change it (0 none, 1 basic, 2 solid, 3 best in class). Competitor scores are estimates: edit them to match your own research. "Found" counts pages in your crawl that match each feature.</p>' +
    '<div class="chips" id="cau">' + ids.map(function (k) { return '<button type="button" aria-pressed="' + (k === aud) + '" data-a="' + k + '">' + k + '</button>'; }).join('') + '</div>' +
    '<div class="chips" id="ccp"><small>Show:</small>' + MC.SITES.slice(1).map(function (n, i) { return '<button type="button" aria-pressed="' + (on.indexOf(i + 1) > -1) + '" data-i="' + (i + 1) + '">' + n + '</button>'; }).join('') + '</div>' +
    '<div class="wrap"><table id="cmp"><thead><tr><th>Feature</th><th>Found</th>' + cols.map(function (s) { return '<th>' + MC.SITES[s] + '</th>'; }).join('') + '</tr></thead><tbody>' +
    MC.F.map(function (f, k) { return '<tr style="' + (MC.AUD[aud][k] ? '' : 'opacity:.5') + '"><td>' + f[0] + '</td><td>' + (det ? det[k].pages : '-') + '</td>' + cols.map(function (s) { var v = gv(k, s); return '<td><button type="button" class="cells s' + v + (mx[k + ',' + s] != null ? ' ed' : '') + '" data-f="' + k + '" data-s="' + s + '" aria-label="' + esc(f[0]) + ', ' + MC.SITES[s] + ': ' + v + '. Click to change">' + v + '</button></td>'; }).join('') + '</tr>'; }).join('') +
    '</tbody><tfoot><tr><th>Weighted fit (' + aud + ')</th><td></td>' + cols.map(function (s) { return '<th>' + fit(s) + '%</th>'; }).join('') + '</tr></tfoot></table></div>';
  var sc = cols.map(function (s) { return [MC.SITES[s], fit(s)]; }).sort(function (a, b) { return b[1] - a[1]; });
  h += '<div style="margin-top:12px">' + sc.map(function (a) { return '<div class="rk"><span>' + a[0] + '</span><div class="bar ' + (a[0] === 'MyChess64' ? 'low' : '') + '"><i style="width:' + a[1] + '%"></i></div><b>' + a[1] + '%</b></div>'; }).join('') + '</div>';
  var rank = sc.map(function (a) { return a[0]; }).indexOf('MyChess64') + 1;
  h += '<div class="note">For ' + (aud === 'Everyone' ? 'all audiences weighted equally' : aud.toLowerCase() + 's') + ', MyChess64 ranks ' + rank + ' of ' + cols.length + ' (' + fit(0) + '%). ' + (rank === 1 ? 'You lead here.' : sc[0][0] + ' leads at ' + sc[0][1] + '%.') + '</div>' +
    '<div class="chips"><button type="button" class="btn" id="cdet"' + (det ? '' : ' disabled') + '>Use crawl-detected scores for MyChess64</button><button type="button" class="btn" id="crs">Reset my edits</button><button type="button" class="btn" id="cmd">Copy as Markdown</button></div><textarea id="cta" hidden readonly aria-label="Markdown table"></textarea>';
  $('#tab-compare').innerHTML = h;
  if (focus) { var b = $('#cmp').querySelector('button[data-f="' + focus[0] + '"][data-s="' + focus[1] + '"]'); if (b) b.focus(); }
}

/* Export */
function mdReport() {
  var R = S.R, A = S.A, o = '# Site audit: ' + R.base + '\n\nDate: ' + new Date(R.finished).toLocaleString() + '  \nPages crawled: ' + A.stats.pages + ' (' + A.stats.ok + ' readable, ' + A.stats.errors + ' errors)  \nOverall health: **' + A.overall + '/100**\n\n## Scores\n\n| Area | Score |\n|---|---|\n' + A.cats.map(function (c) { return '| ' + c + ' | ' + A.scores[c] + ' |'; }).join('\n') + '\n';
  ['High', 'Medium', 'Low'].forEach(function (s) {
    var L = A.issues.filter(function (i) { return i.sev === s; }).sort(function (a, b) { return b.urls.length - a.urls.length; });
    if (!L.length) return; o += '\n## ' + s + ' severity (' + L.length + ')\n';
    L.forEach(function (i) { o += '\n### ' + i.title + '\n- Area: ' + i.cat + ', affected: ' + i.urls.length + '\n- Why: ' + i.why + '\n- Fix: ' + i.fix + '\n' + i.urls.slice(0, 15).map(function (u) { return '  - ' + u.u + (u.n ? ' (' + u.n + ')' : ''); }).join('\n') + (i.urls.length > 15 ? '\n  - ...and ' + (i.urls.length - 15) + ' more' : '') + '\n'; });
  });
  return o;
}
function exportTab() {
  $('#tab-export').innerHTML = '<h2>Export</h2><p class="mut">Everything is generated in your browser. Nothing is uploaded anywhere.</p><div class="grid g4">' +
    [['x-pages', 'Pages (CSV)', 'One row per page with SEO fields and issue counts.'], ['x-issues', 'Issues (CSV)', 'One row per affected URL, for your fix list.'], ['x-md', 'Report (Markdown)', 'Readable summary to share or paste into a doc.'], ['x-json', 'Full data (JSON)', 'Raw crawl and analysis.'], ['x-print', 'Print or save as PDF', 'Opens the print dialog with every section.']].map(function (x) { return '<div class="card"><h3>' + x[1] + '</h3><p class="mut">' + x[2] + '</p><button type="button" class="btn pri" id="' + x[0] + '">Download</button></div>'; }).join('') + '</div>';
}

function renderAll() { overview(); issues(); pages(); links(); structure(); technical(); compare(); exportTab(); }
function setUI(run) { $('#go').disabled = run; $('#stop').disabled = !run; ['base', 'max', 'conc', 'delay', 'assets'].forEach(function (i) { $('#' + i).disabled = run; }); }
function onProg(p) { $('#status').textContent = p.phase + (p.total ? ' (' + p.done + ' of ' + p.total + ')' : '') + (p.url ? ': ' + shortU(p.url) : ''); $('#bar').style.width = (p.total ? Math.min(100, Math.round(p.done / p.total * 100)) : 4) + '%'; }
function clamp(v, a, b, d) { v = parseInt(v, 10); return isNaN(v) ? d : Math.max(a, Math.min(b, v)); }

async function run() {
  if (S.running) return;
  var base = $('#base').value.trim(), u;
  try { u = new URL(base); if (!/^https?:$/.test(u.protocol)) throw 0; } catch (e) { banner('Enter a full web address such as https://www.mychess64.com', true); return; }
  var o = { base: u.origin, max: clamp($('#max').value, 1, 3000, 300), conc: clamp($('#conc').value, 1, 10, 4), delay: clamp($('#delay').value, 0, 5000, 0), assets: $('#assets').checked };
  banner(u.origin !== location.origin ? 'This page is on <b>' + esc(location.origin) + '</b> but you are analyzing <b>' + esc(u.origin) + '</b>. Browsers block reading other websites, so most requests will fail. Upload this folder to the site you want to analyze, or use the same address (including www).' : '');
  $('#pdetail').hidden = true; S.running = true; S.stop = false; setUI(true); $('#bar').style.width = '2%';
  try {
    var R = await MC.crawl(o, { progress: onProg, stopped: function () { return S.stop; } });
    S.R = R; S.A = MC.analyze(R); renderAll();
    var home = R.pages[R.base + '/'];
    if (!home || !home.html) banner((u.origin !== location.origin ? 'You are analyzing <b>' + esc(u.origin) + '</b> from <b>' + esc(location.origin) + '</b>. Browsers do not let a page read another website. Upload this folder to ' + esc(u.origin) + ' and open it there. ' : '') + 'The homepage could not be read (' + esc(home ? (home.status || home.error) : 'no response') + '). If this page is not on the same domain as the site, the browser blocks the requests.', true);
    $('#status').textContent = (R.stopped ? 'Stopped early: ' : 'Finished: ') + S.A.stats.pages + ' pages, ' + S.A.issues.length + ' issue types, health ' + S.A.overall + '/100.'; $('#bar').style.width = '100%';
    var ids = {}; S.A.issues.forEach(function (i) { ids[i.id] = i.urls.length; });
    if (!R.stopped) store.set('last', { t: R.started, overall: S.A.overall, scores: S.A.scores, ids: ids });
    showTab('overview');
  } catch (e) { banner('The analysis failed: ' + esc(e && e.message || e), true); $('#status').textContent = 'Failed.'; }
  finally { S.running = false; setUI(false); }
}

function init() {
  $('#base').value = /^https?:$/.test(location.protocol) ? location.origin : 'https://www.mychess64.com';
  $('#tabs').innerHTML = TABS.map(function (t) { return '<button type="button" role="tab" data-t="' + t[0] + '" aria-selected="' + (t[0] === 'overview') + '">' + t[1] + '</button>'; }).join('');
  $('#tabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) showTab(b.dataset.t); });
  TABS.forEach(function (t) { $('#tab-' + t[0]).innerHTML = placeholder(); });
  if (location.protocol === 'file:') banner('You opened this file directly from your computer. Browsers block crawling from file pages. Upload the folder to your web server and open it from there (for example https://www.mychess64.com/site-analyzer/).', true);
  $('#ctl').addEventListener('submit', function (e) { e.preventDefault(); run(); });
  $('#stop').addEventListener('click', function () { S.stop = true; $('#status').textContent = 'Stopping...'; });
  $('#tab-overview').addEventListener('click', function (e) { var b = e.target.closest('.goissue'); if (b) { e.preventDefault(); gotoIssue(b.dataset.id); } });
  var cmp = $('#tab-compare');
  cmp.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a) { aud = b.dataset.a; compare(); }
    else if (b.dataset.i) { var i = +b.dataset.i; on = on.indexOf(i) > -1 ? on.filter(function (x) { return x !== i; }) : on.concat(i).sort(); compare(); }
    else if (b.classList.contains('cells')) { var k = +b.dataset.f, s = +b.dataset.s, v = (gv(k, s) + 1) % 4; if (v === MC.F[k][1][s]) delete mx[k + ',' + s]; else mx[k + ',' + s] = v; store.set('mx', mx); compare([k, s]); }
    else if (b.id === 'crs') { mx = {}; store.set('mx', mx); compare(); }
    else if (b.id === 'cdet' && S.A) { S.A.features.forEach(function (f, k) { if (f.score === MC.F[k][1][0]) delete mx[k + ',0']; else mx[k + ',0'] = f.score; }); store.set('mx', mx); compare(); }
    else if (b.id === 'cmd') { var c = [0].concat(on), m = '| Feature | ' + c.map(function (s) { return MC.SITES[s]; }).join(' | ') + ' |\n|---|' + c.map(function () { return '---'; }).join('|') + '|\n'; MC.F.forEach(function (f, k) { m += '| ' + f[0] + ' | ' + c.map(function (s) { return gv(k, s); }).join(' | ') + ' |\n'; }); m += '| Weighted fit (' + aud + ') | ' + c.map(function (s) { return fit(s) + '%'; }).join(' | ') + ' |'; var ta = $('#cta'); ta.hidden = false; ta.value = m; ta.select(); copyText(m); }
  });
  $('#tab-export').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !S.A) { if (b && !S.A) banner('Run the analysis first.', true); return; }
    var R = S.R, A = S.A, day = new Date().toISOString().slice(0, 10), host = new URL(R.base).hostname;
    if (b.id === 'x-pages') { var per = {}; A.issues.forEach(function (i) { i.urls.forEach(function (u) { per[u.u] = (per[u.u] || 0) + 1; }); });
      download('pages-' + host + '-' + day + '.csv', 'text/csv', toCsv([['url', 'status', 'depth', 'response_ms', 'html_kb', 'title', 'title_len', 'description_len', 'h1_count', 'words', 'canonical', 'inlinks', 'issue_count']].concat(Object.keys(R.pages).map(function (u) { var p = R.pages[u]; return [u, p.status || p.error || 0, p.depth == null ? '' : p.depth, p.ms, Math.round((p.bytes || 0) / 1024), p.title || '', p.title ? p.title.length : 0, p.desc ? p.desc.length : 0, p.h1 == null ? '' : p.h1, p.words == null ? '' : p.words, p.canon || '', (R.inl[u] || []).length, per[u] || 0]; })))); }
    else if (b.id === 'x-issues') download('issues-' + host + '-' + day + '.csv', 'text/csv', toCsv([['severity', 'area', 'issue', 'url', 'detail', 'fix']].concat(A.issues.reduce(function (a, i) { return a.concat(i.urls.map(function (u) { return [i.sev, i.cat, i.title, u.u, u.n, i.fix]; })); }, []))));
    else if (b.id === 'x-md') download('audit-' + host + '-' + day + '.md', 'text/markdown', mdReport());
    else if (b.id === 'x-json') download('audit-' + host + '-' + day + '.json', 'application/json', JSON.stringify({ site: R.base, date: new Date(R.finished).toISOString(), analysis: A, crawl: R }, null, 1));
    else if (b.id === 'x-print') { showTab(cur); window.print(); }
  });
  window.addEventListener('beforeprint', function () { document.querySelectorAll('details').forEach(function (d) { d.open = true; }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') $('#pdetail').hidden = true; });
  document.addEventListener('click', function (e) { var d = $('#pdetail'); if (!d.hidden && !e.target.closest('#pdetail') && !e.target.closest('tr[data-i]')) d.hidden = true; });
}
init();
})();
