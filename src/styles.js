export const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';

// Two opposite corners are round, like the leaf in the logo. They curl more on hover, and buttons give when pressed
const BUTTON = `font-semibold py-3 px-6 rounded-tl-2xl rounded-br-2xl hover:rounded-tl-3xl hover:rounded-br-3xl motion-safe:not-disabled:active:scale-95 transition-all duration-200 disabled:cursor-wait ${FOCUS}`;
export const LEAF_CARD = 'rounded-tl-[3.5rem] rounded-br-[3.5rem] p-7 sm:p-10';

export const WIDE = 'w-full max-w-[120rem] mx-auto px-4 sm:px-6 lg:px-[5vw] 2xl:text-lg';
export const CARD = 'bg-white p-5 sm:p-8';
export const LIST = 'bg-white divide-y divide-line';
export const TAG = 'bg-leaf-200 px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap';
export const PRIMARY = `${BUTTON} bg-leaf-700 border border-leaf-700 hover:bg-leaf-800 text-white`;
export const SECONDARY = `${BUTTON} bg-white border border-edge hover:bg-leaf-200 text-ink`;
export const DANGER = `${BUTTON} bg-white border border-red-300 hover:bg-red-50 text-red-800`;
export const TEXT_LINK = `rounded font-semibold text-leaf-700 underline underline-offset-4 hover:text-ink ${FOCUS}`;
export const LABEL = 'block mb-1 font-semibold';
export const INPUT = `w-full border border-edge bg-white px-3 py-2 ${FOCUS}`;
