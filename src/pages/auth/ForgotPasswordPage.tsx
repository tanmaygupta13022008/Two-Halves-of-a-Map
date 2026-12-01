import { useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { useAuth } from '@/contexts/authContextValue';

export function ForgotPasswordPage() {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const emailId = useId();
  const emailErrorId = useId();

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const emailError =
    (touched || submitted) && !emailValid
      ? 'Enter an email address in the format explorer@example.com.'
      : null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitted(true);
    setServerError(null);

    if (!emailValid) return;

    setSubmitting(true);
    const { error } = await sendPasswordReset(email);
    setSubmitting(false);

    if (error) {
      setServerError(error);
      return;
    }

    setSent(true);
  }

  return (
    <AuthLayout
      title="Reset your key"
      subtitle="Enter the email linked to your explorer profile and we will send a recovery link."
    >
      {sent ? (
        <div
          role="status"
          className="rounded-2xl border border-emerald-500/35 bg-emerald-950/25 p-6 text-sm text-emerald-100"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#fbf6ec]">Reset link dispatched</p>
              <p className="mt-1.5 leading-relaxed text-[#dfd0b4]/85">
                If an account matches <span className="font-medium text-[#fbf6ec]">{email}</span>, a
                password reset link is on its way.
              </p>
            </div>
          </div>
          <Link
            to="/login"
            className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#c8283f] px-4 py-2.5 text-sm font-semibold text-[#fbf6ec] hover:bg-[#e03a52]"
          >
            Return to Sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {serverError && (
            <div
              role="alert"
              className="rounded-xl border border-[#e03a52]/50 bg-[#c8283f]/15 px-4 py-3 text-sm text-[#ffd9de]"
            >
              {serverError}
            </div>
          )}

          <div>
            <label htmlFor={emailId} className="block text-sm font-medium text-[#f4ebd9]">
              Email address
            </label>
            <input
              id={emailId}
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              required
              enterKeyHint="done"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (serverError) setServerError(null);
              }}
              onBlur={() => setTouched(true)}
              aria-invalid={emailError ? 'true' : 'false'}
              aria-describedby={emailError ? emailErrorId : undefined}
              className={`auth-input mt-1.5 min-h-[48px] w-full rounded-xl border border-[#2f2633] bg-[#1b161e] px-4 py-3 text-[#fbf6ec] placeholder-[#dfd0b4]/35 transition-colors focus:border-[#c8283f] focus:outline-none ${
                emailError ? 'is-invalid' : ''
              }`}
              placeholder="explorer@example.com"
            />
            {emailError && (
              <p id={emailErrorId} className="mt-1.5 text-xs text-[#ff8b9b]">
                Error: {emailError}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#c8283f] px-5 py-3 text-sm font-semibold text-[#fbf6ec] shadow-lg shadow-[#c8283f]/25 transition-all hover:bg-[#e03a52] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {submitting ? 'Sending link...' : 'Send reset link'}
          </button>

          <p className="text-center text-sm text-[#dfd0b4]/75">
            Remembered your password?{' '}
            <Link to="/login" className="font-semibold text-[#e03a52] hover:text-[#ff7086]">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
