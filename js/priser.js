/* Elite Trafikkskole — priser: komplett, ekte prisliste fra TABS (officeId 1583).
   Data: data/priser.json (samme feed som elitetrafikkskole.no). Tab per klasse,
   gruppert per kategori. Forsøker live-oppdatering, faller tilbake til lagret fil. */
(function () {
  'use strict';
  var tabsEl = document.querySelector('[data-ptabs]');
  var bodyEl = document.querySelector('[data-pbody]');
  if (!tabsEl || !bodyEl) return;

  var LIVE = 'https://www.elitetrafikkskole.no/api/v2/prices?format=json&officeId=1583';
  var LOCAL = 'data/priser.json';

  var CAT_RANK = { 'kjøretime': 1, 'kurs': 2, 'annet': 3 };
  function catRank(n) { return CAT_RANK[(n || '').toLowerCase()] || 4; }

  function prodRank(name) {
    var n = (name || '').toLowerCase();
    if (n === 'kjøretime') return 1;
    if (n.indexOf('trinn 2') > -1) return 2;
    if (n.indexOf('trinn 3') > -1) return 3;
    if (n.indexOf('4.1.1') > -1) return 11;
    if (n.indexOf('4.1.2') > -1) return 12;
    if (n.indexOf('4.1.3') > -1) return 13;
    if (n.indexOf('4.1.4') > -1) return 14;
    if (n.indexOf('mørkekjøring') > -1) return 18;
    if (n.indexOf('sikkerhetskurs') > -1) return 20;
    if (n.indexOf('mc grunnkurs') > -1) return 22;
    if (n.indexOf('lastsikring') > -1) return 23;
    if (n.indexOf('tiltak') > -1) return 24;
    if (n.indexOf('baneleie') > -1) return 30;
    if (n.indexOf('førerprøve') > -1) return 40;
    if (n.indexOf('sms') > -1) return 50;
    return 25;
  }

  function stripHtml(s) { var t = document.createElement('div'); t.innerHTML = s || ''; return (t.textContent || '').replace(/\s+/g, ' ').trim(); }

  function durLabel(p) {
    var d = stripHtml(p.description);
    if (d && d.length <= 24 && d.toLowerCase().indexOf('informasjon') === -1) return d;
    if (p.duration) return p.duration + ' min';
    return '';
  }

  function fmt(n) { return Number(n).toLocaleString('nb-NO') + ' kr'; }

  // Trafikalt grunnkurs tilbys ikke som egen pris-/kurslinje på nettsiden.
  function isTrafikalt(c) { return c.short_name === 'TG' || /trafikalt/i.test(c.name || ''); }

  var classes = [];

  function render(idx) {
    var c = classes[idx];
    // tabs
    tabsEl.innerHTML = '';
    classes.forEach(function (cl, i) {
      var b = document.createElement('button');
      b.className = 'ptab' + (i === idx ? ' is-on' : '');
      b.textContent = cl.short_name;
      b.setAttribute('aria-pressed', i === idx ? 'true' : 'false');
      b.addEventListener('click', function () { render(i); });
      tabsEl.appendChild(b);
    });
    // body
    var cats = (c.productTypes || []).filter(function (pt) { return (pt.products || []).length; })
      .slice().sort(function (a, b) { return catRank(a.name) - catRank(b.name); });
    var html = '<div class="ptitle"><h3>' + c.name + '</h3><span>Klasse ' + c.short_name + '</span></div><div class="pcats">';
    cats.forEach(function (pt) {
      var prods = (pt.products || []).slice().sort(function (a, b) { return prodRank(a.name) - prodRank(b.name); });
      html += '<div class="pcat"><div class="pcat__h">' + pt.name + '</div>';
      prods.forEach(function (p) {
        var dur = durLabel(p);
        html += '<div class="prow"><div class="prow__nm">' + p.name.trim() +
          (dur ? '<small>' + dur + '</small>' : '') + '</div>' +
          '<div class="prow__pr">' + (p.price > 0 ? fmt(p.price) : 'Inkludert') + '</div></div>';
      });
      html += '</div>';
    });
    html += '</div>';
    bodyEl.innerHTML = html;
  }

  function load(data) {
    classes = (data.drivingClasses || []).filter(function (c) { return !isTrafikalt(c) && (c.productTypes || []).some(function (pt) { return (pt.products || []).length; }); });
    if (!classes.length) { bodyEl.innerHTML = '<p class="muted">Prislisten er midlertidig utilgjengelig. Ring oss på <a href="tel:+4790508060">90 50 80 60</a>.</p>'; return; }
    // default: Personbil (B) hvis finnes, ellers første
    var def = classes.findIndex(function (c) { return c.short_name === 'B'; });
    render(def > -1 ? def : 0);
  }

  // ---------- Priskalkulator (datadrevet – alle klasser, ekte priser) ----------
  function buildCalc(data) {
    var root = document.querySelector('[data-pcalc]');
    if (!root) return;
    var REG = 'https://minside.tabs.no/r/Objw';
    var cls = (data.drivingClasses || []).filter(function (c) { return !isTrafikalt(c) && (c.productTypes || []).some(function (pt) { return (pt.products || []).length; }); });
    if (!cls.length) { root.innerHTML = '<p class="pskel">Kalkulator er midlertidig utilgjengelig.</p>'; return; }
    var sel = cls.findIndex(function (c) { return c.short_name === 'B'; }); if (sel < 0) sel = 0;
    var timer = 10, included = {};
    function prods(c) { var o = []; (c.productTypes || []).forEach(function (pt) { (pt.products || []).forEach(function (p) { o.push(p); }); }); return o; }
    function kjt(c) { return prods(c).filter(function (p) { return p.name.trim().toLowerCase() === 'kjøretime'; })[0] || null; }
    function incl(c) { var k = kjt(c); return prods(c).filter(function (p) { return !k || p.id !== k.id; }).sort(function (a, b) { return prodRank(a.name) - prodRank(b.name); }); }

    root.innerHTML =
      '<div class="pcalc__controls">' +
        '<div class="pcalc__field"><label><span class="step-n">1</span>Velg klasse</label><div class="pcalc__tabs" data-cls></div><small class="pcalc__cname" data-cname></small></div>' +
        '<div class="pcalc__field" data-timerwrap><label><span class="step-n">2</span>Antall kjøretimer</label><div class="stepper"><button type="button" class="stepper__btn" data-minus aria-label="Færre kjøretimer">−</button><div class="stepper__val"><span data-tv>' + timer + '</span><small data-tp></small></div><button type="button" class="stepper__btn" data-plus aria-label="Flere kjøretimer">+</button></div></div>' +
        '<div class="pcalc__field"><label><span class="step-n">3</span>Inkluder kurs og trinn</label><ul class="pcalc__list" data-items></ul></div>' +
      '</div>' +
      '<aside class="pcalc__sum" aria-live="polite"><span class="pcalc__cap">Estimert totalpris</span><div class="pcalc__total" data-total>0 kr</div><ul class="pcalc__brk" data-brk></ul><a class="btn btn--primary btn--block" href="' + REG + '" target="_blank" rel="noopener">Registrer deg som elev</a><p class="pcalc__disc">Estimat ekskl. statens gebyrer. Endelig pris avtales individuelt.</p></aside>';

    var q = function (s) { return root.querySelector(s); };
    var clsEl = q('[data-cls]'), cnameEl = q('[data-cname]'), itemsEl = q('[data-items]'), tw = q('[data-timerwrap]'), tvEl = q('[data-tv]'), tpEl = q('[data-tp]'), totalEl = q('[data-total]'), brkEl = q('[data-brk]');

    function compute() {
      var c = cls[sel], k = kjt(c), tsum = k ? timer * k.price : 0, isum = 0, lines = [];
      if (k) lines.push([timer + ' kjøretimer', tsum]);
      incl(c).forEach(function (p) { if (included[p.id] !== false) { isum += p.price; lines.push([p.name.trim(), p.price]); } });
      return { total: tsum + isum, lines: lines };
    }
    function renderSum() {
      var r = compute();
      totalEl.textContent = fmt(r.total);
      brkEl.innerHTML = r.lines.map(function (l) { return '<li><span>' + l[0] + '</span><b>' + (l[1] > 0 ? fmt(l[1]) : 'Inkl.') + '</b></li>'; }).join('');
    }
    function renderClass() {
      var c = cls[sel], k = kjt(c);
      cnameEl.textContent = c.name;
      tw.style.display = k ? '' : 'none';
      if (k) tpEl.textContent = 'à ' + fmt(k.price);
      itemsEl.innerHTML = incl(c).map(function (p) {
        var on = included[p.id] !== false, dur = durLabel(p);
        return '<li><label><input type="checkbox" data-pid="' + p.id + '"' + (on ? ' checked' : '') + '><span class="nm"><b>' + p.name.trim() + '</b>' + (dur ? '<small>' + dur + '</small>' : '') + '</span></label><span class="pr">' + (p.price > 0 ? fmt(p.price) : 'Inkl.') + '</span></li>';
      }).join('') || '<li><span class="nm"><b>Ingen tilleggskurs for denne klassen</b></span></li>';
      itemsEl.querySelectorAll('input[data-pid]').forEach(function (cb) {
        cb.addEventListener('change', function () { included[cb.getAttribute('data-pid')] = cb.checked; renderSum(); });
      });
      renderSum();
    }
    function renderTabs() {
      clsEl.innerHTML = '';
      cls.forEach(function (c, i) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'pcalc__tab' + (i === sel ? ' is-on' : '');
        b.textContent = c.short_name; b.title = c.name;
        b.addEventListener('click', function () { sel = i; included = {}; renderTabs(); renderClass(); });
        clsEl.appendChild(b);
      });
    }
    q('[data-minus]').addEventListener('click', function () { timer = Math.max(0, timer - 1); tvEl.textContent = timer; renderSum(); });
    q('[data-plus]').addEventListener('click', function () { timer = Math.min(40, timer + 1); tvEl.textContent = timer; renderSum(); });
    renderTabs(); renderClass();
  }

  function apply(d) { load(d); buildCalc(d); }
  fetch(LOCAL).then(function (r) { return r.json(); }).then(apply).catch(function () {
    bodyEl.innerHTML = '<p class="muted">Kunne ikke laste prislisten. Ring oss på <a href="tel:+4790508060">90 50 80 60</a>.</p>';
  });
  // forsøk live-oppdatering (virker når hostet på elitetrafikkskole.no)
  try { fetch(LIVE).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.drivingClasses) apply(j); }).catch(function () {}); } catch (e) {}
})();
