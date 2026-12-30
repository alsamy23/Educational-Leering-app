// Topic Page V2 content: whole-topic map, weightage, traps and
// 20 important / expected-type questions per board topic, grouped by marks.
// Original practice questions based on the CBSE syllabus - not copied board
// papers and never guaranteed to appear in any exam.
import { PE_V2 } from './v2/pe.js';
import { MATHS_V2 } from './v2/maths.js';
import { SCIENCE_V2 } from './v2/science.js';
import { HUMANITIES_V2 } from './v2/humanities.js';

export const TOPIC_V2 = {
  ...PE_V2,
  ...MATHS_V2,
  ...SCIENCE_V2,
  ...HUMANITIES_V2
};

export const getTopicV2 = (slug) => TOPIC_V2[slug] || null;

// Marks-based time budgets: roughly 1.5 minutes per mark in a 3-hour paper,
// with reading/planning time built in for case-study and long answers.
export const TIME_BUDGETS = [
  { marks: 1, type: 'MCQ / Assertion-Reasoning', budget: '45-60 seconds', plan: 'Read once, eliminate two options, answer. Do not spend 3 minutes on 1 mark.' },
  { marks: 2, type: 'Short answer', budget: '2-3 minutes', plan: 'Two value points, one line each. No introduction paragraph.' },
  { marks: 3, type: 'Short answer', budget: '3-4 minutes', plan: 'Three value points. Underline keywords the examiner scans for.' },
  { marks: 4, type: 'Case study / source-based', budget: '5-6 minutes including reading', plan: 'Read the case in 60-90 seconds, underline data/keywords, then answer sub-parts in order.' },
  { marks: 5, type: 'Long answer', budget: '6-7 minutes', plan: 'Plan value points for 60 seconds first, then write. Planning cuts writing time.' }
];
