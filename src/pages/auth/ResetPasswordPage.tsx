import { useId, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { useAuth } from '@/contexts/authContextValue';

export function ResetPasswordPage() {
  const { updatePassword, session } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);

  const passwordId = useId();
  const rulesId = useId();
  const errorId = useId();

  const passwordValid = password.length >= 8;
  const passwordError =
    (touched || submitted) && !passwordValid
      ? 'New password must be at least 8 characters long.'
      : null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitted(true);
    setServerError(null);

    if (!passwordValid) return;

    setSubmitting(true);
    const { error } = await updatePassword(password);
    setSubmitting(false);

    if (error) {
      setServerError(error);
      return;
    }

    setUpdated(true);
    setTimeout(() => navigate('/dashboard', { replace: true }), 1400);
  }

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a new password for your explorer account."
    >
      {updated ? (
        <div
          role="status"
          className="rounded-2xl border border-emerald-500/35 bg-emerald-950/25 p-6 text-sm text-emerald-100"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#fbf6ec]">Password updated</p>
              <p className="mt-1 text-[#dfd0b4]/85">Redirecting you to your expedition dashboard...</p>
            </div>
          </div>
        </div>
      ) : !session ? (
        <div className="space-y-4 rounded-2xl border border-[#2f2633] bg-[#1b161e] p-6 text-sm text-[#dfd0b4]/85">
          <p>
            Open this page using the recovery link sent to your email address so we can verify your
            session.
          </p>
          <Link
            to="/forgot-password"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#c8283f] px-4 py-2.5 text-sm font-semibold text-[#fbf6ec] hover:bg-[#e03a52]"
          >
            Request a reset link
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
            <label htmlFor={passwordId} className="block text-sm font-medium text-[#f4ebd9]">
              New password
            </label>
            <span id={rulesId} className="mt-0.5 block text-xs text-[#dfd0b4]/60">
              At least 8 characters.
            </span>
            <div className="relative mt-1.5">
              <input
                id={passwordId}
                name="new-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={8}
                required
                enterKeyHint="done"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (serverError) setServerError(null);
                }}
                onBlur={() => setTouched(true)}
                aria-invalid={passwordError ? 'true' : 'false'}
                aria-describedby={passwordError ? `${rulesId} ${errorId}` : rulesId}
                className={`auth-input min-h-[48px] w-full rounded-xl border border-[#2f2633] bg-[#1b161e] py-3 pl-4 pr-12 text-[#fbf6ec] placeholder-[#dfd0b4]/35 transition-colors focus:border-[#c8283f] focus:outline-none ${
                  passwordError ? 'is-invalid' : ''
                }`}
                placeholder="Enter a new password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#dfd0b4]/70 transition-colors hover:bg-white/5 hover:text-[#fbf6ec]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {passwordError && (
              <p id={errorId} className="mt-1.5 text-xs text-[#ff8b9b]">
                Error: {passwordError}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#c8283f] px-5 py-3 text-sm font-semibold text-[#fbf6ec] shadow-lg shadow-[#c8283f]/25 transition-all hover:bg-[#e03a52] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {submitting ? 'Updating password...' : 'Update password'}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
