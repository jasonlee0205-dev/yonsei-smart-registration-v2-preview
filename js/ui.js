/* Shared UI helpers: icons, badges, timetable, modal, toast. */
(function (root) {
  'use strict';
  var YSR = (root.YSR = root.YSR || {});
  var D = YSR.DATA, L = YSR.L;

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  var P = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-6h4v6"/>',
    planner: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M7 13h4M7 17h7"/>',
    coins: '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v4c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M9 14v3c0 1.7 2.7 3 6 3s6-1.3 6-3v-4c0-1.7-2.7-3-6-3"/>',
    results: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>',
    queue: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    final: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M9 15l2 2 4-4"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15v3M11 11v7M15 7v11M19 13v5"/>',
    study: '<path d="M9 3h6M10 3v6L5 18a2 2 0 0 0 1.7 3h10.6A2 2 0 0 0 19 18l-5-9V3"/><path d="M7.5 14h9"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
    bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    swap: '<path d="M7 7h13l-4-4M17 17H4l4 4"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5h4"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>',
    min: '<path d="M6 12h12"/>',
    max: '<path d="M6 9l6 6 6-6"/>'
  };
  function icon(name, size) {
    size = size || 18;
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (P[name] || '') + '</svg>';
  }

  function badge(text, tone) { return '<span class="badge b-' + (tone || 'gray') + '">' + esc(text) + '</span>'; }
  function sim(text) { return '<span class="sim">' + esc(text || 'Simulated') + '</span>'; }

  var PALETTE = [
    ['#e3edfc', '#2f6fd0'], ['#e5f4ec', '#2a8a5b'], ['#fdf0e1', '#c47414'], ['#f1e8fb', '#7c4bc4'],
    ['#e2f3f6', '#1f8597'], ['#fbe6ea', '#c2405b'], ['#eef0d9', '#7b8420'], ['#e8ecf6', '#4a5f93']
  ];
  var colorIndex = {};
  D.sections.forEach(function (s) {
    if (colorIndex[s.code] === undefined) colorIndex[s.code] = Object.keys(colorIndex).length % PALETTE.length;
  });
  function color(id) { return PALETTE[colorIndex[L.sec(id).code] || 0]; }

  function compBadge(id) {
    var c = L.competition(id);
    var tone = c.level === 'high' ? 'red' : c.level === 'moderate' ? 'orange' : 'green';
    return badge(c.label, tone);
  }
  function riskBadge(r) {
    var tone = r.level === 'higher' ? 'red' : r.level === 'uncertain' ? 'orange' : 'green';
    return badge(r.label, tone);
  }
  function typeBadge(id) {
    var t = L.sec(id).type;
    return badge(t, t === 'Major Required' ? 'navy' : t === 'General Education' ? 'gray' : 'blue');
  }

  /* Weekly timetable. items: [{id, kind: planned|confirmed|backup|waitlisted, conflict:bool}] */
  var START = 9 * 60, END = 18 * 60, PX = 44;
  function timetable(items, opts) {
    opts = opts || {};
    var h = (END - START) / 60 * PX;
    var html = '<div class="tt-wrap"><div class="tt" role="table" aria-label="' + esc(opts.label || 'Weekly timetable') + '">';
    html += '<div class="tt-head" role="columnheader"><span class="sr-only">Time</span></div>';
    D.days.forEach(function (d) { html += '<div class="tt-head" role="columnheader">' + d + '</div>'; });
    html += '<div class="tt-times" style="height:' + h + 'px" aria-hidden="true">';
    for (var t = START; t <= END; t += 60) {
      html += '<span style="top:' + ((t - START) / 60 * PX) + 'px">' + (t / 60) + ':00</span>';
    }
    html += '</div>';
    D.days.forEach(function (d) {
      // collect blocks for this day
      var blocks = [];
      items.forEach(function (it) {
        L.sec(it.id).meetings.forEach(function (m) {
          if (m.d === d) blocks.push({ it: it, s: L.toMin(m.s), e: L.toMin(m.e), m: m });
        });
      });
      blocks.sort(function (a, b) { return a.s - b.s || b.e - a.e; });
      // lane assignment for overlaps
      var lanesEnd = [];
      blocks.forEach(function (b) {
        var lane = 0;
        while (lane < lanesEnd.length && lanesEnd[lane] > b.s) lane++;
        lanesEnd[lane] = b.e; b.lane = lane;
      });
      blocks.forEach(function (b) {
        var n = 1;
        blocks.forEach(function (o) { if (o !== b && o.s < b.e && b.s < o.e) n = Math.max(n, Math.max(o.lane, b.lane) + 1); });
        b.n = n;
      });
      html += '<div class="tt-day" role="cell" aria-label="' + d + '" style="height:' + h + 'px">';
      blocks.forEach(function (b) {
        var s = L.sec(b.it.id), c = color(b.it.id);
        var top = (b.s - START) / 60 * PX, ht = (b.e - b.s) / 60 * PX - 2;
        var w = 100 / b.n;
        var cls = 'tt-block ' + (b.it.kind || '') + (b.it.conflict ? ' conflict' : '');
        var kindLbl = b.it.kind === 'backup' ? 'Backup' : b.it.kind === 'waitlisted' ? 'Waitlist' : (b.it.kind === 'confirmed' && opts.markConfirmed) ? 'Enrolled' : '';
        html += '<div class="' + cls + '" style="top:' + top + 'px;height:' + ht + 'px;left:calc(' + (b.lane * w) + '% + 2px);width:calc(' + w + '% - 4px);background:' + c[0] + ';border-color:' + c[1] + '" title="' + esc(s.title + ' (' + s.id + ') ' + b.m.s + '–' + b.m.e) + '">' +
          (b.it.conflict ? '<span class="tt-flag">Conflict</span>' : '') +
          '<b>' + esc(s.title) + '</b><span class="tt-sub">' + esc(s.id) + ' · ' + b.m.s + '–' + b.m.e + '</span>' +
          (kindLbl ? '<span class="tt-kind">' + kindLbl + '</span>' : '') + '</div>';
      });
      html += '</div>';
    });
    html += '</div></div>';
    if (opts.legend !== false) {
      // V2 (F01): explicit legend with a text label for every block style (never colour alone).
      var LG = { planned: 'Preferred (planned)', confirmed: 'Confirmed (enrolled)', backup: 'Backup', waitlisted: 'Waitlisted (not enrolled)' };
      var kinds = opts.legendKinds || L.uniq(items.map(function (it) { return it.kind || 'planned'; }));
      html += '<div class="legend" aria-label="Timetable legend">' + kinds.map(function (k) {
        return '<span><i class="lg-' + k + '"></i>' + esc((opts.labels && opts.labels[k]) || LG[k] || k) + '</span>';
      }).join('') + '<span><i class="lg-conflict"></i>Time conflict</span>' + (opts.legendNote ? '<span class="legend-note">' + opts.legendNote + '</span>' : '') + '</div>';
    }
    // accessible text alternative
    html += '<p class="sr-only">' + esc(items.map(function (it) { return L.sec(it.id).title + ' ' + L.scheduleText(it.id) + (it.kind ? ' (' + it.kind + ')' : ''); }).join('; ') || 'No courses') + '</p>';
    return html;
  }

  function fmtTime(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  /* ---------- toast ---------- */
  function toast(msg, tone) {
    var box = document.getElementById('toasts');
    if (!box) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (tone || 'info');
    el.setAttribute('role', tone === 'error' ? 'alert' : 'status');
    el.innerHTML = msg;
    box.appendChild(el);
    setTimeout(function () { el.remove(); }, tone === 'error' ? 6500 : 4200);
  }

  /* ---------- modal ---------- */
  var lastFocus = null;
  function modal(opts) {
    closeModal();
    lastFocus = document.activeElement;
    var back = document.createElement('div');
    back.className = 'modal-back';
    back.id = 'modal-back';
    var acts = (opts.actions || []).map(function (a, i) {
      return '<button type="button" class="btn ' + (a.tone || '') + '" data-mi="' + i + '">' + esc(a.label) + '</button>';
    }).join('');
    back.innerHTML = '<div class="modal' + (opts.wide ? ' wide' : '') + '" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<header><h2 id="modal-title">' + esc(opts.title) + (opts.titleTag || '') + '</h2><button type="button" class="btn ghost sm" data-mclose aria-label="Close dialog">' + icon('x', 16) + '</button></header>' +
      '<div class="m-body">' + (opts.body || '') + '</div>' +
      (acts ? '<footer>' + acts + '</footer>' : '') + '</div>';
    document.body.appendChild(back);
    function close() { closeModal(); }
    back.addEventListener('click', function (e) {
      if (e.target === back || e.target.closest('[data-mclose]')) { if (opts.onCancel) opts.onCancel(); close(); return; }
      var b = e.target.closest('[data-mi]');
      if (b) {
        var a = opts.actions[+b.getAttribute('data-mi')];
        var keep = a.onClick ? a.onClick(back) : undefined;
        if (keep !== false) close();
      }
    });
    back.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { if (opts.onCancel) opts.onCancel(); close(); }
      if (e.key === 'Tab') {
        var f = back.querySelectorAll('button, input, select, textarea, a[href]');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    var focusEl = back.querySelector('[data-autofocus]') || back.querySelector('footer .btn.primary, footer .btn.success') || back.querySelector('footer button') || back.querySelector('button');
    if (focusEl) focusEl.focus();
    if (opts.onOpen) opts.onOpen(back);
    return back;
  }
  function closeModal() {
    var m = document.getElementById('modal-back');
    if (m) {
      m.remove();
      if (lastFocus && document.body.contains(lastFocus)) { try { lastFocus.focus(); } catch (e) { /* ignore */ } }
    }
  }
  function confirmDialog(title, body, label, tone) {
    return new Promise(function (resolve) {
      modal({
        title: title, body: body,
        onCancel: function () { resolve(false); },
        actions: [
          { label: 'Cancel', onClick: function () { resolve(false); } },
          { label: label || 'Confirm', tone: tone || 'primary', onClick: function () { resolve(true); } }
        ]
      });
    });
  }

  function checklist(checks, extra) {
    var html = '<ul class="checklist">';
    (checks || []).concat(extra || []).forEach(function (c) {
      var cls = c.pending ? 'pend' : c.ok ? 'ok' : 'no';
      html += '<li class="' + cls + '"><span class="ci">' + icon(c.pending ? 'clock' : c.ok ? 'check' : 'x', 12) + '</span><span><span>' + esc(c.label) + '</span>' +
        (c.detail ? '<br><span class="det">' + esc(c.detail) + '</span>' : '') + '</span></li>';
    });
    return html + '</ul>';
  }

  /* V2 (F07): labelled decision metric. tone: '', 'good', 'warn', 'bad'; size: '', 'lg', 'xl'. */
  function metric(label, value, unit, opts) {
    opts = opts || {};
    return '<div class="metric' + (opts.tone ? ' m-' + opts.tone : '') + (opts.size ? ' m-' + opts.size : '') + '"' + (opts.id ? ' id="' + opts.id + '"' : '') + '>' +
      '<div class="m-label">' + esc(label) + (opts.sim ? ' ' + sim() : '') + '</div>' +
      '<div class="m-value"' + (opts.live ? ' aria-live="polite"' : '') + '>' + esc(value) + (unit ? ' <span class="m-unit">' + esc(unit) + '</span>' : '') + '</div>' +
      (opts.note ? '<div class="m-note">' + opts.note + '</div>' : '') + '</div>';
  }

  /* V2 (F03/F04): short expandable help. The id keeps it open across re-renders. */
  function help(id, summary, body, cls) {
    return '<details class="help' + (cls ? ' ' + cls : '') + '" id="help-' + id + '"><summary>' + icon('info', 14) + '<span>' + esc(summary) + '</span></summary><div class="help-body">' + body + '</div></details>';
  }

  function courseLine(id, extra) {
    var s = L.sec(id);
    return '<div class="course-title">' + esc(s.title) + '</div><div class="course-code">' + esc(s.code + '-' + s.sec) + ' · ' + esc(s.prof) + ' · ' + s.credits + ' cr · ' + esc(L.scheduleText(id)) + (extra ? ' · ' + extra : '') + '</div>';
  }

  YSR.UI = {
    esc: esc, icon: icon, badge: badge, sim: sim, color: color, compBadge: compBadge, riskBadge: riskBadge,
    typeBadge: typeBadge, timetable: timetable, fmtTime: fmtTime, toast: toast, modal: modal, closeModal: closeModal,
    confirm: confirmDialog, checklist: checklist, courseLine: courseLine, metric: metric, help: help
  };
})(typeof window !== 'undefined' ? window : globalThis);
