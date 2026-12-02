/* Screen 2 — Smart Planner (Module A) */
(function (root) {
  'use strict';
  var YSR = root.YSR, UI = YSR.UI, L = YSR.L, A = YSR.A, D = YSR.DATA, R = D.rules, Store = YSR.Store;
  var esc = UI.esc, icon = UI.icon, badge = UI.badge;

  function uniqSorted(arr) { return L.uniq(arr).sort(); }
  var TYPES = uniqSorted(D.sections.map(function (s) { return s.type; }));
  var PROFS = uniqSorted(D.sections.map(function (s) { return s.prof; }));
  var CREDITS = uniqSorted(D.sections.map(function (s) { return String(s.credits); }));

  function matches(s, ui, st) {
    var q = (ui.search || '').trim().toLowerCase();
    if (q) {
      var hay = [s.title, s.code, s.id, s.prof, s.type, L.reqLabels(s.id).join(' ')].join(' ').toLowerCase();
      if (q.split(/\s+/).some(function (w) { return hay.indexOf(w) < 0; })) return false;
    }
    if (ui.type && s.type !== ui.type) return false;
    if (ui.prof && s.prof !== ui.prof) return false;
    if (ui.credits && String(s.credits) !== ui.credits) return false;
    if (ui.day && !s.meetings.some(function (m) { return m.d === ui.day; })) return false;
    if (ui.time === 'am' && !s.meetings.every(function (m) { return L.toMin(m.s) < 720; })) return false;
    if (ui.time === 'pm' && !s.meetings.every(function (m) { return L.toMin(m.s) >= 720; })) return false;
    if (ui.req === 'outstanding') {
      var out = L.reqStatus(st).filter(function (r) { return r.status === 'outstanding'; }).map(function (r) { return r.req.id; });
      if (!s.reqs.some(function (r) { return out.indexOf(r) >= 0; })) return false;
    } else if (ui.req && s.reqs.indexOf(ui.req) < 0) return false;
    return true;
  }

  function courseCard(s, st) {
    var inPlan = st.plan.preferred.indexOf(s.id) >= 0;
    var backupFor = Object.keys(st.plan.backups).filter(function (k) { return st.plan.backups[k] === s.id; })[0];
    var completed = L.isCompleted(s.id);
    var miss = L.prereqMissing(s.id);
    var cf = !inPlan ? L.conflictsWith(s.id, st.plan.preferred) : [];
    var tags = [UI.typeBadge(s.id)];
    L.reqLabels(s.id).forEach(function (r) { tags.push(badge('Satisfies: ' + r, 'green')); });
    if (completed) tags.push(badge('Completed', 'gray'));
    if (miss.length) tags.push(badge('Prerequisite missing', 'red'));
    if (cf.length) tags.push(badge('Overlaps ' + cf.join(', '), 'red'));
    if (backupFor) tags.push(badge('Backup for ' + backupFor, 'blue'));
    var btn;
    var sylBtn = '<button type="button" class="btn sm ghost" data-act="syllabus" data-id="' + s.id + '" aria-label="Course details and syllabus for ' + esc(s.title + ' ' + s.id) + '">' + icon('book', 14) + 'Syllabus</button>';
    if (inPlan) btn = '<button type="button" class="btn sm danger" data-act="plan-remove" data-id="' + s.id + '" aria-label="Remove ' + esc(s.title + ' ' + s.id) + ' from plan">' + icon('minus', 14) + 'Remove</button>';
    else btn = '<button type="button" class="btn sm primary" data-act="plan-add" data-id="' + s.id + '" aria-label="Add ' + esc(s.title + ' ' + s.id) + ' to plan">' + icon('plus', 14) + 'Add</button>';
    return '<article class="ccard' + (inPlan ? ' in-plan' : '') + (completed || miss.length ? ' unavailable' : '') + '" data-sec="' + s.id + '" aria-label="' + esc(s.title + ' section ' + s.sec) + '">' +
      '<div class="top"><div><div class="course-title">' + esc(s.title) + '</div><div class="course-code">' + esc(s.code) + '-' + s.sec + ' · ' + esc(s.prof) + '</div></div>' + (inPlan ? badge('In plan', 'blue') : '') + '</div>' +
      '<div class="meta"><span>' + icon('clock', 12) + ' ' + esc(L.scheduleText(s.id)) + '</span><span>' + s.credits + ' credits</span><span>Cap ' + s.capacity + '</span></div>' +
      '<div class="tags">' + tags.join('') + '</div>' +
      (s.restriction ? '<div class="tiny muted" style="margin-top:6px">' + esc(s.restriction) + '</div>' : '') +
      '<div class="foot"><span class="demand"><strong>' + s.applicants + '</strong> applicants · <strong>' + s.capacity + '</strong> seats ' + UI.sim() + '</span><span class="row" style="gap:6px">' + sylBtn + (st.phase === 'planning' ? btn : '') + '</span></div></article>';
  }

  function catalogHtml(st) {
    var list = D.sections.filter(function (s) { return matches(s, st.ui, st); });
    if (!list.length) return '<div class="empty">No sections match. Try clearing a filter.</div>';
    return '<p class="tiny muted" style="margin:0 2px" aria-live="polite">' + list.length + ' of ' + D.sections.length + ' sections</p>' + list.map(function (s) { return courseCard(s, st); }).join('');
  }

  function select(key, label, opts, val) {
    return '<div class="field"><label for="f-' + key + '">' + label + '</label><select id="f-' + key + '" data-change="filter" data-key="' + key + '">' +
      opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === val ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>';
  }

  function conflictAlerts(st) {
    var pv = L.planValidation(st);
    var html = '';
    pv.pairs.forEach(function (p) {
      var a = L.sec(p[0]), b = L.sec(p[1]);
      var opts = '';
      [p[0], p[1]].forEach(function (id) {
        A.sectionAlternatives(id).forEach(function (alt) {
          opts += '<button type="button" class="btn sm primary" data-act="plan-switch" data-from="' + id + '" data-to="' + alt + '">' + icon('swap', 14) + 'Switch ' + esc(L.sec(id).title) + ' to section ' + L.sec(alt).sec + ' (' + esc(L.scheduleText(alt)) + ')</button>';
        });
      });
      opts += '<button type="button" class="btn sm danger" data-act="plan-remove" data-id="' + p[1] + '">Remove ' + esc(b.title) + ' (' + p[1] + ')</button>';
      opts += '<button type="button" class="btn sm danger" data-act="plan-remove" data-id="' + p[0] + '">Remove ' + esc(a.title) + ' (' + p[0] + ')</button>';
      html += '<div class="alert error" role="alert">' + icon('alert', 16) + '<div class="grow"><strong>Timetable conflict.</strong> ' + esc(a.title) + ' (' + p[0] + ', ' + esc(L.scheduleText(p[0])) + ') overlaps ' + esc(b.title) + ' (' + p[1] + ', ' + esc(L.scheduleText(p[1])) + '). Both cannot be taken. Resolve it before bidding:' +
        '<div class="row" style="margin-top:8px">' + opts + '</div></div></div>';
    });
    if (pv.credits > R.creditLimit) {
      html += '<div class="alert error" role="alert">' + icon('alert', 16) + '<div class="grow"><strong>Credit limit exceeded.</strong> ' + pv.credits + ' planned credits; the modeled limit is ' + R.creditLimit + '. Remove a course before continuing.</div></div>';
    }
    pv.dups.forEach(function (c) {
      html += '<div class="alert error" role="alert">' + icon('alert', 16) + '<div class="grow">Two sections of ' + esc(c) + ' are planned. Keep only one.</div></div>';
    });
    return html;
  }

  function planList(st) {
    var ids = st.plan.preferred;
    if (!ids.length) return '<div class="empty">' + icon('planner', 22) + '<br>No courses yet. Search the catalog and choose <strong>Add</strong>.</div>';
    var pairs = L.planValidation(st).pairs;
    var inConflict = {};
    pairs.forEach(function (p) { inConflict[p[0]] = inConflict[p[1]] = true; });
    return '<div class="plan-list">' + ids.map(function (id) {
      var s = L.sec(id), c = UI.color(id);
      var cands = L.backupCandidates(id, st);
      var cur = st.plan.backups[id] || '';
      var opts = '<option value="">No backup</option>';
      var same = cands.filter(function (x) { return x.sameReq; }), other = cands.filter(function (x) { return !x.sameReq; });
      if (same.length) opts += '<optgroup label="Same requirement">' + same.map(function (x) { return '<option value="' + x.id + '"' + (x.id === cur ? ' selected' : '') + '>' + esc(L.sec(x.id).title + ' (' + x.id + ') · ' + L.scheduleText(x.id)) + '</option>'; }).join('') + '</optgroup>';
      if (other.length) opts += '<optgroup label="Other compatible sections">' + other.map(function (x) { return '<option value="' + x.id + '"' + (x.id === cur ? ' selected' : '') + '>' + esc(L.sec(x.id).title + ' (' + x.id + ')') + '</option>'; }).join('') + '</optgroup>';
      if (cur && !cands.some(function (x) { return x.id === cur; })) opts += '<option value="' + cur + '" selected>' + esc(L.sec(cur).title + ' (' + cur + ') — now incompatible') + '</option>';
      return '<div class="pl-row"><span class="swatch" style="background:' + c[1] + '"></span>' +
        '<div>' + UI.courseLine(id) + '<div class="row" style="margin-top:4px;gap:4px">' + UI.compBadge(id) + (inConflict[id] ? badge('Conflict', 'red') : '') + L.reqLabels(id).map(function (r) { return badge(r, 'green'); }).join('') +
        '<button type="button" class="linkbtn" data-act="syllabus" data-id="' + id + '">' + icon('book', 12) + 'Syllabus</button></div></div>' +
        '<div class="field"><label for="bk-' + id + '">Backup course</label><select id="bk-' + id + '" data-change="set-backup" data-id="' + id + '">' + opts + '</select></div>' +
        (st.phase === 'planning' ? '<button type="button" class="btn sm danger" data-act="plan-remove" data-id="' + id + '" aria-label="Remove ' + esc(s.title) + '">' + icon('trash', 14) + '</button>' : '<span></span>') +
        '</div>';
    }).join('') + '</div>';
  }

  YSR.views.planner = {
    title: 'Smart Planner',
    render: function (st) {
      var ui = st.ui;
      var pv = L.planValidation(st);
      var ids = st.plan.preferred;
      var pairs = pv.pairs, inConflict = {};
      pairs.forEach(function (p) { inConflict[p[0]] = inConflict[p[1]] = true; });
      var locked = st.phase !== 'planning';
      // V2 (F01): after allocation, enrolled sections are drawn as confirmed; others stay preferred
      var items = ids.map(function (id) { return { id: id, kind: locked && L.isEnrolled(id, st) ? 'confirmed' : 'planned', conflict: !!inConflict[id] }; });
      var backupIds = Object.keys(st.plan.backups).map(function (k) { return st.plan.backups[k]; });
      if (ui.showBackups) backupIds.forEach(function (b) { items.push({ id: b, kind: L.isEnrolled(b, st) ? 'confirmed' : 'backup' }); });

      var html = '<div class="page-head"><div><div class="eyebrow">Step 1 of 5 · Module A</div><h1>Smart Planner</h1><p>Find courses, build a conflict-free week and add a backup for risky courses.</p></div>' +
        '<div class="row">' + (locked ? '<a class="btn primary lg" href="#/results">View results ' + icon('arrow', 16) + '</a>' : '<button type="button" class="btn primary lg" data-act="to-mileage" data-guide="to-mileage">Continue to mileage ' + icon('arrow', 16) + '</button>') + '</div></div>';

      if (locked) {
        html += '<div class="alert info" style="margin-bottom:14px">' + icon('info', 16) + '<div class="grow"><strong>Plan locked — bids submitted.</strong> Change enrollment in <a href="#/results">Results</a> or the <a href="#/waitlist">Smart Waitlist</a>.</div></div>';
      }

      html += '<div class="planner">';
      // left: catalog
      html += '<section class="card catalog" aria-labelledby="h-cat"><div class="cat-head"><h2 id="h-cat">Course catalog ' + UI.sim('Fictional sections') + '</h2>' +
        '<div class="field" style="margin-top:8px" data-guide="catalog-search"><label for="cat-search" class="sr-only">Search courses</label><input id="cat-search" type="search" placeholder="Search title, code, professor, requirement…" value="' + esc(ui.search) + '" data-input="search" autocomplete="off"></div>' +
        '<div class="filters">' +
        select('type', 'Course type', [['', 'All types']].concat(TYPES.map(function (t) { return [t, t]; })), ui.type) +
        select('req', 'Requirement', [['', 'Any'], ['outstanding', 'Outstanding only']].concat(D.requirements.map(function (r) { return [r.id, r.short]; })), ui.req) +
        select('prof', 'Professor', [['', 'All professors']].concat(PROFS.map(function (p) { return [p, p]; })), ui.prof) +
        select('credits', 'Credits', [['', 'Any']].concat(CREDITS.map(function (c) { return [c, c + ' credits']; })), ui.credits) +
        select('day', 'Day', [['', 'Any day']].concat(D.days.map(function (d) { return [d, d]; })), ui.day) +
        select('time', 'Time', [['', 'Any time'], ['am', 'Morning only'], ['pm', 'Afternoon only']], ui.time) +
        '</div>' + ((ui.search || ui.type || ui.prof || ui.credits || ui.day || ui.time || ui.req) ? '<button type="button" class="btn sm ghost" style="margin-top:6px" data-act="clear-filters">Clear filters</button>' : '') +
        '</div><div class="cat-list" id="cat-list" data-guide="catalog-list">' + catalogHtml(st) + '</div></section>';

      // main
      html += '<div class="stack" style="min-width:0">';
      html += conflictAlerts(st);
      // V2 (F01): prominent backup visibility switch beside the timetable; view-only, never edits the plan
      var nb = backupIds.length;
      var kinds = ['planned'];
      if (locked && ids.some(function (id) { return L.isEnrolled(id, st); })) kinds = ['confirmed', 'planned'];
      if (nb) kinds.push('backup');
      var bkNote = !nb ? 'No backups saved yet.' : ui.showBackups ? nb + ' backup' + (nb > 1 ? 's' : '') + ' shown with a dashed border.' : '<strong>' + nb + ' backup' + (nb > 1 ? 's' : '') + ' hidden from view</strong> — still saved in your plan.';
      html += '<section class="card" aria-labelledby="h-tt"><div class="card-head tt-head-row"><h2 id="h-tt">Weekly timetable</h2>' +
        '<div class="bk-toggle" data-guide="backup-toggle"><label class="switch"><input type="checkbox" id="toggle-backups" data-change="toggle-backups"' + (ui.showBackups ? ' checked' : '') + (nb ? '' : ' disabled') + ' aria-describedby="bk-note"><span class="track"></span><span>Show backup courses' + (nb ? ' (' + nb + ')' : '') + '</span></label>' +
        '<div class="bk-note" id="bk-note">' + bkNote + '</div></div></div>' +
        UI.timetable(items, { label: 'Planned weekly timetable', legendKinds: kinds, markConfirmed: locked, labels: { backup: ui.showBackups ? 'Backup (not bid on)' : 'Backup — hidden' } }) + '</section>';
      html += '<section class="card" aria-labelledby="h-sel" data-guide="selected-list"><div class="card-head"><h2 id="h-sel">Selected courses</h2>' +
        '<div class="totals">' + UI.metric('Planned credits', pv.credits + ' / ' + R.creditLimit, 'credits', { tone: pv.credits > R.creditLimit ? 'bad' : '', size: 'inline' }) +
        (ids.length ? (pv.ok ? badge('Plan valid', 'green') : badge(pv.errors.length + ' issue' + (pv.errors.length > 1 ? 's' : '') + ' to fix', 'red')) : '') + '</div></div>' +
        planList(st) + '</section>';
      html += '</div>';

      // right
      var reqs = L.reqStatus(st);
      var missing = reqs.filter(function (r) { return r.status === 'outstanding'; });
      var alts = L.plannerAlternatives(st);
      html += '<div class="side-right stack">';
      html += '<section class="card" aria-labelledby="h-rq"><div class="card-head"><h2 id="h-rq">Requirements</h2>' + UI.sim('Modeled') + '</div>' + YSR.reqListHtml(st) + '</section>';
      html += '<section class="card" aria-labelledby="h-miss"><h2 id="h-miss" style="margin-bottom:8px">Missing requirements</h2>' +
        (missing.length ? '<ul class="req-list">' + missing.map(function (r) {
          return '<li class="req-outstanding"><span class="req-ic">' + icon('alert', 13) + '</span><span style="flex:1">' + esc(r.req.short) + '</span><button type="button" class="btn sm" data-act="filter-req" data-req="' + r.req.id + '">Show courses</button></li>';
        }).join('') + '</ul>' : '<div class="alert success">' + icon('check', 16) + '<div>Every modeled requirement is covered by your plan or enrollment.</div></div>') + '</section>';
      html += '<section class="card" aria-labelledby="h-bk"><h2 id="h-bk" style="margin-bottom:8px">Preferred &amp; backup courses</h2>' +
        '<p class="small muted" style="margin-top:0">Backups are not bid on. They are ready if a preferred course fails.</p>' +
        (Object.keys(st.plan.backups).length ? '<ul class="req-list">' + Object.keys(st.plan.backups).map(function (k) {
          var b = st.plan.backups[k];
          return '<li><span class="req-ic" style="background:var(--info-bg);color:var(--blue)">' + icon('layers', 12) + '</span><span style="flex:1"><strong>' + esc(L.sec(b).title) + '</strong> (' + b + ')<br><span class="req-by">Backup for ' + esc(L.sec(k).title) + ' (' + k + ')</span></span></li>';
        }).join('') + '</ul>' : '<p class="small muted">None yet. Use the <em>Backup course</em> menu under Selected courses.</p>') + '</section>';
      html += '<section class="card" aria-labelledby="h-alt"><h2 id="h-alt" style="margin-bottom:8px">Fits your week: missing requirements</h2>' +
        (alts.length ? alts.map(function (a) {
          return '<div class="opt"><div><div class="course-title small">' + esc(L.sec(a.id).title) + ' (' + a.id + ')</div><div class="tiny muted">' + esc(L.scheduleText(a.id)) + ' · ' + esc(a.req.short) + '</div></div>' +
            (st.phase === 'planning' ? '<button type="button" class="btn sm" data-act="plan-add" data-id="' + a.id + '">' + icon('plus', 14) + 'Add</button>' : '') + '</div>';
        }).join('') : '<p class="small muted">No conflict-free sections for missing requirements right now.</p>') + '</section>';
      html += '</div></div>';
      return html;
    },
    patchCatalog: function () {
      var el = document.getElementById('cat-list');
      if (el) el.innerHTML = catalogHtml(Store.state);
    }
  };

  /* ---------- V2 (F06): course details & mock syllabus ---------- */
  function syllabusBody(id, st) {
    var y = L.syllabus(id), c = y.content;
    var fact = function (k, v) { return '<div><dt>' + esc(k) + '</dt><dd>' + v + '</dd></div>'; };
    var html = '<div class="alert warning mock-note" role="note">' + icon('alert', 16) + '<div class="grow"><strong>Mock syllabus.</strong> Fictional content written for this prototype — not an official Yonsei University syllabus.</div></div>';
    html += '<dl class="facts">' +
      fact('Course', esc(y.code + '-' + y.sec)) + fact('Credits', y.credits + ' credits') + fact('Classification', esc(y.type)) +
      fact('Counts toward', esc(y.reqs.join(', ') || 'Elective (no modeled requirement)')) + fact('Schedule', esc(y.schedule)) +
      fact('Instructor', esc(y.prof)) + fact('Room', esc(y.room)) + fact('Prerequisites', esc(y.prereq.join(', ') || 'None')) + '</dl>';
    if (!y.available) {
      return html + '<div class="syl-unavailable" role="status">' + icon('book', 22) + '<div><strong>Syllabus unavailable</strong><p class="small muted" style="margin:2px 0 0">No mock syllabus was prepared for this course. The prototype does not generate syllabus content. In a production system, syllabi would come from the university\'s authorised course records.</p></div></div>';
    }
    var total = c.assessment.reduce(function (t, a) { return t + a[1]; }, 0);
    html += '<h3 class="syl-h">Overview</h3><p>' + esc(c.overview) + '</p>';
    html += '<div class="syl-cols"><div><h3 class="syl-h">Learning objectives</h3><ul class="syl-list">' + c.objectives.map(function (o) { return '<li>' + esc(o) + '</li>'; }).join('') + '</ul>' +
      '<h3 class="syl-h">Main topics</h3><div class="row" style="gap:6px">' + c.topics.map(function (t) { return badge(t, 'gray'); }).join('') + '</div></div>' +
      '<div><h3 class="syl-h">Assessment</h3><table class="t syl-assess"><tbody>' + c.assessment.map(function (a) {
        return '<tr><td>' + esc(a[0]) + '</td><td class="num"><strong>' + a[1] + '%</strong></td><td class="bar-cell" aria-hidden="true"><span style="width:' + a[1] + '%"></span></td></tr>';
      }).join('') + '<tr class="tot"><td>Total</td><td class="num"><strong>' + total + '%</strong></td><td></td></tr></tbody></table></div></div>';
    html += '<h3 class="syl-h">Weekly outline</h3><table class="t syl-weeks"><thead><tr><th>Weeks</th><th>Topic</th></tr></thead><tbody>' +
      c.weeks.map(function (w) { return '<tr><td class="nowrap">' + esc(w[0]) + '</td><td>' + esc(w[1]) + '</td></tr>'; }).join('') + '</tbody></table>';
    return html;
  }
  YSR.openSyllabus = function (id) {
    var st = Store.state, s = L.sec(id);
    if (!s) return;
    var canAdd = st.phase === 'planning' && st.plan.preferred.indexOf(id) < 0 && !L.isCompleted(id) && !L.prereqMissing(id).length;
    var actions = [{ label: 'Close' }];
    if (canAdd) actions.push({ label: 'Add to plan', tone: 'primary', onClick: function () { acts['plan-add']({ getAttribute: function () { return id; } }); } });
    UI.modal({ title: s.title + ' — course details', titleTag: ' <span class="sim">Mock syllabus</span>', wide: true, body: syllabusBody(id, st), actions: actions });
  };

  /* ---------- actions ---------- */
  var acts = YSR.actions = YSR.actions || {};
  acts['syllabus'] = function (el) { YSR.openSyllabus(el.getAttribute('data-id')); };
  acts['search'] = function (el) {
    A.setUi({ search: el.value }, true);
    YSR.views.planner.patchCatalog();
    if (YSR.Guide) YSR.Guide.render();
  };
  acts['filter'] = function (el) { var p = {}; p[el.getAttribute('data-key')] = el.value; A.setUi(p); };
  acts['clear-filters'] = function () { A.setUi({ search: '', type: '', prof: '', credits: '', day: '', time: '', req: '' }); };
  acts['filter-req'] = function (el) { A.setUi({ search: '', type: '', prof: '', credits: '', day: '', time: '', req: el.getAttribute('data-req') }); var c = document.getElementById('cat-list'); if (c) c.scrollIntoView({ block: 'nearest' }); };
  acts['toggle-backups'] = function (el) { A.setUi({ showBackups: el.checked }); };

  acts['plan-add'] = function (el) {
    var id = el.getAttribute('data-id');
    var r = A.addToPlan(id);
    var s = L.sec(id);
    if (!r.ok && r.sameCourse) {
      UI.modal({
        title: 'Another section is already planned',
        body: '<p>' + esc(r.msg) + '</p><p class="small muted">Section ' + L.sec(r.sameCourse).sec + ': ' + esc(L.scheduleText(r.sameCourse)) + '<br>Section ' + s.sec + ': ' + esc(L.scheduleText(id)) + '</p>',
        actions: [{ label: 'Keep current section' }, { label: 'Switch to section ' + s.sec, tone: 'primary', onClick: function () { A.switchSection(r.sameCourse, id); UI.toast('Switched to ' + id + '.', 'success'); } }]
      });
      return;
    }
    if (!r.ok) { UI.toast(esc(r.msg), 'error'); return; }
    if (r.conflicts && r.conflicts.length) UI.toast('<strong>Conflict detected.</strong> ' + esc(s.title) + ' overlaps ' + esc(r.conflicts.map(function (c) { return L.sec(c).title; }).join(', ')) + '. See the resolution options above the timetable.', 'error');
    else if (r.overCredits) UI.toast('Added, but your plan now exceeds ' + R.creditLimit + ' credits.', 'warning');
    else UI.toast('Added ' + esc(s.title) + ' (' + id + ') to your plan.', 'success');
  };
  acts['plan-remove'] = function (el) {
    var id = el.getAttribute('data-id');
    var r = A.removeFromPlan(id);
    if (!r.ok) UI.toast(esc(r.msg), 'error'); else UI.toast('Removed ' + esc(L.sec(id).title) + ' (' + id + ').', 'info');
  };
  acts['plan-switch'] = function (el) {
    var from = el.getAttribute('data-from'), to = el.getAttribute('data-to');
    var r = A.switchSection(from, to);
    if (r.ok) UI.toast('Switched to ' + to + ' (' + esc(L.scheduleText(to)) + '). Conflict resolved.', 'success');
    else UI.toast(esc(r.msg), 'error');
  };
  acts['set-backup'] = function (el) {
    var r = A.setBackup(el.getAttribute('data-id'), el.value);
    if (!r.ok) UI.toast(esc(r.msg), 'error');
    else if (el.value) UI.toast('Backup linked: ' + esc(L.sec(el.value).title) + ' for ' + esc(L.sec(el.getAttribute('data-id')).title) + '.', 'success');
  };
  acts['to-mileage'] = function () {
    var st = Store.state;
    var pv = L.planValidation(st);
    if (st.phase === 'planning' && !pv.ok) {
      YSR.bus.emit('validation', { kind: 'plan-transfer' });
      UI.modal({
        title: 'Resolve your plan first',
        body: '<p>Your plan must be valid before it moves to the mileage bid sheet:</p><ul>' + pv.errors.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>',
        actions: [{ label: 'Back to planner', tone: 'primary' }]
      });
      return;
    }
    if (st.phase === 'planning') UI.toast(st.plan.preferred.length + ' course(s) transferred to your bid sheet. No re-entry needed.', 'success');
    YSR.go('mileage');
  };
})(window);
