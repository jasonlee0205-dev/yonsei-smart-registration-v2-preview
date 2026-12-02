/* App shell: routing, navigation, rendering and delegated events. */
(function (root) {
  'use strict';
  var YSR = root.YSR, UI = YSR.UI, L = YSR.L, A = YSR.A, Store = YSR.Store;
  var icon = UI.icon, esc = UI.esc;

  var ROUTES = [
    { key: 'dashboard', label: 'Dashboard', icon: 'home', group: 'Student registration' },
    { key: 'planner', label: 'Smart Planner', icon: 'planner', mod: 'A', step: 1, group: 'Student registration' },
    { key: 'mileage', label: 'Mileage Intelligence', icon: 'coins', mod: 'B', step: 2, group: 'Student registration' },
    { key: 'results', label: 'Registration Results', icon: 'results', step: 3, group: 'Student registration' },
    { key: 'waitlist', label: 'Smart Waitlist', icon: 'queue', mod: 'C', step: 4, group: 'Student registration' },
    { key: 'final', label: 'Final Schedule', icon: 'final', step: 5, group: 'Student registration' },
    { key: 'admin', label: 'Department Demand', icon: 'chart', group: 'Institution (simulated)' },
    { key: 'study', label: 'Usability Study', icon: 'study', group: 'Project' },
    { key: 'about', label: 'About & Rules', icon: 'book', group: 'Project' }
  ];
  YSR.ROUTES = ROUTES;

  function route() {
    var h = (root.location.hash || '').replace(/^#\/?/, '').split('?')[0];
    return ROUTES.some(function (r) { return r.key === h; }) ? h : 'dashboard';
  }
  YSR.route = route;
  YSR.go = function (r) {
    if (route() === r) { render(); window.scrollTo(0, 0); return; }
    root.location.hash = '#/' + r;
  };

  function navHtml() {
    var st = Store.state, cur = route(), group = '', html = '';
    var waitBadge = Object.keys(st.waitlist).filter(function (k) { return st.waitlist[k].status === 'offer'; }).length;
    var wf = L.workflow(st), byKey = {};
    wf.stages.forEach(function (s) { byKey[s.key] = s; });
    ROUTES.forEach(function (r) {
      if (r.group !== group) { group = r.group; html += '<div class="nav-label">' + group + '</div>'; }
      var stg = byKey[r.key];
      // V2 (F05): step number and completion status beside each registration step
      var extra = r.mod ? '<span class="mod" title="Core module ' + r.mod + '">' + r.mod + '</span>' : '';
      if (stg && (stg.status === 'done' || stg.status === 'skip')) extra = '<span class="nav-done" title="Step complete">' + icon('check', 12) + '<span class="sr-only">(step complete)</span></span>';
      if (r.key === 'waitlist' && waitBadge) extra = '<span class="dot" aria-label="' + waitBadge + ' action needed">' + waitBadge + '</span>';
      var num = r.step ? '<span class="nav-step" aria-hidden="true">' + r.step + '</span>' : icon(r.icon);
      html += '<a href="#/' + r.key + '" class="' + (cur === r.key ? 'active' : '') + '"' + (cur === r.key ? ' aria-current="page"' : '') + '>' + num + '<span>' + (r.step ? '<span class="sr-only">Step ' + r.step + ': </span>' : '') + r.label + '</span>' + extra + '</a>';
    });
    return html;
  }

  /* Preserve focus and caret across full re-renders. */
  function captureFocus() {
    var a = document.activeElement;
    if (!a || !a.id || a === document.body) return null;
    var f = { id: a.id };
    try { f.s = a.selectionStart; f.e = a.selectionEnd; } catch (e) { /* ignore */ }
    return f;
  }
  function restoreFocus(f) {
    if (!f) return;
    var el = document.getElementById(f.id);
    if (!el) return;
    el.focus({ preventScroll: true });
    try { if (f.s !== undefined && f.s !== null) el.setSelectionRange(f.s, f.e); } catch (e) { /* ignore */ }
  }

  /* V2 (F05): registration progress bar shown on every student screen. */
  var FLOW_ROUTES = ['dashboard', 'planner', 'mileage', 'results', 'waitlist', 'final'];
  var STATUS_TXT = { done: 'Done', skip: 'Not needed', ready: 'Ready', issue: 'Needs a fix', todo: 'To do', waiting: 'Not ready', locked: 'Locked', action: 'Action needed', progress: 'In progress' };
  function flowHtml(st, r) {
    if (FLOW_ROUTES.indexOf(r) < 0) return '';
    var wf = L.workflow(st);
    var html = '<nav class="flow no-print" aria-label="Registration progress"><ol>';
    wf.stages.forEach(function (s, i) {
      var here = s.key === r;
      var mark = (s.status === 'done' || s.status === 'skip') ? icon('check', 14) : (s.status === 'action' || s.status === 'issue') ? '!' : String(i + 1);
      html += '<li class="fs fs-' + s.status + (here ? ' fs-here' : '') + '"><a href="#/' + s.key + '"' + (here ? ' aria-current="step"' : '') + '>' +
        '<span class="fs-num" aria-hidden="true">' + mark + '</span><span class="fs-text"><span class="fs-label">' + (i + 1) + '. ' + esc(s.label) + '</span>' +
        '<span class="fs-note"><span class="sr-only">' + STATUS_TXT[s.status] + ': </span>' + (here ? '<strong>You are here</strong> · ' : '') + esc(s.note) + '</span></span></a></li>';
    });
    html += '</ol>';
    var ns = YSR.nextSteps ? YSR.nextSteps(st) : null;
    if (ns) {
      var step = ns.cur >= 0 ? ns.steps[ns.cur] : null;
      if (!step) html += '<div class="flow-next done">' + icon('check', 14) + '<span class="fn-text">All registration steps complete</span></div>';
      else if (step.to === r) html += '<div class="flow-next here"><span class="fn-label">Next on this page</span><span class="fn-text">' + esc(step.t) + '</span></div>';
      else html += '<a class="flow-next link" href="#/' + step.to + '"><span class="fn-label">Recommended next step</span><span class="fn-text">' + esc(step.t) + ' ' + icon('arrow', 14) + '</span></a>';
    }
    return html + '</nav>';
  }
  function pagerHtml(st, r) {
    var steps = ROUTES.filter(function (x) { return x.step; });
    var i = -1;
    steps.forEach(function (x, k) { if (x.key === r) i = k; });
    if (i < 0) return '';
    var prev = i > 0 ? steps[i - 1] : { key: 'dashboard', label: 'Dashboard' };
    var next = steps[i + 1];
    return '<nav class="pager no-print" aria-label="Previous and next step">' +
      '<a class="btn" href="#/' + prev.key + '">' + icon('back', 16) + '<span><span class="pg-k">' + (prev.step ? 'Previous · step ' + prev.step : 'Back to') + '</span>' + esc(prev.label) + '</span></a>' +
      (next ? '<a class="btn" href="#/' + next.key + '"><span><span class="pg-k">Next · step ' + next.step + '</span>' + esc(next.label) + '</span>' + icon('arrow', 16) + '</a>' : '<a class="btn" href="#/dashboard"><span><span class="pg-k">Finish</span>Back to dashboard</span>' + icon('arrow', 16) + '</a>') +
      '</nav>';
  }

  var lastRoute = null;
  function render() {
    var st = Store.state, r = route();
    var view = YSR.views[r];
    var focus = captureFocus();
    document.getElementById('nav').innerHTML = navHtml();
    var el = document.getElementById('view');
    // V2: keep expandable help and facilitator panels open/closed across re-renders of the same screen
    var openState = {};
    if (lastRoute === r) Array.prototype.forEach.call(el.querySelectorAll('details[id]'), function (d) { openState[d.id] = d.open; });
    document.getElementById('flow-root').innerHTML = flowHtml(st, r);
    el.innerHTML = view.render(st) + pagerHtml(st, r);
    Object.keys(openState).forEach(function (id) { var d = document.getElementById(id); if (d) d.open = openState[id]; });
    if (view.mount) view.mount(el, st);
    document.title = view.title + ' — Yonsei Smart Registration (prototype)';
    A.markVisited(r);
    if (lastRoute !== r) {
      window.scrollTo(0, 0);
      if (lastRoute !== null) el.focus({ preventScroll: true });
      lastRoute = r;
      document.getElementById('app').classList.remove('nav-open');
    } else {
      restoreFocus(focus);
    }
    if (YSR.Study) YSR.Study.renderBar();
    if (YSR.Guide) YSR.Guide.render();
  }
  YSR.render = render;

  /* ---------- delegated events ---------- */
  YSR.actions = YSR.actions || {};
  function dispatch(attr, e) {
    var el = e.target.closest('[' + attr + ']');
    if (!el) return;
    var name = el.getAttribute(attr);
    var fn = YSR.actions[name];
    if (fn) {
      if (attr === 'data-act' && el.tagName === 'A') e.preventDefault();
      fn(el, e);
    }
  }
  document.addEventListener('click', function (e) { dispatch('data-act', e); });
  document.addEventListener('change', function (e) { dispatch('data-change', e); });
  document.addEventListener('input', function (e) { dispatch('data-input', e); });

  YSR.actions['go'] = function (el) { YSR.go(el.getAttribute('data-to')); };
  YSR.actions['nav-toggle'] = function () {
    var app = document.getElementById('app');
    var open = app.classList.toggle('nav-open');
    document.getElementById('nav-toggle').setAttribute('aria-expanded', open ? 'true' : 'false');
  };
  YSR.actions['reset'] = function () {
    UI.confirm('Reset prototype?', '<p>This restores the initial demonstration scenario: empty plan, no bids, no enrollments and no waitlist entries. Usability-study records are kept separately and are not deleted.</p>', 'Reset scenario', 'danger-solid')
      .then(function (ok) {
        if (!ok) return;
        Store.reset();
        if (YSR.Guide) YSR.Guide.stop(true);
        UI.toast('Prototype reset to the initial scenario.', 'success');
        YSR.go('dashboard');
      });
  };
  document.addEventListener('click', function (e) {
    var app = document.getElementById('app');
    if (app.classList.contains('nav-open') && !e.target.closest('#sidebar') && !e.target.closest('#nav-toggle')) app.classList.remove('nav-open');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') document.getElementById('app').classList.remove('nav-open');
  });

  /* ---------- boot ---------- */
  Store.init();
  Store.subscribe(render);
  document.getElementById('nav-toggle').innerHTML = icon('menu', 18);
  document.getElementById('disclaimer').innerHTML = icon('info', 14) +
    '<span>Academic prototype for an Information Systems Planning project. All student, course, demand, and allocation data are simulated. Not affiliated with or connected to the official Yonsei University registration system.</span>';
  root.addEventListener('hashchange', render);
  // Keep tabs in sync if the prototype is open twice
  root.addEventListener('storage', function (e) {
    if (e.key === L.STORAGE_KEY && e.newValue) { try { Store.state = JSON.parse(e.newValue); render(); } catch (x) { /* ignore */ } }
  });
  render();
})(window);
