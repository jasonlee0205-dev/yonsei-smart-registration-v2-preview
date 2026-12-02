/*
 * Usability Study mode — moderated, consent-based, anonymous.
 * Records only: participant ID (e.g. P01), build, task ID, timestamps, duration,
 * system success check, moderator-rated outcome, validation errors, recovery actions,
 * optional 1–5 ease rating and an optional anonymized observation.
 * Data stays in this browser's localStorage. Nothing is sent anywhere.
 */
(function (root) {
  'use strict';
  var YSR = root.YSR, UI = YSR.UI, L = YSR.L, A = YSR.A, D = YSR.DATA, Store = YSR.Store;
  var esc = UI.esc, icon = UI.icon, badge = UI.badge;
  var KEY = 'ysr_study_v1';
  var TASKS = D.studyTasks;

  var data = { sessions: [], active: null };
  try { var raw = YSR.storage.get(KEY); if (raw) data = JSON.parse(raw); } catch (e) { /* ignore */ }
  if (!data.sessions) data.sessions = [];
  function save() { YSR.storage.set(KEY, JSON.stringify(data)); }

  var CHECKS = {
    T1: function (st) {
      var ids = st.plan.preferred.concat(L.enrolledIds(st));
      return ids.some(function (id) { return L.sec(id).reqs.length > 0; });
    },
    T2: function (st) {
      return L.credits(st.plan.preferred) >= 12 && L.planValidation(st).ok && Object.keys(st.plan.backups).length > 0;
    },
    T3: function (st) { return st.phase === 'results'; },
    T4: function (st) {
      var anyWl = Object.keys(st.waitlist).length > 0;
      var anyRec = st.enrolled.some(function (e) { return e.via !== 'mileage'; });
      return st.phase === 'results' && (anyWl || anyRec);
    },
    T5: function (st) {
      return Object.keys(st.waitlist).some(function (k) {
        var w = st.waitlist[k];
        return w.status !== 'left' && (st.flags.consentChanged || w.consent || w.status === 'enrolled' || w.status === 'declined');
      });
    },
    T6: function (st) { return !!st.final.verified; }
  };

  function nextPid() {
    var used = data.sessions.map(function (s) { return s.participantId; });
    for (var i = 1; i < 100; i++) { var p = 'P' + String(i).padStart(2, '0'); if (used.indexOf(p) < 0) return p; }
    return 'P99';
  }
  function fmtDur(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }

  YSR.bus.on('validation', function () { if (data.active && data.active.task && data.active.task.startedAt) { data.active.task.validation++; save(); } });
  YSR.bus.on('recovery', function () { if (data.active && data.active.task && data.active.task.startedAt) { data.active.task.recovery++; save(); } });

  var timer = null;
  var Study = {
    active: function () { return !!data.active; },
    renderBar: function () {
      var el = document.getElementById('study-bar-root');
      if (!data.active) { el.innerHTML = ''; return; }
      var a = data.active, t = TASKS[a.taskIndex];
      var running = a.task && a.task.startedAt;
      el.innerHTML = '<div class="study-bar" role="region" aria-label="Usability study session">' + icon('study', 16) +
        '<strong>Usability study · ' + esc(a.participantId) + '</strong><span>Task ' + (a.taskIndex + 1) + ' of ' + TASKS.length + ': ' + esc(t.title) + '</span>' +
        (running ? '<span class="muted">Elapsed <span id="study-elapsed">' + fmtDur((Date.now() - a.task.startedAt) / 1000) + '</span></span>' : '<span class="muted">Not started</span>') +
        '<span style="margin-left:auto" class="row">' + (running ? '<button type="button" class="btn sm" data-act="study-show">View task</button><button type="button" class="btn sm primary" data-act="study-finish">Finish task</button>' : '<button type="button" class="btn sm primary" data-act="study-show">Show task</button>') + '</span></div>';
      if (timer) clearInterval(timer);
      if (running) timer = setInterval(function () {
        var e = document.getElementById('study-elapsed');
        if (!e || !data.active || !data.active.task.startedAt) { clearInterval(timer); return; }
        e.textContent = fmtDur((Date.now() - data.active.task.startedAt) / 1000);
      }, 1000);
    },
    showPrompt: function () {
      var a = data.active, t = TASKS[a.taskIndex];
      var running = a.task && a.task.startedAt;
      UI.modal({
        title: 'Task ' + (a.taskIndex + 1) + ' of ' + TASKS.length,
        body: '<div class="task-prompt">' + esc(t.prompt) + '</div><p class="small muted" style="margin-top:10px">Work as you normally would and think aloud if you are comfortable. There are no wrong answers — we are testing the system, not you. Say “done” when you believe the task is complete.</p>',
        actions: running ? [{ label: 'Continue task', tone: 'primary' }] : [{
          label: 'Start task', tone: 'primary', onClick: function () {
            data.active.task = { startedAt: Date.now(), validation: 0, recovery: 0 };
            save(); YSR.render();
          }
        }]
      });
    },
    finishTask: function () {
      var a = data.active, t = TASKS[a.taskIndex];
      var met = CHECKS[t.id](Store.state);
      var dur = (Date.now() - a.task.startedAt) / 1000;
      UI.modal({
        title: 'Record task ' + (a.taskIndex + 1) + ' (moderator)',
        body: '<p class="small">Task: <strong>' + esc(t.title) + '</strong> · Duration ' + fmtDur(dur) + ' · Validation errors ' + a.task.validation + ' · Recovery actions ' + a.task.recovery + '</p>' +
          '<div class="alert ' + (met ? 'success' : 'warning') + '">' + icon(met ? 'check' : 'alert', 16) + '<div class="grow">System success check: <strong>' + (met ? 'criteria met' : 'criteria not met') + '</strong>. Record the observed outcome below.</div></div>' +
          '<fieldset style="border:0;padding:0;margin:12px 0 0"><legend class="lbl">Observed outcome (required)</legend><div class="radio-row">' +
          ['unassisted', 'assisted', 'incomplete'].map(function (o) { return '<label><input type="radio" name="outcome" value="' + o + '"> ' + o.charAt(0).toUpperCase() + o.slice(1) + '</label>'; }).join('') + '</div></fieldset>' +
          '<fieldset style="border:0;padding:0;margin:12px 0 0"><legend class="lbl">Ease rating (optional) — 1 = very difficult, 5 = very easy</legend><div class="rating">' +
          [1, 2, 3, 4, 5].map(function (n) { return '<label><input type="radio" name="ease" value="' + n + '"><span>' + n + '</span></label>'; }).join('') + '</div></fieldset>' +
          '<div class="field" style="margin-top:12px"><label for="obs">Observation (optional, anonymized — no names or identifying details)</label><textarea id="obs" maxlength="500"></textarea></div>' +
          '<div id="rec-err"></div>',
        actions: [{ label: 'Back to task' }, {
          label: a.taskIndex === TASKS.length - 1 ? 'Save & end session' : 'Save & next task', tone: 'primary', onClick: function (m) {
            var o = m.querySelector('input[name=outcome]:checked');
            if (!o) { m.querySelector('#rec-err').innerHTML = '<div class="alert error" role="alert" style="margin-top:8px">' + icon('alert', 16) + '<div>Select the observed outcome.</div></div>'; return false; }
            var e = m.querySelector('input[name=ease]:checked');
            a.records.push({
              participant_id: a.participantId, build: D.build, task_id: t.id, task_title: t.title,
              started_at: new Date(a.task.startedAt).toISOString(), ended_at: new Date().toISOString(),
              duration_sec: Math.round(dur), system_check: met ? 'met' : 'not met', outcome: o.value,
              validation_errors: a.task.validation, recovery_actions: a.task.recovery,
              ease_rating: e ? +e.value : '', observation: (m.querySelector('#obs').value || '').trim()
            });
            if (a.taskIndex < TASKS.length - 1) {
              a.taskIndex++; a.task = { startedAt: null, validation: 0, recovery: 0 };
              save(); YSR.render();
              setTimeout(function () { Study.showPrompt(); }, 50);
            } else { Study.endSession(); }
          }
        }]
      });
    },
    endSession: function () {
      var a = data.active;
      if (!a) return;
      data.sessions.push({ participantId: a.participantId, build: D.build, consentAt: a.consentAt, startedAt: a.startedAt, endedAt: Date.now(), records: a.records });
      data.active = null; save();
      UI.toast('Session saved locally for ' + esc(a.participantId) + '. Thank the participant.', 'success');
      YSR.go('study');
    }
  };
  YSR.Study = Study;

  function allRecords() {
    var out = [];
    data.sessions.forEach(function (s) { s.records.forEach(function (r) { out.push(r); }); });
    return out;
  }
  var COLS = ['participant_id', 'build', 'task_id', 'task_title', 'started_at', 'ended_at', 'duration_sec', 'system_check', 'outcome', 'validation_errors', 'recovery_actions', 'ease_rating', 'observation'];
  function toCsv(rows) {
    function cell(v) { v = String(v === undefined || v === null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    return [COLS.join(',')].concat(rows.map(function (r) { return COLS.map(function (c) { return cell(r[c]); }).join(','); })).join('\n');
  }
  function download(name, text, type) {
    var blob = new Blob([text], { type: type });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  YSR.views.study = {
    title: 'Usability Study',
    render: function () {
      var html = '<div class="page-head"><div><div class="eyebrow">Trial and feedback incorporation</div><h1>Usability study mode</h1><p>A moderated, neutral testing workflow. Participants complete six tasks without the guided demo and without being shown the answers. Measures are recorded only with consent and only in this browser.</p></div></div>';
      if (data.active) {
        var a = data.active;
        html += '<section class="card"><div class="card-head"><h2>Session in progress · ' + esc(a.participantId) + '</h2>' + badge('Task ' + (a.taskIndex + 1) + ' of ' + TASKS.length, 'blue') + '</div>' +
          '<p class="small muted">Use the yellow study bar to view the task and finish it. Hand the device to the participant; the moderator records the outcome after each task.</p>' +
          '<div class="table-wrap"><table class="t"><thead><tr><th>Task</th><th>Status</th><th>Duration</th><th>Outcome</th></tr></thead><tbody>' +
          TASKS.map(function (t, i) {
            var r = a.records.filter(function (x) { return x.task_id === t.id; })[0];
            return '<tr><td>' + t.id + ' · ' + esc(t.title) + '</td><td>' + (r ? badge('Recorded', 'green') : i === a.taskIndex ? badge('Current', 'blue') : badge('Pending', 'gray')) + '</td><td>' + (r ? fmtDur(r.duration_sec) : '') + '</td><td>' + (r ? esc(r.outcome) : '') + '</td></tr>';
          }).join('') + '</tbody></table></div>' +
          '<div class="row" style="margin-top:12px"><button type="button" class="btn primary" data-act="study-show">' + (a.task && a.task.startedAt ? 'View current task' : 'Show current task') + '</button><button type="button" class="btn danger" data-act="study-end">End session early</button></div></section>';
      } else {
        html += '<div class="grid g2">';
        html += '<section class="card" aria-labelledby="h-cons"><h2 id="h-cons" style="margin-bottom:8px">Before you begin — read to the participant</h2>' +
          '<ul class="rules"><li>This is a class project prototype. All students, courses and results are fictional.</li>' +
          '<li>Participation is voluntary. You can stop at any time without giving a reason.</li>' +
          '<li>We test the system, not you. Please think aloud if comfortable.</li>' +
          '<li>With your agreement, this browser records for each task: an anonymous ID (e.g. P01), start/end time and duration, whether the task criteria were met, the moderator\'s outcome rating, the number of validation errors and recovery actions, an optional 1–5 ease rating and an optional anonymized note.</li>' +
          '<li>No name, student number, credentials, real academic record, audio, video or screen recording is collected.</li>' +
          '<li>Data stays on this device until the team exports it, and is deleted on the agreed date.</li></ul>' +
          '<div class="divider"></div>' +
          '<div class="field" style="max-width:220px"><label for="pid">Anonymous participant ID</label><input id="pid" type="text" value="' + nextPid() + '" pattern="P[0-9]{2}" maxlength="3" autocomplete="off"></div>' +
          '<label class="check" style="margin-top:10px"><input type="checkbox" id="cons1"> <span>The participant has heard the information above and agrees to take part and to local recording of the listed measures.</span></label>' +
          '<label class="check" style="margin-top:6px"><input type="checkbox" id="cons2"> <span>The moderator will not enter names or identifying details.</span></label>' +
          '<div id="cons-err"></div>' +
          '<div class="row" style="margin-top:12px"><button type="button" class="btn primary" data-act="study-start">' + icon('play', 16) + 'Reset scenario &amp; start session</button></div></section>';
        html += '<section class="card" aria-labelledby="h-tasks"><h2 id="h-tasks" style="margin-bottom:8px">Neutral task prompts</h2><ol class="rules">' +
          TASKS.map(function (t) { return '<li><strong>' + esc(t.title) + '.</strong> <span class="small">' + esc(t.prompt) + '</span></li>'; }).join('') + '</ol>' +
          '<p class="tiny muted">Prompts describe goals, not steps. The guided demo is disabled during a session. In task 5 the moderator uses the Facilitator panel (demo controls) on the Smart Waitlist to open a seat when the participant is ready.</p></section>';
        html += '</div>';
      }

      var recs = allRecords();
      html += '<section class="card" style="margin-top:14px" aria-labelledby="h-recs"><div class="card-head"><h2 id="h-recs">Recorded results (this browser)</h2>' +
        '<div class="row"><button type="button" class="btn sm" data-act="study-export-csv"' + (recs.length ? '' : ' disabled') + '>' + icon('download', 14) + 'Export CSV</button><button type="button" class="btn sm" data-act="study-export-json"' + (recs.length ? '' : ' disabled') + '>' + icon('download', 14) + 'Export JSON</button><button type="button" class="btn sm danger" data-act="study-delete"' + (data.sessions.length ? '' : ' disabled') + '>' + icon('trash', 14) + 'Delete all study data</button></div></div>';
      if (!recs.length) html += '<div class="empty">No sessions recorded yet. Results appear here only after real, consented sessions — the prototype never generates sample feedback.</div>';
      else {
        html += '<div class="table-wrap"><table class="t"><thead><tr><th>ID</th><th>Task</th><th>Duration</th><th>System check</th><th>Outcome</th><th>Val. errors</th><th>Recovery</th><th>Ease</th><th>Observation</th></tr></thead><tbody>' +
          recs.map(function (r) {
            return '<tr><td>' + esc(r.participant_id) + '</td><td>' + esc(r.task_id) + '</td><td>' + fmtDur(r.duration_sec) + '</td><td>' + (r.system_check === 'met' ? badge('Met', 'green') : badge('Not met', 'orange')) + '</td><td>' + esc(r.outcome) + '</td><td>' + r.validation_errors + '</td><td>' + r.recovery_actions + '</td><td>' + esc(r.ease_rating) + '</td><td class="small">' + esc(r.observation) + '</td></tr>';
          }).join('') + '</tbody></table></div>';
        // simple summary with denominators
        html += '<h3 style="margin:14px 0 6px">Summary by task (counts with denominators, median time)</h3><div class="table-wrap"><table class="t"><thead><tr><th>Task</th><th>n</th><th>Unassisted</th><th>Assisted</th><th>Incomplete</th><th>Median time</th></tr></thead><tbody>' +
          TASKS.map(function (t) {
            var rs = recs.filter(function (r) { return r.task_id === t.id; });
            if (!rs.length) return '';
            var ds = rs.map(function (r) { return r.duration_sec; }).sort(function (a, b) { return a - b; });
            var med = ds.length % 2 ? ds[(ds.length - 1) / 2] : (ds[ds.length / 2 - 1] + ds[ds.length / 2]) / 2;
            function c(o) { return rs.filter(function (r) { return r.outcome === o; }).length + ' / ' + rs.length; }
            return '<tr><td>' + t.id + ' · ' + esc(t.title) + '</td><td>' + rs.length + '</td><td>' + c('unassisted') + '</td><td>' + c('assisted') + '</td><td>' + c('incomplete') + '</td><td>' + fmtDur(med) + '</td></tr>';
          }).join('') + '</tbody></table></div>';
      }
      html += '</section>';
      return html;
    }
  };

  var acts = YSR.actions = YSR.actions || {};
  acts['study-start'] = function () {
    var pid = (document.getElementById('pid').value || '').trim().toUpperCase();
    var err = document.getElementById('cons-err');
    if (!/^P\d{2}$/.test(pid)) { err.innerHTML = '<div class="alert error" role="alert" style="margin-top:10px">' + icon('alert', 16) + '<div>Use an anonymous ID in the form P01–P99.</div></div>'; return; }
    if (data.sessions.some(function (s) { return s.participantId === pid; })) { err.innerHTML = '<div class="alert error" role="alert" style="margin-top:10px">' + icon('alert', 16) + '<div>' + pid + ' already has a recorded session. Use another ID.</div></div>'; return; }
    if (!document.getElementById('cons1').checked || !document.getElementById('cons2').checked) { err.innerHTML = '<div class="alert error" role="alert" style="margin-top:10px">' + icon('alert', 16) + '<div>Both confirmations are required before any data is recorded.</div></div>'; return; }
    if (YSR.Guide && YSR.Guide.active()) YSR.Guide.stop(true);
    Store.reset();
    data.active = { participantId: pid, consentAt: Date.now(), startedAt: Date.now(), taskIndex: 0, task: { startedAt: null, validation: 0, recovery: 0 }, records: [] };
    save();
    YSR.go('dashboard');
    setTimeout(function () { Study.showPrompt(); }, 80);
  };
  acts['study-show'] = function () { if (data.active) Study.showPrompt(); };
  acts['study-finish'] = function () { if (data.active && data.active.task.startedAt) Study.finishTask(); };
  acts['study-end'] = function () {
    UI.confirm('End session early?', '<p>Tasks recorded so far are kept. Unfinished tasks are not recorded.</p>', 'End session', 'danger-solid').then(function (ok) { if (ok) Study.endSession(); });
  };
  acts['study-export-csv'] = function () { download('ysr-usability-results.csv', toCsv(allRecords()), 'text/csv'); };
  acts['study-export-json'] = function () { download('ysr-usability-results.json', JSON.stringify({ build: D.build, exported_at: new Date().toISOString(), sessions: data.sessions }, null, 2), 'application/json'); };
  acts['study-delete'] = function () {
    UI.confirm('Delete all study data?', '<p>This permanently deletes every recorded session from this browser. Export first if the team still needs the data. This cannot be undone.</p>', 'Delete permanently', 'danger-solid')
      .then(function (ok) { if (ok) { data = { sessions: [], active: null }; save(); UI.toast('All study data deleted from this browser.', 'success'); YSR.render(); } });
  };
})(window);
