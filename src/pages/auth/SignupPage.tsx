import { useId, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { useAuth } from '@/contexts/authContextValue';

export function SignupPage() {
  const { signUpWithEmail, signInWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({ username: false, email: false, password: false });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);

  const usernameId = useId();
  const usernameHintId = useId();
  const usernameErrorId = useId();
  const emailId = useId();
  const emailErrorId = useId();
  const passwordId = useId();
  const passwordRulesId = useId();
  const passwordErrorId = useId();

  const cleanUsername = username.trim();
  const usernameValid = /^[\p{L}\p{N}_-]{2,20}$/u.test(cleanUsername);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const passwordValid = password.length >= 8;

  const usernameError =
    (touched.username || submitted) && !usernameValid
      ? 'Choose an explorer name of 2 to 20 characters (letters, numbers, _ or -).'
      : null;

  const emailError =
    (touched.email || submitted) && !emailValid
      ? 'Enter an email address in the format explorer@example.com.'
      : null;

  const passwordError =
    (touched.password || submitted) && !passwordValid
      ? 'Password must be at least 8 characters long.'
      : null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitted(true);
    setServerError(null);

    if (!usernameValid || !emailValid || !passwordValid) {
      return;
    }

    setSubmitting(true);
    const { error, needsEmailConfirmation } = await signUpWithEmail(email, password, cleanUsername);
    setSubmitting(false);

    if (error) {
      setServerError(error);
      return;
    }

    if (needsEmailConfirmation) {
      setConfirmationSent(true);
      return;
    }

    navigate('/dashboard', { replace: true });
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

  if (confirmationSent) {
    return (
      <AuthLayout
        title="Verify your dispatch"
        subtitle="One step remains before your map half is unsealed."
      >
        <div
          role="status"
          className="rounded-2xl border border-emerald-500/35 bg-emerald-950/25 p-6 text-sm text-emerald-100"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#fbf6ec]">Confirmation link sent</p>
              <p className="mt-1.5 leading-relaxed text-[#dfd0b4]/85">
                We sent a verification email to <span className="font-medium text-[#fbf6ec]">{email}</span>.
                Open the link to activate your explorer profile and enter the lobby.
              </p>
            </div>
          </div>
          <Link
            to="/login"
            className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#c8283f] px-4 py-2.5 text-sm font-semibold text-[#fbf6ec] hover:bg-[#e03a52]"
          >
            Back to Sign in
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Claim your half of the map"
      subtitle="Create your explorer profile to start or join a two-player expedition."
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
          <label htmlFor={usernameId} className="block text-sm font-medium text-[#f4ebd9]">
            Explorer name
          </label>
          <span id={usernameHintId} className="mt-0.5 block text-xs text-[#dfd0b4]/60">
            2 to 20 characters; letters, numbers, underscores, or hyphens.
          </span>
          <input
            id={usernameId}
            name="username"
            type="text"
            autoComplete="nickname"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            required
            enterKeyHint="next"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (serverError) setServerError(null);
            }}
            onBlur={() => setTouched((prev) => ({ ...prev, username: true }))}
            aria-invalid={usernameError ? 'true' : 'false'}
            aria-describedby={usernameError ? `${usernameHintId} ${usernameErrorId}` : usernameHintId}
            className={`auth-input mt-1.5 min-h-[48px] w-full rounded-xl border border-[#2f2633] bg-[#1b161e] px-4 py-3 text-[#fbf6ec] placeholder-[#dfd0b4]/35 transition-colors focus:border-[#c8283f] focus:outline-none ${
              usernameError ? 'is-invalid' : ''
            }`}
            placeholder="LanternKeeper"
          />
          {usernameError && (
            <p id={usernameErrorId} className="mt-1.5 text-xs text-[#ff8b9b]">
              Error: {usernameError}
            </p>
          )}
        </div>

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
          <label htmlFor={passwordId} className="block text-sm font-medium text-[#f4ebd9]">
            Password
          </label>
          <span id={passwordRulesId} className="mt-0.5 block text-xs text-[#dfd0b4]/60">
            At least 8 characters.
          </span>
          <div className="relative mt-1.5">
            <input
              id={passwordId}
              name="password"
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
              onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
              aria-invalid={passwordError ? 'true' : 'false'}
              aria-describedby={passwordError ? `${passwordRulesId} ${passwordErrorId}` : passwordRulesId}
              className={`auth-input min-h-[48px] w-full rounded-xl border border-[#2f2633] bg-[#1b161e] py-3 pl-4 pr-12 text-[#fbf6ec] placeholder-[#dfd0b4]/35 transition-colors focus:border-[#c8283f] focus:outline-none ${
                passwordError ? 'is-invalid' : ''
              }`}
              placeholder="Create a strong password"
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
          {submitting ? 'Creating account...' : 'Create account'}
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
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-[#e03a52] hover:text-[#ff7086]">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
