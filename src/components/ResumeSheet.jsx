import { splitBlanks } from '../resume';
import Blank from './Blank';

/** The resume as it will look on paper, with a text box in place of each blank. */
const ResumeSheet = ({ title: label, resume, answers, onAnswer }) => {
  const { name, headline, contact, sections } = resume;

  // Keys must match the ones listBlanks and fillBlanks use
  const show = (text, key) =>
    splitBlanks(text, key).map((part, i) =>
      typeof part === 'string' ? (
        part
      ) : (
        <Blank
          key={i}
          label={part.label}
          placeholder={part.placeholder}
          value={answers[part.key] ?? ''}
          onChange={(value) => onAnswer(part.key, value)}
          className="font-normal"
        />
      ),
    );

  return (
    <article
      aria-label={label}
      className="resume-sheet bg-white text-black p-5 sm:p-10 text-[15px] leading-normal break-words print:p-0 print:text-[10.5pt]"
    >
      <header className="text-center">
        <h3 className="text-2xl font-bold">{show(name, '.name')}</h3>
        {headline && <p>{show(headline, '.headline')}</p>}
        <p className="flex flex-wrap justify-center gap-x-4">
          {contact.map((item, i) => (
            <span key={i} className="min-w-0 max-w-full">
              {show(item, `.contact.${i}`)}
            </span>
          ))}
        </p>
      </header>

      {sections.map(({ title, entries }, s) => (
        <section key={s} className="mt-5">
          <h4 className="mb-2 border-b border-line text-lg font-bold break-after-avoid">
            {show(title, `.sections.${s}.title`)}
          </h4>
          {entries.map((entry, e) => {
            const key = `.sections.${s}.entries.${e}`;
            return (
              <div key={e} className="mb-3">
                {(entry.title || entry.subtitle || entry.dates) && (
                  <div className="flex flex-wrap justify-between gap-x-4 break-after-avoid">
                    <p className="min-w-0">
                      <strong>{show(entry.title, `${key}.title`)}</strong>
                      {entry.title && entry.subtitle && ', '}
                      {show(entry.subtitle, `${key}.subtitle`)}
                    </p>
                    <p>{show(entry.dates, `${key}.dates`)}</p>
                  </div>
                )}
                {entry.text && <p className="whitespace-pre-line">{show(entry.text, `${key}.text`)}</p>}
                {entry.bullets.length > 0 && (
                  <ul className="list-disc pl-5 space-y-1">
                    {entry.bullets.map((bullet, b) => (
                      <li key={b} className="break-inside-avoid">
                        {show(bullet, `${key}.bullets.${b}`)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </section>
      ))}
    </article>
  );
};

export default ResumeSheet;
