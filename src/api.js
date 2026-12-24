const DEFAULT_ERROR = 'Something went wrong. Please try again.';

/** Sends a resume to the backend. Throws an error with a message to show the visitor. */
export async function postResume(url, file, fields = {}) {
  const body = new FormData();
  Object.entries(fields).forEach(([name, value]) => body.append(name, value));
  body.append('resume', file);

  let data;
  try {
    data = await (await fetch(url, { method: 'POST', body })).json();
  } catch (cause) {
    console.error('Request failed:', cause);
    throw new Error(DEFAULT_ERROR, { cause });
  }
  if (!data.success) throw new Error(data.error || DEFAULT_ERROR);
  return data;
}
