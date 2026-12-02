/* Screen 6 — Final Schedule */
(function (root) {
  'use strict';
  var YSR = root.YSR, UI = YSR.UI, L = YSR.L, A = YSR.A, D = YSR.DATA, R = D.rules, Store = YSR.Store;
  var esc = UI.esc, icon = UI.icon, badge = UI.badge;

  var VIA = { mileage: 'Mileage allocation', waitlist: 'Smart Waitlist (auto/accepted)', backup: 'Prepared backup', alternative: 'Open-seat alternative', swap: 'Confirmed swap' };

  YSR.views.final = {
    title: 'Final Schedule',
    render: function (st) {
      var html = '<div class="page-head"><div><div class="eyebrow">Step 5 of 5 · Verification</div><h1>Final Schedule</h1><p>Check your confirmed courses, then verify your schedule.</p></div>' +
        '<div class="row no-print"><button type="button" class="btn" data-act="print">' + icon('download', 16) + 'Print / save PDF</button></div></div>';
      if (st.phase !== 'results') {
        return html + '<div class="card empty">' + icon('final', 24) + '<p><strong>No confirmed courses yet.</strong><br>Plan your courses and submit bids first.</p><a class="btn primary" href="#/planner">Go to step 1: Smart Planner</a></div>';
      }
      var enr = L.enrolledIds(st);
      var cr = L.credits(enr);
      var pairs = L.conflictPairs(enr);
      var reqs = L.reqStatus(st);
      var covered = reqs.filter(function (r) { return r.status === 'confirmed'; });
      var unresolved = reqs.filter(function (r) { return r.status !== 'confirmed'; });
      var waiting = Object.keys(st.waitlist).filter(function (k) { var w = st.waitlist[k]; return w.status === 'waiting' || w.status === 'offer'; });

      if (st.final.verified) {
        html += '<div class="status-banner ok" role="status"><span class="big-ic">' + icon('check', 22) + '</span><div><h2>Registration complete — schedule verified</h2><div class="small">Verified ' + UI.fmtTime(st.final.at) + ' · ' + cr + ' confirmed credits · ' + (pairs.length ? 'conflicts present' : 'no conflicts') + (unresolved.length ? ' · ' + unresolved.length + ' modeled requirement(s) acknowledged as unresolved' : '') + '. Prototype confirmation only — not an official record or degree audit.</div></div></div>';
      } else {
        html += '<div class="status-banner pending" role="status"><span class="big-ic">' + icon('final', 20) + '</span><div><h2>Not yet verified</h2><div class="small">Review the checks below, then press <strong>Verify final schedule</strong>.</div></div>' + (st.phase === 'results' ? '<a class="btn primary" href="#h-ver" data-act="jump-verify" style="margin-left:auto">Go to verification</a>' : '') + '</div>';
      }

      html += '<div class="grid g4" style="margin-top:14px">' +
        '<div class="card stat"><div class="label">Confirmed credits</div><div class="value">' + cr + ' <small>/ ' + R.creditLimit + '</small></div><div class="foot">' + enr.length + ' course(s)</div></div>' +
        '<div class="card stat"><div class="label">Timetable conflicts</div><div class="value" style="color:' + (pairs.length ? 'var(--red)' : 'var(--green)') + '">' + (pairs.length ? pairs.length : 'None') + '</div><div class="foot">' + (pairs.length ? 'Must be resolved' : 'Conflict-free') + '</div></div>' +
        '<div class="card stat"><div class="label">Requirement coverage</div><div class="value">' + covered.length + ' <small>/ ' + reqs.length + '</small></div><div class="foot">Modeled requirements</div></div>' +
        '<div class="card stat"><div class="label">Unresolved issues</div><div class="value" style="color:' + (unresolved.length || waiting.length ? 'var(--orange)' : 'var(--green)') + '">' + (unresolved.length + waiting.length) + '</div><div class="foot">' + [unresolved.length ? unresolved.length + ' requirement' + (unresolved.length > 1 ? 's' : '') + ' uncovered' : '', waiting.length ? waiting.length + ' waitlist' + (waiting.length > 1 ? 's' : '') + ' pending (' + waiting.join(', ') + ')' : ''].filter(Boolean).join(' · ') + (unresolved.length || waiting.length ? '' : 'None') + '</div></div></div>';

      html += '<section class="card" style="margin-top:14px" aria-labelledby="h-ftt"><div class="card-head"><h2 id="h-ftt">Confirmed weekly timetable</h2>' + (pairs.length ? badge('Conflict', 'red') : badge('No conflicts', 'green')) + '</div>' + YSR.confirmedTimetable(st) + '</section>';

      html += '<div class="grid g2" style="margin-top:14px">';
      html += '<section class="card" aria-labelledby="h-es"><h2 id="h-es" style="margin-bottom:8px">Course enrollment summary</h2>' +
        (enr.length ? '<div class="table-wrap"><table class="t"><thead><tr><th>Course</th><th>Credits</th><th>Enrolled via</th><th></th></tr></thead><tbody>' +
          st.enrolled.map(function (e) {
            return '<tr><td>' + UI.courseLine(e.id) + (e.replaced ? '<div class="tiny muted">Replaced ' + esc(e.replaced) + '</div>' : '') + '</td><td>' + L.sec(e.id).credits + '</td><td>' + badge(VIA[e.via] || e.via, e.via === 'mileage' ? 'blue' : 'green') + '</td>' +
              '<td><button type="button" class="btn sm danger" data-act="final-drop" data-id="' + e.id + '" aria-label="Drop ' + esc(L.sec(e.id).title) + '">Drop</button></td></tr>';
          }).join('') + '</tbody></table></div>' : '<div class="empty">No confirmed courses.</div>') + '</section>';

      html += '<section class="card" aria-labelledby="h-rc"><div class="card-head"><h2 id="h-rc">Modeled requirement coverage</h2>' + UI.sim('Modeled') + '</div>' + YSR.reqListHtml(st) +
        (unresolved.length ? '<div class="alert warning" style="margin-top:10px">' + icon('alert', 16) + '<div class="grow"><strong>Unresolved:</strong> ' + esc(unresolved.map(function (r) { return r.req.short; }).join('; ')) + '. You can still verify a valid schedule and plan this requirement for a later term' + (L.openAlternatives(st).some(function (a) { return a.outstanding; }) ? ', or <a href="#/waitlist">enroll in an open section that covers it</a>' : '') + '.</div></div>' : '') +
        '<p class="tiny muted" style="margin-top:8px">This is a simplified, fictional requirement model. It does not imply that graduation eligibility has been officially verified.</p></section>';
      html += '</div>';

      // verification
      var errs = [];
      if (!enr.length) errs.push('You have no confirmed courses.');
      if (pairs.length) errs.push('Resolve the timetable conflict.');
      if (cr > R.creditLimit) errs.push('Reduce confirmed credits to ' + R.creditLimit + ' or fewer.');
      html += '<section class="card" style="margin-top:14px" aria-labelledby="h-ver" data-guide="final-verify"><h2 id="h-ver" style="margin-bottom:8px">Final verification</h2>' +
        UI.checklist([
          { label: 'At least one confirmed course', ok: enr.length > 0 },
          { label: 'No timetable conflicts', ok: !pairs.length },
          { label: 'Within the ' + R.creditLimit + '-credit limit', ok: cr <= R.creditLimit, detail: cr + ' / ' + R.creditLimit + ' credits' },
          { label: 'Modeled requirements covered', ok: !unresolved.length, pending: !!unresolved.length, detail: unresolved.length ? unresolved.length + ' unresolved — acknowledgement needed' : 'All covered' },
          { label: 'Pending waitlists', ok: !waiting.length, pending: !!waiting.length, detail: waiting.length ? 'Still waiting for ' + waiting.join(', ') + '. Verifying does not cancel them; a later enrollment clears verification.' : 'None' }
        ]) +
        (unresolved.length && !st.final.verified ? '<label class="check" style="margin-top:10px"><input type="checkbox" id="ack-unresolved"> <span>I understand that ' + esc(unresolved.map(function (r) { return r.req.short; }).join('; ')) + ' remains unresolved in this modeled plan.</span></label>' : '') +
        '<div id="verify-errors"></div>' +
        '<div class="row" style="margin-top:12px">' + (st.final.verified ? '<span class="badge b-green">' + icon('check', 12) + ' Verified ' + UI.fmtTime(st.final.at) + '</span>' : '<button type="button" class="btn success lg" data-act="final-verify"' + (errs.length ? ' aria-describedby="verify-errors"' : '') + '>' + icon('check', 16) + 'Verify final schedule</button>') + '</div></section>';
      return html;
    }
  };

  var acts = YSR.actions = YSR.actions || {};
  acts['print'] = function () { root.print(); };
  acts['jump-verify'] = function () { var s = document.getElementById('h-ver'); if (s) { s.scrollIntoView({ block: 'start', behavior: 'smooth' }); var b = document.querySelector('[data-act="final-verify"]') || document.getElementById('ack-unresolved'); if (b) b.focus({ preventScroll: true }); } };
  acts['final-verify'] = function () {
    var ack = document.getElementById('ack-unresolved');
    var r = A.verifyFinal(ack ? ack.checked : true);
    if (r.ok) UI.toast('<strong>Schedule verified.</strong> Registration journey complete (simulated).', 'success');
    else {
      var box = document.getElementById('verify-errors');
      if (box) box.innerHTML = '<div class="alert error" role="alert" style="margin-top:10px">' + icon('alert', 16) + '<div class="grow"><ul style="margin:0">' + r.errors.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul></div></div>';
      UI.toast(esc(r.errors[0]), 'error');
    }
  };
  acts['final-drop'] = function (el) {
    var id = el.getAttribute('data-id');
    UI.confirm('Drop this course?', '<p>Drop <strong>' + esc(L.sec(id).title) + ' (' + id + ')</strong>? Your seat is released to the next student in its queue, and your credits and requirement coverage update immediately. This cannot be undone in the prototype except by rejoining (if seats allow).</p>', 'Drop course', 'danger-solid')
      .then(function (ok) { if (ok) { A.dropCourse(id); UI.toast('Dropped ' + esc(L.sec(id).title) + '.', 'warning'); } });
  };
})(window);
