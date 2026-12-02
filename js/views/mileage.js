/* Screen 3 — Mileage Intelligence (Module B) */
(function (root) {
  'use strict';
  var YSR = root.YSR, UI = YSR.UI, L = YSR.L, A = YSR.A, D = YSR.DATA, R = D.rules, Store = YSR.Store;
  var esc = UI.esc, icon = UI.icon, badge = UI.badge;

  function bidNum(st, id) { var p = L.parseBid(st.bids[id]); return p.ok ? p.n : 0; }

  function rulesCard() {
    return '<section class="card" aria-labelledby="h-rules"><div class="card-head"><h2 id="h-rules">Bidding rules</h2>' + badge('Modeled rules', 'blue') + '</div>' +
      '<ul class="rules"><li><strong>Budget:</strong> ' + R.budget + ' points for an illustrative ' + R.creditLimit + '-credit limit (4 × credit limit).</li>' +
      '<li><strong>Per course:</strong> whole numbers from 0 to ' + R.maxPerCourse + '.</li>' +
      '<li><strong>Maximum bid:</strong> only one course may receive the full ' + R.maxPerCourse + ' points.</li>' +
      '<li><strong>Total:</strong> allocated points cannot exceed your budget. Unused points are not carried over.</li>' +
      '<li><strong>Plan:</strong> the bid sheet comes from your Smart Planner plan and must have no conflicts and stay within ' + R.creditLimit + ' credits.</li></ul>' +
      UI.help('rules-src', 'Where these rules come from', '<p class="small" style="margin:0">Selected rules from the team\'s pre-analysis. They are not a complete reproduction of Yonsei\'s official allocation algorithm, which also applies published priority criteria and tie-breaks.</p>') + '</section>';
  }

  function summaryHtml(st) {
    var v = L.bidValidation(st);
    var pct = Math.min(100, v.total / R.budget * 100);
    // V2 (F07): remaining mileage is the hero number; key rules stay visible next to it (F04)
    return '<div class="budget-bar v2">' +
      '<div class="bb-hero">' + UI.metric('Remaining mileage', String(v.remaining), 'of ' + R.budget + ' points', { size: 'xl', tone: v.remaining < 0 ? 'bad' : v.remaining === 0 ? 'good' : '', live: true }) + '</div>' +
      '<div>' + UI.metric('Allocated', String(v.total), 'points', { size: 'lg', tone: v.total > R.budget ? 'bad' : '' }) + '</div>' +
      '<div>' + UI.metric('Courses at ' + R.maxPerCourse, String(v.at36), 'of ' + R.maxAtCap + ' allowed', { size: 'lg', tone: v.at36 > R.maxAtCap ? 'bad' : '' }) + '</div>' +
      '</div><div style="padding:0 16px 12px"><div class="budget-meter' + (v.total > R.budget ? ' over' : '') + '" role="progressbar" aria-label="Mileage allocated" aria-valuemin="0" aria-valuemax="' + R.budget + '" aria-valuenow="' + v.total + '"><span style="width:' + pct + '%"></span></div>' +
      '<ul class="rule-strip" aria-label="Key bidding rules"><li>Whole numbers <strong>0–' + R.maxPerCourse + '</strong> per course</li><li>Only <strong>one</strong> course may get ' + R.maxPerCourse + '</li><li>Total <strong>≤ ' + R.budget + '</strong> points</li></ul></div>';
  }

  function errorsHtml(st, force) {
    var v = L.bidValidation(st);
    if (v.ok) return '<div class="alert success">' + icon('check', 16) + '<div class="grow"><strong>Bid sheet is valid.</strong> ' + v.total + ' of ' + R.budget + ' points allocated' + (v.remaining ? ' (' + v.remaining + ' unused)' : '') + '. You can submit.</div></div>';
    return '<div class="alert error" role="' + (force ? 'alert' : 'status') + '">' + icon('alert', 16) + '<div class="grow"><strong>Cannot submit yet.</strong><ul>' + v.errors.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul></div></div>';
  }

  function riskHtml(st, id) {
    var r = L.risk(id, bidNum(st, id));
    return UI.riskBadge(r) + '<div class="risk-text">' + esc(r.text) + '</div>';
  }

  function bidRow(st, id) {
    var s = L.sec(id);
    var comp = L.competition(id);
    var raw = st.bids[id] === undefined ? '0' : st.bids[id];
    var err = L.bidValidation(st).rowErrors[id];
    var n = bidNum(st, id);
    var locked = st.phase !== 'planning';
    var barColor = comp.level === 'high' ? 'var(--red)' : comp.level === 'moderate' ? '#e08a1e' : 'var(--green)';
    return '<div class="bid-row" id="row-' + id + '">' +
      '<div>' + UI.courseLine(id) + '<div class="row" style="margin-top:6px;gap:4px">' + UI.typeBadge(id) + L.reqLabels(id).map(function (r) { return badge(r, 'green'); }).join('') +
      (st.plan.backups[id] ? badge('Backup: ' + L.sec(st.plan.backups[id]).title, 'blue') : '') + '</div></div>' +
      '<div><div class="metric-row two">' + UI.metric('Applicants', String(s.applicants), 'for ' + s.capacity + ' seats') +
      UI.metric('Past cutoffs', s.hist[0] + ' → ' + s.hist[1], 'points', { note: 'Two fictional past terms' }) + '</div>' +
      '<div class="comp-line">' + UI.compBadge(id) + '<span class="small"><strong>' + comp.ratio.toFixed(1) + '</strong> applicants per seat</span></div>' +
      '<div class="ratio-bar" aria-hidden="true"><span style="width:' + Math.min(100, comp.ratio / 3.2 * 100) + '%;background:' + barColor + '"></span></div></div>' +
      '<div class="bid-ctrl-col"><label class="lbl" for="bid-' + id + '">Mileage for ' + esc(s.title) + '</label>' +
      '<div class="bid-ctrl"><input type="range" min="0" max="' + R.maxPerCourse + '" step="1" value="' + Math.min(R.maxPerCourse, n) + '" data-input="bid-range" data-id="' + id + '" aria-label="Mileage slider for ' + esc(s.title) + '"' + (locked ? ' disabled' : '') + '>' +
      '<input type="number" id="bid-' + id + '" inputmode="numeric" min="0" max="' + R.maxPerCourse + '" step="1" value="' + esc(raw) + '" data-input="bid-num" data-id="' + id + '"' + (err ? ' aria-invalid="true"' : '') + ' aria-describedby="err-' + id + '"' + (locked ? ' disabled' : '') + '></div>' +
      '<div class="row-err" id="err-' + id + '">' + (err ? esc(err) : '') + '</div>' +
      '<div id="risk-' + id + '">' + riskHtml(st, id) + '</div></div>' +
      '</div>';
  }

  YSR.views.mileage = {
    title: 'Mileage Intelligence',
    render: function (st) {
      var ids = st.plan.preferred;
      var html = '<div class="page-head"><div><div class="eyebrow">Step 2 of 5 · Module B</div><h1>Mileage Intelligence</h1><p>Split your ' + R.budget + ' points across your planned courses, then submit.</p></div>' +
        (st.phase === 'planning' ? '<div class="row"><a class="btn" href="#/planner">' + icon('back', 16) + 'Back to planner</a><button type="button" class="btn primary lg" data-act="bid-submit" data-guide="bid-submit">Review &amp; submit bids</button></div>'
          : '<div class="row"><a class="btn primary lg" href="#/results">View results ' + icon('arrow', 16) + '</a></div>') + '</div>';

      html += '<div class="alert warning compact" style="margin-bottom:14px">' + icon('alert', 16) + '<div class="grow"><strong>Simulated data.</strong> Demand, past cutoffs and risk are fictional. Past cutoffs never guarantee a seat.</div></div>';

      if (st.phase !== 'planning') {
        html += '<div class="alert info" style="margin-bottom:14px">' + icon('check', 16) + '<div class="grow"><strong>Bids submitted ' + UI.fmtTime(st.allocation.submittedAt) + '.</strong> The bid sheet below is read-only.</div></div>';
      }
      if (!ids.length) {
        html += '<div class="card empty">' + icon('coins', 24) + '<p><strong>Your bid sheet is empty.</strong><br>Add courses in step 1 first.</p><a class="btn primary" href="#/planner">Go to step 1: Smart Planner</a></div>';
        return html + rulesCard();
      }

      html += '<div class="mi-grid">';
      html += '<div class="stack" style="min-width:0">';
      html += '<section class="card" style="padding:0" aria-label="Mileage balance" data-guide="bid-summary"><div id="mi-summary">' + summaryHtml(st) + '</div></section>';
      html += '<section class="card" aria-labelledby="h-bids" data-guide="bid-sheet"><div class="card-head"><h2 id="h-bids">Bid sheet · ' + ids.length + ' course(s) · ' + L.credits(ids) + ' credits</h2><span class="sub">Transferred from Smart Planner · ' + UI.sim('All figures simulated') + '</span></div>' +
        ids.map(function (id) { return bidRow(st, id); }).join('') + '</section>';
      html += '<div id="mi-errors">' + (st.phase === 'planning' ? errorsHtml(st) : '') + '</div>';
      html += '</div>';

      html += '<div class="stack">' + rulesCard() +
        '<section class="card" aria-labelledby="h-how"><h2 id="h-how" style="margin-bottom:8px">How to read the numbers</h2>' +
        '<details class="explain" id="ex-comp"><summary>Competition indicator</summary><p class="small">Simulated applicants ÷ capacity. Below 1.0 is <em>low</em>, 1.0–1.8 is <em>moderate</em>, 1.8 or more is <em>high</em>. In a live system, the proposal is to show delayed, aggregated demand with timestamps to limit strategic bidding.</p></details>' +
        '<details class="explain" id="ex-cut" style="margin-top:8px"><summary>Historical cutoff</summary><p class="small">The lowest winning bid in two fictional previous terms. Demand, section capacity, priorities and tie-breaks change each term, so a past cutoff is context — not a guarantee.</p></details>' +
        '<details class="explain" id="ex-risk" style="margin-top:8px"><summary>Illustrative risk</summary><p class="small"><strong>Lower:</strong> bid above both past cutoffs, or demand below capacity. <strong>Uncertain:</strong> bid between the two cutoffs. <strong>Higher:</strong> bid below both. Even a lower-risk bid can fail when many students bid the maximum and priority criteria decide ties.</p></details>' +
        '<details class="explain" id="ex-bk" style="margin-top:8px"><summary>Why prepare a backup?</summary><p class="small">If a preferred course is unsuccessful, the backup you linked in the planner is offered first on the results screen, alongside the Smart Waitlist.</p></details>' +
        '</section></div>';
      html += '</div>';
      return html;
    },
    patch: function (id, from) {
      var st = Store.state;
      var sm = document.getElementById('mi-summary'); if (sm) sm.innerHTML = summaryHtml(st);
      var er = document.getElementById('mi-errors'); if (er) er.innerHTML = errorsHtml(st);
      var v = L.bidValidation(st);
      st.plan.preferred.forEach(function (pid) {
        var e = document.getElementById('err-' + pid); if (e) e.textContent = v.rowErrors[pid] || '';
        var num = document.getElementById('bid-' + pid); if (num) { if (v.rowErrors[pid]) num.setAttribute('aria-invalid', 'true'); else num.removeAttribute('aria-invalid'); }
      });
      var rk = document.getElementById('risk-' + id); if (rk) rk.innerHTML = riskHtml(st, id);
      var row = document.getElementById('row-' + id);
      if (row) {
        if (from === 'range') { var n = row.querySelector('input[type=number]'); if (n) n.value = st.bids[id]; }
        else { var r = row.querySelector('input[type=range]'); var p = L.parseBid(st.bids[id]); if (r && p.ok) r.value = p.n; }
      }
      if (YSR.Guide) YSR.Guide.render();
    }
  };

  var acts = YSR.actions = YSR.actions || {};
  acts['bid-range'] = function (el) { var id = el.getAttribute('data-id'); A.setBid(id, el.value, true); YSR.views.mileage.patch(id, 'range'); };
  acts['bid-num'] = function (el) { var id = el.getAttribute('data-id'); A.setBid(id, el.value, true); YSR.views.mileage.patch(id, 'num'); };

  acts['bid-submit'] = function () {
    var st = Store.state;
    var v = L.bidValidation(st);
    if (!v.ok) {
      A.submitBids(); // records the rejected attempt (validation error) and re-renders
      var er = document.getElementById('mi-errors');
      if (er) { er.innerHTML = errorsHtml(Store.state, true); er.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      UI.toast('<strong>Bids not submitted.</strong> ' + esc(v.errors[0]), 'error');
      return;
    }
    var rows = st.plan.preferred.map(function (id) {
      var r = L.risk(id, L.parseBid(st.bids[id]).n);
      return '<tr><td>' + esc(L.sec(id).title) + '<div class="course-code">' + id + '</div></td><td style="text-align:right"><strong>' + L.parseBid(st.bids[id]).n + '</strong></td><td>' + UI.riskBadge(r) + '</td></tr>';
    }).join('');
    UI.modal({
      title: 'Confirm mileage bid submission',
      body: '<p>You are submitting ' + v.total + ' of ' + R.budget + ' points' + (v.remaining ? ' (' + v.remaining + ' unused points are not carried over)' : '') + '. After submission the bid sheet is locked.</p>' +
        '<div class="table-wrap"><table class="t"><thead><tr><th>Course</th><th style="text-align:right">Points</th><th>Illustrative risk</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<p class="tiny muted" style="margin-top:10px">Results come from a deterministic demonstration fixture, not Yonsei\'s allocation engine.</p>',
      actions: [{ label: 'Keep editing' }, {
        label: 'Submit bids', tone: 'primary', onClick: function () {
          var r = A.submitBids();
          if (r.ok) { UI.toast('Bids submitted. Allocation results are ready (simulated).', 'success'); YSR.go('results'); }
          else UI.toast(esc(r.errors[0]), 'error');
        }
      }]
    });
  };
})(window);
