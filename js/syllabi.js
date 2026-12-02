/*
 * Mock syllabus content (V2, feedback item F06).
 * EVERY entry is fictional text written for this academic prototype.
 * None of it is copied from, or represents, an official Yonsei University syllabus.
 * Keyed by course code, so all sections of a course share one syllabus.
 * Courses without an entry deliberately show an "unavailable" state
 * (content is never generated on the fly).
 */
(function (root) {
  'use strict';
  var YSR = (root.YSR = root.YSR || {});
  if (!YSR.DATA) throw new Error('data.js must load before syllabi.js');

  YSR.DATA.syllabi = {
    BUS3105: {
      overview: 'How organizations plan, build and govern information systems. Students analyse real-world style cases and produce a small IS plan for a fictional organization.',
      objectives: ['Explain how information systems support business strategy', 'Model a business process and identify system requirements', 'Evaluate IS investments, risks and governance options'],
      topics: ['IS strategy and alignment', 'Process modelling', 'Data and databases', 'Systems development approaches', 'IS governance and security'],
      assessment: [['Team IS plan project', 35], ['Midterm exam', 25], ['Final exam', 25], ['Participation and case discussions', 15]],
      weeks: [['1–2', 'Introduction; IS and competitive strategy'], ['3–4', 'Business processes and process modelling'], ['5–7', 'Data management and databases'], ['8', 'Midterm exam'], ['9–11', 'Systems development and project management'], ['12–14', 'Governance, security and ethics'], ['15–16', 'Team project presentations; final exam']]
    },
    BUS2201: {
      overview: 'Core marketing concepts: understanding customers, choosing target markets and designing the marketing mix. Weekly cases connect concepts to practice.',
      objectives: ['Describe the marketing process and the marketing mix', 'Segment a market and choose a target position', 'Prepare a basic marketing plan for a product'],
      topics: ['Customer value', 'Segmentation, targeting and positioning', 'Product and brand decisions', 'Pricing', 'Distribution and promotion'],
      assessment: [['Marketing plan (team)', 30], ['Midterm exam', 25], ['Final exam', 30], ['Case quizzes', 15]],
      weeks: [['1–2', 'What marketing is; customer value'], ['3–4', 'Market research and consumer insight'], ['5–7', 'Segmentation, targeting and positioning'], ['8', 'Midterm exam'], ['9–11', 'Product, brand and pricing decisions'], ['12–14', 'Channels and integrated communication'], ['15–16', 'Plan presentations; final exam']]
    },
    BUS3210: {
      overview: 'Why consumers choose what they choose. The course applies psychology and social influence to purchase decisions and marketing strategy.',
      objectives: ['Explain the consumer decision process', 'Apply perception, motivation and attitude theories', 'Use consumer insight to recommend a marketing action'],
      topics: ['Decision making', 'Perception and learning', 'Motivation and attitudes', 'Groups and culture', 'Digital consumer behaviour'],
      assessment: [['Consumer insight report', 30], ['Midterm exam', 25], ['Final exam', 25], ['Weekly reflections', 20]],
      weeks: [['1–2', 'Consumer decision process'], ['3–5', 'Perception, learning and memory'], ['6–7', 'Motivation and attitudes'], ['8', 'Midterm exam'], ['9–11', 'Social groups and culture'], ['12–14', 'Digital and sustainable consumption'], ['15–16', 'Report presentations; final exam']]
    },
    BUS2301: {
      overview: 'How to design and carry out business research: framing questions, collecting data and drawing defensible conclusions.',
      objectives: ['Formulate a researchable business question', 'Choose suitable qualitative and quantitative methods', 'Analyse data and report findings and limitations'],
      topics: ['Research design', 'Survey and interview methods', 'Sampling', 'Basic statistical analysis', 'Research ethics and reporting'],
      assessment: [['Research proposal', 20], ['Data analysis assignment', 25], ['Final research report', 35], ['Quizzes', 20]],
      weeks: [['1–2', 'Research questions and design'], ['3–4', 'Literature and hypotheses'], ['5–7', 'Surveys, interviews and sampling'], ['8', 'Proposal due'], ['9–12', 'Analysing and interpreting data'], ['13–14', 'Ethics and writing the report'], ['15–16', 'Report presentations']]
    },
    BUS2401: {
      overview: 'Behaviour of individuals and teams at work: motivation, leadership, decision making and organizational culture.',
      objectives: ['Explain key theories of motivation and leadership', 'Analyse team and group dynamics', 'Recommend actions for an organizational problem'],
      topics: ['Individual differences', 'Motivation', 'Teams and communication', 'Leadership and power', 'Culture and change'],
      assessment: [['Team case analysis', 30], ['Midterm exam', 25], ['Final exam', 30], ['Participation', 15]],
      weeks: [['1–2', 'Introduction; individual differences'], ['3–4', 'Perception and decision making'], ['5–7', 'Motivation and job design'], ['8', 'Midterm exam'], ['9–11', 'Teams, communication and conflict'], ['12–14', 'Leadership, culture and change'], ['15–16', 'Case presentations; final exam']]
    },
    BUS3501: {
      overview: 'From idea to venture: opportunity recognition, business models, early validation and pitching, taught through a team venture project.',
      objectives: ['Identify and test a business opportunity', 'Build and critique a business model', 'Pitch a venture concept with supporting evidence'],
      topics: ['Opportunity recognition', 'Business model design', 'Customer discovery', 'Financing', 'Pitching'],
      assessment: [['Venture project (team)', 40], ['Customer discovery log', 20], ['Final pitch', 25], ['Participation', 15]],
      weeks: [['1–2', 'Entrepreneurial mindset'], ['3–5', 'Opportunities and customer discovery'], ['6–8', 'Business model design'], ['9–11', 'Validation and prototyping'], ['12–13', 'Financing a venture'], ['14–16', 'Pitch preparation and final pitches']]
    },
    BUS3320: {
      overview: 'How digital technologies change competition, business models and platform strategy.',
      objectives: ['Analyse digital business models', 'Explain platform and network effects', 'Develop a digital strategy recommendation'],
      topics: ['Digital transformation', 'Platforms', 'Data-driven business', 'Digital ecosystems', 'Strategy execution'],
      assessment: [['Strategy report', 35], ['Midterm exam', 25], ['Case analyses', 25], ['Participation', 15]],
      weeks: [['1–3', 'Digital transformation'], ['4–7', 'Platforms and network effects'], ['8', 'Midterm exam'], ['9–12', 'Data-driven business models'], ['13–16', 'Ecosystems; report presentations']]
    },
    BUS3110: {
      overview: 'Applied data analysis for business decisions using spreadsheets and introductory statistical tools.',
      objectives: ['Prepare and explore business data', 'Apply descriptive and predictive techniques', 'Communicate findings with clear visuals'],
      topics: ['Data preparation', 'Descriptive statistics', 'Regression', 'Visualization', 'Decision analysis'],
      assessment: [['Lab assignments', 30], ['Midterm exam', 20], ['Analytics project', 35], ['Quizzes', 15]],
      weeks: [['1–2', 'Data and decisions'], ['3–5', 'Cleaning and exploring data'], ['6–7', 'Descriptive statistics'], ['8', 'Midterm exam'], ['9–12', 'Regression and forecasting'], ['13–16', 'Visualization; project presentations']]
    },
    GEN2110: {
      overview: 'Film, music, games and other cultural industries: how they create value and shape society.',
      objectives: ['Describe how cultural industries are organized', 'Analyse a cultural product in its social context', 'Discuss policy and global flows of culture'],
      topics: ['Creative economy', 'Media production', 'Global cultural flows', 'Cultural policy'],
      assessment: [['Short essays', 40], ['Final essay', 40], ['Participation', 20]],
      weeks: [['1–4', 'What cultural industries are'], ['5–8', 'Production and audiences'], ['9–12', 'Global flows of culture'], ['13–16', 'Policy debates; final essay']]
    },
    GEN2150: {
      overview: 'How media shape culture, identity and public life, with weekly discussion of current examples.',
      objectives: ['Explain major theories of media and society', 'Critically analyse media texts', 'Reflect on media use and responsibility'],
      topics: ['Media theory', 'Representation', 'Social media', 'Media ethics'],
      assessment: [['Media analysis paper', 35], ['Final exam', 35], ['Discussion posts', 30]],
      weeks: [['1–4', 'Media and society'], ['5–8', 'Representation and identity'], ['9–12', 'Social media and publics'], ['13–16', 'Ethics; final exam']]
    },
    BUS4210: {
      overview: 'A hands-on research project for a fictional client: design a study, collect data and present marketing recommendations.',
      objectives: ['Design a marketing research project', 'Collect and analyse primary data', 'Present actionable recommendations'],
      topics: ['Research briefs', 'Questionnaire design', 'Fieldwork', 'Analysis', 'Client presentation'],
      assessment: [['Research proposal', 20], ['Fieldwork and analysis', 40], ['Client presentation', 25], ['Peer evaluation', 15]],
      weeks: [['1–3', 'Client brief and proposal'], ['4–7', 'Instrument design'], ['8–11', 'Fieldwork'], ['12–14', 'Analysis'], ['15–16', 'Client presentations']]
    }
    // BUS3330 (Design Thinking) and BUS1101 (Introduction to Management) intentionally have
    // no mock syllabus, to demonstrate the explicit "syllabus unavailable" state.
  };
})(typeof window !== 'undefined' ? window : globalThis);
