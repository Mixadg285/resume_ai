const BANDS = [
  { min: 90, label: 'Ready to send', color: 'text-emerald-700' },
  { min: 70, label: 'Strong, with small fixes needed', color: 'text-indigo-600' },
  { min: 50, label: 'Good start, with clear gaps to fill', color: 'text-amber-700' },
  { min: 0, label: 'Needs substantial rework', color: 'text-red-700' },
];

// These match the score bands the AI is given in server/tasks/review.js
export const getBand = (score) => BANDS.find(({ min }) => score >= min);

/** Removes Markdown emphasis and special hyphens and spaces that the AI sometimes adds. Word shows those badly. */
export const cleanText = (text) =>
  text
    .replace(/\u2011/g, '-')
    .replace(/[\u00a0\u202f]/g, ' ')
    .replace(/\*\*(\S(?:.*?\S)?)\*\*/g, '$1')
    .replace(/\*(\S(?:.*?\S)?)\*/g, '$1');

export const cleanFeedback = ({ score, summary, strengths, improvements }) => ({
  score,
  summary: cleanText(summary),
  strengths: strengths.map(cleanText),
  improvements: improvements.map(cleanText),
});

export function feedbackToText({ score, summary, strengths, improvements }) {
  return [
    `Resume score: ${score}/100 (${getBand(score).label})`,
    summary,
    ['Strengths', ...strengths.map((item) => `- ${item}`)].join('\n'),
    ['Areas for improvement', ...improvements.map((item, i) => `${i + 1}. ${item}`)].join('\n'),
  ].join('\n\n');
}

export const formatDate = (date) => new Date(date).toLocaleDateString(undefined, { dateStyle: 'medium' });

/** Formats a YYYY-MM-DD day, which must not shift with the time zone. */
export const formatDay = (day) => formatDate(`${day}T00:00`);
