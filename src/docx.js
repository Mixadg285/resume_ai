import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  LevelFormat,
  Packer,
  Paragraph,
  TabStopType,
  TextRun,
} from 'docx';
import { splitBlanks } from './resume.js';

const FONT = 'Calibri';
const PAGE = { width: 12240, height: 15840, margin: 1080 }; // US Letter, in twentieths of a point
const TEXT_WIDTH = PAGE.width - 2 * PAGE.margin;

/** Highlights blanks that are still empty, so they are easy to find in Word. */
const runs = (text, style = {}) =>
  splitBlanks(text, '').map((part) =>
    typeof part === 'string'
      ? new TextRun({ text: part, ...style })
      : new TextRun({ text: part.placeholder, ...style, highlight: 'yellow' }),
  );

/** Multi-line text becomes one paragraph per line. */
const paragraphs = (text) =>
  text.split(/\n+/).map((line) => new Paragraph({ children: runs(line), spacing: { after: 40 } }));

function entryParagraphs({ title, subtitle, dates, text, bullets }) {
  const heading = [
    ...runs(title, { bold: true }),
    ...(title && subtitle ? [new TextRun(', ')] : []),
    ...runs(subtitle),
    ...(dates ? [new TextRun('\t'), ...runs(dates)] : []),
  ];
  return [
    ...(heading.length > 0
      ? [
          new Paragraph({
            children: heading,
            keepNext: Boolean(text || bullets.length),
            spacing: { before: 100, after: 40 },
            tabStops: [{ type: TabStopType.RIGHT, position: TEXT_WIDTH }],
          }),
        ]
      : []),
    ...(text ? paragraphs(text) : []),
    ...bullets.map(
      (bullet) =>
        new Paragraph({ children: runs(bullet), numbering: { reference: 'bullets', level: 0 }, spacing: { after: 40 } }),
    ),
  ];
}

/** Creates a Word document as a Blob. */
export function createDocx({ name, headline, contact, sections }) {
  const children = [
    new Paragraph({
      children: runs(name, { bold: true, size: 36 }),
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
    }),
    ...(headline ? [new Paragraph({ children: runs(headline), alignment: AlignmentType.CENTER })] : []),
    ...(contact.length > 0
      ? [new Paragraph({ children: runs(contact.join('  |  ')), alignment: AlignmentType.CENTER })]
      : []),
    ...sections.flatMap(({ title, entries }) => [
      new Paragraph({
        children: runs(title, { bold: true, size: 24, color: '1E293B' }),
        heading: HeadingLevel.HEADING_1,
        keepNext: true,
        spacing: { before: 240, after: 80 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, space: 2, color: '94A3B8' } },
      }),
      ...entries.flatMap(entryParagraphs),
    ]),
  ];

  const { width, height, margin } = PAGE;
  return Packer.toBlob(
    new Document({
      styles: { default: { document: { run: { font: FONT, size: 21, color: '000000' } } } },
      numbering: {
        config: [
          {
            reference: 'bullets',
            levels: [
              {
                level: 0,
                format: LevelFormat.BULLET,
                text: '•',
                alignment: AlignmentType.LEFT,
                style: { paragraph: { indent: { left: 360, hanging: 260 } } },
              },
            ],
          },
        ],
      },
      sections: [
        {
          properties: {
            page: { size: { width, height }, margin: { top: margin, bottom: margin, left: margin, right: margin } },
          },
          children,
        },
      ],
    }),
  );
}
