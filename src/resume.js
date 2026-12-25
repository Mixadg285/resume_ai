import { cleanText } from './feedback.js';

// Blanks look like "[write here]" or "[write here: monthly users]"
const BLANK = /(\[write here[^\]]*\])/i;

/** Calls fn(text, key) for every piece of text, where key is unique to its position. */
function mapText(value, fn, key = '') {
  if (typeof value === 'string') return fn(value, key);
  if (Array.isArray(value)) return value.map((item, i) => mapText(item, fn, `${key}.${i}`));
  return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, mapText(item, fn, `${key}.${name}`)]));
}

/** Splits text into plain strings and { key, label, placeholder } blanks. */
export const splitBlanks = (text, key) =>
  text
    .split(BLANK)
    .map((part, i) =>
      BLANK.test(part)
        ? { key: `${key}:${i}`, placeholder: part, label: part.slice(1, -1).replace(/^write here:?\s*/i, '') || 'write here' }
        : part,
    )
    .filter((part) => part !== '');

/** Tidies the AI's reply and drops anything empty. */
export function cleanResume(resume) {
  const { sections, contact, ...rest } = mapText(resume, (text) => cleanText(text).trim());
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  return {
    ...rest,
    contact: contact.filter(Boolean),
    sections: sections
      .map(({ title, entries }) => ({
        title,
        entries: entries
          .map((entry) => ({
            ...entry,
            title: same(entry.title, title) ? '' : entry.title,
            bullets: entry.bullets.filter(Boolean),
          }))
          .filter((entry) => entry.bullets.length > 0 || entry.title || entry.subtitle || entry.dates || entry.text),
      }))
      .filter(({ entries }) => entries.length > 0),
  };
}

export function listBlanks(resume) {
  const blanks = [];
  mapText(resume, (text, key) => blanks.push(...splitBlanks(text, key).filter((part) => typeof part !== 'string')));
  return blanks;
}

/** Puts the visitor's answers into the blanks, leaving "[write here]" where there is none. */
export const fillBlanks = (resume, answers) =>
  mapText(resume, (text, key) =>
    splitBlanks(text, key)
      .map((part) => (typeof part === 'string' ? part : answers[part.key]?.trim() || part.placeholder))
      .join(''),
  );

/** A safe file name, without an extension. */
export const fileNameFor = ({ name }, suffix = '') =>
  [toFileName(name.replace(BLANK, '')) || 'My', 'Resume', toFileName(suffix)].filter(Boolean).join(' ');

const toFileName = (text) => text.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** The lines in which the visitor filled in a blank, without any blanks still left. */
export function listAnsweredLines(resume, answers) {
  const lines = [];
  mapText(resume, (text, key) => {
    const parts = splitBlanks(text, key);
    if (!parts.some((part) => answers[part.key]?.trim())) return;
    lines.push(parts.map((part) => (typeof part === 'string' ? part : (answers[part.key]?.trim() ?? ''))).join('').trim());
  });
  return lines;
}
