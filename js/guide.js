/* Guided presentation mode — walks through the full To-Be journey (~2 minutes). */
(function (root) {
  'use strict';
  var YSR = root.YSR, UI = YSR.UI, L = YSR.L, A = YSR.A, Store = YSR.Store;
  var esc = UI.esc, icon = UI.icon;
  var KEY = 'ysr_guide_v1';

  function st() { return Store.state; }
  function has(id) { return st().plan.preferred.indexOf(id) >= 0; }
  function wl(id) { return st().waitlist[id]; }
  function enrolledAny(ids) { return ids.some(function (i) { return L.isEnrolled(i); }); }

  var STEPS = [
    { title: 'Open the student dashboard', route: 'dashboard', target: null,
      text: 'Minjun Kim, a fictional third-year student, starts here. The progress bar at the top shows the five registration steps and the recommended next step; the key numbers sit right below.',
      done: function () { return YSR.route() === 'dashboard'; }, auto: function () { YSR.go('dashboard'); } },
    { title: 'Search for a required course', route: 'planner', target: 'catalog-search',
      text: 'Type “Marketing” in the catalog search. Each card shows schedule, capacity, simulated demand and which modeled requirement it satisfies.',
      done: function () { return /market/i.test(st().ui.search || ''); },
      auto: function () { A.setUi({ search: 'Marketing', type: '', prof: '', credits: '', day: '', time: '', req: '' }); } },
    { title: 'Add courses to the timetable', route: 'planner', target: 'catalog-list',
      text: 'Add Information Systems Management (01), Introduction to Marketing (01) and Business Research Methods (01). Clear the search to see all sections. The weekly timetable updates instantly.',
      done: function () { return has('ISM-01') && has('MKT-01') && has('BRM-01'); },
      auto: function () { A.setUi({ search: '' }, true); ['ISM-01', 'MKT-01', 'BRM-01'].forEach(function (id) { if (!has(id)) A.addToPlan(id); }); } },
    { title: 'Encounter and resolve a conflict', route: 'planner', target: 'selected-list',
      text: 'Add Organizational Behavior section 02 (Mon/Wed 13:00). The planner flags its overlap with Business Research Methods. Resolve it with “Switch … to section 01” (Tue/Thu 13:00).',
      done: function () { return st().flags.conflictSeen && has('OB-01') && L.planValidation().ok; },
      auto: function () {
        if (!has('OB-02') && !has('OB-01')) { A.setUi({ search: '' }, true); A.addToPlan('OB-02'); UI.toast('<strong>Conflict detected:</strong> OB-02 overlaps BRM-01. Press “Do it for me” again to resolve.', 'error'); }
        else if (has('OB-02')) { A.switchSection('OB-02', 'OB-01'); UI.toast('Switched to OB-01. Conflict resolved.', 'success'); }
        else if (!st().flags.conflictSeen) { st().flags.conflictSeen = true; Store.commit(); }
      } },
    { title: 'Prepare a backup course', route: 'planner', target: 'selected-list',
      text: 'In the “Backup course” menu for Introduction to Marketing, choose Consumer Behavior — it satisfies the same modeled Marketing requirement and fits the timetable. Backups are not bid on.',
      done: function () { return !!st().plan.backups['MKT-01']; },
      auto: function () { A.setBackup('MKT-01', 'CB-01'); } },
    { title: 'Allocate mileage with the demand dashboard', route: 'mileage', target: 'bid-sheet',
      text: 'Your plan arrives as a bid sheet. Compare simulated applicants, past cutoffs and the illustrative risk. Try 36 points on two courses and press “Review & submit” — the rule check rejects it.',
      done: function () { return st().flags.invalidBidSeen; },
      auto: function () {
        ['ISM-01', 'MKT-01'].forEach(function (id) { A.setBid(id, '36', true); });
        ['BRM-01', 'OB-01'].forEach(function (id) { A.setBid(id, '0', true); });
        A.submitBids();
        UI.toast('<strong>Bids not submitted.</strong> Only one course may receive 36 points.', 'error');
      } },
    { title: 'Submit valid mileage bids', route: 'mileage', target: 'bid-submit',
      text: 'Correct the allocation to 36 / 16 / 12 / 8 (Information Systems Management / Marketing / Research Methods / Organizational Behavior = 72) and submit. Remaining mileage updates in real time.',
      done: function () { return st().phase === 'results'; },
      auto: function () {
        var b = { 'ISM-01': '36', 'MKT-01': '16', 'BRM-01': '12', 'OB-01': '8' };
        st().plan.preferred.forEach(function (id) { A.setBid(id, b[id] || '0', true); });
        var r = A.submitBids();
        if (r.ok) YSR.go('results'); else UI.toast(esc(r.errors[0]), 'error');
      } },
    { title: 'Receive an unsuccessful allocation', route: 'results', target: 'result-bad',
      text: 'Three courses are confirmed (9 credits). Introduction to Marketing is unsuccessful in this fixture — the modeled reason explains why, and recovery options appear without rebuilding the schedule.',
      done: function () { return st().phase === 'results' && !!st().flags.visited.results; },
      auto: function () { YSR.go('results'); } },
    { title: 'Join the persistent Smart Waitlist', route: 'results', target: 'join-waitlist',
      text: 'Choose “Join Smart Waitlist” for Introduction to Marketing. Your rank carries over from your 16-point bid (position 2 of 6). Leave automatic enrollment off for now.',
      done: function () { var w = wl('MKT-01'); return !!w && w.status !== 'left' && w.status !== 'declined'; },
      auto: function () { A.joinWaitlist('MKT-01', { consent: false }); YSR.go('waitlist'); } },
    { title: 'Simulate a seat becoming available', route: 'waitlist', target: 'wl-seat',
      text: 'In the yellow Facilitator panel (demo only — students cannot create seats), press “Simulate: a student drops…”. The seat goes to the student ahead, Minjun moves to #1 in line and is notified. His place persists across screens and reloads.',
      done: function () { var w = wl('MKT-01'); return !!w && (L.myPosition('MKT-01') === 1 || w.status !== 'waiting'); },
      auto: function () { A.seatEvent('MKT-01', 'drop', 1); } },
    { title: 'Check eligibility and consent', route: 'waitlist', target: 'wl-consent',
      text: 'Review the checks that run when a seat opens (place in line, prerequisites, timetable, credit limit). Then, under “When a seat opens for you”, choose “Enroll me automatically”. The student stays in control.',
      done: function () { var w = wl('MKT-01'); return (w && w.consent) || enrolledAny(['MKT-01', 'CB-01']); },
      auto: function () { A.setConsent('MKT-01', true); } },
    { title: 'Complete enrollment or select a backup', route: 'waitlist', target: 'wl-seat',
      text: 'Simulate another vacancy in the Facilitator panel. Every check passes and automatic enrollment is on, so Minjun is enrolled (12 credits). Alternative path: “Use backup instead” for Consumer Behavior.',
      done: function () { return enrolledAny(['MKT-01', 'CB-01']); },
      auto: function () {
        var w = wl('MKT-01');
        if (w && w.status === 'offer') A.acceptOffer('MKT-01');
        else A.seatEvent('MKT-01', 'drop', 1);
      } },
    { title: 'Review and verify the final timetable', route: 'final', target: 'final-verify',
      text: 'Check confirmed credits, the conflict-free timetable and the modeled Gen Ed requirement still unresolved. Acknowledge it and press “Verify final schedule”.',
      done: function () { return st().final.verified; },
      auto: function () { var r = A.verifyFinal(true); if (!r.ok) UI.toast(esc(r.errors[0]), 'error'); } }
  ];

  var g = { active: false, step: 0, min: false };
  try { var raw = YSR.storage.get(KEY); if (raw) g = JSON.parse(raw); } catch (e) { /* ignore */ }
  function save() { YSR.storage.set(KEY, JSON.stringify(g)); }
  var lastHlStep = -1;

  var Guide = {
    STEPS: STEPS,
    active: function () { return !!g.active; },
    start: function () {
      if (YSR.Study && YSR.Study.active()) { UI.toast('Finish or end the usability-study session before starting the guided demo.', 'error'); return; }
      UI.confirm('Start the guided demo?', '<p>The guided demo restarts from the initial scenario so every step behaves as scripted. Your current prototype state will be reset.</p><p class="small muted">13 steps · about two minutes for a presenter. Use “Do it for me” to move quickly.</p>', 'Reset & start', 'primary')
        .then(function (ok) {
          if (!ok) return;
          Store.reset();
          g = { active: true, step: 0, min: false }; save(); lastHlStep = -1;
          YSR.go('dashboard');
        });
    },
    stop: function (silent) {
      g.active = false; save();
      clearHl();
      document.getElementById('guide-root').innerHTML = '';
      if (!silent) { UI.toast('Guided demo closed. Restart it any time from the sidebar.', 'info'); YSR.render(); }
    },
    go: function (i) {
      g.step = Math.max(0, Math.min(STEPS.length - 1, i)); save();
      var s = STEPS[g.step];
      if (s.route && YSR.route() !== s.route) YSR.go(s.route); else YSR.render();
    },
    render: function () {
      var rootEl = document.getElementById('guide-root');
      if (!g.active) { rootEl.innerHTML = ''; clearHl(); return; }
      var s = STEPS[g.step];
      var done = false;
      try { done = s.done(); } catch (e) { done = false; }
      var last = g.step === STEPS.length - 1;
      var dots = STEPS.map(function (x, i) {
        var d = false; try { d = x.done(); } catch (e) { /* ignore */ }
        return '<i class="' + (i === g.step ? 'c' : (i < g.step || d) ? 'd' : '') + '"></i>';
      }).join('');
      var wrong = s.route && YSR.route() !== s.route;
      rootEl.innerHTML = '<aside class="guide' + (g.min ? ' min' : '') + '" aria-label="Guided demo">' +
        '<div class="guide-top"><div><div class="g-title">' + icon('play', 14) + ' Guided demo</div><div class="g-count">Step ' + (g.step + 1) + ' of ' + STEPS.length + '</div></div>' +
        '<div class="row" style="gap:4px"><button type="button" class="btn on-dark sm" data-act="guide-min" aria-label="' + (g.min ? 'Expand' : 'Minimize') + ' guided demo">' + icon(g.min ? 'max' : 'min', 14) + '</button>' +
        '<button type="button" class="btn on-dark sm" data-act="guide-restart" aria-label="Restart guided demo">' + icon('reset', 14) + '</button>' +
        '<button type="button" class="btn on-dark sm" data-act="guide-stop" aria-label="Close guided demo">' + icon('x', 14) + '</button></div></div>' +
        '<div class="guide-prog"><span style="width:' + ((g.step + (done ? 1 : 0)) / STEPS.length * 100) + '%"></span></div>' +
        '<div class="guide-dots" aria-hidden="true">' + dots + '</div>' +
        '<div class="guide-body"><h3>' + esc(s.title) + '</h3><p>' + esc(s.text) + '</p>' +
        (wrong ? '<p class="small"><a href="#/' + s.route + '">Go to ' + esc((YSR.ROUTES.filter(function (r) { return r.key === s.route; })[0] || {}).label) + '</a></p>' : '') +
        '<div class="guide-status ' + (done ? 'done' : 'todo') + '" aria-live="polite">' + icon(done ? 'check' : 'clock', 14) + (done ? (last ? 'Journey complete.' : 'Done — continue to the next step.') : 'Waiting for this action…') + '</div></div>' +
        '<div class="guide-foot"><button type="button" class="btn sm" data-act="guide-prev"' + (g.step === 0 ? ' disabled' : '') + '>' + icon('back', 14) + 'Back</button>' +
        (done ? '' : '<button type="button" class="btn sm" data-act="guide-auto">Do it for me</button>') +
        (last ? (done ? '<button type="button" class="btn sm primary" data-act="guide-stop">Finish</button>' : '') : '<button type="button" class="btn sm ' + (done ? 'primary' : '') + '" data-act="guide-next">' + (done ? 'Next' : 'Skip') + icon('arrow', 14) + '</button>') +
        '</div></aside>';
      // highlight target
      clearHl();
      if (s.target && !g.min) {
        var t = document.querySelector('[data-guide="' + s.target + '"]');
        if (t && !done) {
          t.classList.add('guide-hl');
          if (lastHlStep !== g.step) { lastHlStep = g.step; try { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* ignore */ } }
        }
      }
    }
  };
  function clearHl() { Array.prototype.forEach.call(document.querySelectorAll('.guide-hl'), function (e) { e.classList.remove('guide-hl'); }); }
  YSR.Guide = Guide;

  var acts = YSR.actions = YSR.actions || {};
  acts['guide-start'] = function () { Guide.start(); };
  acts['guide-stop'] = function () { Guide.stop(); };
  acts['guide-restart'] = function () { Guide.start(); };
  acts['guide-min'] = function () { g.min = !g.min; save(); Guide.render(); };
  acts['guide-prev'] = function () { Guide.go(g.step - 1); };
  acts['guide-next'] = function () { Guide.go(g.step + 1); };
  acts['guide-auto'] = function () {
    var s = STEPS[g.step];
    if (s.route && YSR.route() !== s.route && s.route !== 'results') YSR.go(s.route);
    s.auto();
    YSR.render();
  };
})(window);
