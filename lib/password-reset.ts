import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import nodemailer from "nodemailer";
import { prisma } from "@/lib/db";

const TOKEN_TTL_MS = 60 * 60 * 1000;

// The signing key includes the current password hash, so a token stops working
// as soon as the password changes (single use) without needing a DB table.
function sign(payload: string, passwordHash: string) {
  return createHmac("sha256", `${process.env.AUTH_SECRET}:${passwordHash}`)
    .update(payload)
    .digest("base64url");
}

export function createResetToken(user: { id: string; passwordHash: string }) {
  const payload = Buffer.from(`${user.id}.${Date.now() + TOKEN_TTL_MS}`).toString("base64url");
  return `${payload}.${sign(payload, user.passwordHash)}`;
}

export async function verifyResetToken(token: string) {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;

  const [userId, expires] = Buffer.from(payload, "base64url").toString().split(".");
  if (!userId || !expires || Number(expires) < Date.now()) return null;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return null;

  const expected = Buffer.from(sign(payload, user.passwordHash));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

  return user;
}

export async function sendResetEmail(to: string, link: string) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;

  if (!SMTP_HOST) {
    // No mail server configured (local development): print the link instead.
    console.log(`\n[password reset] Link for ${to}:\n${link}\n`);
    return;
  }

  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT ?? 587),
    secure: Number(SMTP_PORT) === 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
  });

  await transport.sendMail({
    from: SMTP_FROM ?? SMTP_USER,
    to,
    subject: "Reset your admin password",
    text: `Use this link to reset your password (valid for 1 hour):\n\n${link}\n\nIf you did not request this, you can ignore this email.`,
    html: `<p>Use this link to reset your password (valid for 1 hour):</p><p><a href="${link}">${link}</a></p><p>If you did not request this, you can ignore this email.</p>`,
  });
}
