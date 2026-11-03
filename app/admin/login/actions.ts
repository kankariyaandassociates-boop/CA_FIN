"use server";

import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { signIn } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createResetToken, sendResetEmail, verifyResetToken } from "@/lib/password-reset";

export type LoginState = { error?: string } | undefined;
export type ForgotPasswordState = { error?: string; success?: string } | undefined;
export type ResetPasswordState = { error?: string; success?: string } | undefined;

export async function loginAction(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: "/admin",
    });
    return undefined;
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Invalid email or password." };
    }
    throw error;
  }
}

export async function forgotPasswordAction(
  _prevState: ForgotPasswordState,
  formData: FormData
): Promise<ForgotPasswordState> {
  const parsed = z.string().email().safeParse(formData.get("email"));
  if (!parsed.success) return { error: "Enter a valid email address." };

  const user = await prisma.user.findUnique({ where: { email: parsed.data } });
  if (user) {
    const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
    const link = `${base}/admin/reset-password?token=${createResetToken(user)}`;
    try {
      await sendResetEmail(user.email, link);
    } catch (error) {
      console.error("Failed to send password reset email", error);
      return { error: "Could not send the reset email. Please try again later." };
    }
  }

  // Same response whether or not the account exists, so emails can't be probed.
  return { success: "If an account exists for that email, a reset link has been sent." };
}

const resetSchema = z
  .object({
    token: z.string().min(1),
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export async function resetPasswordAction(
  _prevState: ResetPasswordState,
  formData: FormData
): Promise<ResetPasswordState> {
  const parsed = resetSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const user = await verifyResetToken(parsed.data.token);
  if (!user) return { error: "This reset link is invalid or has expired." };

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(parsed.data.password, 12) },
  });

  return { success: "Password updated. You can now sign in." };
}
