import Link from "next/link"
import { ResetPasswordForm } from "@/components/reset-password-form"
import { verifyResetToken } from "@/lib/password-reset"

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token } = await searchParams
  const valid = token ? !!(await verifyResetToken(token)) : false

  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        {valid && token ? (
          <ResetPasswordForm token={token} />
        ) : (
          <div className="space-y-3 text-center">
            <p className="text-sm text-destructive">This reset link is invalid or has expired.</p>
            <Link href="/admin/forgot-password" className="text-sm underline underline-offset-4">
              Request a new link
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
