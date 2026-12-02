/* Screen 5 — Smart Waitlist (Module C)
 * V2 changes: plain-language status and metrics (F03/F07), two-choice consent control (F03),
 * "what happens when a seat opens" explainer (F03), facilitator-only seat simulator kept
 * apart from student actions (F02), clearer replacement confirmation (F08), shorter copy (F04).
 * Queue, eligibility, consent and swap rules are unchanged (js/logic.js).
 */
(function (root) {
  'use strict';
  var YSR = root.YSR, UI = YSR.UI, L = YSR.L, A = YSR.A, D = YSR.DATA, R = D.rules, Store = YSR.Store;
  var esc = UI.esc, icon = UI.icon, badge = UI.badge;
  var CLOSES = (D.timeline.filter(function (t) { return t.key === 'waitlist'; })[0] || {}).date || '';
  var CLOSE_DATE = CLOSES.split('–').pop().trim();

  function active(w) { return w && (w.status === 'waiting' || w.status === 'offer'); }

  function predictPosition(st, id) {
    var res = st.allocation && st.allocation.results[id];
    var bid = res && res.outcome === 'unsuccessful' && !st.waitlist[id] ? res.bid : 0;
    var q = st.sections[id].queue.filter(function (x) { return x.who !== 'ME'; });
    var idx = q.length;
    for (var i = 0; i < q.length; i++) { if (q[i].bid < bid) { idx = i; break; } }
    return { pos: idx + 1, total: q.length + 1, bid: bid };
  }

  function queueViz(st, id) {
    var q = st.sections[id].queue;
    var shown = q.slice(0, 10);
    return '<div class="queue-viz" aria-hidden="true">' + shown.map(function (x, i) {
      return '<span class="' + (x.who === 'ME' ? 'me' : '') + '" title="' + (x.who === 'ME' ? 'You' : 'Anonymous student ' + x.who) + '">' + (x.who === 'ME' ? 'You' : '#' + (i + 1)) + '</span>';
    }).join('') + (q.length > 10 ? '<span>+' + (q.length - 10) + '</span>' : '') + '</div>';
  }

  function courseBox(id, tone, label) {
    var s = L.sec(id);
    return '<div class="cmp-box ' + tone + '"><div class="cmp-k">' + esc(label) + '</div><div class="course-title small">' + esc(s.title) + '</div><div class="tiny muted">' + esc(id + ' · ' + L.scheduleText(id) + ' · ' + s.credits + ' cr') + '</div></div>';
  }

  function offerPanel(st, id, w) {
    var o = w.offer, s = L.sec(id);
    if (!o) return '';
    if (o.kind === 'consent') {
      return '<div class="offer" role="alert"><h4>' + icon('bell', 16) + ' A seat is held for you — your decision</h4>' +
        '<p class="small">You passed every check. Automatic enrollment is <strong>off</strong>, so nothing has changed yet.</p>' +
        '<div class="row"><button type="button" class="btn success" data-act="wl-accept" data-id="' + id + '">' + icon('check', 16) + 'Accept seat &amp; enroll</button><button type="button" class="btn" data-act="wl-decline" data-id="' + id + '">Decline seat</button></div>' +
        '<p class="tiny muted" style="margin:8px 0 0">Declining passes the seat to the next student and closes this waitlist entry.</p></div>';
    }
    if (o.kind === 'swap') {
      return '<div class="offer" role="alert"><h4>' + icon('swap', 16) + ' Seat available — confirm replacement</h4>' +
        '<p class="small">Nothing has changed yet. Replacing needs your confirmation, even with automatic enrollment on.</p>' +
        '<div class="cmp">' + courseBox(o.replaceId, 'keep', 'You are enrolled in') + '<span class="cmp-arrow" aria-hidden="true">' + icon('arrow', 18) + '</span>' + courseBox(id, 'get', 'Seat available in') + '</div>' +
        '<div class="row"><button type="button" class="btn primary" data-act="wl-swap" data-id="' + id + '" data-replace="' + o.replaceId + '">' + icon('swap', 16) + 'Review replacement…</button><button type="button" class="btn" data-act="wl-decline" data-id="' + id + '">Keep ' + esc(L.sec(o.replaceId).title) + ' (decline seat)</button></div></div>';
    }
    // blocked
    var backup = st.plan.backups[id];
    return '<div class="offer blocked" role="alert"><h4>' + icon('alert', 16) + ' Seat available — enrollment blocked</h4><p class="small">The seat is held while you decide. Nothing was dropped. Reason:</p><ul class="small" style="margin:0 0 8px;padding-left:18px">' +
      (o.reasons || []).map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
      '<div class="row">' +
      (o.swaps || []).map(function (x) { return '<button type="button" class="btn primary" data-act="wl-swap" data-id="' + id + '" data-replace="' + x + '">' + icon('swap', 16) + 'Replace ' + esc(L.sec(x).title) + ' (' + x + ')…</button>'; }).join('') +
      (backup && !L.isEnrolled(backup, st) && L.seatsAvailable(backup, st) > 0 ? '<button type="button" class="btn" data-act="enroll-open" data-id="' + backup + '" data-via="backup">Use backup: ' + esc(L.sec(backup).title) + '</button>' : '') +
      (w.reviewRequested ? badge('Staff review requested (simulated)', 'blue') : '<button type="button" class="btn" data-act="wl-review" data-id="' + id + '">Request staff review</button>') +
      '<button type="button" class="btn danger" data-act="wl-decline" data-id="' + id + '">Decline seat</button></div></div>';
  }

  /* V2 (F03): what happens at the next vacancy, with the student's current choice highlighted. */
  function seatFlow(w) {
    var rep = !!w.replaceId;
    var outcome = rep ? 'You are asked to confirm the replacement. Nothing changes until you do.'
      : w.consent ? 'You are <strong>enrolled automatically</strong> and notified.'
        : 'The seat is <strong>held for you</strong>. You accept or decline.';
    return '<ol class="seat-flow" aria-label="What happens when a seat opens">' +
      '<li><span class="sf-n">1</span><span><strong>A seat opens</strong><br><span class="tiny muted">Someone drops, or capacity grows</span></span></li>' +
      '<li><span class="sf-n">2</span><span><strong>Checks run again</strong><br><span class="tiny muted">Your place, prerequisites, time conflicts, ' + R.creditLimit + '-credit limit</span></span></li>' +
      '<li class="sf-out"><span class="sf-n">3</span><span><strong>If every check passes</strong><br><span class="tiny">' + outcome + '</span></span></li>' +
      '</ol><p class="tiny muted" style="margin:4px 0 0">If a check fails, nothing changes: the seat is held and the reason is shown.</p>';
  }

  function consentControl(id, w) {
    var nm = 'consent-' + id;
    return '<fieldset class="consent" data-guide="wl-consent"><legend>When a seat opens for you</legend>' +
      '<label class="choice' + (!w.consent ? ' on' : '') + '"><input type="radio" name="' + nm + '" id="' + nm + '-ask" value="ask" data-change="wl-consent" data-id="' + id + '"' + (!w.consent ? ' checked' : '') + '>' +
      '<span><strong>Ask me first</strong><br><span class="tiny muted">The seat is held for you. Nothing changes until you accept.</span></span></label>' +
      '<label class="choice' + (w.consent ? ' on' : '') + '"><input type="radio" name="' + nm + '" id="' + nm + '-auto" value="auto" data-change="wl-consent" data-id="' + id + '"' + (w.consent ? ' checked' : '') + '>' +
      '<span><strong>Enroll me automatically</strong><br><span class="tiny muted">Only if every check passes. You can switch back at any time.</span></span></label>' +
      '</fieldset>';
  }

  function entryCard(st, id) {
    var w = st.waitlist[id], s = L.sec(id), rt = st.sections[id];
    var pos = L.myPosition(id, st);
    var ahead = pos ? pos - 1 : 0;
    var enrolledN = L.enrolledCount(id, st);
    var open = Math.max(0, L.seatsAvailable(id, st));
    var el = L.eligibility(id, { excludeId: w.replaceId }, st);
    var rankCheck = { label: 'Your place in line', ok: pos === 1, pending: pos !== 1, detail: pos === 1 ? 'You are first. The next open seat is checked for you.' : ahead + ' student' + (ahead === 1 ? '' : 's') + ' ahead of you.' };
    var consentCheck = { label: 'Automatic enrollment', ok: w.consent, pending: !w.consent, detail: w.consent ? 'On — you are enrolled if every check passes.' : 'Off — a seat would be held for you to decide.' };
    if (w.replaceId) consentCheck = { label: 'Replacement needs your confirmation', ok: false, pending: true, detail: 'This would replace ' + L.sec(w.replaceId).title + ' (' + w.replaceId + '), so you will be asked first.' };
    var checks = [rankCheck].concat(el.checks.filter(function (c) { return c.key !== 'dup'; })).concat([consentCheck]);
    var conflicts = L.conflictsWith(id, L.enrolledIds(st).filter(function (x) { return x !== w.replaceId; }));
    var backup = st.plan.backups[id];
    var alts = L.openAlternatives(st, id).filter(function (a) { return a.sameReq; }).slice(0, 3);
    var enrolledOpts = L.enrolledIds(st).map(function (x) { return '<option value="' + x + '"' + (w.replaceId === x ? ' selected' : '') + '>' + esc(L.sec(x).title + ' (' + x + ')') + '</option>'; }).join('');
    var statusBadge = w.status === 'offer' ? (w.offer.kind === 'blocked' ? badge('Blocked — action needed', 'red') : badge('Seat held for you — action needed', 'orange')) : badge('Waiting · #' + pos + ' in line', 'blue');

    var html = '<section class="card wl-entry" aria-label="Waitlist entry ' + esc(s.title) + '" data-guide="wl-entry">';
    html += '<div class="card-head"><div>' + UI.courseLine(id) + '<button type="button" class="linkbtn" data-act="syllabus" data-id="' + id + '">' + icon('book', 12) + 'Syllabus</button></div>' + statusBadge + '</div>';
    html += offerPanel(st, id, w);

    // V2 (F07): decision numbers first, with labels and units
    html += '<div class="wl-metrics">' +
      UI.metric('Your place in line', pos ? '#' + pos : '—', 'of ' + rt.queue.length, { size: 'xl', live: true }) +
      UI.metric('Students ahead of you', String(ahead), ahead === 1 ? 'student' : 'students', { size: 'lg' }) +
      UI.metric('Open seats now', String(open), 'of ' + rt.capacity, { size: 'lg', sim: true, note: enrolledN + ' enrolled' + (w.status === 'offer' ? ' · 1 held for you' : '') }) +
      UI.metric('Automatic enrollment', w.consent ? 'On' : 'Off', '', { size: 'lg', tone: w.consent ? 'good' : '', note: w.consent ? 'Enrolled if checks pass' : 'You will be asked first' }) +
      '</div>';
    html += queueViz(st, id);
    html += '<p class="small persist-line">' + icon('shield', 14) + ' <span><strong>Persistent place in line:</strong> kept until the waitlist closes (' + esc(CLOSE_DATE) + ', simulated) and never reset between screens or stages.' +
      (w.bid ? ' Your place came from your ' + w.bid + '-point bid.' : '') + '</span></p>';
    html += UI.help('persist-' + id, 'What do “waitlist” and “backup” mean?',
      '<dl class="gloss"><dt>Smart Waitlist</dt><dd>You keep a place in line for <em>this</em> course (' + esc(s.title) + '). When a seat opens, the first eligible student in line gets it.</dd>' +
      '<dt>Backup course</dt><dd>A <em>different</em> course you prepared in the planner that you can take now instead. Using a backup does not remove you from this line unless you choose to leave.</dd>' +
      '<dt>Replacement</dt><dd>Swapping a course you are already enrolled in for this one. It always needs your confirmation, and both changes happen together or not at all.</dd></dl>');

    html += '<div class="wl-grid">';
    // left: the student's decisions
    html += '<div>';
    html += '<h3 class="wl-h">Your choice</h3>' + consentControl(id, w);
    if (enrolledOpts) {
      html += '<div class="field" style="margin-top:12px"><label for="rep-' + id + '">Replace a course you are already in? <span class="muted">(optional)</span></label><select id="rep-' + id + '" data-change="wl-replace" data-id="' + id + '"><option value="">No — add it alongside my courses</option>' + enrolledOpts + '</select>' +
        '<div class="tiny muted" style="margin-top:4px">' + icon('shield', 12) + ' A replacement is never automatic. You will always see both courses and confirm.</div></div>';
    }
    html += '<h3 class="wl-h">What happens when a seat opens</h3>' + seatFlow(w);
    var hist = w.history;
    html += '<h3 class="wl-h">Notification history</h3><ul class="history">' + (hist.length ? hist.slice(0, 3).map(function (h) {
      return '<li class="' + h.tone + '"><div>' + esc(h.text) + '</div><div class="h-time">' + UI.fmtTime(h.at) + '</div></li>';
    }).join('') : '<li>No events yet.</li>') + '</ul>';
    if (hist.length > 3) html += UI.help('hist-' + id, 'Show ' + (hist.length - 3) + ' earlier notification' + (hist.length - 3 > 1 ? 's' : ''), '<ul class="history">' + hist.slice(3).map(function (h) { return '<li class="' + h.tone + '"><div>' + esc(h.text) + '</div><div class="h-time">' + UI.fmtTime(h.at) + '</div></li>'; }).join('') + '</ul>');
    html += '</div>';
    // right: checks and alternatives
    html += '<div>';
    html += '<h3 class="wl-h">Checks when a seat opens</h3>' + UI.checklist(checks);
    if (conflicts.length) html += '<div class="alert error" style="margin-top:8px">' + icon('alert', 16) + '<div class="grow">Overlaps ' + esc(conflicts.map(function (c) { return L.sec(c).title + ' (' + c + ')'; }).join(', ')) + '. Automatic enrollment would be blocked unless you choose a replacement.</div></div>';
    html += '<h3 class="wl-h">Instead of waiting</h3><p class="tiny muted" style="margin:0 0 6px">Different courses you can take now. Your place in line stays unless you leave.</p>';
    if (backup) html += YSR.altRow(st, backup, 'Your backup course', 'backup');
    alts.filter(function (a) { return a.id !== backup; }).forEach(function (a) { html += YSR.altRow(st, a.id, 'Same requirement · open seat', 'alternative'); });
    if (!backup && !alts.length) html += '<p class="small muted">No open, eligible section for the same requirement right now.</p>';
    html += '<div class="row" style="margin-top:12px;justify-content:flex-end"><button type="button" class="btn danger sm" data-act="wl-leave" data-id="' + id + '">Leave waitlist</button></div>';
    html += '</div></div></section>';
    return html;
  }

  /* V2 (F02): simulator lives in a separate facilitator panel, never among student actions. */
  function facilitatorPanel(st, act) {
    if (!act.length) return '';
    var demoMode = (YSR.Guide && YSR.Guide.active()) || (YSR.Study && YSR.Study.active()) || st.ui.simOpen;
    var html = '<details class="facilitator" id="facilitator"' + (demoMode ? ' open' : '') + '>' +
      '<summary><span class="fac-tag">Facilitator only</span><strong>Demo controls: simulate a seat opening</strong><span class="fac-hint">Not a student action</span></summary>' +
      '<div class="fac-body"><p class="small" style="margin-top:0">Students cannot create seats. These controls stand in for an <strong>institutional event</strong> — another student drops the course — so you can show what the system does next. The same queue and eligibility rules run as in a real vacancy.</p><div class="row">';
    act.forEach(function (id, i) {
      html += '<button type="button" class="btn sm fac-btn" data-act="wl-seat" data-id="' + id + '"' + (i === 0 ? ' data-guide="wl-seat"' : '') + '>' + icon('play', 14) + 'Simulate: a student drops ' + esc(L.sec(id).title) + '</button>';
    });
    if (st.lastSeatEvent && act.indexOf(st.lastSeatEvent.sectionId) >= 0) html += '<button type="button" class="btn sm" data-act="wl-replay">Replay last event (' + esc(st.lastSeatEvent.eventId) + ')</button>';
    html += '</div><p class="tiny muted" style="margin:8px 0 0">Replaying an event is ignored, so it cannot duplicate enrollment or notifications. To add seats instead, use <a href="#/admin">Department Demand</a> (also simulated).</p></div></details>';
    return html;
  }

  YSR.altRow = function (st, id, label, via) {
    var seats = L.seatsAvailable(id, st), e = L.eligibility(id, {}, st), enrolled = L.isEnrolled(id, st);
    var stat = enrolled ? badge('Enrolled', 'green') : seats <= 0 ? badge('Full', 'red') : e.ok ? badge(seats + ' open · eligible', 'green') : badge('Not eligible', 'red');
    return '<div class="opt"><div><div class="tiny muted">' + esc(label) + '</div><div class="course-title small">' + esc(L.sec(id).title) + ' (' + id + ')</div><div class="tiny muted">' + esc(L.scheduleText(id)) + ' · ' + L.sec(id).credits + ' cr</div><div style="margin-top:3px">' + stat + '</div></div>' +
      (!enrolled && seats > 0 && e.ok ? '<button type="button" class="btn sm" data-act="enroll-open" data-id="' + id + '" data-via="' + via + '">' + (via === 'backup' ? 'Use backup instead' : 'Enroll') + '</button>' : '') + '</div>';
  };

  YSR.views.waitlist = {
    title: 'Smart Waitlist',
    render: function (st) {
      var html = '<div class="page-head"><div><div class="eyebrow">Step 4 of 5 · Module C</div><h1>Smart Waitlist</h1><p>Keep your place in line for a full course and decide what happens when a seat opens.</p></div></div>';
      if (st.phase !== 'results') {
        return html + '<div class="card empty">' + icon('queue', 24) + '<p><strong>Opens after allocation results.</strong><br>Submit your mileage bids first.</p><a class="btn primary" href="#/mileage">Go to step 2: Mileage Intelligence</a></div>';
      }
      var keys = Object.keys(st.waitlist);
      var act = keys.filter(function (k) { return active(st.waitlist[k]); });
      var closed = keys.filter(function (k) { return !active(st.waitlist[k]); });

      html += UI.help('wl-how', 'How the Smart Waitlist decides (proposed rules)',
        '<p class="small" style="margin:0">At every vacancy the system re-checks your place in line, prerequisites and restrictions, timetable conflicts, the ' + R.creditLimit + '-credit limit and your automatic-enrollment choice. If everything passes and you chose automatic enrollment, the seat and enrollment are recorded together and you are notified. Otherwise the seat is held and the reason is explained. Replacing an enrolled course always needs your confirmation.</p>', 'page-help');

      if (!act.length) {
        html += '<div class="card empty">' + icon('queue', 24) + '<p>You are not on any active waitlist.</p>' + (Object.keys(st.allocation.results).some(function (k) { return st.allocation.results[k].outcome === 'unsuccessful' && !L.isEnrolled(k, st) && !active(st.waitlist[k]); }) ? '<a class="btn primary" href="#/results">See unsuccessful courses</a>' : '') + '</div>';
      }
      act.forEach(function (id) { html += entryCard(st, id); });
      html += facilitatorPanel(st, act);

      // join another
      var full = D.sections.filter(function (s) { return !L.isEnrolled(s.id, st) && !active(st.waitlist[s.id]) && L.seatsAvailable(s.id, st) <= 0; });
      html += '<div class="grid g2" style="margin-top:14px">';
      html += '<section class="card" aria-labelledby="h-join"><h2 id="h-join" style="margin-bottom:8px">Join another waitlist</h2><p class="small muted" style="margin-top:0">Only full sections have a waitlist.</p>' +
        '<div class="row" style="flex-wrap:nowrap"><label for="join-sel" class="sr-only">Full section</label><select id="join-sel">' + full.map(function (s) { return '<option value="' + s.id + '">' + esc(s.title + ' (' + s.id + ') · ' + L.scheduleText(s.id)) + '</option>'; }).join('') + '</select>' +
        '<button type="button" class="btn primary" data-act="wl-join-sel"' + (full.length ? '' : ' disabled') + '>Join</button></div></section>';
      var opens = L.openAlternatives(st);
      html += '<section class="card" aria-labelledby="h-open"><h2 id="h-open" style="margin-bottom:8px">Open seats you can take now</h2>' +
        (opens.length ? opens.slice(0, 5).map(function (a) { return YSR.altRow(st, a.id, a.outstanding ? 'Covers an outstanding requirement' : 'Open seat · eligible', 'alternative'); }).join('') : '<p class="small muted">No eligible open-seat sections right now (time conflicts or credit limit).</p>') + '</section>';
      html += '</div>';

      if (closed.length) {
        html += '<section class="card" style="margin-top:14px" aria-labelledby="h-closed"><h2 id="h-closed" style="margin-bottom:8px">Closed waitlist entries</h2><div class="table-wrap"><table class="t"><thead><tr><th>Course</th><th>Outcome</th><th>Last event</th><th></th></tr></thead><tbody>' +
          closed.map(function (k) {
            var w = st.waitlist[k];
            var b = w.status === 'enrolled' ? badge('Enrolled', 'green') : w.status === 'declined' ? badge('Seat declined', 'orange') : badge('Left', 'gray');
            var canRejoin = !L.isEnrolled(k, st) && L.seatsAvailable(k, st) <= 0;
            return '<tr><td>' + UI.courseLine(k) + '</td><td>' + b + '</td><td class="small">' + esc(w.history[0] ? w.history[0].text : '') + '</td><td>' + (canRejoin ? '<button type="button" class="btn sm" data-act="wl-join-open" data-id="' + k + '">Rejoin</button>' : '') + '</td></tr>';
          }).join('') + '</tbody></table></div></section>';
      }

      var extra = act.map(function (k) { return { id: k, kind: 'waitlisted' }; });
      html += '<section class="card" style="margin-top:14px" aria-labelledby="h-sync"><div class="card-head"><h2 id="h-sync">Your timetable</h2><span class="sub"><strong>' + L.credits(L.enrolledIds(st)) + '</strong> confirmed credits · updates as soon as enrollment changes</span></div>' + YSR.confirmedTimetable(st, extra) + '</section>';
      return html;
    }
  };

  /* ---------- actions ---------- */
  var acts = YSR.actions = YSR.actions || {};

  function openJoin(id) {
    var st = Store.state, s = L.sec(id);
    if (L.seatsAvailable(id, st) > 0) {
      UI.toast('This section has an open seat — enroll directly instead.', 'info');
      acts['enroll-open']({ getAttribute: function (k) { return k === 'data-id' ? id : 'alternative'; } });
      return;
    }
    var p = predictPosition(st, id);
    var el = L.eligibility(id, {}, st);
    var swaps = L.swapOptions(id, st);
    var problems = el.checks.filter(function (c) { return !c.ok; });
    var enrolledOpts = L.enrolledIds(st).map(function (x) { return '<option value="' + x + '">' + esc(L.sec(x).title + ' (' + x + ')') + '</option>'; }).join('');
    var body = '<p><strong>' + esc(s.title) + ' (' + id + ')</strong><br><span class="small muted">' + esc(L.scheduleText(id)) + ' · ' + s.credits + ' credits · ' + esc(s.prof) + '</span></p>' +
      '<div class="wl-metrics compact">' + UI.metric('Your place in line', '#' + p.pos, 'of ' + p.total, { size: 'lg' }) + UI.metric('Students ahead of you', String(p.pos - 1), '', { size: 'lg' }) + '</div>' +
      '<p class="tiny muted" style="margin:4px 0 8px">' + (p.bid ? 'Your place comes from your ' + p.bid + '-point bid (proposed rule: mileage rank carries into the waitlist).' : 'You join at the end of the line because you did not bid on this section.') + ' It is kept until the waitlist closes.</p>' +
      (problems.length ? '<div class="alert warning">' + icon('alert', 16) + '<div class="grow"><strong>Automatic enrollment would currently be blocked:</strong><ul>' + problems.map(function (c) { return '<li>' + esc(c.label + (c.detail ? ' — ' + c.detail : '')) + '</li>'; }).join('') + '</ul>' + (swaps.length ? 'You can choose a course to replace below.' : '') + '</div></div>' : '') +
      '<div class="divider"></div>' +
      '<fieldset class="consent"><legend>When a seat opens for you</legend>' +
      '<label class="choice"><input type="radio" name="join-consent" id="join-consent-ask" value="ask" checked><span><strong>Ask me first</strong><br><span class="tiny muted">The seat is held for you. Nothing changes until you accept.</span></span></label>' +
      '<label class="choice"><input type="radio" name="join-consent" id="join-consent" value="auto"><span><strong>Enroll me automatically</strong><br><span class="tiny muted">Only if every check passes. You can switch back at any time.</span></span></label></fieldset>' +
      (enrolledOpts ? '<div class="field" style="margin-top:10px"><label for="join-replace">Replace a course you are already in? <span class="muted">(optional — you will always be asked to confirm)</span></label><select id="join-replace"><option value="">No — add it alongside my courses</option>' + enrolledOpts + '</select></div>' : '');
    UI.modal({
      title: 'Join the Smart Waitlist',
      body: body,
      onOpen: function (m) { if (swaps.length === 1 && problems.some(function (c) { return c.key === 'conflict' || c.key === 'credits' || c.key === 'same'; })) { var sel = m.querySelector('#join-replace'); if (sel) sel.value = swaps[0]; } },
      actions: [{ label: 'Cancel' }, {
        label: 'Join waitlist', tone: 'primary', onClick: function (m) {
          var consent = m.querySelector('#join-consent').checked;
          var rep = m.querySelector('#join-replace');
          var r = A.joinWaitlist(id, { consent: consent, replaceId: rep ? rep.value : null });
          if (r.ok) { UI.toast('Joined the waitlist for ' + esc(s.title) + '. You are #' + r.position + ' in line.', 'success'); if (YSR.route() !== 'waitlist') YSR.go('waitlist'); }
          else UI.toast(esc(r.msg), 'error');
        }
      }]
    });
  }
  YSR.openJoinWaitlist = openJoin;
  acts['wl-join-open'] = function (el) { openJoin(el.getAttribute('data-id')); };
  acts['wl-join-sel'] = function () { var s = document.getElementById('join-sel'); if (s && s.value) openJoin(s.value); };

  acts['wl-consent'] = function (el) {
    var id = el.getAttribute('data-id');
    var on = el.type === 'radio' ? el.value === 'auto' : el.checked;
    if (!!Store.state.waitlist[id].consent === on) return;
    var r = A.setConsent(id, on);
    if (r.enrolled === 'enrolled') UI.toast('Automatic enrollment on — you were enrolled in the held seat. Timetable updated.', 'success');
    else UI.toast(on ? 'Automatic enrollment <strong>on</strong>. You will be enrolled when a seat opens, if every check passes.' : 'Automatic enrollment <strong>off</strong>. A seat will be held for you to decide.', 'info');
  };
  acts['wl-replace'] = function (el) { A.setReplace(el.getAttribute('data-id'), el.value); };
  acts['wl-seat'] = function (el) {
    var id = el.getAttribute('data-id');
    var r = A.seatEvent(id, 'drop', 1);
    if (!r.ok) { UI.toast(esc(r.msg), 'error'); return; }
    var w = Store.state.waitlist[id];
    var msg = 'Simulated vacancy ' + r.eventId + '. ';
    if (r.me === 'enrolled') UI.toast(msg + '<strong>You were enrolled automatically.</strong>', 'success');
    else if (r.me === 'offer') UI.toast(msg + '<strong>A seat is held for your decision.</strong>', 'warning');
    else if (r.me === 'blocked') UI.toast(msg + '<strong>Enrollment blocked</strong> — see the reason.', 'error');
    else if (w && w.status === 'waiting') UI.toast(msg + 'The seat went to the student ahead. You are now #' + L.myPosition(id) + ' in line.', 'info');
    else UI.toast(msg, 'info');
  };
  acts['wl-replay'] = function () {
    var ev = Store.state.lastSeatEvent;
    if (!ev) return;
    var r = A.seatEvent(ev.sectionId, ev.kind, ev.n, ev.eventId);
    UI.toast(esc(r.msg || 'Event processed.'), 'info');
  };
  acts['wl-accept'] = function (el) {
    var r = A.acceptOffer(el.getAttribute('data-id'));
    if (r.ok) UI.toast('Enrolled. Timetable and credits updated.', 'success');
    else UI.toast('Enrollment could not be completed — see the reason in the waitlist card.', 'error');
  };
  acts['wl-decline'] = function (el) {
    var id = el.getAttribute('data-id');
    UI.confirm('Decline this seat?', '<p>The held seat in <strong>' + esc(L.sec(id).title) + '</strong> passes to the next student, and this waitlist entry closes.</p><p class="small"><strong>Your current enrollment, saved plan and backups stay exactly as they are.</strong></p>', 'Decline seat', 'danger-solid')
      .then(function (ok) { if (ok) { A.declineOffer(id); UI.toast('Seat declined. Your enrollment is unchanged.', 'info'); } });
  };
  /* V2 (F08): replacement confirmation names both courses side by side and states what Cancel keeps. */
  acts['wl-swap'] = function (el) {
    var id = el.getAttribute('data-id'), rep = el.getAttribute('data-replace');
    var a = L.sec(rep), b = L.sec(id);
    var body = '<div class="cmp">' + courseBox(rep, 'drop', 'You will drop') + '<span class="cmp-arrow" aria-hidden="true">' + icon('arrow', 18) + '</span>' + courseBox(id, 'get', 'You will enroll in') + '</div>' +
      '<ul class="small" style="margin:10px 0 0;padding-left:18px"><li>Both changes happen together. If either cannot succeed, nothing changes.</li><li>Your released seat in ' + esc(a.title) + ' goes to the next student in its line.</li></ul>' +
      '<div class="alert info" style="margin-top:10px">' + icon('shield', 16) + '<div class="grow"><strong>Cancel keeps ' + esc(a.title) + ' (' + rep + ')</strong> and leaves your saved plan unchanged. The held seat stays available until you decide.</div></div>';
    UI.confirm('Confirm course replacement', body, 'Replace ' + rep + ' with ' + id, 'primary')
      .then(function (ok) {
        if (!ok) { UI.toast('Replacement cancelled. You are still enrolled in ' + esc(a.title) + '.', 'info'); return; }
        var r = A.confirmSwap(id, rep);
        if (r.ok) UI.toast('Replacement completed: ' + esc(b.title) + ' replaced ' + esc(a.title) + '. Timetable and credits updated.', 'success'); else UI.toast(esc(r.msg), 'error');
      });
  };
  acts['wl-review'] = function (el) { A.requestReview(el.getAttribute('data-id')); UI.toast('Staff review request recorded (simulated — nothing is sent).', 'info'); };
  acts['wl-leave'] = function (el) {
    var id = el.getAttribute('data-id');
    UI.confirm('Leave this waitlist?', '<p>You will lose your place in line for <strong>' + esc(L.sec(id).title) + '</strong>. If you rejoin later, you join at the back of the line.</p>', 'Leave waitlist', 'danger-solid')
      .then(function (ok) { if (ok) { A.leaveWaitlist(id); UI.toast('You left the waitlist.', 'info'); } });
  };
})(window);
