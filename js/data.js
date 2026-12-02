/*
 * Yonsei Smart Registration — simulated data fixture.
 * ALL values in this file are fictional. They are inspired by typical
 * business-school courses but are NOT actual Yonsei course offerings,
 * schedules, demand figures, cutoffs or student records.
 */
(function (root) {
  'use strict';
  var YSR = (root.YSR = root.YSR || {});

  function mt(days, s, e) {
    return days.map(function (d) { return { d: d, s: s, e: e }; });
  }

  YSR.DATA = {
    build: 'v2.0.0 (2026-12-02)',
    semester: 'Spring 2027 (simulated)',

    // Selected modeled rules from the October 22 pre-analysis (not the full official algorithm)
    rules: { budget: 72, creditLimit: 18, maxPerCourse: 36, maxAtCap: 1 },

    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],

    student: {
      name: 'Minjun Kim',
      initials: 'MK',
      age: 22,
      year: 'Third-year undergraduate',
      university: 'Yonsei University (fictional persona)',
      major: 'Business Administration',
      campus: 'Sinchon',
      studentId: 'DEMO-0001',
      pathway: 'Continuing student · mileage pathway',
      goal: 'Build a valid semester schedule that satisfies academic requirements while keeping a manageable timetable.',
      // Modeled academic record (fictional)
      completedCodes: ['BUS1101', 'BUS2101', 'BUS2150', 'GEN1101', 'GEN1205'],
      credits: {
        total: { label: 'Total credits', done: 81, need: 130 },
        major: { label: 'Major credits', done: 36, need: 66 },
        general: { label: 'General education', done: 30, need: 36 }
      }
    },

    // Modeled outstanding requirements for this semester (fictional requirement model)
    requirements: [
      { id: 'R1', label: 'Major Required: Information Systems Management', short: 'Major Required · IS Management', codes: ['BUS3105'], category: 'major' },
      { id: 'R2', label: 'Major Required: Business Research Methods', short: 'Major Required · Research Methods', codes: ['BUS2301'], category: 'major' },
      { id: 'R3', label: 'Major Core – Marketing area (choose one)', short: 'Major Core · Marketing', codes: ['BUS2201', 'BUS3210'], category: 'major' },
      { id: 'R4', label: 'Major Core – Organization area (choose one)', short: 'Major Core · Organization', codes: ['BUS2401', 'BUS3501'], category: 'major' },
      { id: 'R5', label: 'General Education – Culture & Society (choose one)', short: 'Gen Ed · Culture & Society', codes: ['GEN2110', 'GEN2150'], category: 'general' }
    ],

    // Fictional registration timeline for the simulated semester
    timeline: [
      { key: 'planning', label: 'Semester planning', date: 'Jan 25 – Feb 7', module: 'Smart Planner' },
      { key: 'bidding', label: 'Mileage bidding', date: 'Feb 8 – 9', module: 'Mileage Intelligence' },
      { key: 'results', label: 'Allocation results', date: 'Feb 10, 16:00', module: 'Registration Results' },
      { key: 'waitlist', label: 'Continuous smart waitlist (proposed)', date: 'Feb 11 – Mar 8', module: 'Smart Waitlist' },
      { key: 'verify', label: 'Final schedule verification', date: 'by Mar 8', module: 'Final Schedule' }
    ],

    /*
     * Sections. Fields:
     *  capacity, applicants      simulated demand shown during bidding
     *  hist                      simulated cutoffs from two prior terms (illustrative only)
     *  clearing                  hidden simulated clearing level used by the deterministic allocation fixture
     *  tieBreakLost              fixture flag: seats filled at 36 points, ties ordered by priority criteria
     *  openAfter                 simulated open seats after allocation (add period)
     *  queueSeed                 simulated other students already queued (anonymous IDs, with their bids)
     */
    sections: [
      {
        id: 'ISM-01', code: 'BUS3105', sec: '01', title: 'Information Systems Management', prof: 'Prof. J. Park',
        credits: 3, type: 'Major Required', reqs: ['R1'], room: 'Business Hall 301',
        meetings: mt(['Mon', 'Wed'], '10:30', '12:00'),
        capacity: 60, applicants: 142, hist: [33, 35], clearing: 31, openAfter: 0,
        queueSeed: [{ who: 'S-2290', bid: 30 }, { who: 'S-1604', bid: 27 }, { who: 'S-3318', bid: 22 }, { who: 'S-0951', bid: 18 }]
      },
      {
        id: 'ISM-02', code: 'BUS3105', sec: '02', title: 'Information Systems Management', prof: 'Prof. E. Choi',
        credits: 3, type: 'Major Required', reqs: ['R1'], room: 'Business Hall 210',
        meetings: mt(['Tue', 'Thu'], '16:30', '18:00'),
        capacity: 50, applicants: 77, hist: [18, 21], clearing: 17, openAfter: 0,
        queueSeed: [{ who: 'S-1477', bid: 16 }, { who: 'S-2035', bid: 12 }]
      },
      {
        id: 'MKT-01', code: 'BUS2201', sec: '01', title: 'Introduction to Marketing', prof: 'Prof. S. Han',
        credits: 3, type: 'Major Core', reqs: ['R3'], room: 'Business Hall 105',
        meetings: mt(['Tue', 'Thu'], '10:30', '12:00'),
        capacity: 45, applicants: 131, hist: [27, 31], clearing: 36, tieBreakLost: true, openAfter: 0,
        failNote: 'Section full in this allocation fixture. All 45 seats were filled at the 36-point level, and tied applicants were ordered by priority criteria (for example graduating status and major match). Mileage alone could not secure a seat in this scenario.',
        queueSeed: [{ who: 'S-2107', bid: 30 }, { who: 'S-1180', bid: 14 }, { who: 'S-3391', bid: 11 }, { who: 'S-0742', bid: 9 }, { who: 'S-1555', bid: 6 }]
      },
      {
        id: 'MKT-02', code: 'BUS2201', sec: '02', title: 'Introduction to Marketing', prof: 'Prof. D. Lee',
        credits: 3, type: 'Major Core', reqs: ['R3'], room: 'Business Hall 106',
        meetings: mt(['Mon', 'Wed'], '16:30', '18:00'),
        capacity: 45, applicants: 118, hist: [24, 29], clearing: 36, tieBreakLost: true, openAfter: 0,
        failNote: 'Section full in this allocation fixture. Seats were filled at the 36-point level with ties ordered by priority criteria.',
        queueSeed: [{ who: 'S-2861', bid: 25 }, { who: 'S-1023', bid: 19 }, { who: 'S-3470', bid: 8 }]
      },
      {
        id: 'CB-01', code: 'BUS3210', sec: '01', title: 'Consumer Behavior', prof: 'Prof. M. Yoon',
        credits: 3, type: 'Major Core', reqs: ['R3'], room: 'Business Hall 402',
        meetings: mt(['Fri'], '13:00', '16:00'),
        capacity: 40, applicants: 34, hist: [5, 8], clearing: 0, openAfter: 4
      },
      {
        id: 'BRM-01', code: 'BUS2301', sec: '01', title: 'Business Research Methods', prof: 'Prof. K. Jung',
        credits: 3, type: 'Major Required', reqs: ['R2'], room: 'Business Hall 203',
        meetings: mt(['Mon', 'Wed'], '13:00', '14:30'),
        capacity: 50, applicants: 66, hist: [10, 13], clearing: 9, openAfter: 0,
        queueSeed: [{ who: 'S-1912', bid: 8 }, { who: 'S-2644', bid: 5 }]
      },
      {
        id: 'OB-01', code: 'BUS2401', sec: '01', title: 'Organizational Behavior', prof: 'Prof. H. Kang',
        credits: 3, type: 'Major Core', reqs: ['R4'], room: 'Business Hall 304',
        meetings: mt(['Tue', 'Thu'], '13:00', '14:30'),
        capacity: 55, applicants: 47, hist: [3, 6], clearing: 0, openAfter: 6
      },
      {
        id: 'OB-02', code: 'BUS2401', sec: '02', title: 'Organizational Behavior', prof: 'Prof. H. Kang',
        credits: 3, type: 'Major Core', reqs: ['R4'], room: 'Business Hall 304',
        meetings: mt(['Mon', 'Wed'], '13:00', '14:30'),
        capacity: 55, applicants: 58, hist: [6, 9], clearing: 5, openAfter: 0,
        queueSeed: [{ who: 'S-0388', bid: 4 }]
      },
      {
        id: 'ENT-01', code: 'BUS3501', sec: '01', title: 'Entrepreneurship', prof: 'Prof. Y. Oh',
        credits: 3, type: 'Major Core', reqs: ['R4'], room: 'Startup Lab B1',
        meetings: mt(['Thu'], '15:00', '18:00'),
        capacity: 35, applicants: 29, hist: [2, 4], clearing: 0, openAfter: 5
      },
      {
        id: 'DBS-01', code: 'BUS3320', sec: '01', title: 'Digital Business Strategy', prof: 'Prof. J. Park',
        credits: 3, type: 'Major Elective', reqs: [], room: 'Business Hall 301',
        meetings: mt(['Tue', 'Thu'], '09:00', '10:30'),
        capacity: 40, applicants: 52, hist: [12, 15], clearing: 13, openAfter: 0,
        queueSeed: [{ who: 'S-2219', bid: 12 }, { who: 'S-1730', bid: 7 }]
      },
      {
        id: 'DA-01', code: 'BUS3110', sec: '01', title: 'Data Analytics for Business', prof: 'Prof. E. Choi',
        credits: 3, type: 'Major Elective', reqs: [], room: 'Digital Lab 2',
        meetings: mt(['Tue', 'Thu'], '10:30', '12:00'),
        capacity: 40, applicants: 61, hist: [14, 18], clearing: 15, openAfter: 0,
        queueSeed: [{ who: 'S-3005', bid: 14 }, { who: 'S-1268', bid: 10 }, { who: 'S-2473', bid: 6 }]
      },
      {
        id: 'DT-01', code: 'BUS3330', sec: '01', title: 'Design Thinking', prof: 'Prof. A. Shin',
        credits: 2, type: 'Major Elective', reqs: [], room: 'Design Studio 1',
        meetings: mt(['Wed'], '15:00', '17:00'),
        capacity: 30, applicants: 74, hist: [22, 26], clearing: 25, openAfter: 0,
        queueSeed: [{ who: 'S-1849', bid: 24 }, { who: 'S-0617', bid: 20 }, { who: 'S-2952', bid: 15 }, { who: 'S-3126', bid: 10 }]
      },
      {
        id: 'CI-01', code: 'GEN2110', sec: '01', title: 'Cultural Industries', prof: 'Prof. R. Moon',
        credits: 2, type: 'General Education', reqs: ['R5'], room: 'Humanities Hall 112',
        meetings: mt(['Mon'], '15:00', '17:00'),
        capacity: 80, applicants: 63, hist: [1, 3], clearing: 0, openAfter: 12
      },
      {
        id: 'MCS-01', code: 'GEN2150', sec: '01', title: 'Media, Culture and Society', prof: 'Prof. B. Lim',
        credits: 2, type: 'General Education', reqs: ['R5'], room: 'Humanities Hall 208',
        meetings: mt(['Tue'], '15:00', '17:00'),
        capacity: 60, applicants: 58, hist: [2, 5], clearing: 0, openAfter: 3
      },
      {
        id: 'MRP-01', code: 'BUS4210', sec: '01', title: 'Marketing Research Practicum', prof: 'Prof. S. Han',
        credits: 3, type: 'Major Elective', reqs: [], room: 'Business Hall 404',
        meetings: mt(['Fri'], '09:00', '12:00'),
        capacity: 25, applicants: 33, hist: [9, 12], clearing: 10, openAfter: 0,
        prereq: ['BUS2201'], restriction: 'Prerequisite: Introduction to Marketing (BUS2201) must be completed.',
        queueSeed: [{ who: 'S-2580', bid: 9 }, { who: 'S-1399', bid: 4 }]
      },
      {
        id: 'IM-01', code: 'BUS1101', sec: '01', title: 'Introduction to Management', prof: 'Prof. W. Seo',
        credits: 3, type: 'Major Foundation', reqs: [], room: 'Business Hall 101',
        meetings: mt(['Fri'], '09:00', '12:00'),
        capacity: 70, applicants: 41, hist: [0, 2], clearing: 0, openAfter: 29,
        restriction: 'Already completed in the modeled academic record; cannot be retaken for credit.'
      }
    ],

    // Neutral usability-study tasks (no answers revealed)
    studyTasks: [
      { id: 'T1', title: 'Find a course for a requirement', prompt: 'Your modeled degree record lists requirements you still need. Find one course section that would count toward an outstanding requirement and add it to your semester plan.' },
      { id: 'T2', title: 'Build a conflict-free plan', prompt: 'Build a semester plan of at least 12 credits with no timetable conflicts. Then prepare a backup option for one of your planned courses.' },
      { id: 'T3', title: 'Allocate mileage', prompt: 'Distribute your mileage across your planned courses and submit your bids. Stay within the permitted limits.' },
      { id: 'T4', title: 'Recover from a registration result', prompt: 'Review your registration results. If any course was not allocated, take an action to recover from it.' },
      { id: 'T5', title: 'Manage a waitlist position', prompt: 'Check where you stand for any course you are waiting for, and decide whether the system may enroll you automatically. The moderator may simulate a seat becoming available.' },
      { id: 'T6', title: 'Complete your final timetable', prompt: 'Make sure your final timetable is valid and as complete as possible, then confirm it.' }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
