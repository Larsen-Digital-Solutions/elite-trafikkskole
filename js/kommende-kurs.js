/* Elite Trafikkskole — kommende kurs (forside-teaser).
   Kompakt oversikt over de neste kursene. Samme datakilde som booking-siden
   (TABS, officeId 1583): bakt i data/kurs.json, forsøker live-oppdatering.
   MC grunnkurs deles av klasse A og A1 → slås sammen til ett kort. */
(function () {
  'use strict';
  var root = document.querySelector('[data-kurs-teaser]');
  if (!root) return;

  var BOOK_URL = 'https://elitetrafikkskole.no/kalender';     // TABS-booking (samme domene som ny side)
  function courseUrl(e) {
    var d = (e.start || '').slice(0, 10);
    if (/mc\s*grunnkurs/i.test(e.navn || '') && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      return BOOK_URL + '?category=3&product=286&date=' + d;
    }
    return BOOK_URL;
  }
  var LOCAL = 'data/kurs.json';
  var LIVE = 'https://www.elitetrafikkskole.no/api/v2/courses?format=json&officeId=1583';
  var MAX = 3;
  var MONTHS_SHORT = ['jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'des'];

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

  function prepare(list) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    return dedupe(list)
      .filter(function (e) { return new Date(e.start) >= today; })
      .sort(function (a, b) { return new Date(a.start) - new Date(b.start); });
  }

  function render(list) {
    if (!list.length) {
      root.innerHTML = '<p class="muted center">Ingen kurs er lagt ut akkurat nå. Ta kontakt på <a href="tel:+4790508060">90 50 80 60</a>, så hjelper vi deg.</p>';
      return;
    }
    var html = '';
    list.slice(0, MAX).forEach(function (e) {
      var dt = new Date(e.start);
      var ledig = e.max - e.paameldt;
      var time = ('0' + dt.getHours()).slice(-2) + ':' + ('0' + dt.getMinutes()).slice(-2);
      var status = ledig > 0
        ? '<span class="kt-left">' + ledig + ' ledige plasser</span>'
        : '<span class="kt-full">Fullt</span>';
      var act = ledig > 0
        ? '<a class="btn btn--primary btn--sm" href="' + courseUrl(e) + '" target="_blank" rel="noopener">Påmelding<span class="btn__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg></span></a>'
        : '<a class="btn btn--ghost btn--sm" href="booking.html">Se kalender</a>';
      html += '<article class="kt-card' + (ledig > 0 ? '' : ' is-full') + '">' +
        '<div class="kt-date"><b>' + dt.getDate() + '</b><span>' + MONTHS_SHORT[dt.getMonth()] + '</span></div>' +
        '<div class="kt-body">' +
          '<div class="kt-top"><h3>' + e.navn + '</h3><span class="kt-tag">' + e.kort + '</span></div>' +
          '<p class="kt-meta">' + time + ' · ' + e.klasse + '<br>' + e.sted + '</p>' +
          '<div class="kt-foot"><span class="kt-price">' + e.price.toLocaleString('nb-NO') + ' kr</span>' + status + act + '</div>' +
        '</div>' +
      '</article>';
    });
    root.innerHTML = html;
  }

  fetch(LOCAL).then(function (r) { return r.json(); })
    .then(function (j) { render(prepare(fromTabs(j))); })
    .catch(function () { root.innerHTML = '<p class="muted center">Kunne ikke laste kommende kurs. Se <a href="booking.html">bookingkalenderen</a>.</p>'; });

  // forsøk live-oppdatering (virker når hostet på elitetrafikkskole.no)
  try {
    fetch(LIVE, { headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && j.drivingClasses) { var live = prepare(fromTabs(j)); if (live.length) render(live); } })
      .catch(function () {});
  } catch (e) {}
})();
