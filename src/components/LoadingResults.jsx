const LINE = 'h-4 rounded bg-slate-200';

const LoadingResults = () => (
  <div className="mt-4 bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-8">
    <p role="status" className="mb-6 text-center text-slate-600">
      Reading your resume. This usually takes a few seconds.
    </p>
    <div
      aria-hidden="true"
      className="flex flex-col sm:flex-row items-center gap-5 sm:gap-8 animate-pulse motion-reduce:animate-none"
    >
      <div className="size-28 shrink-0 rounded-full border-8 border-slate-200" />
      <div className="w-full space-y-3">
        <div className={`${LINE} w-1/2`} />
        <div className={LINE} />
        <div className={`${LINE} w-5/6`} />
      </div>
    </div>
  </div>
);

export default LoadingResults;
