import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { scrollBehavior } from '../scroll';
import { LEAF_CARD, TEXT_LINK, WIDE } from '../styles';
import DrawWhenSeen from './DrawWhenSeen';
import Icon from './Icon';

const HEADING = 'text-3xl sm:text-[2.6rem] 2xl:text-[3.25rem] font-bold leading-tight';

const IconTile = ({ name, className }) => (
  <span className={`mb-5 grid size-14 2xl:size-16 place-items-center rounded-tl-2xl rounded-br-2xl ${className}`}>
    <Icon name={name} className="size-7 2xl:size-8" />
  </span>
);

const Blank = ({ children }) => (
  <mark className="highlight px-1 font-semibold text-inherit whitespace-nowrap">[write here: {children}]</mark>
);

const STEPS = [
  ['upload', 'Upload your resume', "You get a score, what's already working, and what to improve."],
  ['rewrite', 'Create the improved version', "It rewrites your resume using those suggestions and marks what's missing."],
  ['fill', 'Fill in the blanks', 'Add your real details, check every line, then download it.'],
];

const IMPROVEMENTS = [
  ['wording', 'Wording', 'Vague lines become short, clear bullet points that start with a strong verb.'],
  ['structure', 'Structure', 'Sections go in a sensible order, so a recruiter can find things quickly.'],
  ['results', 'Results', 'Where a number would help, you get a blank to fill in instead of a made-up figure.'],
  ['grammar', 'Spelling and grammar', 'The review points out mistakes, and the improved version tidies them up.'],
];

const MATCHES = [
  ['Train new team members', 'Shown', 'bg-leaf-200', 'Your resume says: "Helped train new staff"'],
  ['Manage stock and budgets', 'Partly shown', 'bg-marker', "Stock ordering is there. Budgets aren't mentioned."],
  ['Food safety certificate', 'Not in your resume', 'bg-line', 'Add it only if you have one.'],
];

const TwoWays = () => (
  <section className="bg-white">
    <div className={`${WIDE} py-16 sm:py-20`}>
      <h2 className={HEADING}>One line, written two ways</h2>
      <p className="mt-3 mb-8 text-lg 2xl:text-xl">Maya wrote: "Helped train new staff and tried to waste less food."</p>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="bg-leaf-50 p-7 sm:p-10">
          <h3 className="font-semibold">AI that fills the gaps itself</h3>
          <p className="my-4 font-display text-2xl 2xl:text-3xl font-medium leading-snug">
            "Trained 15 new staff and cut food waste by 45%."
          </p>
          <p className="text-moss">Sounds great, until an interviewer asks where the 45% came from.</p>
        </div>
        <DrawWhenSeen className={`${LEAF_CARD} bg-leaf-200`}>
          <h3 className="font-semibold">Resuleaf</h3>
          <p className="my-4 font-display text-2xl 2xl:text-3xl font-medium leading-normal">
            "Trained <Blank>number</Blank> new staff and cut food waste by <Blank>amount</Blank>."
          </p>
          <p>You add the real numbers, so you can explain every line.</p>
        </DrawWhenSeen>
      </div>
    </div>
  </section>
);

const HowItWorks = () => (
  <section id="how-it-works" tabIndex={-1} className={`${WIDE} py-16 sm:py-20 outline-none`}>
    <h2 className={HEADING}>How it works</h2>
    <ol className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-3">
      {STEPS.map(([icon, title, text], i) => (
        <li key={title}>
          <IconTile name={icon} className="bg-leaf-700 text-white" />
          <h3 className="mb-2 font-display text-xl 2xl:text-2xl font-bold">
            {i + 1}. {title}
          </h3>
          <p className="text-moss">{text}</p>
        </li>
      ))}
    </ol>
  </section>
);

const WhatWeImprove = () => (
  <section id="what-we-improve" tabIndex={-1} className="bg-leaf-700 text-white outline-none">
    <div className={`${WIDE} py-16 sm:py-20`}>
      <h2 className={HEADING}>What we improve</h2>
      <ul className="mt-8 grid gap-x-12 gap-y-9 sm:grid-cols-2 xl:grid-cols-4">
        {IMPROVEMENTS.map(([icon, title, text]) => (
          <li key={title}>
            <IconTile name={icon} className="bg-ink" />
            <h3 className="mb-2 font-display text-xl 2xl:text-2xl font-bold">{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

const JobMatching = () => (
  <section className="bg-white">
    <div className={`${WIDE} grid items-center gap-x-16 gap-y-10 py-16 sm:py-20 lg:grid-cols-2`}>
      <div>
        <h2 className={HEADING}>See how you match a job</h2>
        <p className="mt-4 mb-6 max-w-[48ch] text-lg 2xl:text-xl">
          Sign in and paste a job ad. You'll see which requirements your resume shows, with the words that back it up.
          Then tailor your resume and keep track of each application.
        </p>
        <Link to="/sign-in" className={TEXT_LINK}>
          Sign in to match a job
        </Link>
      </div>
      <div>
        <h3 className="mb-4 font-display text-xl 2xl:text-2xl font-bold">Example: assistant manager</h3>
        <ul className="divide-y divide-line border-y border-line">
          {MATCHES.map(([requirement, status, color, note]) => (
            <li key={requirement} className="py-4">
              <p className="flex flex-wrap justify-between gap-2 font-semibold">
                {requirement} <span className={`${color} px-2.5`}>{status}</span>
              </p>
              <p className="mt-1 text-moss">{note}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  </section>
);

const Question = ({ title, isOpen, children }) => (
  <details open={isOpen} className="border-b border-line py-1.5">
    <summary className="cursor-pointer py-3 text-lg 2xl:text-xl font-semibold focus-visible:outline-2 focus-visible:outline-ink">
      {title}
    </summary>
    <p className="mb-4 max-w-[62ch] text-moss">{children}</p>
  </details>
);

const Questions = ({ isSignedIn, hasAccounts, privacyNote }) => (
  <section
    id="faq"
    tabIndex={-1}
    className={`${WIDE} grid gap-x-16 gap-y-8 py-16 sm:py-20 lg:grid-cols-[1fr_2fr] outline-none`}
  >
    <h2 className={HEADING}>Questions</h2>
    <div className="border-t border-line">
      <Question title="Can the AI still get something wrong?" isOpen>
        Yes. Resuleaf is designed not to make things up, and it checks for numbers that weren't in your resume. AI can
        still make mistakes, so read every line before you send it.
      </Question>
      <Question title="What happens to my resume?">
        {privacyNote} We never keep the file.{' '}
        {hasAccounts
          ? "If you aren't signed in, we don't save anything from it. If you are, we save the text and your review until you delete them."
          : "We don't save anything from it."}
      </Question>
      {hasAccounts && !isSignedIn && (
        <Question title="Do I need an account?">
          Not to check and improve a resume. You need one to save your work, match jobs and track applications.
        </Question>
      )}
      <Question title="Is it free?">
        Yes. There's a daily limit on how many times each person can use it.
      </Question>
      <Question title="Will this get me past the hiring software?">
        Nobody can promise that. We can help you make your resume clear, honest and relevant to the job.
      </Question>
    </div>
  </section>
);

/** Explains the site to people who are new to it, and answers questions for everyone. */
export const HomeSections = ({ isSignedIn, hasAccounts, privacyNote }) => {
  const { hash, key } = useLocation();

  // The router doesn't scroll to links such as /#faq. The key changes when the same link is used again
  useEffect(() => {
    const section = hash && document.getElementById(hash.slice(1));
    if (!section) return;
    section.focus({ preventScroll: true });
    section.scrollIntoView({ behavior: scrollBehavior() });
  }, [hash, key]);

  return (
    <div className="no-print">
      {!isSignedIn && (
        <>
          <TwoWays />
          <HowItWorks />
          <WhatWeImprove />
          {hasAccounts && <JobMatching />}
        </>
      )}
      <Questions isSignedIn={isSignedIn} hasAccounts={hasAccounts} privacyNote={privacyNote} />
    </div>
  );
};
