const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';
const BUTTON = `font-medium py-3 px-6 rounded-full transition-colors disabled:cursor-wait ${FOCUS}`;

export const CARD = 'bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-8';
export const PRIMARY = `${BUTTON} bg-indigo-600 border border-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-500 text-white`;
export const SECONDARY = `${BUTTON} bg-white border border-slate-300 hover:bg-slate-100 text-slate-800`;
export const DANGER = `${BUTTON} bg-white border border-red-300 hover:bg-red-50 text-red-800`;
export const TEXT_LINK = `rounded font-medium text-indigo-700 underline hover:text-indigo-900 ${FOCUS}`;
export const LABEL = 'block mb-1 font-medium text-slate-900';
export const INPUT = `w-full rounded-lg border border-slate-400 bg-white px-3 py-2 text-slate-900 ${FOCUS}`;
