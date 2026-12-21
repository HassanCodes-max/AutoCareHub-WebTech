/**
 * Email templates. Table-based, inline-styled HTML so they render in Gmail, Outlook and mobile
 * mail apps, plus a plain-text version. Every user-provided value is HTML-escaped.
 * No remote images are used, so nothing is blocked by "load images" settings.
 */

const NAVY = '#101D32';
const GREEN = '#22C55E';
const SLATE = '#64748B';

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDay(day) {
  // `day` is a calendar date "YYYY-MM-DD"; format it without shifting timezones.
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

const km = (n) => `${Math.round(Number(n) || 0).toLocaleString('en-US')} km`;

function layout({ preheader, heading, intro, rows = [], note, ctaLabel, ctaUrl, footer }) {
  const rowHtml = rows
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:8px 0;color:${SLATE};font-size:14px;width:40%;vertical-align:top;">${esc(label)}</td>
          <td style="padding:8px 0;color:${NAVY};font-size:14px;font-weight:600;vertical-align:top;">${esc(value)}</td>
        </tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${esc(heading)}</title>
</head>
<body style="margin:0;padding:0;background:#F1F5F9;font-family:Segoe UI,Helvetica,Arial,sans-serif;">
<span style="display:none!important;opacity:0;color:transparent;height:0;width:0;overflow:hidden;">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F1F5F9;padding:24px 12px;">
  <tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border-radius:14px;overflow:hidden;border:1px solid #E2E8F0;">
      <tr>
        <td style="background:${NAVY};padding:20px 28px;">
          <span style="font-size:20px;font-weight:800;color:#FFFFFF;letter-spacing:-0.3px;">AutoCare<span style="color:${GREEN};"> Hub</span></span>
        </td>
      </tr>
      <tr>
        <td style="padding:28px;">
          <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:${NAVY};">${esc(heading)}</h1>
          <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#334155;">${intro}</p>
          ${rowHtml ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #E2E8F0;border-bottom:1px solid #E2E8F0;margin-bottom:20px;">${rowHtml}</table>` : ''}
          ${note ? `<p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#334155;">${note}</p>` : ''}
          ${
            ctaUrl
              ? `<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:8px;background:${GREEN};">
                  <a href="${esc(ctaUrl)}" style="display:inline-block;padding:12px 22px;font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:8px;">${esc(ctaLabel)}</a>
                </td></tr></table>`
              : ''
          }
        </td>
      </tr>
      <tr>
        <td style="padding:18px 28px;background:#F8FAFC;border-top:1px solid #E2E8F0;font-size:12px;line-height:1.6;color:${SLATE};">${footer}</td>
      </tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

const KIND_COPY = {
  advance: (c) => ({
    subject: `Upcoming: ${c.title} for ${c.vehicleName} on ${c.dueDateText}`,
    heading: `${c.title} is coming up`,
    intro: `Hi ${esc(c.firstName)}, this is a friendly reminder that <strong>${esc(c.title)}</strong> for your <strong>${esc(
      c.vehicleName
    )}</strong> is due in ${c.daysLeft} day${c.daysLeft === 1 ? '' : 's'}.`,
  }),
  due: (c) =>
    c.daysLeft < 0
      ? {
          subject: `Overdue: ${c.title} for ${c.vehicleName}`,
          heading: `${c.title} is overdue`,
          intro: `Hi ${esc(c.firstName)}, <strong>${esc(c.title)}</strong> for your <strong>${esc(c.vehicleName)}</strong> was due on ${esc(
            c.dueDateText
          )}. If it has already been done, you can mark the reminder as completed.`,
        }
      : {
          subject: `Due today: ${c.title} for ${c.vehicleName}`,
          heading: `${c.title} is due today`,
          intro: `Hi ${esc(c.firstName)}, <strong>${esc(c.title)}</strong> for your <strong>${esc(c.vehicleName)}</strong> is due today.`,
        },
  'km-soon': (c) => ({
    subject: `Coming up at ${km(c.dueMileage)}: ${c.title} for ${c.vehicleName}`,
    heading: `${c.title} is coming up`,
    intro: `Hi ${esc(c.firstName)}, your <strong>${esc(c.vehicleName)}</strong> is ${esc(km(c.kmLeft))} away from the mileage set for <strong>${esc(
      c.title
    )}</strong>.`,
  }),
  'km-due': (c) => ({
    subject: `Mileage reached: ${c.title} for ${c.vehicleName}`,
    heading: `${c.title} is due`,
    intro: `Hi ${esc(c.firstName)}, your <strong>${esc(c.vehicleName)}</strong> has reached the mileage set for <strong>${esc(c.title)}</strong>.`,
  }),
};

/**
 * @param {object} c context: kind, firstName, title, serviceType, description, vehicleName, registration,
 *   dueDay ("YYYY-MM-DD" or null), daysLeft, dueMileage, currentMileage, kmLeft, link, profileLink
 */
function reminderEmail(c) {
  const ctx = { ...c, dueDateText: c.dueDay ? formatDay(c.dueDay) : '' };
  const copy = KIND_COPY[c.kind](ctx);
  const rows = [
    ['Vehicle', c.vehicleName],
    ['Registration', c.registration],
    ['Reminder', c.title],
    ['Service type', c.serviceType],
    ['Due date', ctx.dueDateText],
    ['Due at mileage', c.dueMileage != null ? km(c.dueMileage) : ''],
    ['Current mileage', c.currentMileage != null ? km(c.currentMileage) : ''],
    ['Notes', c.description],
  ];
  const footer = `You are receiving this because email reminders are turned on in your AutoCare Hub account.
    This is a reminder only &mdash; no service has been booked. To change or stop these emails, open
    <a href="${esc(c.profileLink)}" style="color:${SLATE};">My Profile &rarr; Notifications</a>.`;

  const html = layout({
    preheader: copy.subject,
    heading: copy.heading,
    intro: copy.intro,
    rows,
    ctaLabel: 'View maintenance reminder',
    ctaUrl: c.link,
    footer,
  });

  const text = [
    copy.heading,
    '',
    copy.intro.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>'),
    '',
    ...rows.filter(([, v]) => v !== undefined && v !== null && v !== '').map(([l, v]) => `${l}: ${v}`),
    '',
    `View maintenance reminder: ${c.link}`,
    '',
    'This is a reminder only - no service has been booked.',
    `Change or stop these emails: ${c.profileLink}`,
  ].join('\n');

  return { subject: copy.subject, html, text };
}

function testEmail({ firstName, provider, appUrl }) {
  const html = layout({
    preheader: 'Your AutoCare Hub email settings work.',
    heading: 'Test email from AutoCare Hub',
    intro: `Hi ${esc(firstName)}, if you can read this, AutoCare Hub can send email through <strong>${esc(provider)}</strong>.`,
    note: 'Maintenance reminder emails will be sent to each user\'s registered address when their reminders become due.',
    ctaLabel: 'Open AutoCare Hub',
    ctaUrl: appUrl,
    footer: 'This test was requested from the AutoCare Hub admin panel and was sent only to your own address.',
  });
  const text = `Test email from AutoCare Hub\n\nHi ${firstName}, if you can read this, AutoCare Hub can send email through ${provider}.\n\nOpen AutoCare Hub: ${appUrl}`;
  return { subject: 'AutoCare Hub test email', html, text };
}

module.exports = { reminderEmail, testEmail, esc };
