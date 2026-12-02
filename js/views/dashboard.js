/* Screen 1 — Student Dashboard */
(function (root) {
  'use strict';
  var YSR = root.YSR, UI = YSR.UI, L = YSR.L, D = YSR.DATA, R = D.rules;
  var esc = UI.esc, icon = UI.icon, badge = UI.badge;
  YSR.views = YSR.views || {};

  function nextSteps(st) {
    var pv = L.planValidation(st);
    var res = st.allocation ? st.allocation.results : {};
    var failed = Object.keys(res).filter(function (id) { return res[id].outcome === 'unsuccessful'; });
    var recovered = failed.every(function (id) {
      var w = st.waitlist[id];
      if (w && w.status !== 'left' && w.status !== 'declined') return true;
      return L.sec(id).reqs.every(function (r) {
        return L.reqStatus(st).some(function (x) { return x.req.id === r && x.status === 'confirmed'; });
      });
    });
    var steps = [
      { t: 'Find sections for your outstanding requirements', done: st.plan.preferred.length > 0, to: 'planner' },
      { t: 'Resolve conflicts and stay within ' + R.creditLimit + ' credits', done: st.plan.preferred.length > 0 && pv.ok, to: 'planner' },
      { t: 'Link a backup for a high-competition course', done: Object.keys(st.plan.backups).length > 0, to: 'planner' },
      { t: 'Allocate mileage and submit bids', done: st.phase === 'results', to: 'mileage' },
      { t: 'Review allocation results', done: st.phase === 'results' && !!st.flags.visited.results, to: 'results' },
      { t: 'Recover any unsuccessful course', done: st.phase === 'results' && recovered, to: failed.length ? 'waitlist' : 'results' },
      { t: 'Verify your final schedule', done: st.final.verified, to: 'final' }
    ];
    var cur = -1;
    steps.forEach(function (s, i) { if (cur < 0 && !s.done) cur = i; });
    return { steps: steps, cur: cur };
  }
  YSR.nextSteps = nextSteps;

  function stageIndex(st) {
    if (st.final.verified) return 5;
    if (st.phase === 'planning') return st.plan.preferred.length && L.planValidation(st).ok ? 1 : 0;
    var active = Object.keys(st.waitlist).some(function (k) { var w = st.waitlist[k]; return w.status === 'waiting' || w.status === 'offer'; });
    return active ? 3 : (st.flags.visited.results ? 4 : 2);
  }

  function creditBar(c, conf, plan) {
    var need = c.need;
    var pDone = Math.min(100, c.done / need * 100);
    var pConf = Math.min(100 - pDone, conf / need * 100);
    var pPlan = Math.min(100 - pDone - pConf, plan / need * 100);
    return '<div class="row between small"><span>' + esc(c.label) + '</span><span class="muted">' + c.done + (conf ? ' + ' + conf + ' confirmed' : '') + (plan ? ' + ' + plan + ' planned' : '') + ' / ' + need + '</span></div>' +
      '<div class="progress" role="img" aria-label="' + esc(c.label + ': ' + c.done + ' completed, ' + conf + ' confirmed, ' + plan + ' planned of ' + need) + '"><span class="p-done" style="width:' + pDone + '%"></span><span class="p-conf" style="width:' + pConf + '%"></span><span class="p-plan" style="width:' + pPlan + '%"></span></div>';
  }

  function reqList(st) {
    return '<ul class="req-list">' + L.reqStatus(st).map(function (r) {
      var ic = r.status === 'confirmed' ? 'check' : r.status === 'planned' ? 'planner' : 'alert';
      var tag = r.status === 'confirmed' ? badge('Confirmed', 'green') : r.status === 'planned' ? badge('Planned', 'blue') : badge('Outstanding', 'orange');
      var by = r.confirmedBy.length ? r.confirmedBy : r.plannedBy;
      return '<li class="req-' + r.status + '"><span class="req-ic">' + icon(ic, 13) + '</span><span style="flex:1"><span>' + esc(r.req.label) + '</span>' +
        (by.length && r.status !== 'outstanding' ? '<br><span class="req-by">' + esc(by.map(function (id) { return L.sec(id).title + ' (' + id + ')'; }).join(', ')) + '</span>' : '') + '</span>' + tag + '</li>';
    }).join('') + '</ul>';
  }
  YSR.reqListHtml = reqList;

  function notifList(st, n) {
    var list = st.notifications.slice(0, n || 5);
    if (!list.length) return '<div class="empty">No notifications yet.</div>';
    var ic = { info: 'info', success: 'check', warning: 'bell', error: 'alert' };
    return '<ul class="notif-list">' + list.map(function (x) {
      return '<li class="n-' + x.tone + '"><span class="n-ic">' + icon(ic[x.tone] || 'info', 14) + '</span><span><div class="n-title">' + esc(x.title) + '</div>' +
        (x.body ? '<div class="n-body">' + esc(x.body) + '</div>' : '') + '<div class="n-time">' + UI.fmtTime(x.at) + '</div></span></li>';
    }).join('') + '</ul>';
  }
  YSR.notifListHtml = notifList;

  YSR.views.dashboard = {
    title: 'Dashboard',
    render: function (st) {
      var s = D.student;
      var planned = L.credits(st.plan.preferred);
      var enr = L.enrolledIds(st);
      var conf = L.credits(enr);
      var bv = L.bidValidation(st);
      var wl = Object.keys(st.waitlist).map(function (k) { return st.waitlist[k]; }).filter(function (w) { return w.status === 'waiting' || w.status === 'offer'; });
      var ns = nextSteps(st);
      var si = stageIndex(st);
      var unread = st.notifications.filter(function (x) { return !x.read; }).length;

      // credits split for progress bars
      var confMajor = 0, confGen = 0, planMajor = 0, planGen = 0;
      enr.forEach(function (id) { if (L.sec(id).type === 'General Education') confGen += L.sec(id).credits; else confMajor += L.sec(id).credits; });
      if (st.phase === 'planning') st.plan.preferred.forEach(function (id) { if (L.sec(id).type === 'General Education') planGen += L.sec(id).credits; else planMajor += L.sec(id).credits; });

      var guideActive = YSR.Guide && YSR.Guide.active();
      var html = '';
      html += '<div class="page-head"><div><div class="eyebrow">' + esc(D.semester) + '</div><h1>Welcome back, ' + esc(s.name.split(' ')[0]) + '</h1>' +
        '<p>Your registration at a glance.</p></div>' +
        '<div class="row"><a class="btn" href="#/about">' + icon('book', 16) + 'About this prototype</a></div></div>';

      // V2 (F04/F05): one clear primary action — the next registration step
      var cur = ns.cur >= 0 ? ns.steps[ns.cur] : null;
      var ROUTE_LBL = { planner: 'Smart Planner', mileage: 'Mileage Intelligence', results: 'Registration Results', waitlist: 'Smart Waitlist', final: 'Final Schedule' };
      html += '<section class="card next-card" aria-labelledby="h-next"><div><div class="eyebrow">' + (cur ? 'Your next step' : 'Registration complete') + '</div>' +
        '<h2 id="h-next">' + esc(cur ? cur.t : 'Your final schedule is verified') + '</h2>' +
        '<p class="small muted" style="margin:2px 0 0">' + (cur ? 'Continue in ' + esc(ROUTE_LBL[cur.to] || cur.to) + '.' : 'You can still review or change your enrollment.') + '</p></div>' +
        '<a class="btn primary lg" href="#/' + (cur ? cur.to : 'final') + '">' + (cur ? 'Continue' : 'View final schedule') + ' ' + icon('arrow', 16) + '</a></section>';

      if (!guideActive && !(YSR.Study && YSR.Study.active())) {
        html += '<div class="guide-strip">' + icon('play', 16) + '<span><strong>Presenting?</strong> The guided demo walks through the whole journey in about two minutes (13 steps).</span>' +
          '<button type="button" class="btn sm" data-act="guide-start">Start guided demo</button></div>';
      }

      html += '<div class="grid g4" style="margin-top:14px">' +
        '<div class="card stat"><div class="label">Planned credits</div><div class="value">' + (st.phase === 'planning' ? planned : L.credits(st.plan.preferred)) + ' <small>/ ' + R.creditLimit + ' credits</small></div><div class="foot">' + st.plan.preferred.length + ' preferred section(s) · ' + Object.keys(st.plan.backups).length + ' backup(s)</div></div>' +
        '<div class="card stat"><div class="label">Confirmed credits</div><div class="value">' + conf + ' <small>/ ' + R.creditLimit + ' credits</small></div><div class="foot">' + (st.phase === 'planning' ? 'Available after allocation' : enr.length + ' confirmed course(s)') + '</div></div>' +
        '<div class="card stat"><div class="label">Remaining mileage</div><div class="value">' + (st.phase === 'planning' ? bv.remaining : R.budget - Object.keys(st.allocation.bids).reduce(function (t, k) { return t + st.allocation.bids[k]; }, 0)) + ' <small>/ ' + R.budget + ' pts</small></div><div class="foot">' + (st.phase === 'planning' ? 'Draft allocation · not yet submitted' : 'Bids submitted (simulated)') + '</div></div>' +
        '<div class="card stat"><div class="label">Smart Waitlist</div><div class="value">' + (wl.length === 1 && wl[0].status === 'waiting' ? '#' + L.myPosition(wl[0].sectionId, st) + ' <small>in line</small>' : wl.length + ' <small>active</small>') + '</div><div class="foot">' + (wl.length ? wl.map(function (w) { var p = L.myPosition(w.sectionId, st); return w.sectionId + (w.status === 'offer' ? ': seat held — action needed' : ': ' + (p - 1) + ' ahead of you'); }).join(' · ') : 'No active waitlist entries') + '</div></div>' +
        '</div>';

      html += '<div class="grid g3" style="margin-top:14px">';
      html += '<section class="card" aria-labelledby="h-prof"><div class="profile"><div class="avatar" aria-hidden="true">' + s.initials + '</div><div><h2 id="h-prof">' + esc(s.name) + '</h2><div class="muted small">' + esc(s.year) + ' · ' + esc(s.major) + '</div></div></div>' +
        '<dl class="kv"><dt>Age</dt><dd>' + s.age + '</dd><dt>Campus</dt><dd>' + esc(s.campus) + '</dd><dt>Pathway</dt><dd>' + esc(s.pathway) + '</dd><dt>Prototype ID</dt><dd class="mono">' + esc(s.studentId) + '</dd><dt>Credit limit</dt><dd>' + R.creditLimit + ' credits · ' + R.budget + ' mileage</dd></dl>' +
        '<p class="tiny muted" style="margin-top:10px">' + icon('info', 12) + ' Fictional persona. No real student record is used.</p></section>';

      html += '<section class="card" style="grid-column: span 2" aria-labelledby="h-tl"><div class="card-head"><h2 id="h-tl">Registration timeline</h2>' + UI.sim('Fictional dates') + '</div><ol class="timeline">' +
        D.timeline.map(function (t, i) {
          var cls = i < si ? 'done' : i === si ? 'current' : '';
          return '<li class="' + cls + '"' + (i === si ? ' aria-current="step"' : '') + '><span class="node"></span><div class="t-label">' + esc(t.label) + '</div><div class="t-date">' + esc(t.date) + '</div><div class="t-date">' + esc(t.module) + '</div></li>';
        }).join('') + '</ol>' +
        '</section>';
      html += '</div>';

      html += '<div class="grid g2" style="margin-top:14px">';
      html += '<section class="card" aria-labelledby="h-req"><div class="card-head"><h2 id="h-req">Academic requirement progress</h2>' + UI.sim('Modeled') + '</div>' +
        '<div class="stack">' + creditBar(s.credits.total, conf, st.phase === 'planning' ? planned : 0) + creditBar(s.credits.major, confMajor, planMajor) + creditBar(s.credits.general, confGen, planGen) + '</div>' +
        '<div class="legend"><span><i style="background:#13407f;border-color:#13407f"></i>Completed</span><span><i style="background:#1a7a4c;border-color:#1a7a4c"></i>Confirmed this term</span><span><i style="background:#b7cff3"></i>Planned</span></div>' +
        '<div class="divider"></div><h3 style="margin-bottom:4px">Outstanding requirements this term</h3>' + reqList(st) +
        '<p class="tiny muted">Modeled requirement coverage only — not an official degree audit or graduation check.</p></section>';

      html += '<div class="stack">';
      html += '<section class="card" aria-labelledby="h-todo"><div class="card-head"><h2 id="h-todo">Registration checklist</h2></div><ul class="todo">' +
        ns.steps.map(function (x, i) {
          var cls = x.done ? 'done' : i === ns.cur ? 'now' : '';
          return '<li class="' + cls + '"><span class="ck">' + (x.done ? icon('check', 12) : '') + '</span><span class="txt">' + esc(x.t) + '</span>' +
            (i === ns.cur ? '<a class="btn sm primary" href="#/' + x.to + '">Go ' + icon('arrow', 14) + '</a>' : '') + '</li>';
        }).join('') + '</ul></section>';
      html += '<section class="card" aria-labelledby="h-notif"><div class="card-head"><h2 id="h-notif">Notifications ' + (unread ? badge(unread + ' new', 'blue') : '') + '</h2>' +
        (unread ? '<button type="button" class="btn sm ghost" data-act="notif-read">Mark all read</button>' : '') + '</div>' + notifList(st, 5) + '</section>';
      html += '</div></div>';

      html += '<h2 style="margin:22px 0 10px">Core modules</h2><div class="grid g3">' +
        moduleCard('planner', 'planner', 'Module A', 'Smart Planner', 'Search the catalog, match requirements, detect conflicts and link backups.', st.plan.preferred.length + ' planned · ' + planned + ' credits') +
        moduleCard('mileage', 'coins', 'Module B', 'Mileage Intelligence', 'Simulated demand, past cutoffs and illustrative risk next to each bid.', st.phase === 'planning' ? bv.total + ' / ' + R.budget + ' points allocated' : 'Bids submitted') +
        moduleCard('waitlist', 'queue', 'Module C', 'Smart Waitlist', 'Persistent queue position, consent-based auto-enrollment and alternatives.', wl.length + ' active entr' + (wl.length === 1 ? 'y' : 'ies')) +
        '</div><div class="row" style="margin-top:12px"><a class="btn" href="#/results">' + icon('results', 16) + 'Registration results</a><a class="btn" href="#/final">' + icon('final', 16) + 'Final schedule</a><a class="btn" href="#/admin">' + icon('chart', 16) + 'Department demand view</a></div>';
      return html;
    }
  };

  function moduleCard(to, ic, tag, title, text, status) {
    return '<a class="card module-card" href="#/' + to + '"><div class="row between"><span class="icon-box">' + icon(ic, 18) + '</span><span class="tag">' + tag + '</span></div>' +
      '<h3>' + esc(title) + '</h3><p class="small muted" style="margin:0">' + esc(text) + '</p><div class="small" style="margin-top:auto;font-weight:600;color:var(--blue)">' + esc(status) + ' ' + icon('arrow', 14) + '</div></a>';
  }

  YSR.actions = YSR.actions || {};
  YSR.actions['notif-read'] = function () { YSR.A.markNotificationsRead(); };
})(window);
