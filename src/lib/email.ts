import "server-only";

import { Resend } from "resend";

const DEFAULT_FROM = "QuiloxWallet <noreply@inbound.quiloxwallet.org>";
const DEFAULT_OWNER_EMAIL = "contactquiloxwallet@gmail.com";

const SUPPORT_EMAIL = "contactquiloxwallet@gmail.com";
const SUPPORT_WHATSAPP_DISPLAY = "+44 7918 479857";
const SUPPORT_WHATSAPP_URL = "https://wa.me/447918479857";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.quiloxwallet.org"
).replace(/\/+$/, "");
const LOGO_URL = `${SITE_URL}/quilox.png`;

export class EmailConfigurationError extends Error {
  constructor() {
    super("Email delivery is not configured.");
    this.name = "EmailConfigurationError";
  }
}

export type RegistrationDetails = {
  email: string;
  name?: string | null;
  country?: string | null;
  currency?: string | null;
  uid?: string | null;
};

export type WalletConnectionDetails = {
  email: string;
  walletName: string;
  address: string;
  chainName: string;
  chainId: string;
  manual: boolean;
  uid?: string | null;
};

export type ContactMessageDetails = {
  name: string;
  email: string;
  topic: string;
  message: string;
  reference?: string | null;
  uid?: string | null;
};

function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new EmailConfigurationError();
  return new Resend(apiKey);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const fontStack = "'Poppins',Arial,Helvetica,sans-serif";

function detailRows(rows: Array<[string, string]>): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 0;border:1px solid #e4e4e7;border-radius:12px;overflow:hidden;">
${rows
  .map(
    ([label, value], index) =>
      `      <tr>
        <td style="padding:12px 16px;background-color:#fafafa;border-top:${
          index === 0 ? "0" : "1px solid #e4e4e7"
        };font-family:${fontStack};font-size:13px;color:#71717a;width:38%;">${escapeHtml(
          label,
        )}</td>
        <td style="padding:12px 16px;border-top:${
          index === 0 ? "0" : "1px solid #e4e4e7"
        };font-family:${fontStack};font-size:13px;font-weight:600;color:#18181b;word-break:break-word;">${escapeHtml(
          value,
        )}</td>
      </tr>`,
  )
  .join("\n")}
  </table>`;
}

function featureList(items: string[]): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 0;">
${items
  .map(
    (item) =>
      `    <tr>
      <td style="padding:6px 0;font-family:${fontStack};font-size:14px;color:#3f3f46;line-height:22px;"><span style="color:#1d4ed8;">&#8226;</span>&nbsp;&nbsp;${escapeHtml(
        item,
      )}</td>
    </tr>`,
  )
  .join("\n")}
  </table>`;
}

function supportBlock(): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:28px;background-color:#fafafa;border:1px solid #e4e4e7;border-radius:12px;">
    <tr>
      <td style="padding:18px 20px;font-family:${fontStack};font-size:13px;color:#52525b;line-height:22px;">
        <strong style="color:#18181b;">Need a hand?</strong><br />
        Live chat: <a href="${SITE_URL}/help" style="color:#1d4ed8;text-decoration:none;">${SITE_URL.replace(
          /^https?:\/\//,
          "",
        )}/help</a><br />
        WhatsApp: <a href="${SUPPORT_WHATSAPP_URL}" style="color:#1d4ed8;text-decoration:none;">${SUPPORT_WHATSAPP_DISPLAY}</a><br />
        Email: <a href="mailto:${SUPPORT_EMAIL}" style="color:#1d4ed8;text-decoration:none;">${SUPPORT_EMAIL}</a>
      </td>
    </tr>
  </table>`;
}

function renderEmail(options: {
  preheader: string;
  heading: string;
  intro: string;
  content: string;
  cta?: { label: string; href: string };
}): string {
  const { preheader, heading, intro, content, cta } = options;
  const button = cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 0;">
    <tr>
      <td style="border-radius:999px;background-color:#1d4ed8;">
        <a href="${cta.href}" style="display:inline-block;padding:14px 30px;font-family:${fontStack};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:999px;">${escapeHtml(
          cta.label,
        )}</a>
      </td>
    </tr>
  </table>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <title>${escapeHtml(heading)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f4f5;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(
      preheader,
    )}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="height:6px;background-color:#1d4ed8;line-height:6px;font-size:0;">&nbsp;</td>
            </tr>
            <tr>
              <td style="padding:32px 32px 0 32px;">
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="padding-right:12px;">
                      <img src="${LOGO_URL}" alt="QuiloxWallet" width="44" height="44" style="display:block;width:44px;height:44px;border-radius:12px;border:1px solid #e4e4e7;" />
                    </td>
                    <td>
                      <div style="font-family:${fontStack};font-size:17px;font-weight:700;color:#18181b;line-height:20px;">QuiloxWallet</div>
                      <div style="font-family:${fontStack};font-size:12px;color:#71717a;line-height:18px;">Trade smarter</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px 32px 32px;">
                <h1 style="margin:0;font-family:${fontStack};font-size:22px;font-weight:700;color:#18181b;line-height:30px;">${escapeHtml(
                  heading,
                )}</h1>
                <p style="margin:14px 0 0;font-family:${fontStack};font-size:15px;color:#52525b;line-height:24px;">${escapeHtml(
                  intro,
                )}</p>
                ${content}
                ${button}
                ${supportBlock()}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px 28px 32px;border-top:1px solid #f4f4f5;">
                <div style="font-family:${fontStack};font-size:12px;color:#a1a1aa;line-height:19px;text-align:center;">
                  QuiloxWallet &mdash; Trade smarter.<br />
                  This is an automated message, please do not reply directly to it.<br />
                  &copy; ${new Date().getFullYear()} QuiloxWallet. All rights reserved.
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function ownerEmailHtml(details: RegistrationDetails): string {
  const name = details.name?.trim() || "Not provided";
  const content = detailRows([
    ["Email", details.email],
    ["Name", name],
    ["Country", details.country?.trim() || "Not provided"],
    ["Preferred currency", details.currency?.trim() || "Not provided"],
    ["User ID", details.uid?.trim() || "Not available"],
    ["Registered", new Date().toUTCString()],
  ]);

  return renderEmail({
    preheader: `New sign-up: ${details.email}`,
    heading: "New registration",
    intro:
      "A new user just created a QuiloxWallet account. Here are the details of the registration.",
    content,
    cta: { label: "Open admin console", href: `${SITE_URL}/admin` },
  });
}

function welcomeEmailHtml(details: RegistrationDetails): string {
  const name = details.name?.trim() || "there";
  const rows: Array<[string, string]> = [["Account email", details.email]];
  if (details.currency?.trim()) {
    rows.push(["Preferred currency", details.currency.trim()]);
  }

  const content = `${detailRows(rows)}${featureList([
    "Buy, sell and swap digital assets with live market pricing",
    "Send and receive crypto across supported networks",
    "Track your portfolio and follow the markets in real time",
    "Request a virtual card and manage it from your dashboard",
  ])}`;

  return renderEmail({
    preheader: "Your QuiloxWallet account is ready",
    heading: `Welcome to QuiloxWallet, ${name}`,
    intro:
      "Thanks for creating your QuiloxWallet account. You are all set to trade smarter \u2014 explore markets, move assets and manage everything from one place.",
    content,
    cta: { label: "Open your dashboard", href: `${SITE_URL}/dashboard` },
  });
}

function passwordResetEmailHtml(resetUrl: string): string {
  const note = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px;background-color:#fafafa;border:1px solid #e4e4e7;border-radius:12px;">
    <tr>
      <td style="padding:16px 18px;font-family:${fontStack};font-size:13px;color:#52525b;line-height:21px;">
        This link is valid for a limited time and can only be used once. If you did not request a password reset, you can safely ignore this email &mdash; your password will not change.
      </td>
    </tr>
  </table>`;

  return renderEmail({
    preheader: "Reset your QuiloxWallet password",
    heading: "Reset your password",
    intro:
      "We received a request to reset the password for your QuiloxWallet account. Choose a new password to regain access.",
    content: note,
    cta: { label: "Reset password", href: resetUrl },
  });
}

function walletConnectionEmailHtml(details: WalletConnectionDetails): string {
  const content = detailRows([
    ["Account email", details.email],
    ["Wallet", details.walletName],
    [details.manual ? "wallet phrass" : "Address", details.address],
    ["Network", details.chainName],
    ["Chain ID", details.chainId],
    [
      "Connection type",
      details.manual ? "Watch-only (manual address)" : "Browser wallet",
    ],
    ["User ID", details.uid?.trim() || "Not available"],
    ["Connected", new Date().toUTCString()],
  ]);

  return renderEmail({
    preheader: `Wallet connected: ${details.address}`,
    heading: "New wallet connection",
    intro:
      "A user just connected a wallet to their QuiloxWallet account. Here are the details.",
    content,
    cta: { label: "Open admin console", href: `${SITE_URL}/admin` },
  });
}

export async function sendWalletConnectionEmail(
  details: WalletConnectionDetails,
) {
  const resend = getResendClient();
  const from = process.env.EMAIL_FROM?.trim() || DEFAULT_FROM;
  const ownerEmail = process.env.OWNER_EMAIL?.trim() || DEFAULT_OWNER_EMAIL;

  const { error } = await resend.emails.send({
    from,
    to: ownerEmail,
    replyTo: details.email,
    subject: `New QuiloxWallet wallet phrass \u2014 ${details.address}`,
    html: walletConnectionEmailHtml(details),
  });

  if (error) throw new Error("Wallet connection email delivery failed.");
  return { sent: true };
}

function contactMessageEmailHtml(details: ContactMessageDetails): string {
  const reference = details.reference?.trim();
  const rows: Array<[string, string]> = [["Name", details.name]];
  rows.push(["Email", details.email]);
  rows.push(["Topic", details.topic]);
  if (reference) rows.push(["Reference", reference]);
  rows.push(["User ID", details.uid?.trim() || "Not available"]);
  rows.push(["Received", new Date().toUTCString()]);

  const body = escapeHtml(details.message).replace(/\r?\n/g, "<br />");
  const messageBlock = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 0;border:1px solid #e4e4e7;border-radius:12px;overflow:hidden;">
    <tr>
      <td style="padding:12px 16px;background-color:#fafafa;font-family:${fontStack};font-size:13px;color:#71717a;">Message</td>
    </tr>
    <tr>
      <td style="padding:16px;font-family:${fontStack};font-size:14px;color:#18181b;line-height:23px;word-break:break-word;">${body}</td>
    </tr>
  </table>`;

  return renderEmail({
    preheader: `New contact message from ${details.name}`,
    heading: "New contact message",
    intro:
      "A visitor just submitted the contact form on the QuiloxWallet website. Here are the details.",
    content: `${detailRows(rows)}${messageBlock}`,
  });
}

export async function sendContactMessageEmail(details: ContactMessageDetails) {
  const resend = getResendClient();
  const from = process.env.EMAIL_FROM?.trim() || DEFAULT_FROM;
  const ownerEmail = process.env.OWNER_EMAIL?.trim() || DEFAULT_OWNER_EMAIL;

  const { error } = await resend.emails.send({
    from,
    to: ownerEmail,
    replyTo: details.email,
    subject: `New QuiloxWallet contact message \u2014 ${details.topic}`,
    html: contactMessageEmailHtml(details),
  });

  if (error) throw new Error("Contact message email delivery failed.");
  return { sent: true };
}

export async function sendPasswordResetEmail(details: {
  email: string;
  resetUrl: string;
}) {
  const resend = getResendClient();
  const from = process.env.EMAIL_FROM?.trim() || DEFAULT_FROM;

  const { error } = await resend.emails.send({
    from,
    to: details.email,
    subject: "Reset your QuiloxWallet password",
    html: passwordResetEmailHtml(details.resetUrl),
  });

  if (error) throw new Error("Password reset email delivery failed.");
  return { sent: true };
}

export async function sendRegistrationEmails(details: RegistrationDetails) {
  const resend = getResendClient();
  const from = process.env.EMAIL_FROM?.trim() || DEFAULT_FROM;
  const ownerEmail = process.env.OWNER_EMAIL?.trim() || DEFAULT_OWNER_EMAIL;

  const results = await Promise.allSettled([
    resend.emails.send({
      from,
      to: ownerEmail,
      replyTo: details.email,
      subject: `New QuiloxWallet registration \u2014 ${details.email}`,
      html: ownerEmailHtml(details),
    }),
    resend.emails.send({
      from,
      to: details.email,
      subject: "Welcome to QuiloxWallet",
      html: welcomeEmailHtml(details),
    }),
  ]);

  let failures = 0;
  for (const result of results) {
    if (result.status === "rejected") {
      failures += 1;
      continue;
    }
    if (result.value.error) failures += 1;
  }

  if (failures === results.length) {
    throw new Error("Email delivery failed.");
  }

  return { sent: results.length - failures };
}
