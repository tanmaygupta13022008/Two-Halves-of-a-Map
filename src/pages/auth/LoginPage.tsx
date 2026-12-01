import { useId, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { useAuth } from '@/contexts/authContextValue';

export function LoginPage() {
  const { signInWithEmail, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState<{ email: boolean; password: boolean }>({
    email: false,
    password: false,
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const emailId = useId();
  const emailErrorId = useId();
  const passwordId = useId();
  const passwordErrorId = useId();

  const emailError =
    (touched.email || submitted) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ? 'Enter an email address in the format explorer@example.com.'
      : null;

  const passwordError =
    (touched.password || submitted) && password.length < 1
      ? 'Enter your password to sign in.'
      : null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitted(true);
    setServerError(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || password.length < 1) {
      return;
    }

    setSubmitting(true);
    const { error } = await signInWithEmail(email, password);
    setSubmitting(false);

    if (error) {
      setServerError(error);
      return;
    }

    navigate(from, { replace: true });
  }

  async function handleGoogle() {
    setServerError(null);
    setGoogleLoading(true);
    const { error } = await signInWithGoogle();
    if (error) {
      setGoogleLoading(false);
      setServerError(error);
    }
  }

  return (
    <AuthLayout
      title="Return to the expedition"
      subtitle="Sign in with your explorer credentials to rejoin your partner or open a new map."
    >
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
            enterKeyHint="next"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (serverError) setServerError(null);
            }}
            onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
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

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor={passwordId} className="block text-sm font-medium text-[#f4ebd9]">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-[#e03a52] transition-colors hover:text-[#ff7086]"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative mt-1.5">
            <input
              id={passwordId}
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              enterKeyHint="done"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (serverError) setServerError(null);
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
              aria-invalid={passwordError ? 'true' : 'false'}
              aria-describedby={passwordError ? passwordErrorId : undefined}
              className={`auth-input min-h-[48px] w-full rounded-xl border border-[#2f2633] bg-[#1b161e] py-3 pl-4 pr-12 text-[#fbf6ec] placeholder-[#dfd0b4]/35 transition-colors focus:border-[#c8283f] focus:outline-none ${
                passwordError ? 'is-invalid' : ''
              }`}
              placeholder="Enter your password"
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
            <p id={passwordErrorId} className="mt-1.5 text-xs text-[#ff8b9b]">
              Error: {passwordError}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || googleLoading}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#c8283f] px-5 py-3 text-sm font-semibold text-[#fbf6ec] shadow-lg shadow-[#c8283f]/25 transition-all hover:bg-[#e03a52] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {submitting ? 'Signing in...' : 'Sign in'}
        </button>

        <div className="relative py-2">
          <div className="red-thread-divider" aria-hidden="true" />
          <span className="relative -top-2.5 mx-auto block w-fit bg-[#120f14] px-3 text-xs uppercase tracking-widest text-[#dfd0b4]/50">
            or
          </span>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={submitting || googleLoading}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-3 rounded-xl border border-[#2f2633] bg-[#1b161e] px-5 py-3 text-sm font-medium text-[#f4ebd9] transition-colors hover:border-[#dfd0b4]/40 hover:bg-[#231d27] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {googleLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.4c-.2 1.2-1.4 3.6-5.4 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.2 14.6 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12s4.3 9.7 9.7 9.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z"
              />
            </svg>
          )}
          Continue with Google
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[#dfd0b4]/75">
        New to the expedition?{' '}
        <Link to="/signup" className="font-semibold text-[#e03a52] hover:text-[#ff7086]">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
