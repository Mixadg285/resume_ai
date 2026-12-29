const SITE = 'Resuleaf'

/**
 * Sends account emails through Brevo's web API. Hosts such as Render block the ports normal email uses.
 *
 * @param {object} options
 * @param {string} options.apiKey
 * @param {string} options.from Address the emails come from, which must be verified with Brevo
 */
export function createBrevo({ apiKey, from }) {
  return async ({ to, subject, text, button, url }) => {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': apiKey, 'content-type': 'application/json' },
      body: JSON.stringify({
        sender: { name: SITE, email: from },
        to: [{ email: to }],
        subject,
        textContent: `${text}\n\n${button}: ${url}`,
        htmlContent: toHtml({ text, button, url }),
      }),
      signal: AbortSignal.timeout(15_000),
    })
    if (!res.ok) throw new Error(`Brevo could not send an email (${res.status}): ${(await res.text()).slice(0, 300)}`)
  }
}

/** For trying out accounts on your own computer: shows the link in the terminal instead of sending it. */
export async function printEmail({ to, subject, url }) {
  console.log(`\nEmail to ${to}: ${subject}\n${url}\n`)
}

function toHtml({ text, button, url }) {
  const link = url.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  return `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#14301f;max-width:480px">
<p style="font-size:22px;font-weight:bold">${SITE}</p>
<p>${text}</p>
<p><a href="${link}" style="display:inline-block;background:#1e6b3c;color:#ffffff;padding:12px 24px;font-weight:bold;text-decoration:none">${button}</a></p>
<p style="color:#3c5446;font-size:14px">If the button doesn't work, open this link:<br>${link}</p>
</div>`
}
