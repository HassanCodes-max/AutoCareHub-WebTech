const { env } = require('../../config/env');

/**
 * Transactional email with a small provider abstraction. All credentials come from backend
 * environment variables and never reach the browser.
 *
 *   EMAIL_PROVIDER=brevo   Brevo HTTPS API (BREVO_API_KEY)       - works on hosts that block SMTP ports
 *   EMAIL_PROVIDER=resend  Resend HTTPS API (RESEND_API_KEY)
 *   EMAIL_PROVIDER=smtp    Any SMTP server via Nodemailer (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS)
 *   EMAIL_PROVIDER=log     Development only: prints the email to the console, sends nothing
 *   (empty)                Email disabled
 */

const PROVIDERS = ['brevo', 'resend', 'smtp', 'log'];

function missingSettings(cfg = env.email) {
  const missing = [];
  if (!cfg.provider) return ['EMAIL_PROVIDER'];
  if (!PROVIDERS.includes(cfg.provider)) return [`EMAIL_PROVIDER (unknown value "${cfg.provider}")`];
  if (cfg.provider === 'log') return env.isProduction ? ['EMAIL_PROVIDER (the "log" provider is disabled in production)'] : [];
  if (!cfg.from) missing.push('EMAIL_FROM');
  if (cfg.provider === 'brevo' && !cfg.brevoApiKey) missing.push('BREVO_API_KEY');
  if (cfg.provider === 'resend' && !cfg.resendApiKey) missing.push('RESEND_API_KEY');
  if (cfg.provider === 'smtp') {
    if (!cfg.smtp.host) missing.push('SMTP_HOST');
    if (!cfg.smtp.user) missing.push('SMTP_USER');
    if (!cfg.smtp.pass) missing.push('SMTP_PASS');
  }
  return missing;
}

function isEmailConfigured() {
  return missingSettings().length === 0;
}

/** Safe summary for the admin panel: never includes keys or passwords. */
function getEmailStatus() {
  const missing = missingSettings();
  return {
    configured: missing.length === 0,
    provider: env.email.provider || null,
    from: env.email.from || null,
    fromName: env.email.fromName,
    deliversRealEmail: missing.length === 0 && env.email.provider !== 'log',
    missing,
  };
}

let smtpTransport = null;
function getSmtpTransport() {
  if (!smtpTransport) {
    // Loaded lazily so the app runs without Nodemailer being configured.
    const nodemailer = require('nodemailer');
    const { host, port, secure, user, pass } = env.email.smtp;
    smtpTransport = nodemailer.createTransport({
      host,
      port,
      secure: secure || port === 465,
      auth: { user, pass },
      connectionTimeout: env.email.timeoutMs,
      greetingTimeout: env.email.timeoutMs,
      socketTimeout: env.email.timeoutMs,
    });
  }
  return smtpTransport;
}

async function postJson(url, headers, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.email.timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await res.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { raw: text.slice(0, 200) };
    }
    if (!res.ok) {
      const reason = data.message || data.error || data.name || data.raw || res.statusText;
      const err = new Error(`Email provider rejected the request (HTTP ${res.status}): ${reason}`);
      err.permanent = res.status === 400 || res.status === 401 || res.status === 403 || res.status === 422;
      throw err;
    }
    return data;
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('Email provider did not respond in time.');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

const send = {
  async brevo(msg) {
    const data = await postJson(
      'https://api.brevo.com/v3/smtp/email',
      { 'api-key': env.email.brevoApiKey },
      {
        sender: { name: env.email.fromName, email: env.email.from },
        to: [{ email: msg.to, name: msg.toName || undefined }],
        replyTo: env.email.replyTo ? { email: env.email.replyTo } : undefined,
        subject: msg.subject,
        htmlContent: msg.html,
        textContent: msg.text,
      }
    );
    return data.messageId || '';
  },

  async resend(msg) {
    const data = await postJson(
      'https://api.resend.com/emails',
      { Authorization: `Bearer ${env.email.resendApiKey}` },
      {
        from: `${env.email.fromName} <${env.email.from}>`,
        to: [msg.to],
        reply_to: env.email.replyTo || undefined,
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
      }
    );
    return data.id || '';
  },

  async smtp(msg) {
    const info = await getSmtpTransport().sendMail({
      from: { name: env.email.fromName, address: env.email.from },
      to: msg.toName ? { name: msg.toName, address: msg.to } : msg.to,
      replyTo: env.email.replyTo || undefined,
      subject: msg.subject,
      html: msg.html,
      text: msg.text,
    });
    return info.messageId || '';
  },

  async log(msg) {
    console.log(
      `\n[email:log] NOT SENT (EMAIL_PROVIDER=log)\n  To: ${msg.to}\n  Subject: ${msg.subject}\n${msg.text
        .split('\n')
        .map((l) => `  | ${l}`)
        .join('\n')}\n`
    );
    return `log-${Date.now()}`;
  },
};

/**
 * Sends one email. Resolves to { messageId, provider, delivered } where `delivered` is false for
 * the development "log" provider. Throws when email is not configured or the provider fails.
 */
async function sendEmail(msg) {
  const missing = missingSettings();
  if (missing.length) {
    const err = new Error(`Email is not configured. Missing: ${missing.join(', ')}.`);
    err.code = 'EMAIL_NOT_CONFIGURED';
    throw err;
  }
  const provider = env.email.provider;
  const messageId = await send[provider](msg);
  return { messageId: String(messageId).slice(0, 200), provider, delivered: provider !== 'log' };
}

module.exports = { sendEmail, isEmailConfigured, getEmailStatus, missingSettings };
