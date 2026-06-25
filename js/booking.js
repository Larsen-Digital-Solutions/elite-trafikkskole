/* Elite Trafikkskole — booking: kalender + kommende kurs.
   Data hentes fra TABS (samme feed som deres egen side). Bakt inn som fallback,
   og forsøkes oppdatert live ved sidelast. Påmelding skjer trygt i TABS. */
(function () {
  'use strict';

  var REGISTER_URL = 'https://minside.tabs.no/r/Objw';
  var BOOK_URL = 'https://elitetrafikkskole.no/kalender';     // TABS-booking (samme domene som ny side)
  var COURSES_URL = 'https://www.elitetrafikkskole.no/api/v2/courses?format=json&officeId=1583';

  // Deep-link rett til riktig kurs/dato i TABS-kalenderen. MC grunnkurs = produkt 286,
  // kategori 3. Andre kurs faller tilbake til kalenderen (velg der).
  function courseUrl(e) {
    var d = (e.start || '').slice(0, 10);
    if (/mc\s*grunnkurs/i.test(e.navn || '') && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      return BOOK_URL + '?category=3&product=286&date=' + d;
    }
    return BOOK_URL;
  }

  // --- Fallback: ekte kursdata hentet fra TABS (officeId 1583) ---
  var FALLBACK = [
    { klasse: 'Motorsykkel A1', kort: 'A1', navn: 'MC grunnkurs', start: '2026-07-29T15:30:00', price: 2000, max: 10, paameldt: 10, sted: 'Elite Trafikkskole Solvang, Skjoldavegen 117, 5519 Haugesund' },
    { klasse: 'Motorsykkel A1', kort: 'A1', navn: 'MC grunnkurs', start: '2026-08-05T08:00:00', price: 2000, max: 10, paameldt: 8, sted: 'Elite Trafikkskole Solvang, Skjoldavegen 117, 5519 Haugesund' },
    { klasse: 'Motorsykkel A', kort: 'A', navn: 'MC grunnkurs', start: '2026-07-29T15:30:00', price: 2000, max: 10, paameldt: 10, sted: 'Elite Trafikkskole Solvang, Skjoldavegen 117, 5519 Haugesund' },
    { klasse: 'Motorsykkel A', kort: 'A', navn: 'MC grunnkurs', start: '2026-08-05T08:00:00', price: 2000, max: 10, paameldt: 8, sted: 'Elite Trafikkskole Solvang, Skjoldavegen 117, 5519 Haugesund' }
  ];

  var MONTHS = ['januar', 'februar', 'mars', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'desember'];
  var MONTHS_SHORT = ['jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'des'];
  var calRoot = document.querySelector('[data-cal]');
  var listRoot = document.querySelector('[data-kurs-list]');
  if (!calRoot || !listRoot) return;

  var events = [];
  var viewYear, viewMonth; // måned som vises i kalenderen

  function dayKey(d) { return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }

  function normalize(raw) {
    // godtar både fallback-format og TABS json
    return raw;
  }

  function fromTabs(json) {
    var out = [];
    (json.drivingClasses || []).forEach(function (dc) {
      (dc.courses || []).forEach(function (c) {
        (c.courseEvents || []).forEach(function (ce) {
          var e = ce.courseEvent || ce;
          out.push({ klasse: dc.name, kort: dc.short_name, navn: e.courseName || c.name,
            start: e.startTime, price: e.price, max: e.maxAttenders, paameldt: e.attendees, sted: e.location });
        });
      });
    });
    return out;
  }

  // MC grunnkurs deles av klasse A og A1 → samme kurs kommer dobbelt. Slå sammen
  // til ett kort per faktiske dato/kurs, og kombiner klassemerket (f.eks. "A/A1").
  function baseClass(name, kort) {
    return (name && kort && name.slice(-kort.length) === kort) ? name.slice(0, -kort.length).trim() : name;
  }
  function dedupe(list) {
    var seen = {}, out = [];
    list.forEach(function (e) {
      var k = e.start + '|' + (e.navn || '');
      if (seen[k]) {
        var ex = seen[k];
        if (e.kort && ('/' + ex.kort + '/').indexOf('/' + e.kort + '/') === -1) {
          ex.klasse = baseClass(ex.klasse, ex._k0);
          ex.kort += '/' + e.kort;
        }
        return;
      }
      var c = {}; for (var p in e) c[p] = e[p];
      c._k0 = e.kort;
      seen[k] = c; out.push(c);
    });
    return out;
  }
  function futureOnly(list) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    return list.filter(function (e) { return new Date(e.start) >= today; });
  }

  function render() {
    events = futureOnly(dedupe(events));
    events.sort(function (a, b) { return new Date(a.start) - new Date(b.start); });
    if (events.length) { var f = new Date(events[0].start); viewYear = f.getFullYear(); viewMonth = f.getMonth(); }
    else { var n = new Date(); viewYear = n.getFullYear(); viewMonth = n.getMonth(); }
    renderCal();
    renderList();
  }

  function eventsOnDay(y, m, d) {
    return events.filter(function (e) { var dt = new Date(e.start); return dt.getFullYear() === y && dt.getMonth() === m && dt.getDate() === d; });
  }

  function renderCal() {
    calRoot.querySelector('[data-cal-title]').textContent = MONTHS[viewMonth] + ' ' + viewYear;
    var grid = calRoot.querySelector('[data-cal-grid]');
    grid.innerHTML = '';
    var first = new Date(viewYear, viewMonth, 1);
    var startDow = (first.getDay() + 6) % 7; // mandag = 0
    var daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    var today = new Date();
    for (var i = 0; i < startDow; i++) { var bl = document.createElement('div'); bl.className = 'cal__cell cal__cell--muted'; grid.appendChild(bl); }
    for (var d = 1; d <= daysInMonth; d++) {
      var cell = document.createElement('div');
      cell.className = 'cal__cell';
      var has = eventsOnDay(viewYear, viewMonth, d);
      var num = document.createElement('span'); num.textContent = d; cell.appendChild(num);
      if (today.getFullYear() === viewYear && today.getMonth() === viewMonth && today.getDate() === d) cell.classList.add('cal__cell--today');
      if (has.length) {
        cell.classList.add('cal__cell--has');
        var dot = document.createElement('span'); dot.className = 'cal__dot'; cell.appendChild(dot);
        (function (key) {
          cell.addEventListener('click', function () {
            calRoot.querySelectorAll('.cal__cell--sel').forEach(function (c) { c.classList.remove('cal__cell--sel'); });
            cell.classList.add('cal__cell--sel');
            highlight(key);
          });
        })(viewYear + '-' + viewMonth + '-' + d);
      }
      grid.appendChild(cell);
    }
  }

  function highlight(key) {
    var cards = listRoot.querySelectorAll('[data-daykey]');
    var firstMatch = null;
    cards.forEach(function (card) {
      var on = card.getAttribute('data-daykey') === key;
      card.classList.toggle('is-hi', on);
      if (on && !firstMatch) firstMatch = card;
    });
    if (firstMatch) firstMatch.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function renderList() {
    if (!events.length) { listRoot.innerHTML = '<div class="card" style="padding:1.6rem"><p style="margin:0">Ingen kurs er lagt ut akkurat nå. Ta kontakt på <a href="tel:+4790508060">90 50 80 60</a>, så hjelper vi deg.</p></div>'; return; }
    var html = '';
    events.forEach(function (e) {
      var dt = new Date(e.start);
      var key = dt.getFullYear() + '-' + dt.getMonth() + '-' + dt.getDate();
      var ledig = e.max - e.paameldt;
      var time = ('0' + dt.getHours()).slice(-2) + ':' + ('0' + dt.getMinutes()).slice(-2);
      var act = ledig > 0
        ? '<span class="kurs-left">' + ledig + ' ledige</span><a class="btn btn--primary btn--sm" href="' + courseUrl(e) + '" target="_blank" rel="noopener">Påmelding<span class="btn__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg></span></a>'
        : '<span class="badge-full">Fullt</span>';
      html += '<article class="kurs-card' + (ledig > 0 ? '' : ' is-full') + '" data-daykey="' + key + '">' +
        '<div class="kurs-date"><b>' + dt.getDate() + '</b><span>' + MONTHS_SHORT[dt.getMonth()] + '</span></div>' +
        '<div class="kurs-main">' +
          '<div class="kurs-top"><h3>' + e.navn + '</h3><span class="kurs-tag">' + e.kort + '</span></div>' +
          '<p class="kurs-meta">' + time + ' · ' + e.klasse + '<br>' + e.sted + '</p>' +
          '<div class="kurs-foot"><span class="kurs-price">' + e.price.toLocaleString('nb-NO') + ' kr</span><span class="kurs-act">' + act + '</span></div>' +
        '</div>' +
      '</article>';
    });
    listRoot.innerHTML = html;
  }

  // start med fallback, forsøk live oppdatering
  events = FALLBACK.map(normalize);
  render();
  try {
    fetch(COURSES_URL, { headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && j.drivingClasses) { var live = fromTabs(j); if (live.length) { events = live; render(); } } })
      .catch(function () { /* beholder fallback */ });
  } catch (e) { /* beholder fallback */ }

  // kalender-navigasjon
  calRoot.querySelector('[data-cal-prev]').addEventListener('click', function () { viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; } renderCal(); });
  calRoot.querySelector('[data-cal-next]').addEventListener('click', function () { viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; } renderCal(); });
})();
