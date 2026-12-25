const DEFAULT_ERROR = 'Something went wrong. Please try again.';

/** Calls the backend. Throws an error with a message to show the visitor. */
async function send(path, options) {
  let data;
  try {
    data = await (await fetch(path, options)).json();
  } catch (cause) {
    console.error('Request failed:', cause);
    throw new Error(DEFAULT_ERROR, { cause });
  }
  if (!data.success) throw new Error(data.error || DEFAULT_ERROR);
  return data;
}

export const request = (method, path, body) =>
  send(path, {
    method,
    keepalive: method === 'PUT', // So changes are still saved if the page is closing
    ...(body && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  });

export function postResume(path, file, fields = {}) {
  const body = new FormData();
  Object.entries(fields).forEach(([name, value]) => body.append(name, value));
  body.append('resume', file);
  return send(path, { method: 'POST', body });
}
