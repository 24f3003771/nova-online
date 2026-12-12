import { SITE_URL } from '@/lib/site'

export type CodeEmail = { kind: 'email-verification' | 'forget-password'; code: string; name?: string; minutes: number }

const WORDS = {
  'email-verification': {
    subject: (code: string) => `${code} is your Nova Online code`,
    preview: 'Your invitation is inside. Type in the code and come on in.',
    title: 'Your invitation is inside',
    body: 'The lights are up, the music is ready, and your spot is saved. Type this code on the registration page and come on in.',
    ignore: 'Did not sign up for Nova Online? You can ignore this email and nothing will happen.',
  },
  'forget-password': {
    subject: (code: string) => `${code} is your Nova Online reset code`,
    preview: 'Type in the code to set a new password.',
    title: 'Let’s get you back in',
    body: 'It happens to all of us. Type this code on the login page, choose a new password, and the fest is yours again.',
    ignore: 'Did not ask for this? You can ignore this email. Your password stays the same.',
  },
}

/** The name is typed by whoever filled in the form, so only a plain first name is ever shown. */
function firstName(name: string | undefined) {
  const first = name?.trim().split(/\s+/)[0] ?? ''
  return new RegExp("^[\\p{L}\\p{M}'-]{2,20}$", 'u').test(first) ? first : ''
}

/**
 * The email with the six digits. Tables and inline styles, because Outlook ignores most other layout, and
 * every word is real text on a plain colour, because IIMB's Outlook blocks images until someone allows them.
 */
export function codeEmail({ kind, code, name, minutes }: CodeEmail) {
  const words = WORDS[kind]
  const hello = firstName(name) ? `Hi ${firstName(name)},` : 'Hi there,'
  const time = `It works for ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`
  const secret = 'Keep it to yourself. Nobody from the Nova team will ever ask you for it.'
  const about = 'Nova Online 2026, the BBA DBE fest of IIM Bangalore. Made by students, for everyone who shows up.'
  const font = "font-family:'Segoe UI',Montserrat,Helvetica,Arial,sans-serif;"

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${words.title}</title>
</head>
<body style="margin:0;padding:0;background-color:#fff1f5;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${words.preview}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#fff1f5" style="background-color:#fff1f5;">
<tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="width:100%;max-width:560px;background-color:#ffffff;">
<tr><td align="center" bgcolor="#e6246f" style="background-color:#e6246f;padding:30px 20px 8px;">
<p style="margin:0;font-family:Impact,'Arial Narrow Bold','Arial Black',sans-serif;font-size:46px;line-height:50px;color:#ffe600;">NOVA ONLINE&rsquo;26</p>
<p style="margin:8px 0 0;${font}font-size:16px;line-height:24px;font-weight:600;color:#ffffff;">The BBA DBE fest of IIM Bangalore</p>
</td></tr>
<tr><td bgcolor="#e6246f" style="background-color:#e6246f;font-size:0;line-height:0;"><img src="${SITE_URL}/mail/campus.jpg" width="560" alt="" style="display:block;width:100%;max-width:560px;height:auto;border:0;"></td></tr>
<tr><td style="padding:34px 32px 8px;${font}color:#3b0a2a;">
<h1 style="margin:0 0 16px;font-size:26px;line-height:34px;font-weight:700;color:#3b0a2a;">${words.title}</h1>
<p style="margin:0 0 10px;font-size:16px;line-height:26px;">${hello}</p>
<p style="margin:0;font-size:16px;line-height:26px;">${words.body}</p>
</td></tr>
<tr><td align="center" style="padding:22px 32px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
<td align="center" bgcolor="#ffc414" style="background-color:#ffc414;padding:22px 12px;">
<span style="font-family:Consolas,'Courier New',monospace;font-size:42px;line-height:48px;font-weight:700;letter-spacing:8px;color:#3b0a2a;">${code}</span>
</td></tr></table>
</td></tr>
<tr><td style="padding:0 32px 34px;${font}color:#3b0a2a;">
<p style="margin:0 0 14px;font-size:16px;line-height:26px;"><strong>${time}</strong> ${secret}</p>
<p style="margin:0;font-size:14px;line-height:22px;color:#6b4159;">${words.ignore}</p>
</td></tr>
<tr><td bgcolor="#3b0a2a" style="background-color:#3b0a2a;padding:22px 32px;${font}font-size:14px;line-height:22px;color:#f6dfe9;">
${about}<br><a href="${SITE_URL}" style="color:#ffc414;font-weight:600;">${SITE_URL.replace(/^https?:\/\//, '')}</a>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`

  const text = [`Nova Online'26`, '', words.title, '', hello, words.body, '', `Your code: ${code}`, '', `${time} ${secret}`, '', words.ignore, '', about, SITE_URL].join('\n')
  return { subject: words.subject(code), html, text }
}
