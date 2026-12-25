import { useState } from 'react';
import Blank from './Blank';

const HEADING = 'mt-6 mb-2 border-b-2 border-ink pb-1 font-display text-lg 2xl:text-2xl font-bold';

/** Fills the box it's in, so the leaf gets taller on phones. */
const Leaf = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 860 720"
    preserveAspectRatio="none"
    fill="none"
    strokeLinecap="round"
    className="absolute inset-0 size-full"
  >
    <path d="M46 676C32 690 22 700 14 712" className="stroke-ink" strokeWidth="12" vectorEffect="non-scaling-stroke" />
    <path
      d="M40 684C-14 380 60 60 400 26C580 8 710 50 850 6C862 230 866 470 700 610C540 730 290 660 40 684Z"
      className="fill-leaf-700"
    />
    <path
      d="M46 679 840 15M150 590C70 480 50 350 90 240M420 275C330 200 300 110 320 44M600 210C560 140 560 80 580 34M150 590C300 650 420 665 540 660M640 180C730 200 790 200 846 180M560 420C680 470 740 480 800 470"
      stroke="#3f8f5c"
      strokeWidth="4"
      vectorEffect="non-scaling-stroke"
    />
  </svg>
);

/** A made-up resume with blanks that visitors can try filling in. Nothing they type is sent or saved. */
const ExampleResume = () => {
  const [answers, setAnswers] = useState({ number: '', amount: '' });
  const isDone = Object.values(answers).every((answer) => answer.trim());

  const blank = (label) => (
    <Blank
      label={label}
      placeholder={`[write here: ${label}]`}
      value={answers[label]}
      onChange={(value) => setAnswers((current) => ({ ...current, [label]: value.slice(0, 30) }))}
      className="font-semibold"
    />
  );

  return (
    <figure className="min-w-0">
      <div className="relative px-4 sm:px-[9%] pt-16 pb-20 2xl:pt-20 2xl:pb-24">
        <Leaf />
        <div className="relative bg-white px-6 sm:px-9 2xl:px-12 py-8 2xl:py-10 2xl:text-xl leading-relaxed">
          <p className="font-display text-3xl 2xl:text-4xl font-bold tracking-tight">Maya Torres</p>
          <p className="text-moss">Café shift lead, maya@example.com</p>
          <p className={HEADING}>Experience</p>
          <p className="font-semibold">Shift lead, Corner Street Café</p>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-pretty">
            <li>Trained {blank('number')} new team members on the till and coffee bar.</li>
            <li>Ordered stock and reduced waste by {blank('amount')}.</li>
            <li>Opened and closed the café, including cashing up.</li>
          </ul>
          <p className={HEADING}>Skills</p>
          <p>Team training, stock ordering, cash handling</p>
        </div>
      </div>
      <figcaption role="status" className="mt-4">
        {isDone
          ? "That's how it works: the AI writes the sentence, and you add the facts."
          : 'Try it: type in the yellow blanks. Maya is made up, and nothing you type here is saved.'}
      </figcaption>
    </figure>
  );
};

export default ExampleResume;
