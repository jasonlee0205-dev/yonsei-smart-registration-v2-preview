/* About & Rules — project context for the presentation */
(function (root) {
  'use strict';
  var YSR = root.YSR, UI = YSR.UI, D = YSR.DATA, R = D.rules;
  var esc = UI.esc, icon = UI.icon, badge = UI.badge;

  function table(head, rows) {
    return '<div class="table-wrap"><table class="t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }

  YSR.views.about = {
    title: 'About & Rules',
    render: function () {
      var html = '<div class="page-head"><div><div class="eyebrow">Information Systems Planning · team project</div><h1>About this prototype</h1><p>Yonsei Smart Registration is a browser simulation of a proposed To-Be information system that turns a registration-centered process into an integrated semester-planning and registration experience.</p></div></div>';

      html += '<div class="alert info" style="margin-bottom:14px">' + icon('info', 16) + '<div class="grow">Academic prototype for an Information Systems Planning project. All student, course, demand, and allocation data are simulated. Not affiliated with or connected to the official Yonsei University registration system. Build ' + esc(D.build) + '.</div></div>';

      html += '<div class="grid g2">';
      html += '<section class="card"><h2 style="margin-bottom:8px">Problems addressed (As-Is)</h2>' + table(['Problem', 'Where the prototype responds'], [
        ['Fragmented course and academic information', 'Smart Planner catalog + modeled requirements'],
        ['Repeated manual timetable comparison', 'Automatic conflict detection and section switching'],
        ['Limited decision support during mileage bidding', 'Demand, past cutoffs and illustrative risk per bid'],
        ['Uncertainty about course competition', 'Applicants-to-capacity indicators (simulated)'],
        ['Registration failure → schedule reconstruction', 'Linked backups and recovery options on results'],
        ['Repetitive waitlist stages and monitoring', 'One persistent queue with alerts and consent'],
        ['Weak integration of planning, registration, recovery', 'One shared state across all modules'],
        ['Little feedback from demand to capacity decisions', 'Department demand view and capacity event']
      ]) + '</section>';
      html += '<section class="card"><h2 style="margin-bottom:8px">Selected modeled rules</h2><ul class="rules">' +
        '<li>Mileage budget: <strong>' + R.budget + '</strong> points for an illustrative <strong>' + R.creditLimit + '</strong>-credit limit.</li>' +
        '<li>Maximum per course: <strong>' + R.maxPerCourse + '</strong>; only <strong>one</strong> course may receive ' + R.maxPerCourse + '.</li>' +
        '<li>Whole, non-negative bids; total cannot exceed the budget.</li>' +
        '<li>Credit limit checked against the plan and against confirmed credits at enrollment.</li>' +
        '<li>Allocation uses a deterministic demonstration fixture (simulated clearing levels), not Yonsei\'s complete algorithm or priority criteria.</li>' +
        '<li><strong>Proposed</strong> (not current policy): waitlist position persists across stages; mileage rank carries into the queue; explicit consent for auto-enrollment; swaps only with confirmation.</li></ul>' +
        '<h3 style="margin:12px 0 6px">Design safeguards</h3><ul class="rules"><li>Seat and enrollment are recorded together; vacancy events are idempotent (replays are ignored).</li><li>No existing course is ever dropped without explicit confirmation.</li><li>Blocked enrollment explains the reason and offers a backup or staff review.</li><li>Historical cutoffs and risk are labeled as uncertain and simulated.</li></ul></section>';
      html += '</div>';

      html += '<section class="card" style="margin-top:14px"><h2 style="margin-bottom:8px">Best-practice inspiration (conceptual only)</h2>' + table(['Institution', 'Documented practice', 'Design lesson used here'], [
        ['National University of Singapore', 'Publishes vacancy and demand-versus-allocation information', 'Show dated, aggregated demand context next to bids'],
        ['University of Kansas', 'Integrated degree progress and course planning', 'Connect course choices to requirements in one planner'],
        ['Western University', 'Waitlists that can enroll eligible students and notify them', 'Show eligibility checks, alerts and consent'],
        ['Korea University', 'Registration from a prepared preferred-course list', 'Carry saved choices into bids and recovery']
      ]) + '<p class="tiny muted" style="margin-top:8px">These institutions inspired the concepts. The prototype does not copy their interfaces, and it does not claim that any of them implements every proposed feature.</p></section>';

      html += '<section class="card" style="margin-top:14px"><h2 style="margin-bottom:8px">To-Be model (five dimensions)</h2>' + table(['Dimension', 'In this prototype', 'Production dependency'], [
        ['People', 'Student keeps every decision and gives or withdraws consent', 'Academic Support (policy), departments (capacity), advisors, IT'],
        ['Devices', 'Responsive web on desktop and mobile; in-app notifications', 'Portal integration, optional email/push, accessibility review'],
        ['Software', 'Three modules sharing one state; derived timetable and credits', 'Authoritative enrollment service, integration and load testing'],
        ['Data', 'Sections, requirements, plan, bids, outcomes, queue, consent, notifications (local only)', 'Registrar-owned data, role-based access, audit logs'],
        ['Rules', 'Budget/credit/cap validation, eligibility at vacancy, explicit swaps', 'Approved cross-window order, offer expiry, appeals, consent policy']
      ]) + '</section>';

      html += '<section class="card" style="margin-top:14px"><h2 style="margin-bottom:8px">Eliminate · Reduce · Raise · Create</h2>' + table(['Action', 'Process redesign'], [
        [badge('Eliminate', 'red'), 'Repeated re-entry of saved choices between planning, bidding and recovery'],
        [badge('Reduce', 'orange'), 'Manual timetable comparison, vacancy checking and rework after denial'],
        [badge('Raise', 'blue'), 'Visibility of constraints, bid context, status and student control'],
        [badge('Create', 'green'), 'A shared semester plan, linked backups and a persistent waitlist with decision history']
      ]) + '</section>';

      html += '<section class="card" style="margin-top:14px"><h2 style="margin-bottom:8px">Privacy</h2><p class="small">The prototype needs no login, collects no real records or credentials and calls no external service. Scenario state and optional usability-study records are stored only in this browser\'s local storage and can be cleared with <em>Reset prototype</em> and the study page\'s delete button.</p></section>';
      return html;
    }
  };
})(window);
