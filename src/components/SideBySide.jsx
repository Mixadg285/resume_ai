/**
 * Shows feedback beside a resume on wide screens, and one after the other on phones.
 * Children go under the feedback on wide screens, and last on phones.
 */
const SideBySide = ({ feedback, resume, children }) => {
  if (!resume) return <div className="max-w-4xl mx-auto">{feedback}</div>;
  return (
    <div className="grid gap-6 lg:grid-cols-[5fr_7fr] lg:grid-rows-[auto_1fr] lg:gap-x-8 print:block">
      <div className={`min-w-0 ${children ? '' : 'lg:row-span-2'}`}>{feedback}</div>
      <div className="min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-2">{resume}</div>
      {children && <div className="min-w-0">{children}</div>}
    </div>
  );
};

export default SideBySide;
