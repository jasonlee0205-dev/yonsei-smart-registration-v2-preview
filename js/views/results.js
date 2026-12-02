/* Screen 4 — Registration Results */
(function (root) {
  'use strict';
  var YSR = root.YSR, UI = YSR.UI, L = YSR.L, A = YSR.A, D = YSR.DATA, R = D.rules, Store = YSR.Store;
  var esc = UI.esc, icon = UI.icon, badge = UI.badge;

  function confirmedTimetable(st, extra) {
    var enr = L.enrolledIds(st);
    var items = enr.map(function (id) { return { id: id, kind: 'confirmed' }; });
    (extra || []).forEach(function (x) { items.push(x); });
    return UI.timetable(items, { label: 'Confirmed weekly timetable', legendKinds: ['confirmed'].concat(extra && extra.length ? ['waitlisted'] : []) });
  }
  YSR.confirmedTimetable = confirmedTimetable;

  function recoveryStatus(st, id) {
    if (L.isEnrolled(id, st)) return '<div class="alert success">' + icon('check', 16) + '<div class="grow"><strong>Recovered.</strong> You are now enrolled in this section through the Smart Waitlist.</div></div>';
    var w = st.waitlist[id];
    if (w && w.status === 'waiting') { var ps = L.myPosition(id, st); return '<div class="alert info">' + icon('queue', 16) + '<div class="grow"><strong>On the Smart Waitlist: #' + ps + ' in line</strong> (' + (ps - 1) + ' ahead of you). Automatic enrollment: <strong>' + (w.consent ? 'on' : 'off — you will be asked first') + '</strong>. <a href="#/waitlist">Open Smart Waitlist</a></div></div>'; }
    if (w && w.status === 'offer') return '<div class="alert warning">' + icon('bell', 16) + '<div class="grow"><strong>A seat is being held for your decision.</strong> <a href="#/waitlist">Open Smart Waitlist</a></div></div>';
    var s = L.sec(id);
    var covered = L.reqStatus(st).filter(function (r) { return s.reqs.indexOf(r.req.id) >= 0 && r.status === 'confirmed'; });
    if (covered.length) return '<div class="alert success">' + icon('check', 16) + '<div class="grow"><strong>Requirement covered.</strong> ' + esc(covered[0].req.short) + ' is now satisfied by ' + esc(covered[0].confirmedBy.map(function (c) { return L.sec(c).title + ' (' + c + ')'; }).join(', ')) + '.</div></div>';
    return '';
  }

  function optionRow(id, label, st, via) {
    var seats = L.seatsAvailable(id, st);
    var el = L.eligibility(id, {}, st);
    var enrolled = L.isEnrolled(id, st);
    var status = enrolled ? badge('Enrolled', 'green') : seats > 0 ? (el.ok ? badge(seats + ' open seat' + (seats > 1 ? 's' : '') + ' · eligible', 'green') : badge('Not eligible', 'red')) : badge('Full', 'red');
    return '<div class="opt"><div><div class="tiny muted" style="font-weight:650;text-transform:uppercase;letter-spacing:.04em">' + esc(label) + '</div><div class="course-title small">' + esc(L.sec(id).title) + ' (' + id + ')</div><div class="tiny muted">' + esc(L.scheduleText(id)) + ' · ' + L.sec(id).credits + ' cr · ' + esc(L.reqLabels(id).join(', ') || 'Elective') + '</div><div style="margin-top:4px">' + status + '</div></div>' +
      (enrolled ? '' : seats > 0 ? '<button type="button" class="btn sm primary" data-act="enroll-open" data-id="' + id + '" data-via="' + via + '"' + (via === 'backup' ? ' data-guide="enroll-backup"' : '') + '>Enroll' + (via === 'backup' ? ' backup' : '') + '</button>' : '<button type="button" class="btn sm" data-act="wl-join-open" data-id="' + id + '">Join waitlist</button>') + '</div>';
  }

  YSR.views.results = {
    title: 'Registration Results',
    render: function (st) {
      var html = '<div class="page-head"><div><div class="eyebrow">Step 3 of 5 · Allocation results</div><h1>Registration Results</h1><p>See what you got, and recover any unsuccessful course in one click.</p></div></div>';
      if (st.phase !== 'results') {
        return html + '<div class="card empty">' + icon('results', 24) + '<p><strong>No results yet.</strong><br>Results appear after you submit a valid bid sheet.</p><a class="btn primary" href="#/mileage">Go to step 2: Mileage Intelligence</a></div>';
      }
      var res = st.allocation.results;
      var ids = Object.keys(res);
      var ok = ids.filter(function (id) { return res[id].outcome === 'confirmed'; });
      var bad = ids.filter(function (id) { return res[id].outcome === 'unsuccessful'; });
      var enr = L.enrolledIds(st);
      var used = ids.reduce(function (t, id) { return t + res[id].bid; }, 0);

      html += '<div class="grid g4">' +
        '<div class="card stat"><div class="label">Allocated by mileage</div><div class="value">' + L.credits(ok) + ' <small>credits</small></div><div class="foot">' + ok.length + ' of ' + ids.length + ' preferred sections</div></div>' +
        '<div class="card stat"><div class="label">Confirmed now</div><div class="value" style="color:var(--green)">' + L.credits(enr) + ' <small>/ ' + R.creditLimit + '</small></div><div class="foot">Includes waitlist and backup enrollments</div></div>' +
        '<div class="card stat"><div class="label">Unsuccessful</div><div class="value" style="color:' + (bad.length ? 'var(--red)' : 'var(--navy)') + '">' + bad.length + '</div><div class="foot">' + (bad.length ? 'Recovery options below' : 'All preferences allocated') + '</div></div>' +
        '<div class="card stat"><div class="label">Mileage used</div><div class="value">' + used + ' <small>/ ' + R.budget + '</small></div><div class="foot">Submitted ' + UI.fmtTime(st.allocation.submittedAt) + '</div></div></div>';

      html += '<p class="tiny muted sim-line">' + UI.sim() + ' Outcomes come from a fixed demonstration fixture, not Yonsei\'s allocation algorithm. ' + UI.help('alloc-how', 'More', '<p class="small" style="margin:0">Results use simulated clearing levels. In production, the approved allocation engine would supply results; this prototype does not reproduce Yonsei\'s full algorithm or priority criteria.</p>', 'inline') + '</p>';

      if (bad.length) {
        html += '<h2 style="margin:6px 0 10px">Unsuccessful allocation' + (bad.length > 1 ? 's' : '') + '</h2>';
        bad.forEach(function (id) {
          var s = L.sec(id);
          var backup = st.plan.backups[id];
          var alts = L.openAlternatives(st, id).filter(function (a) { return a.sameReq && a.id !== backup; }).slice(0, 3);
          var w = st.waitlist[id];
          var onList = w && (w.status === 'waiting' || w.status === 'offer');
          html += '<section class="card result-card bad" aria-label="' + esc(s.title) + ' unsuccessful" data-guide="result-bad">' +
            '<div class="card-head"><div>' + UI.courseLine(id) + '</div>' + badge('Unsuccessful', 'red') + '</div>' +
            '<p class="small"><strong>Modeled reason:</strong> ' + esc(res[id].reason) + '</p>' +
            '<div class="metric-row">' + UI.metric('Your bid', String(res[id].bid), 'points') + UI.metric('Clearing level (fixture)', String(res[id].clearing), 'points', { tone: 'bad' }) + UI.metric('Past cutoffs', s.hist[0] + ' → ' + s.hist[1], 'points', { sim: true }) + '</div>' +
            recoveryStatus(st, id) +
            (L.isEnrolled(id, st) ? '' : '<div class="recovery"><h4>Recovery options</h4>' +
              (backup ? optionRow(backup, 'Take a different course now · your backup', st, 'backup') : '<div class="opt"><div class="small muted">No backup was linked in the planner for this course.</div></div>') +
              '<div class="opt"><div><div class="tiny muted" style="font-weight:650;text-transform:uppercase;letter-spacing:.04em">Wait for this course · Smart Waitlist</div><div class="small">' + (onList ? 'You are in line for this course.' : 'Keep a place in line. Your ' + res[id].bid + '-point bid sets your place.') + '</div></div>' +
              (onList ? '<a class="btn sm" href="#/waitlist">Open waitlist</a>' : '<button type="button" class="btn sm primary" data-act="wl-join-open" data-id="' + id + '" data-guide="join-waitlist">' + icon('queue', 14) + 'Join Smart Waitlist</button>') + '</div>' +
              alts.map(function (a) { return optionRow(a.id, 'Compatible alternative', st, 'alternative'); }).join('') +
              '</div>') +
            '</section>';
        });
      }

      html += '<h2 style="margin:18px 0 10px">Successfully allocated</h2>';
      if (!ok.length) html += '<div class="card empty">No course was allocated by mileage.</div>';
      ok.forEach(function (id) {
        html += '<section class="card result-card ok" aria-label="' + esc(L.sec(id).title) + ' confirmed"><div class="card-head"><div>' + UI.courseLine(id) + '</div>' + badge('Confirmed', 'green') + '</div>' +
          '<p class="small" style="margin:0"><strong>Modeled reason:</strong> ' + esc(res[id].reason) + '</p>' +
          (L.isEnrolled(id, st) ? '' : '<p class="small" style="color:var(--orange);margin:4px 0 0">You later dropped or replaced this section.</p>') + '</section>';
      });

      var extra = Object.keys(st.waitlist).filter(function (k) { var w = st.waitlist[k]; return w.status === 'waiting' || w.status === 'offer'; }).map(function (k) { return { id: k, kind: 'waitlisted' }; });
      html += '<section class="card" style="margin-top:14px" aria-labelledby="h-ctt"><div class="card-head"><h2 id="h-ctt">Confirmed timetable</h2><span class="sub">' + L.credits(enr) + ' confirmed credits</span></div>' + confirmedTimetable(st, extra) + '</section>';
      html += '<div class="row" style="margin-top:14px"><a class="btn primary" href="#/waitlist">' + icon('queue', 16) + 'Smart Waitlist</a><a class="btn" href="#/final">' + icon('final', 16) + 'Final schedule</a></div>';
      return html;
    }
  };

  /* Shared: enroll in an open seat with an eligibility preview. */
  var acts = YSR.actions = YSR.actions || {};
  acts['enroll-open'] = function (el) {
    var id = el.getAttribute('data-id'), via = el.getAttribute('data-via') || 'alternative';
    var st = Store.state;
    var e = L.eligibility(id, {}, st);
    var seats = L.seatsAvailable(id, st);
    var body = '<p><strong>' + esc(L.sec(id).title) + ' (' + id + ')</strong><br><span class="small muted">' + esc(L.scheduleText(id)) + ' · ' + L.sec(id).credits + ' credits · ' + seats + ' open seat(s) (simulated)</span></p>' +
      '<h3 style="margin:8px 0 4px">Eligibility checks</h3>' + UI.checklist(e.checks);
    var failed = st.allocation ? Object.keys(st.allocation.results).filter(function (k) {
      var w = st.waitlist[k];
      return st.allocation.results[k].outcome === 'unsuccessful' && !L.isEnrolled(k, st) && L.sec(k).reqs.some(function (r) { return L.sec(id).reqs.indexOf(r) >= 0; }) && (!w || w.status === 'waiting');
    }) : [];
    if (e.ok && failed.length && via === 'backup') {
      var f = failed[0];
      var onList = st.waitlist[f] && st.waitlist[f].status === 'waiting';
      body += '<div class="divider"></div><label class="check"><input type="checkbox" id="keep-wait"' + (onList ? ' checked' : '') + '> <span>Also keep my place in line for <strong>' + esc(L.sec(f).title) + '</strong>. If a seat opens later, I will be asked to confirm replacing this backup. Nothing changes without my confirmation.</span></label>';
    }
    if (!e.ok) {
      body += '<div class="alert error" style="margin-top:10px">' + icon('alert', 16) + '<div class="grow">Enrollment is blocked for the reason(s) above. Your current schedule stays unchanged.</div></div>';
      YSR.bus.emit('validation', { kind: 'enroll-preview-blocked' });
    }
    UI.modal({
      title: via === 'backup' ? 'Enroll in your backup course' : 'Enroll in this section',
      body: body,
      actions: e.ok ? [{ label: 'Cancel' }, {
        label: 'Confirm enrollment', tone: 'primary', onClick: function (m) {
          var keep = m.querySelector('#keep-wait');
          var keepWaiting = keep && keep.checked;
          var r = A.enrollOpenSeat(id, via);
          if (!r.ok) { UI.toast(esc(r.msg), 'error'); return; }
          UI.toast('Enrolled in ' + esc(L.sec(id).title) + '. Timetable and credits updated.', 'success');
          if (failed.length && via === 'backup') {
            var f2 = failed[0], w2 = Store.state.waitlist[f2];
            if (keepWaiting && w2 && w2.status === 'waiting') A.setReplace(f2, id);
            else if (keepWaiting && (!w2 || w2.status !== 'waiting')) A.joinWaitlist(f2, { consent: false, replaceId: id });
            else if (!keepWaiting && w2 && w2.status === 'waiting') A.leaveWaitlist(f2);
          }
        }
      }] : [{ label: 'Close', tone: 'primary' }]
    });
  };
})(window);
