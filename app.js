(function () {
  'use strict';
  var U = window.UMRAH, STEPS = U.steps, MORE = U.more;
  var KEY = 'umrah-journey-v1';
  var st = load();
  function load() {
    var d = { done: {}, tawaf: 0, sai: 0, ar: 26, name: 'Hashim', umrahs: 0 };
    try { var s = JSON.parse(localStorage.getItem(KEY) || '{}'); for (var k in s) d[k] = s[k]; } catch (e) {}
    return d;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var app = document.getElementById('app');
  document.documentElement.style.setProperty('--ar', st.ar + 'px');

  // ---- glyph sprite (the book's own Arabic letter shapes) ----
  var defs = document.querySelector('#sprite defs'), html = '';
  for (var i = 0; i < U.S.length; i++) html += '<path id="g' + i + '" d="' + U.S[i] + '"/>';
  defs.innerHTML = html;
  function wordSvg(id) {
    var w = U.W[id], gl = w[1], h = '';
    for (var i = 0; i < gl.length; i++) {
      var g = gl[i], k = g[3] / 1000;
      h += '<use href="#g' + g[0] + '" transform="translate(' + g[1] + ' ' + g[2] + ') scale(' + k + ' ' + (-k) + ')"' + (g[4] ? ' fill="' + g[4] + '"' : '') + '/>';
    }
    return '<svg viewBox="0 -1.25 ' + w[0] + ' 1.9" style="width:' + w[0] + 'em;height:1.9em" fill="currentColor" aria-hidden="true">' + h + '</svg>';
  }
  function words(ids) { var o = []; for (var i = 0; i < ids.length; i++) o.push(wordSvg(ids[i])); return o.join(' '); }

  // ---- book content ----
  function renderBody(els, counter) {
    var out = [], seenNum = {};
    els.forEach(function (e) {
      if (e.t === 'h') out.push('<h3>' + esc(e.s) + '</h3>');
      else if (e.t === 'p') out.push('<p>' + esc(e.s) + '</p>');
      else if (e.t === 'n') {
        var n = e.s.replace(/\D/g, ''), id = seenNum[n] ? '' : ' id="round-' + n + '"'; seenNum[n] = 1;
        out.push('<p class="num"' + id + '>' + esc(e.s) + '</p>');
      }
      else if (e.t === 'img') out.push('<figure><img src="' + e.src + '" width="' + e.w + '" height="' + e.h + '" alt="" loading="lazy"></figure>');
      else if (e.t === 'mix') out.push('<p class="mix">' + esc(e.pre) + ' <span class="arin">' + words(e.w) + '</span> ' + esc(e.post) + '</p>');
      else if (e.t === 'ar') {
        e.paras.forEach(function (p, i) {
          var tail = (e.suffix && i === e.paras.length - 1) ? ' <bdi dir="ltr" class="mlin">' + esc(e.suffix) + '</bdi>' : '';
          out.push('<div class="ar' + (p.c && !tail ? ' c' : '') + '" lang="ar">' + words(p.w) + tail + '</div>');
        });
      }
    });
    return '<div class="body ml">' + out.join('') + '</div>';
  }

  // ---- helpers ----
  var CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>';
  var BACK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
  function doneCount() { return STEPS.filter(function (s) { return st.done[s.id]; }).length; }
  function current() { for (var i = 0; i < STEPS.length; i++) if (!st.done[STEPS[i].id]) return i; return -1; }
  function ring(pct, inner) { return '<div class="ring" style="background:conic-gradient(var(--gold) 0 ' + pct + '%,#2C7D55 ' + pct + '% 100%)"><i>' + inner + '</i></div>'; }
  function toast(msg) { var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 1800); }

  // ---- screens ----
  function home() {
    var n = doneCount(), cur = current(), pct = Math.round(n / STEPS.length * 100);
    var all = cur === -1;
    var h = '<header class="hero' + (all ? ' donehero' : '') + '">';
    if (all) {
      h += '<div class="row" style="width:100%"><span></span><button class="iconbtn" data-act="settings" aria-label="Settings">' + GEAR + '</button></div>' +
        '<div class="check"><svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg></div>' +
        '<h1 class="ml" style="font-size:26px">ഉംറ പൂർത്തിയായി</h1><small>All 10 steps finished · Umrah complete</small>' +
        '<button class="big gold" data-act="again" style="max-width:320px">Start another Umrah</button>';
    } else {
      h += '<div class="row"><div><small>Assalamu alaikum' + (st.name ? ', ' + esc(st.name) : '') + '</small><h1>My Umrah journey</h1></div>' +
        '<button class="iconbtn" data-act="settings" aria-label="Settings">' + GEAR + '</button></div>' +
        '<div class="prog">' + ring(pct, pct + '%') + '<div style="display:flex;flex-direction:column;gap:3px"><b style="font-size:15px">' + n + ' of ' + STEPS.length + ' steps finished</b>' +
        '<small>Next: ' + esc(STEPS[cur].en) + '</small></div></div>';
    }
    h += '</header>';
    if (!standalone() && !st.hideInstall) h += '<div class="install" style="margin-top:14px"><span style="flex:1">' + installHint() + '</span><button class="ghost" data-act="hideinstall" aria-label="Hide">✕</button></div>';
    h += '<div class="list"><div class="label">Umrah · step by step</div>';
    STEPS.forEach(function (s, i) {
      var d = st.done[s.id], c = i === cur;
      h += '<a class="item' + (d ? ' done' : '') + (c ? ' cur' : '') + '" href="#/s/' + s.id + '"><span class="dot">' + (d ? CHECK : (i + 1)) + '</span>' +
        '<span class="t"><b>' + esc(s.ml) + '</b><span>' + esc(s.en) + '</span></span>' + (c ? '<span class="chip">Open</span>' : '') + '</a>';
    });
    h += '<div class="label" style="margin-top:14px">After Umrah</div>';
    MORE.slice(0, 4).forEach(function (s, i) {
      h += '<a class="item" href="#/m/' + s.id + '"><span class="dot" style="background:#EEF3EE;color:var(--green)">' + (i + 1) + '</span><span class="t"><b>' + esc(s.ml) + '</b><span>' + esc(s.en) + '</span></span></a>';
    });
    h += '<div class="label" style="margin-top:14px">From the book</div>';
    MORE.slice(4).forEach(function (s) {
      h += '<a class="item" href="#/m/' + s.id + '"><span class="dot" style="background:#EEF3EE;color:var(--green)">i</span><span class="t"><b>' + esc(s.ml) + '</b><span>' + esc(s.en) + '</span></span></a>';
    });
    h += '</div>';
    app.innerHTML = h;
  }
  var GEAR = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>';

  function topbar(mid) {
    return '<div class="top"><a class="back" href="#/" aria-label="Back to journey">' + BACK + '</a><span class="mid">' + mid + '</span>' +
      '<div class="sz"><button data-act="smaller" aria-label="Smaller Arabic">A−</button><button data-act="larger" aria-label="Larger Arabic">A+</button></div></div>';
  }
  function stepScreen(id) {
    var i = STEPS.findIndex(function (s) { return s.id === id; }); if (i < 0) return home();
    var s = STEPS[i], d = st.done[s.id];
    var h = topbar('Step ' + (i + 1) + ' of ' + STEPS.length) + '<div class="bar"><i style="width:' + Math.round((i + 1) / STEPS.length * 100) + '%"></i></div>';
    h += '<div class="page"><div><div class="kicker">' + esc(s.tag) + '</div><h1>' + esc(s.ml) + '</h1><div class="en">' + esc(s.en) + '</div></div>';
    if (s.counter) h += counter(s.counter);
    h += renderBody(s.body) + '</div>';
    var next = STEPS[i + 1];
    h += '<div class="foot"><div class="in">';
    if (!d) h += '<button class="big" data-act="finish" data-id="' + s.id + '">' + CHECK + ' Finish step</button>';
    else {
      h += next ? '<a class="big gold" href="#/s/' + next.id + '">Done ✓ · Next: ' + esc(next.en) + '</a>' : '<a class="big gold" href="#/">Umrah complete ✓ · Home</a>';
      h += '<button class="link" data-act="unfinish" data-id="' + s.id + '">Mark as not finished</button>';
    }
    h += '</div></div>';
    app.innerHTML = h; window.scrollTo(0, 0);
  }
  function counter(kind) {
    var c = st[kind], max = 7, pct = Math.round(c / max * 100), info, note = '';
    if (kind === 'tawaf') {
      info = c < 7 ? (c + 1) + 'ാം ചുറ്റ് നടക്കുന്നു' : 'ഏഴ് ചുറ്റും പൂർത്തിയായി';
      if (c < 3) note = 'റമല് നടത്തം · ആദ്യ മൂന്ന് ചുറ്റിൽ (പുരുഷന്മാർ)';
    } else {
      info = c < 7 ? (c + 1) + 'ാം തവണ · ' + (c % 2 === 0 ? 'സ്വഫ → മർവ' : 'മർവ → സ്വഫ') : 'ഏഴ് തവണയും പൂർത്തിയായി';
      note = 'പുരുഷന്മാർ രണ്ട് പച്ചത്തൂണുകൾക്കിടയിൽ വേഗത്തിൽ നടക്കുക.';
    }
    var dots = '';
    for (var n = 1; n <= 7; n++) dots += '<span class="' + (n <= c ? 'd' : (n === c + 1 ? 'n' : '')) + '">' + n + '</span>';
    var label = kind === 'tawaf' ? 'rounds' : 'laps';
    var h = '<div class="counter">' + ring(pct, '<b>' + c + '</b>of 7 ' + label) + '<div class="info"><b>' + info + '</b><div class="dots">' + dots + '</div>' +
      (note ? '<span class="note">' + note + '</span>' : '') +
      '<div class="cbtns">' + (c < 7 ? '<button class="go" data-act="count" data-k="' + kind + '">' + (kind === 'tawaf' ? 'Round ' : 'Lap ') + (c + 1) + ' done</button>' : '') +
      '<button class="un" data-act="uncount" data-k="' + kind + '">Undo</button></div></div></div>';
    if (c < 7) h += '<button class="jump" data-act="jump" data-n="' + (c + 1) + '">' + (kind === 'tawaf' ? 'Show dua for round ' : 'Show dua for lap ') + (c + 1) + '</button>';
    return h;
  }
  function moreScreen(id) {
    var s = MORE.find(function (m) { return m.id === id; }); if (!s) return home();
    var h = topbar('') + '<div class="page"><div><h1>' + esc(s.ml) + '</h1><div class="en">' + esc(s.en) + '</div></div>' + renderBody(s.body) + '</div>';
    app.innerHTML = h; window.scrollTo(0, 0);
  }
  function settings() {
    var el = document.createElement('div'); el.className = 'sheet';
    el.innerHTML = '<div class="box"><h2 style="margin:0;font-size:18px">Settings</h2>' +
      '<label for="nm">Your name</label><input id="nm" value="' + esc(st.name || '') + '" autocomplete="off">' +
      '<label>Arabic text size</label><div class="sz"><button data-act="smaller">A−</button><button data-act="larger">A+</button></div>' +
      '<button class="danger" data-act="reset">Reset all progress</button><button class="big" data-act="close">Done</button></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) { if (e.target === el) close(); });
    function close() { st.name = el.querySelector('#nm').value.trim(); save(); el.remove(); route(); }
    el.querySelector('[data-act="close"]').onclick = close;
  }
  function standalone() { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; }
  function installHint() {
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (deferred) return 'Install this app on your phone so it works offline. <button class="chip" data-act="install" style="border:none;display:inline-flex;margin-top:6px">Install</button>';
    return ios ? 'To install: tap the Share button in Safari, then <b>Add to Home Screen</b>.' : 'To install: open the browser menu (⋮), then <b>Install app</b> or <b>Add to Home screen</b>.';
  }
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; if (!location.hash || location.hash === '#/') home(); });

  // ---- actions ----
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var a = b.getAttribute('data-act');
    if (a === 'finish') {
      st.done[b.dataset.id] = Date.now(); save();
      if (b.dataset.id === 'hair') st.umrahs = (st.umrahs || 0) + 1, save();
      toast('Step finished ✓'); route();
    } else if (a === 'unfinish') { delete st.done[b.dataset.id]; save(); route(); }
    else if (a === 'count') { st[b.dataset.k] = Math.min(7, st[b.dataset.k] + 1); save(); keepScroll(route); if (navigator.vibrate) navigator.vibrate(40); }
    else if (a === 'uncount') { st[b.dataset.k] = Math.max(0, st[b.dataset.k] - 1); save(); keepScroll(route); }
    else if (a === 'jump') { var t = document.getElementById('round-' + b.dataset.n); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (a === 'smaller' || a === 'larger') { st.ar = Math.max(18, Math.min(40, st.ar + (a === 'larger' ? 2 : -2))); save(); document.documentElement.style.setProperty('--ar', st.ar + 'px'); }
    else if (a === 'settings') settings();
    else if (a === 'reset') { if (confirm('Reset all progress?')) { st.done = {}; st.tawaf = 0; st.sai = 0; save(); document.querySelector('.sheet').remove(); route(); } }
    else if (a === 'again') { st.done = {}; st.tawaf = 0; st.sai = 0; save(); route(); }
    else if (a === 'hideinstall') { st.hideInstall = true; save(); route(); }
    else if (a === 'install' && deferred) { deferred.prompt(); deferred = null; }
  });
  function keepScroll(fn) { var y = window.scrollY; fn(); window.scrollTo(0, y); }
  function route() {
    var h = location.hash || '#/', m;
    if ((m = h.match(/^#\/s\/(.+)$/))) stepScreen(m[1]);
    else if ((m = h.match(/^#\/m\/(.+)$/))) moreScreen(m[1]);
    else home();
  }
  window.addEventListener('hashchange', route);
  route();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
})();
