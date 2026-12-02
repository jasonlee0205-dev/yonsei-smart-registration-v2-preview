/* Secondary — Administrative Demand Dashboard */
(function (root) {
  'use strict';
  var YSR = root.YSR, UI = YSR.UI, L = YSR.L, A = YSR.A, D = YSR.DATA, Store = YSR.Store;
  var esc = UI.esc, icon = UI.icon, badge = UI.badge;

  function rows(st) {
    return D.sections.map(function (s) {
      var rt = st.sections[s.id];
      var post = st.phase === 'results';
      var queue = post ? rt.queue.length : 0;
      var enrolled = post ? L.enrolledCount(s.id, st) : 0;
      var unmet = post ? queue : Math.max(0, s.applicants - s.capacity);
      return { s: s, cap: rt.capacity, demand: s.applicants, enrolled: enrolled, queue: queue, unmet: unmet, ratio: s.applicants / rt.capacity, mine: post && L.myPosition(s.id, st) };
    }).sort(function (a, b) { return b.ratio - a.ratio; });
  }

  YSR.views.admin = {
    title: 'Department Demand',
    render: function (st) {
      var list = rows(st);
      var post = st.phase === 'results';
      var top = list.filter(function (r) { return r.ratio > 1; });
      var totalUnmet = list.reduce(function (t, r) { return t + r.unmet; }, 0);
      var totalQueue = list.reduce(function (t, r) { return t + r.queue; }, 0);
      var maxV = Math.max.apply(null, list.map(function (r) { return Math.max(r.cap, r.demand); }));

      var html = '<div class="page-head"><div><div class="eyebrow">Institution view · secondary capability</div><h1>Department Demand Dashboard</h1><p>Aggregated, anonymous registration data that could inform section and capacity planning. Individual bids and identities are never shown.</p></div></div>';
      html += '<div class="alert warning" style="margin-bottom:14px">' + icon('alert', 16) + '<div class="grow"><strong>Simulation only.</strong> In practice a capacity change requires departmental approval, an available instructor, a suitable classroom and other institutional resources. The control below models an already-approved decision; it does not represent the authority to change real enrollment.</div></div>';

      html += '<div class="grid g4">' +
        '<div class="card stat"><div class="label">Oversubscribed sections</div><div class="value">' + top.length + ' <small>/ ' + list.length + '</small></div><div class="foot">Applicants above capacity ' + UI.sim() + '</div></div>' +
        '<div class="card stat"><div class="label">' + (post ? 'Unmet demand (queued)' : 'Excess demand') + '</div><div class="value">' + totalUnmet + '</div><div class="foot">' + (post ? 'Students waiting across all sections' : 'Applicants minus capacity, before allocation') + '</div></div>' +
        '<div class="card stat"><div class="label">Waitlist entries</div><div class="value">' + totalQueue + '</div><div class="foot">' + (post ? 'Live from the Smart Waitlist state' : 'Available after allocation') + '</div></div>' +
        '<div class="card stat"><div class="label">Data stage</div><div class="value" style="font-size:1.05rem">' + (post ? 'After allocation' : 'Bidding (pre-allocation)') + '</div><div class="foot">Aggregates only · small counts would be suppressed in production</div></div></div>';

      html += '<section class="card" style="margin-top:14px" aria-labelledby="h-dem"><div class="card-head"><h2 id="h-dem">Capacity versus demand</h2><span class="sub">Sorted by applicants ÷ capacity</span></div><div class="table-wrap"><table class="t"><thead><tr><th>Section</th><th>Capacity vs demand</th><th>Ratio</th><th>Enrolled</th><th>Waitlist</th><th>Unmet</th><th>Opportunity</th></tr></thead><tbody>' +
        list.map(function (r) {
          var opp = r.queue >= 3 ? badge('Consider +seats / section', 'orange') : r.ratio > 1.5 && !post ? badge('Watch after allocation', 'blue') : r.ratio < 0.9 ? badge('Spare capacity', 'green') : '';
          return '<tr><td><div class="course-title small">' + esc(r.s.title) + '</div><div class="course-code">' + r.s.id + ' · ' + esc(r.s.type) + '</div></td>' +
            '<td><div class="dbar" aria-label="Capacity ' + r.cap + ', demand ' + r.demand + '"><div class="b cap" style="width:' + (r.cap / maxV * 100) + '%"></div><div class="b dem' + (r.demand <= r.cap ? ' ok' : '') + '" style="width:' + (r.demand / maxV * 100) + '%"></div><div class="tiny muted">' + r.cap + ' seats · ' + r.demand + ' applicants</div></div></td>' +
            '<td>' + (r.ratio >= 1.8 ? badge(r.ratio.toFixed(2), 'red') : r.ratio >= 1 ? badge(r.ratio.toFixed(2), 'orange') : badge(r.ratio.toFixed(2), 'green')) + '</td>' +
            '<td>' + (post ? r.enrolled + ' / ' + r.cap : '—') + '</td><td>' + (post ? r.queue + (r.mine ? ' <span class="tiny muted">(incl. demo student #' + r.mine + ')</span>' : '') : '—') + '</td><td>' + r.unmet + '</td><td>' + opp + '</td></tr>';
        }).join('') + '</tbody></table></div><div class="legend"><span><i style="background:#9fb4d6;border-color:#9fb4d6"></i>Capacity</span><span><i style="background:#e08a1e;border-color:#e08a1e"></i>Applicants above capacity</span><span><i style="background:#6fb08e;border-color:#6fb08e"></i>Applicants within capacity</span></div></section>';

      var cands = list.filter(function (r) { return r.queue > 0; });
      html += '<section class="card" style="margin-top:14px" aria-labelledby="h-cap"><div class="card-head"><h2 id="h-cap">Simulate an approved capacity increase</h2>' + UI.sim() + '</div>';
      if (!post) {
        html += '<p class="small muted">Available after allocation, when unmet demand and waitlists are known. In the proposed process, departments receive an unmet-demand report on allocation day and may open seats before the waitlist stage.</p>';
      } else if (!cands.length) {
        html += '<p class="small muted">No section has a waitlist right now.</p>';
      } else {
        html += '<div class="grid g3" style="align-items:end"><div class="field"><label for="cap-sec">Section</label><select id="cap-sec">' + cands.map(function (r) { return '<option value="' + r.s.id + '">' + esc(r.s.title + ' (' + r.s.id + ') · ' + r.queue + ' waiting') + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label for="cap-n">Additional seats (1–20)</label><input id="cap-n" type="number" min="1" max="20" step="1" value="3"></div>' +
          '<div><label class="check small"><input type="checkbox" id="cap-ok"> <span>Department approval, instructor and classroom confirmed (simulated)</span></label></div></div>' +
          '<div class="row" style="margin-top:10px"><button type="button" class="btn primary" data-act="cap-apply">Apply simulated increase</button><span class="tiny muted">New seats go through the same vacancy event and eligibility checks as the student waitlist.</span></div>';
      }
      if (st.adminLog.length) html += '<h3 style="margin:14px 0 6px">Decision log</h3><ul class="history">' + st.adminLog.map(function (x) { return '<li><div>' + esc(x.text) + '</div><div class="h-time">' + UI.fmtTime(x.at) + '</div></li>'; }).join('') + '</ul>';
      html += '</section>';
      return html;
    }
  };

  var acts = YSR.actions = YSR.actions || {};
  acts['cap-apply'] = function () {
    var id = document.getElementById('cap-sec').value;
    var n = document.getElementById('cap-n').value;
    if (!document.getElementById('cap-ok').checked) {
      UI.toast('Confirm the (simulated) approval, instructor and classroom first.', 'error');
      return;
    }
    var r = A.increaseCapacity(id, n);
    if (!r.ok) { UI.toast(esc(r.msg), 'error'); return; }
    var me = r.me === 'enrolled' ? ' The demo student was enrolled automatically.' : r.me === 'offer' ? ' A seat is held for the demo student\'s decision.' : r.me === 'blocked' ? ' The demo student\'s enrollment is blocked — see Smart Waitlist.' : '';
    UI.toast('Capacity for ' + id + ' increased by ' + n + '. ' + r.processed + ' queued student(s) processed.' + me, 'success');
  };
})(window);
