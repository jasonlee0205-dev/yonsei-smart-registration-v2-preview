/*
 * Yonsei Smart Registration — shared state, business rules and actions.
 * One store is shared by all three modules (Smart Planner, Mileage
 * Intelligence, Smart Waitlist), the Final Schedule and the admin view.
 * Credits, timetables and requirement coverage are always derived from IDs.
 */
(function (root) {
  'use strict';
  var YSR = (root.YSR = root.YSR || {});
  var D = YSR.DATA;
  var R = D.rules;
  var STORAGE_KEY = 'ysr_state_v1';

  /* ---------------- event bus ---------------- */
  var handlers = {};
  var bus = {
    on: function (t, f) { (handlers[t] = handlers[t] || []).push(f); },
    emit: function (t, p) {
      (handlers[t] || []).forEach(function (f) {
        try { f(p); } catch (e) { if (root.console) console.error(e); }
      });
    }
  };
  YSR.bus = bus;

  /* ---------------- storage (falls back to memory) ---------------- */
  var memory = {};
  var storage = {
    get: function (k) {
      try { if (root.localStorage) return root.localStorage.getItem(k); } catch (e) { /* ignore */ }
      return memory[k] || null;
    },
    set: function (k, v) {
      try { if (root.localStorage) { root.localStorage.setItem(k, v); return; } } catch (e) { /* ignore */ }
      memory[k] = v;
    },
    del: function (k) {
      try { if (root.localStorage) { root.localStorage.removeItem(k); return; } } catch (e) { /* ignore */ }
      delete memory[k];
    }
  };
  YSR.storage = storage;

  /* ---------------- catalog helpers ---------------- */
  var byId = {};
  D.sections.forEach(function (s) { byId[s.id] = s; });
  var reqById = {};
  D.requirements.forEach(function (r) { reqById[r.id] = r; });

  function sec(id) { return byId[id]; }
  function toMin(t) { var p = t.split(':'); return (+p[0]) * 60 + (+p[1]); }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

  function overlaps(a, b) {
    var A = sec(a), B = sec(b);
    if (!A || !B || a === b) return false;
    return A.meetings.some(function (m) {
      return B.meetings.some(function (n) {
        return m.d === n.d && toMin(m.s) < toMin(n.e) && toMin(n.s) < toMin(m.e);
      });
    });
  }
  function conflictsWith(id, ids) {
    return ids.filter(function (o) { return o !== id && overlaps(id, o); });
  }
  function conflictPairs(ids) {
    var out = [];
    for (var i = 0; i < ids.length; i++) {
      for (var j = i + 1; j < ids.length; j++) {
        if (overlaps(ids[i], ids[j])) out.push([ids[i], ids[j]]);
      }
    }
    return out;
  }
  function credits(ids) {
    return ids.reduce(function (t, id) { return t + (sec(id) ? sec(id).credits : 0); }, 0);
  }
  function isCompleted(id) { return D.student.completedCodes.indexOf(sec(id).code) >= 0; }
  function prereqMissing(id) {
    return (sec(id).prereq || []).filter(function (c) { return D.student.completedCodes.indexOf(c) < 0; });
  }
  function sameCourseIn(id, ids) {
    var code = sec(id).code;
    return ids.filter(function (o) { return o !== id && sec(o).code === code; });
  }
  function scheduleText(id) {
    var s = sec(id);
    var groups = {};
    s.meetings.forEach(function (m) {
      var k = m.s + '–' + m.e;
      (groups[k] = groups[k] || []).push(m.d);
    });
    return Object.keys(groups).map(function (k) { return groups[k].join('/') + ' ' + k; }).join(', ');
  }
  function reqLabels(id) {
    return sec(id).reqs.map(function (r) { return reqById[r].short; });
  }
  function competition(id) {
    var s = sec(id);
    var ratio = s.applicants / s.capacity;
    var level = ratio >= 1.8 ? 'high' : ratio >= 1.0 ? 'moderate' : 'low';
    var label = level === 'high' ? 'High competition' : level === 'moderate' ? 'Moderate competition' : 'Low competition';
    return { ratio: ratio, level: level, label: label };
  }
  /* Illustrative risk category — compares a bid with simulated historical cutoffs. Never a guarantee. */
  function risk(id, bid) {
    var s = sec(id);
    var lo = Math.min(s.hist[0], s.hist[1]);
    var hi = Math.max(s.hist[0], s.hist[1]);
    var comp = competition(id);
    if (comp.level === 'low' && bid >= 0 && hi <= 8) {
      return { level: 'lower', label: 'Lower risk (illustrative)', text: 'Simulated demand is below capacity and past cutoffs were low. Outcomes can still change if demand rises.' };
    }
    if (bid > hi) {
      return { level: 'lower', label: 'Lower risk (illustrative)', text: 'Your bid is above both simulated past cutoffs (' + lo + '–' + hi + '). Past cutoffs do not guarantee a seat; ties and priority criteria still apply.' };
    }
    if (bid >= lo) {
      return { level: 'uncertain', label: 'Uncertain (illustrative)', text: 'Your bid is within the range of simulated past cutoffs (' + lo + '–' + hi + '). The result depends on this term\'s demand.' };
    }
    return { level: 'higher', label: 'Higher risk (illustrative)', text: 'Your bid is below both simulated past cutoffs (' + lo + '–' + hi + '). Prepare a backup or waitlist plan.' };
  }

  /* ---------------- state ---------------- */
  function seedState() {
    var sections = {};
    D.sections.forEach(function (s) {
      sections[s.id] = { capacity: s.capacity, othersEnrolled: 0, queue: [] };
    });
    return {
      version: 1,
      phase: 'planning',               // planning -> results
      plan: { preferred: [], backups: {} },
      bids: {},
      allocation: null,
      sections: sections,
      enrolled: [],                    // [{id, via, at}]
      waitlist: {},                    // sectionId -> entry
      notifications: [{
        id: 'N-welcome', key: 'welcome', at: Date.now(), tone: 'info', read: false,
        title: 'Semester planning is open (simulated)',
        body: 'Start in the Smart Planner: build a conflict-free plan and link backups before mileage bidding.'
      }],
      processedEvents: [],
      lastSeatEvent: null,
      seq: 0,
      final: { verified: false, at: null },
      flags: { conflictSeen: false, invalidBidSeen: false, consentChanged: false, visited: {} },
      ui: { search: '', type: '', prof: '', credits: '', day: '', time: '', req: '', showBackups: true },
      adminLog: []
    };
  }

  var Store = {
    state: null,
    listeners: [],
    init: function () {
      var raw = storage.get(STORAGE_KEY);
      var st = null;
      if (raw) { try { st = JSON.parse(raw); } catch (e) { st = null; } }
      this.state = st && st.version === 1 ? st : seedState();
      return this.state;
    },
    save: function () { storage.set(STORAGE_KEY, JSON.stringify(this.state)); },
    commit: function (silent) {
      this.save();
      if (!silent) this.listeners.forEach(function (f) { f(); });
    },
    subscribe: function (f) { this.listeners.push(f); },
    reset: function () { this.state = seedState(); this.commit(); }
  };
  YSR.Store = Store;
  function S() { return Store.state; }

  /* ---------------- derived selectors ---------------- */
  function enrolledIds(st) { st = st || S(); return st.enrolled.map(function (e) { return e.id; }); }
  function isEnrolled(id, st) { return enrolledIds(st).indexOf(id) >= 0; }

  function reqStatus(st) {
    st = st || S();
    var enr = enrolledIds(st);
    var plan = st.plan.preferred;
    return D.requirements.map(function (r) {
      var conf = enr.filter(function (id) { return r.codes.indexOf(sec(id).code) >= 0; });
      var pl = plan.filter(function (id) { return r.codes.indexOf(sec(id).code) >= 0; });
      var status = conf.length ? 'confirmed' : (st.phase === 'planning' && pl.length) ? 'planned' : 'outstanding';
      return { req: r, status: status, confirmedBy: conf, plannedBy: pl };
    });
  }

  function planValidation(st) {
    st = st || S();
    var ids = st.plan.preferred;
    var pairs = conflictPairs(ids);
    var cr = credits(ids);
    var dups = [];
    ids.forEach(function (id) {
      var o = sameCourseIn(id, ids);
      if (o.length && dups.indexOf(sec(id).code) < 0) dups.push(sec(id).code);
    });
    var errors = [];
    if (!ids.length) errors.push('Add at least one course to your plan.');
    pairs.forEach(function (p) {
      errors.push('Timetable conflict: ' + sec(p[0]).title + ' (' + p[0] + ') overlaps ' + sec(p[1]).title + ' (' + p[1] + ').');
    });
    if (cr > R.creditLimit) errors.push('Planned credits (' + cr + ') exceed the ' + R.creditLimit + '-credit limit.');
    dups.forEach(function (c) { errors.push('Two sections of the same course (' + c + ') are planned. Keep only one.'); });
    return { ok: errors.length === 0, errors: errors, pairs: pairs, credits: cr, dups: dups };
  }

  function parseBid(raw) {
    if (raw === undefined || raw === null) raw = '0';
    raw = String(raw).trim();
    if (raw === '') return { ok: false, msg: 'Enter a whole number (0 or more).' };
    if (!/^-?\d+(\.\d+)?$/.test(raw)) return { ok: false, msg: 'Enter numbers only.' };
    var n = Number(raw);
    if (!Number.isInteger(n)) return { ok: false, msg: 'Whole numbers only.' };
    if (n < 0) return { ok: false, msg: 'Bids cannot be negative.' };
    if (n > R.maxPerCourse) return { ok: false, msg: 'Maximum ' + R.maxPerCourse + ' points per course.' };
    return { ok: true, n: n };
  }

  function bidValidation(st) {
    st = st || S();
    var ids = st.plan.preferred;
    var rowErrors = {};
    var total = 0, at36 = 0;
    ids.forEach(function (id) {
      var p = parseBid(st.bids[id]);
      if (!p.ok) rowErrors[id] = p.msg;
      else { total += p.n; if (p.n === R.maxPerCourse) at36++; }
    });
    var errors = [];
    var nRow = Object.keys(rowErrors).length;
    if (nRow) errors.push(nRow + ' course' + (nRow > 1 ? 's have' : ' has') + ' an invalid entry.');
    if (at36 > R.maxAtCap) errors.push('Only one course may receive the maximum ' + R.maxPerCourse + ' points (currently ' + at36 + ').');
    if (total > R.budget) errors.push('Total allocation (' + total + ') exceeds your ' + R.budget + '-point budget by ' + (total - R.budget) + '.');
    var pv = planValidation(st);
    if (!pv.ok) errors.push('Your plan has unresolved issues. Fix them in the Smart Planner first.');
    return { ok: errors.length === 0, errors: errors, rowErrors: rowErrors, total: total, remaining: R.budget - total, at36: at36, planOk: pv.ok };
  }

  function rtSec(id, st) { return (st || S()).sections[id]; }
  function offerHeld(id, st) {
    var w = (st || S()).waitlist[id];
    return !!(w && w.status === 'offer');
  }
  function seatsAvailable(id, st) {
    st = st || S();
    var rt = rtSec(id, st);
    if (st.phase === 'planning') return rt.capacity;
    return rt.capacity - rt.othersEnrolled - (isEnrolled(id, st) ? 1 : 0) - (offerHeld(id, st) ? 1 : 0);
  }
  function enrolledCount(id, st) {
    st = st || S();
    return rtSec(id, st).othersEnrolled + (isEnrolled(id, st) ? 1 : 0);
  }
  function myPosition(id, st) {
    var q = rtSec(id, st).queue;
    for (var i = 0; i < q.length; i++) if (q[i].who === 'ME') return i + 1;
    return null;
  }

  /* V2 (F06): read-only mock syllabus lookup. Never mutates state; returns
     available:false when no mock syllabus exists (content is never generated). */
  function syllabus(id) {
    var s = sec(id);
    if (!s) return null;
    var syl = (D.syllabi || {})[s.code] || null;
    return {
      id: s.id, code: s.code, sec: s.sec, title: s.title, prof: s.prof, credits: s.credits,
      type: s.type, room: s.room, schedule: scheduleText(id), reqs: reqLabels(id),
      prereq: (s.prereq || []).map(function (c) {
        var m = D.sections.filter(function (x) { return x.code === c; })[0];
        return m ? m.title + ' (' + c + ')' : c;
      }),
      available: !!syl, content: syl
    };
  }

  /* V2 (F05): registration workflow stages derived from shared state (read-only). */
  function workflow(st) {
    st = st || S();
    var pv = planValidation(st);
    var results = st.phase === 'results';
    var res = results && st.allocation ? st.allocation.results : {};
    var failed = Object.keys(res).filter(function (id) { return res[id].outcome === 'unsuccessful'; });
    var activeWl = Object.keys(st.waitlist).filter(function (k) { var w = st.waitlist[k]; return w.status === 'waiting' || w.status === 'offer'; });
    var offers = activeWl.filter(function (k) { return st.waitlist[k].status === 'offer'; });
    var rs = reqStatus(st);
    var unrecovered = failed.filter(function (id) {
      if (isEnrolled(id, st) || activeWl.indexOf(id) >= 0) return false;
      return !sec(id).reqs.every(function (r) { return rs.some(function (x) { return x.req.id === r && x.status === 'confirmed'; }); });
    });
    var n = st.plan.preferred.length;
    var enrCr = credits(enrolledIds(st));
    var stages = [
      { key: 'planner', label: 'Plan courses',
        status: results ? 'done' : !n ? 'todo' : pv.ok ? 'ready' : 'issue',
        note: results ? credits(st.plan.preferred) + ' credits planned' : !n ? 'Add courses' : pv.ok ? credits(st.plan.preferred) + ' credits · ready' : pv.errors.length + ' issue' + (pv.errors.length > 1 ? 's' : '') + ' to fix' },
      { key: 'mileage', label: 'Bid mileage',
        status: results ? 'done' : n && pv.ok ? 'todo' : 'waiting',
        note: results ? 'Bids submitted' : n && pv.ok ? 'Allocate ' + R.budget + ' points' : 'Needs a valid plan' },
      { key: 'results', label: 'Check results',
        status: !results ? 'locked' : st.flags.visited.results ? 'done' : 'todo',
        note: !results ? 'After bidding' : enrCr + ' credits confirmed' },
      { key: 'waitlist', label: 'Recover via waitlist',
        status: !results ? 'locked' : offers.length ? 'action' : activeWl.length ? 'progress' : unrecovered.length ? 'todo' : failed.length ? 'done' : 'skip',
        note: !results ? 'After results' : offers.length ? 'Seat held — decide' : activeWl.length ? activeWl.map(function (k) { return '#' + myPosition(k, st) + ' for ' + k; }).join(', ') : unrecovered.length ? unrecovered.length + ' course' + (unrecovered.length > 1 ? 's' : '') + ' to recover' : failed.length ? 'Recovered' : 'Not needed' },
      { key: 'final', label: 'Verify schedule',
        status: st.final.verified ? 'done' : !results ? 'locked' : 'todo',
        note: st.final.verified ? 'Verified' : !results ? 'Last step' : 'Ready to verify' }
    ];
    return { stages: stages, failed: failed, unrecovered: unrecovered, offers: offers, active: activeWl };
  }

  /* Eligibility for enrolling in a section, against CONFIRMED enrollment. */
  function eligibility(id, opts, st) {
    st = st || S();
    opts = opts || {};
    var s = sec(id);
    var enr = enrolledIds(st).filter(function (x) { return x !== opts.excludeId; });
    var checks = [];
    var already = enr.indexOf(id) >= 0;
    checks.push({ key: 'dup', label: 'Not already enrolled in this section', ok: !already });
    var comp = isCompleted(id);
    var miss = prereqMissing(id);
    checks.push({
      key: 'prereq', label: 'Prerequisites and restrictions',
      ok: !comp && !miss.length,
      detail: comp ? 'Already completed in the modeled record.' : miss.length ? 'Missing prerequisite: ' + miss.join(', ') + '.' : 'No restriction applies.'
    });
    var same = sameCourseIn(id, enr);
    checks.push({
      key: 'same', label: 'No other section of the same course',
      ok: !same.length, detail: same.length ? 'Already enrolled in ' + same.join(', ') + '.' : ''
    });
    var cf = conflictsWith(id, enr);
    checks.push({
      key: 'conflict', label: 'No timetable conflict with confirmed courses',
      ok: !cf.length, detail: cf.length ? 'Overlaps ' + cf.map(function (c) { return sec(c).title + ' (' + c + ')'; }).join(', ') + '.' : ''
    });
    var after = credits(enr) + s.credits;
    checks.push({
      key: 'credits', label: 'Within the ' + R.creditLimit + '-credit limit',
      ok: after <= R.creditLimit, detail: 'Confirmed credits after enrollment: ' + after + ' / ' + R.creditLimit + '.'
    });
    var ok = checks.every(function (c) { return c.ok; });
    return { ok: ok, checks: checks, conflictIds: cf, sameIds: same, creditsAfter: after };
  }

  /* Enrolled courses whose removal would make enrollment in `id` possible (for explicit swaps). */
  function swapOptions(id, st) {
    st = st || S();
    return enrolledIds(st).filter(function (x) {
      return eligibility(id, { excludeId: x }, st).ok;
    });
  }

  /* Planner: candidate backups for a planned course. */
  function backupCandidates(primaryId, st) {
    st = st || S();
    var others = st.plan.preferred.filter(function (x) { return x !== primaryId; });
    var p = sec(primaryId);
    var list = D.sections.filter(function (s) {
      if (s.id === primaryId) return false;
      if (st.plan.preferred.indexOf(s.id) >= 0) return false;
      if (isCompleted(s.id) || prereqMissing(s.id).length) return false;
      if (sameCourseIn(s.id, others).length) return false;
      if (conflictsWith(s.id, others).length) return false;
      return true;
    }).map(function (s) {
      var sameReq = s.reqs.some(function (r) { return p.reqs.indexOf(r) >= 0; });
      var sameCourse = s.code === p.code;
      return { id: s.id, sameReq: sameReq || sameCourse, sameCourse: sameCourse, comp: competition(s.id) };
    });
    list.sort(function (a, b) {
      if (a.sameReq !== b.sameReq) return a.sameReq ? -1 : 1;
      return a.comp.ratio - b.comp.ratio;
    });
    return list;
  }

  /* Planner: sections that satisfy outstanding requirements and fit the current plan. */
  function plannerAlternatives(st) {
    st = st || S();
    var plan = st.plan.preferred;
    var out = [];
    reqStatus(st).forEach(function (rs) {
      if (rs.status !== 'outstanding') return;
      D.sections.forEach(function (s) {
        if (rs.req.codes.indexOf(s.code) < 0) return;
        if (plan.indexOf(s.id) >= 0 || isCompleted(s.id) || prereqMissing(s.id).length) return;
        if (conflictsWith(s.id, plan).length) return;
        if (sameCourseIn(s.id, plan).length) return;
        out.push({ id: s.id, req: rs.req });
      });
    });
    return out;
  }

  /* After results: open-seat sections that are eligible right now (compatible alternatives). */
  function openAlternatives(st, forId) {
    st = st || S();
    if (st.phase !== 'results') return [];
    var target = forId ? sec(forId) : null;
    var out = D.sections.filter(function (s) {
      if (seatsAvailable(s.id, st) <= 0) return false;
      return eligibility(s.id, {}, st).ok;
    }).map(function (s) {
      var rel = target ? s.reqs.some(function (r) { return target.reqs.indexOf(r) >= 0; }) : false;
      var outstanding = reqStatus(st).filter(function (r) { return r.status === 'outstanding' && r.req.codes.indexOf(s.code) >= 0; }).length > 0;
      return { id: s.id, sameReq: rel, outstanding: outstanding, seats: seatsAvailable(s.id, st) };
    });
    out.sort(function (a, b) {
      if (a.sameReq !== b.sameReq) return a.sameReq ? -1 : 1;
      if (a.outstanding !== b.outstanding) return a.outstanding ? -1 : 1;
      return 0;
    });
    return out;
  }

  /* ---------------- helpers for actions ---------------- */
  function now() { return Date.now(); }
  function nextId(prefix) { var st = S(); st.seq = (st.seq || 0) + 1; return prefix + '-' + String(st.seq).padStart(4, '0'); }
  function notify(n) {
    var st = S();
    if (n.key && st.notifications.some(function (x) { return x.key === n.key; })) return false;
    st.notifications.unshift({
      id: nextId('N'), key: n.key || null, at: now(), tone: n.tone || 'info', read: false,
      title: n.title, body: n.body || '', sectionId: n.sectionId || null
    });
    if (st.notifications.length > 60) st.notifications.length = 60;
    return true;
  }
  function wlHistory(id, text, tone) {
    var w = S().waitlist[id];
    if (!w) return;
    w.history.unshift({ at: now(), text: text, tone: tone || 'info' });
  }
  function invalidateFinal() { S().final.verified = false; S().final.at = null; }
  function validation(kind, detail) { bus.emit('validation', { kind: kind, detail: detail }); }
  function recovery(kind, detail) { bus.emit('recovery', { kind: kind, detail: detail }); }

  function seedQueue(s) {
    if (s.queueSeed) return s.queueSeed.map(function (q) { return { who: q.who, bid: q.bid }; });
    return [];
  }

  /* ---------------- actions ---------------- */
  var A = {};

  A.setUi = function (patch, silent) {
    Object.keys(patch).forEach(function (k) { S().ui[k] = patch[k]; });
    Store.commit(silent);
  };
  A.markVisited = function (route) {
    if (!S().flags.visited[route]) { S().flags.visited[route] = true; Store.commit(true); }
  };

  A.addToPlan = function (id) {
    var st = S(), s = sec(id);
    if (!s) return { ok: false, msg: 'Unknown section.' };
    if (st.phase !== 'planning') return { ok: false, msg: 'Bids have been submitted. The plan is locked; use the Smart Waitlist or open-seat alternatives instead.' };
    if (st.plan.preferred.indexOf(id) >= 0) return { ok: true, msg: 'Already in your plan.' };
    if (isCompleted(id)) { validation('completed', id); Store.commit(true); return { ok: false, msg: s.title + ' is already completed in your modeled record and cannot be retaken for credit.' }; }
    var miss = prereqMissing(id);
    if (miss.length) { validation('prereq', id); Store.commit(true); return { ok: false, msg: 'Prerequisite not met: ' + (s.restriction || miss.join(', ')) }; }
    var same = sameCourseIn(id, st.plan.preferred);
    if (same.length) {
      validation('same-course', id); Store.commit(true);
      return { ok: false, sameCourse: same[0], msg: 'Section ' + same[0] + ' of ' + s.title + ' is already in your plan. Switch sections instead?' };
    }
    // remove from backups if it was a backup
    Object.keys(st.plan.backups).forEach(function (k) { if (st.plan.backups[k] === id) delete st.plan.backups[k]; });
    st.plan.preferred.push(id);
    if (st.bids[id] === undefined) st.bids[id] = '0';
    var cf = conflictsWith(id, st.plan.preferred);
    var cr = credits(st.plan.preferred);
    var res = { ok: true, conflicts: cf, overCredits: cr > R.creditLimit };
    if (cf.length) { st.flags.conflictSeen = true; validation('conflict', id); }
    if (cr > R.creditLimit) validation('credit-limit', id);
    Store.commit();
    return res;
  };

  A.removeFromPlan = function (id) {
    var st = S();
    if (st.phase !== 'planning') return { ok: false, msg: 'The plan is locked after bid submission.' };
    st.plan.preferred = st.plan.preferred.filter(function (x) { return x !== id; });
    delete st.plan.backups[id];
    delete st.bids[id];
    Store.commit();
    return { ok: true };
  };

  A.switchSection = function (fromId, toId) {
    var st = S();
    if (st.phase !== 'planning') return { ok: false, msg: 'The plan is locked after bid submission.' };
    var i = st.plan.preferred.indexOf(fromId);
    if (i < 0) return { ok: false, msg: 'Section not in plan.' };
    if (prereqMissing(toId).length || isCompleted(toId)) return { ok: false, msg: 'That section is not available to you.' };
    st.plan.preferred[i] = toId;
    st.bids[toId] = st.bids[fromId] !== undefined ? st.bids[fromId] : '0';
    delete st.bids[fromId];
    if (st.plan.backups[fromId]) { st.plan.backups[toId] = st.plan.backups[fromId]; delete st.plan.backups[fromId]; }
    if (st.plan.backups[toId] === toId) delete st.plan.backups[toId];
    Object.keys(st.plan.backups).forEach(function (k) { if (st.plan.backups[k] === toId) delete st.plan.backups[k]; });
    Store.commit();
    return { ok: true };
  };

  /* Other sections of the same course that would not conflict with the rest of the plan */
  A.sectionAlternatives = function (id) {
    var st = S();
    var rest = st.plan.preferred.filter(function (x) { return x !== id; });
    return D.sections.filter(function (s) {
      return s.code === sec(id).code && s.id !== id && rest.indexOf(s.id) < 0 && !conflictsWith(s.id, rest).length;
    }).map(function (s) { return s.id; });
  };

  A.setBackup = function (primaryId, backupId) {
    var st = S();
    if (!backupId) { delete st.plan.backups[primaryId]; Store.commit(); return { ok: true }; }
    var ok = backupCandidates(primaryId, st).some(function (c) { return c.id === backupId; });
    if (!ok) { validation('backup', backupId); Store.commit(true); return { ok: false, msg: 'That section is not compatible with the rest of your plan.' }; }
    st.plan.backups[primaryId] = backupId;
    Store.commit();
    return { ok: true };
  };

  A.setBid = function (id, raw, silent) {
    S().bids[id] = String(raw);
    Store.commit(silent);
  };

  A.submitBids = function () {
    var st = S();
    if (st.phase !== 'planning') return { ok: false, errors: ['Bids were already submitted.'] };
    var v = bidValidation(st);
    if (!v.ok) {
      st.flags.invalidBidSeen = true;
      validation('bid', v.errors.join(' | '));
      Store.commit();
      return { ok: false, errors: v.errors };
    }
    runAllocation(st);
    Store.commit();
    return { ok: true };
  };

  /* Deterministic, reproducible allocation fixture (NOT Yonsei's real algorithm). */
  function runAllocation(st) {
    var results = {};
    var bids = {};
    st.plan.preferred.forEach(function (id) {
      var s = sec(id);
      var bid = parseBid(st.bids[id]).n;
      bids[id] = bid;
      var success = s.tieBreakLost ? false : bid >= s.clearing;
      var reason;
      if (success) {
        reason = s.clearing === 0
          ? 'Simulated demand did not exceed capacity, so every applicant was placed.'
          : 'Your bid of ' + bid + ' met the simulated clearing level of ' + s.clearing + ' points for this section.';
      } else if (s.tieBreakLost) {
        reason = s.failNote + ' Your bid: ' + bid + ' points.';
      } else {
        reason = 'Your bid of ' + bid + ' was below the simulated clearing level of ' + s.clearing + ' points. The section filled with higher bids.';
      }
      results[id] = { bid: bid, outcome: success ? 'confirmed' : 'unsuccessful', reason: reason, clearing: s.tieBreakLost ? '36 (tie-break)' : s.clearing };
    });
    var t = now();
    D.sections.forEach(function (s) {
      var me = results[s.id] && results[s.id].outcome === 'confirmed';
      var rt = st.sections[s.id];
      rt.capacity = s.capacity;
      rt.othersEnrolled = Math.max(0, s.capacity - s.openAfter - (me ? 1 : 0));
      rt.queue = seedQueue(s);
    });
    st.enrolled = Object.keys(results).filter(function (id) { return results[id].outcome === 'confirmed'; })
      .map(function (id) { return { id: id, via: 'mileage', at: t }; });
    st.allocation = { submittedAt: t, results: results, bids: bids };
    st.phase = 'results';
    var ok = st.enrolled.length;
    var bad = Object.keys(results).length - ok;
    notify({
      key: 'allocation', tone: bad ? 'warning' : 'success',
      title: 'Allocation results are available (simulated)',
      body: ok + ' course' + (ok === 1 ? '' : 's') + ' confirmed, ' + bad + ' unsuccessful. ' + (bad ? 'Recovery options are ready in Registration Results.' : '')
    });
    invalidateFinal();
  }

  /* Enroll directly in a section with an open seat (backup or alternative). */
  A.enrollOpenSeat = function (id, via) {
    var st = S();
    if (st.phase !== 'results') return { ok: false, msg: 'Enrollment opens after allocation results.' };
    if (isEnrolled(id)) return { ok: true, msg: 'Already enrolled.' };
    if (seatsAvailable(id) <= 0) { validation('no-seat', id); Store.commit(true); return { ok: false, msg: 'No open seat in ' + id + ' right now. You can join its waitlist instead.' }; }
    var el = eligibility(id);
    if (!el.ok) {
      validation('enroll-blocked', id); Store.commit(true);
      return { ok: false, msg: el.checks.filter(function (c) { return !c.ok; }).map(function (c) { return c.label + (c.detail ? ': ' + c.detail : ''); }).join(' '), eligibility: el };
    }
    st.enrolled.push({ id: id, via: via || 'alternative', at: now() });
    var w = st.waitlist[id];
    if (w && (w.status === 'waiting')) {
      st.sections[id].queue = st.sections[id].queue.filter(function (q) { return q.who !== 'ME'; });
      w.status = 'enrolled';
      wlHistory(id, 'Enrolled directly in an open seat; waitlist entry closed.', 'success');
    }
    invalidateFinal();
    notify({ tone: 'success', title: 'Enrolled in ' + sec(id).title + ' (' + id + ')', body: 'Your timetable and confirmed credits were updated.', sectionId: id });
    recovery(via === 'backup' ? 'enroll-backup' : 'enroll-alternative', id);
    Store.commit();
    return { ok: true };
  };

  A.dropCourse = function (id) {
    var st = S();
    if (!isEnrolled(id)) return { ok: false, msg: 'Not enrolled.' };
    st.enrolled = st.enrolled.filter(function (e) { return e.id !== id; });
    Object.keys(st.waitlist).forEach(function (k) {
      var w = st.waitlist[k];
      if (w.replaceId === id && (w.status === 'waiting' || w.status === 'offer')) {
        w.replaceId = null;
        wlHistory(k, 'Replacement target ' + id + ' was dropped; the replace option was cleared.', 'warning');
      }
    });
    invalidateFinal();
    notify({ tone: 'warning', title: 'Dropped ' + sec(id).title + ' (' + id + ')', body: 'The seat was released to the next student in its queue (simulated).', sectionId: id });
    recovery('drop', id);
    fillSeats(id, 'drop-' + nextId('EV'));
    Store.commit();
    return { ok: true };
  };

  A.joinWaitlist = function (id, opts) {
    var st = S();
    opts = opts || {};
    if (st.phase !== 'results') return { ok: false, msg: 'The Smart Waitlist opens after allocation results.' };
    if (isEnrolled(id)) return { ok: false, msg: 'You are already enrolled in this section.' };
    var w = st.waitlist[id];
    if (w && (w.status === 'waiting' || w.status === 'offer')) return { ok: false, msg: 'You are already on this waitlist.' };
    if (seatsAvailable(id) > 0) return { ok: false, openSeat: true, msg: 'This section has an open seat. Enroll directly instead of joining the waitlist.' };
    var res = st.allocation && st.allocation.results[id];
    // Rank carries over from the bid only on first entry; rejoining after leaving/declining goes to the back.
    var bid = res && res.outcome === 'unsuccessful' && !w ? res.bid : 0;
    var q = st.sections[id].queue;
    var idx = q.length;
    for (var i = 0; i < q.length; i++) { if (q[i].bid < bid) { idx = i; break; } }
    q.splice(idx, 0, { who: 'ME', bid: bid });
    st.waitlist[id] = {
      sectionId: id, status: 'waiting', consent: !!opts.consent, replaceId: opts.replaceId || null,
      joinedAt: now(), bid: bid, offer: null, reviewRequested: false, history: (w && w.history) || []
    };
    var pos = idx + 1;
    wlHistory(id, 'Joined the waitlist at position ' + pos + ' of ' + q.length + (bid ? ' (rank carried from your ' + bid + '-point bid).' : ' (end of queue — no bid on this section).'), 'info');
    if (opts.consent) wlHistory(id, 'Automatic-enrollment consent given.', 'info');
    if (opts.replaceId) wlHistory(id, 'If a seat opens, you will be asked to confirm replacing ' + opts.replaceId + '.', 'info');
    notify({ tone: 'info', title: 'Joined waitlist: ' + sec(id).title, body: 'Position ' + pos + ' of ' + q.length + '. Your position persists across screens and stages (proposed rule).', sectionId: id, key: 'join-' + id + '-' + st.waitlist[id].joinedAt });
    recovery('join-waitlist', id);
    Store.commit();
    return { ok: true, position: pos };
  };

  A.leaveWaitlist = function (id) {
    var st = S(), w = st.waitlist[id];
    if (!w || (w.status !== 'waiting' && w.status !== 'offer')) return { ok: false, msg: 'Not on this waitlist.' };
    var held = w.status === 'offer';
    st.sections[id].queue = st.sections[id].queue.filter(function (q) { return q.who !== 'ME'; });
    w.status = 'left'; w.offer = null;
    wlHistory(id, 'Left the waitlist.' + (held ? ' The held seat passed to the next student.' : ''), 'warning');
    recovery('leave-waitlist', id);
    if (held) fillSeats(id, 'leave-' + nextId('EV'));
    Store.commit();
    return { ok: true };
  };

  A.setConsent = function (id, on) {
    var st = S(), w = st.waitlist[id];
    if (!w) return { ok: false };
    w.consent = !!on;
    st.flags.consentChanged = true;
    wlHistory(id, on ? 'Automatic-enrollment consent given.' : 'Automatic-enrollment consent withdrawn.', 'info');
    var result = { ok: true };
    if (on && w.status === 'offer' && w.offer && w.offer.kind === 'consent') {
      result.enrolled = tryEnrollHead(id, 'consent-' + nextId('EV'));
    }
    Store.commit();
    return result;
  };

  A.setReplace = function (id, replaceId) {
    var st = S(), w = st.waitlist[id];
    if (!w) return { ok: false };
    w.replaceId = replaceId || null;
    wlHistory(id, replaceId ? 'If a seat opens, you will be asked to confirm replacing ' + replaceId + '.' : 'Replacement option cleared.', 'info');
    Store.commit();
    return { ok: true };
  };

  /* Simulated vacancy. Idempotent per eventId: replaying an event changes nothing. */
  A.seatEvent = function (id, kind, n, eventId) {
    var st = S();
    if (st.phase !== 'results') return { ok: false, msg: 'Seat events start after allocation results.' };
    n = n || 1;
    eventId = eventId || nextId('EV');
    if (st.processedEvents.indexOf(eventId) >= 0) {
      return { ok: true, duplicate: true, eventId: eventId, msg: 'Event ' + eventId + ' was already processed. No duplicate enrollment or notification was created.' };
    }
    st.processedEvents.push(eventId);
    var rt = st.sections[id];
    if (kind === 'capacity') rt.capacity += n;
    else {
      var drop = Math.min(n, rt.othersEnrolled);
      rt.othersEnrolled -= drop;
      if (drop < n) rt.capacity += (n - drop);
    }
    st.lastSeatEvent = { sectionId: id, kind: kind, n: n, eventId: eventId, at: now() };
    var out = fillSeats(id, eventId);
    Store.commit();
    out.ok = true; out.eventId = eventId;
    return out;
  };

  /* Give available seats to the queue in order. Minjun's entry is evaluated with full checks. */
  function fillSeats(id, eventId) {
    var st = S(), rt = st.sections[id];
    var before = myPosition(id, st);
    var result = { filledOthers: 0, me: null };
    var guard = 0;
    while (guard++ < 200) {
      if (seatsAvailable(id, st) <= 0) break;
      var q = rt.queue;
      if (!q.length) break;
      var w = st.waitlist[id];
      var idx = (q[0].who === 'ME' && w && w.status === 'offer') ? 1 : 0;
      if (idx >= q.length) break;
      if (q[idx].who !== 'ME') {
        q.splice(idx, 1);
        rt.othersEnrolled++;
        result.filledOthers++;
        continue;
      }
      // Minjun is first: evaluate. If a seat is held (offer/blocked), later seats go to students behind.
      result.me = evaluateHead(id, eventId);
    }
    var after = myPosition(id, st);
    var w2 = st.waitlist[id];
    if (before && after && after !== before && w2 && w2.status === 'waiting') {
      wlHistory(id, 'A seat was filled by the student ahead of you. You moved from position ' + before + ' to ' + after + '.', 'info');
      notify({ key: eventId + ':pos', tone: 'info', title: 'Waitlist update: ' + sec(id).title, body: 'You are now position ' + after + ' of ' + rt.queue.length + '.', sectionId: id });
    }
    return result;
  }

  /* Minjun is at the head of the queue and a seat is available. */
  function evaluateHead(id, eventId) {
    var st = S(), w = st.waitlist[id];
    if (!w) return 'none';
    if (w.replaceId) {
      var els = eligibility(id, { excludeId: w.replaceId }, st);
      if (els.ok) {
        w.status = 'offer';
        w.offer = { kind: 'swap', replaceId: w.replaceId, eventId: eventId, at: now() };
        wlHistory(id, 'A seat is available. Replacing ' + w.replaceId + ' needs your explicit confirmation — nothing has been changed yet.', 'warning');
        notify({ key: eventId + ':swap', tone: 'warning', title: 'Seat available — confirm replacement', body: sec(id).title + ' can replace ' + sec(w.replaceId).title + '. Your current enrollment stays unchanged until you confirm.', sectionId: id });
        return 'offer';
      }
      return block(id, eventId, eligibility(id, {}, st));
    }
    var el = eligibility(id, {}, st);
    if (el.ok && w.consent) return enrollFromQueue(id, eventId, 'Automatically enrolled with your prior consent.');
    if (el.ok) {
      w.status = 'offer';
      w.offer = { kind: 'consent', eventId: eventId, at: now() };
      wlHistory(id, 'A seat is available and you passed all eligibility checks. Automatic enrollment is off, so the seat is held for your decision.', 'warning');
      notify({ key: eventId + ':offer', tone: 'warning', title: 'Seat available: ' + sec(id).title, body: 'Automatic enrollment is off. Accept or decline the held seat in Smart Waitlist.', sectionId: id });
      return 'offer';
    }
    return block(id, eventId, el);
  }

  function block(id, eventId, el) {
    var st = S(), w = st.waitlist[id];
    var reasons = el.checks.filter(function (c) { return !c.ok; }).map(function (c) { return c.label + (c.detail ? ' — ' + c.detail : ''); });
    w.status = 'offer';
    w.offer = { kind: 'blocked', reasons: reasons, swaps: swapOptions(id, st), eventId: eventId, at: now() };
    wlHistory(id, 'A seat is available but enrollment is blocked: ' + reasons.join('; ') + '. No existing course was changed.', 'error');
    notify({ key: eventId + ':blocked', tone: 'error', title: 'Enrollment blocked: ' + sec(id).title, body: reasons.join('; ') + '. Review recovery options in Smart Waitlist.', sectionId: id });
    validation('waitlist-blocked', id);
    return 'blocked';
  }

  function enrollFromQueue(id, eventId, text) {
    var st = S(), w = st.waitlist[id];
    if (isEnrolled(id, st)) { // duplicate guard
      st.sections[id].queue = st.sections[id].queue.filter(function (q) { return q.who !== 'ME'; });
      w.status = 'enrolled'; w.offer = null;
      return 'enrolled';
    }
    st.sections[id].queue = st.sections[id].queue.filter(function (q) { return q.who !== 'ME'; });
    st.enrolled.push({ id: id, via: 'waitlist', at: now() });
    w.status = 'enrolled'; w.offer = null;
    wlHistory(id, text + ' Timetable and credits updated.', 'success');
    notify({ key: eventId + ':enrolled', tone: 'success', title: 'Enrolled from waitlist: ' + sec(id).title, body: text + ' Your timetable and confirmed credits are updated.', sectionId: id });
    invalidateFinal();
    return 'enrolled';
  }

  function tryEnrollHead(id, eventId) {
    var el = eligibility(id);
    if (el.ok) return enrollFromQueue(id, eventId, 'Enrolled after you gave consent for the held seat.');
    return block(id, eventId, el);
  }

  A.acceptOffer = function (id) {
    var st = S(), w = st.waitlist[id];
    if (!w || w.status !== 'offer') return { ok: false, msg: 'No seat is being held for you.' };
    var r = tryEnrollHead(id, 'accept-' + nextId('EV'));
    if (r === 'enrolled') recovery('accept-offer', id);
    Store.commit();
    return { ok: r === 'enrolled', result: r };
  };

  /* Explicit, all-or-nothing swap. Existing enrollment is kept if the swap cannot succeed. */
  A.confirmSwap = function (id, replaceId) {
    var st = S(), w = st.waitlist[id];
    if (!w || w.status !== 'offer') return { ok: false, msg: 'No seat is being held for you.' };
    if (!isEnrolled(replaceId)) return { ok: false, msg: replaceId + ' is not in your confirmed schedule.' };
    var el = eligibility(id, { excludeId: replaceId });
    if (!el.ok) { validation('swap-failed', id); Store.commit(); return { ok: false, msg: 'The swap cannot succeed, so your current enrollment was kept.' }; }
    st.enrolled = st.enrolled.filter(function (e) { return e.id !== replaceId; });
    st.sections[id].queue = st.sections[id].queue.filter(function (q) { return q.who !== 'ME'; });
    st.enrolled.push({ id: id, via: 'swap', at: now(), replaced: replaceId });
    w.status = 'enrolled'; w.offer = null; w.replaceId = null;
    wlHistory(id, 'Confirmed swap: ' + replaceId + ' replaced by ' + id + ' in one step.', 'success');
    notify({ tone: 'success', title: 'Swap completed', body: sec(replaceId).title + ' was replaced by ' + sec(id).title + '. Timetable and credits updated.', sectionId: id });
    invalidateFinal();
    recovery('swap', id);
    fillSeats(replaceId, 'swapfree-' + nextId('EV'));
    Store.commit();
    return { ok: true };
  };

  A.declineOffer = function (id) {
    var st = S(), w = st.waitlist[id];
    if (!w || w.status !== 'offer') return { ok: false, msg: 'No seat is being held for you.' };
    st.sections[id].queue = st.sections[id].queue.filter(function (q) { return q.who !== 'ME'; });
    w.status = 'declined'; w.offer = null;
    wlHistory(id, 'You declined the held seat. Your enrollment is unchanged; the seat passed to the next student.', 'warning');
    recovery('decline-offer', id);
    fillSeats(id, 'decline-' + nextId('EV'));
    Store.commit();
    return { ok: true };
  };

  A.requestReview = function (id) {
    var w = S().waitlist[id];
    if (!w) return { ok: false };
    w.reviewRequested = true;
    wlHistory(id, 'Staff review requested (simulated — nothing is sent to any office).', 'info');
    recovery('staff-review', id);
    Store.commit();
    return { ok: true };
  };

  A.markNotificationsRead = function () {
    S().notifications.forEach(function (n) { n.read = true; });
    Store.commit();
  };

  A.verifyFinal = function (ack) {
    var st = S();
    var enr = enrolledIds(st);
    var errors = [];
    if (st.phase !== 'results') errors.push('Submit mileage bids and receive results before verifying.');
    if (!enr.length) errors.push('You have no confirmed courses.');
    if (conflictPairs(enr).length) errors.push('Your confirmed timetable has a conflict.');
    if (credits(enr) > R.creditLimit) errors.push('Confirmed credits exceed the limit.');
    var unresolved = reqStatus(st).filter(function (r) { return r.status !== 'confirmed'; });
    if (!errors.length && unresolved.length && !ack) errors.push('Acknowledge the unresolved modeled requirement(s) before verifying.');
    if (errors.length) { validation('verify', errors.join(' | ')); Store.commit(); return { ok: false, errors: errors }; }
    st.final.verified = true;
    st.final.at = now();
    st.final.unresolved = unresolved.map(function (r) { return r.req.id; });
    notify({ tone: 'success', title: 'Final schedule verified (simulated)', body: credits(enr) + ' confirmed credits. This is a prototype confirmation, not an official degree audit.' });
    Store.commit();
    return { ok: true };
  };

  A.increaseCapacity = function (id, n) {
    var st = S();
    n = parseInt(n, 10);
    if (st.phase !== 'results') return { ok: false, msg: 'Capacity adjustments are simulated after allocation, when unmet demand is known.' };
    if (!(n >= 1 && n <= 20)) return { ok: false, msg: 'Enter between 1 and 20 seats.' };
    var before = st.sections[id].queue.length;
    var r = A.seatEvent(id, 'capacity', n);
    var after = st.sections[id].queue.length;
    st.adminLog.unshift({ at: now(), text: 'Approved (simulated) +' + n + ' seats for ' + id + '. ' + (before - after) + ' queued student(s) processed.' });
    Store.commit();
    r.processed = before - after;
    return r;
  };

  YSR.A = A;
  YSR.L = {
    sec: sec, toMin: toMin, overlaps: overlaps, conflictsWith: conflictsWith, conflictPairs: conflictPairs,
    credits: credits, isCompleted: isCompleted, prereqMissing: prereqMissing, sameCourseIn: sameCourseIn,
    scheduleText: scheduleText, reqLabels: reqLabels, competition: competition, risk: risk,
    enrolledIds: enrolledIds, isEnrolled: isEnrolled, reqStatus: reqStatus, planValidation: planValidation,
    parseBid: parseBid, bidValidation: bidValidation, seatsAvailable: seatsAvailable, enrolledCount: enrolledCount,
    myPosition: myPosition, eligibility: eligibility, swapOptions: swapOptions, backupCandidates: backupCandidates,
    plannerAlternatives: plannerAlternatives, openAlternatives: openAlternatives, seedState: seedState, uniq: uniq,
    reqById: reqById, STORAGE_KEY: STORAGE_KEY, syllabus: syllabus, workflow: workflow
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = YSR;
})(typeof window !== 'undefined' ? window : globalThis);
