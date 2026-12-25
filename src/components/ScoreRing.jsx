import { getBand } from '../feedback';

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// Decorative: the score is also written out in the results heading
const ScoreRing = ({ score }) => (
  <div aria-hidden="true" className={`relative size-28 shrink-0 ${getBand(score).color}`}>
    <svg viewBox="0 0 100 100" className="size-full -rotate-90">
      <circle cx="50" cy="50" r={RADIUS} fill="none" strokeWidth="9" className="stroke-leaf-50" />
      {score > 0 && (
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          className="score-arc"
          stroke="currentColor"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${(score / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
        />
      )}
    </svg>
    <div className="absolute inset-0 flex flex-col items-center justify-center">
      <span className="text-3xl font-bold leading-none">{score}</span>
      <span className="mt-1 text-xs text-moss">out of 100</span>
    </div>
  </div>
);

export default ScoreRing;
