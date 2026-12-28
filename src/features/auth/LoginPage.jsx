import React, { Suspense, lazy, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { login, fetchMe } from '../../api/auth.api.js';
import { setSession } from '../../app/store.js';
import { Button } from '@/components/primitives/button.jsx';
import { TooltipProvider } from '@/components/primitives/tooltip.jsx';
import { getDeploymentConfig, supportContactAction } from '@/config/deploymentConfig.js';
import { SIGN_IN_COPY, STORY_HEADLINE, STORY_VALUE_LINE } from '@/content/login.js';
import { useMediaQuery } from '@/hooks/useMediaQuery.js';
import { markWelcomePending } from '@/lib/welcomeFlag.js';
import { AuthFooter, AuthThemeToggle, ProductMark } from './AuthLayout.jsx';
import { FIELD_CLASS, FieldLabel, FormError, FormNotice, PasswordField } from './authFields.jsx';
import { GridSurface } from './story/GridSurface.jsx';
import { DEMO_LOGIN } from '@/demo/config.js';

// The story panel is its own chunk, loaded only where it is shown (≥ 1024px).
const LoginStory = lazy(() => import('./story/LoginStory.jsx'));

const WIDE_QUERY = '(min-width: 1024px)';
const CAPS_LOCK_HINT_ID = 'login-caps-lock';

/** "Contact Humaineeti" as a link, or the phone number when that is all there is. */
function SupportLine() {
  const contact = supportContactAction();
  return (
    <p className="text-sm text-muted-foreground">
      {SIGN_IN_COPY.accessPrompt}{' '}
      {contact.kind === 'link' ? (
        <a href={contact.href} className="font-medium text-foreground underline underline-offset-4 hover:text-primary">
          {SIGN_IN_COPY.accessAction}
        </a>
      ) : (
        <span className="font-medium text-foreground">{SIGN_IN_COPY.accessAction}: {contact.label}</span>
      )}
    </p>
  );
}

/** Below 1024px the story shrinks to its headline, above the form. */
function CompactStoryHeader() {
  return (
    <div className="relative overflow-hidden border-b border-border bg-muted px-4 pb-6 pt-14 sm:px-6 lg:hidden">
      <GridSurface />
      <div className="relative">
        <p className="text-xl font-semibold text-foreground">{STORY_HEADLINE}</p>
        <p className="mt-1 text-base text-muted-foreground">{STORY_VALUE_LINE}</p>
      </div>
    </div>
  );
}

/** True on a mouse or trackpad screen; false on touch, where autofocus opens the keyboard. */
function prefersFinePointer() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia('(pointer: fine)').matches;
}

export function LoginPage() {
  const focusOnLoad = prefersFinePointer();
  // After first-run setup: { email, notice } (features/setup/RegisterPage.jsx).
  const arrivedWith = useLocation().state || {};
  // Demo build: filled in with the demo user; the sign-in always enters the app.
  const [email, setEmail] = useState(arrivedWith.email || DEMO_LOGIN.email);
  const [password, setPassword] = useState(DEMO_LOGIN.password);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // Blocks a second submit (Enter pressed twice, a double click) before the
  // disabled button has rendered.
  const submittingRef = useRef(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isWide = useMediaQuery(WIDE_QUERY);
  const { organisationName } = getDeploymentConfig();

  async function onSubmit(e) {
    e.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setError(''); setBusy(true);
    try {
      const { access_token, refresh_token, user } = await login({ email, password });
      dispatch(setSession({ access_token, refresh_token, user }));
      const me = await fetchMe();
      dispatch(setSession({ user: me.user, organization: me.organization }));
      navigate('/');
      // Only a sign-in through this form asks for the welcome moment; a page
      // refresh restores the session from the cookie and never sets it.
      markWelcomePending();
    } catch (err) {
      const body = err?.response?.data?.error;
      // FORBIDDEN carries the reason: disabled, or no password set yet.
      setError(body?.code === 'FORBIDDEN' ? (body.message === 'User disabled' ? 'Account disabled' : body.message) : SIGN_IN_COPY.genericError);
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  }

  return (
    <TooltipProvider>
      <div className="min-h-dvh bg-background text-foreground lg:grid lg:h-dvh lg:grid-cols-[58fr_42fr] lg:overflow-hidden">
        {isWide && (
          <Suspense fallback={<div className="relative bg-muted"><GridSurface /></div>}>
            <LoginStory />
          </Suspense>
        )}

        <section aria-labelledby="sign-in-title" className="relative flex min-h-dvh flex-col lg:min-h-0 lg:overflow-y-auto lg:border-l lg:border-border">
          <AuthThemeToggle />
          <CompactStoryHeader />

          <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:px-12">
            <div className="w-full max-w-[360px]">
              <ProductMark />
              <h1 id="sign-in-title" className="mt-8 text-xl font-semibold text-foreground">{SIGN_IN_COPY.title}</h1>
              {organisationName && (
                <p className="mt-1 text-base text-muted-foreground">{SIGN_IN_COPY.deployedFor(organisationName)}</p>
              )}

              <form onSubmit={onSubmit} className="mt-6 grid gap-4" aria-labelledby="sign-in-title">
                {arrivedWith.notice && !error && <FormNotice>{arrivedWith.notice}</FormNotice>}
                <div>
                  <FieldLabel htmlFor="login-email">Email</FieldLabel>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    // Password managers and autofill find the account field (R-31).
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    // Not on touch screens, where it would pop the keyboard over the page.
                    autoFocus={focusOnLoad}
                    className={FIELD_CLASS}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="login-password">Password</FieldLabel>
                  <PasswordField
                    id="login-password"
                    name="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    visible={passwordVisible}
                    onToggle={() => setPasswordVisible((visible) => !visible)}
                    required
                    capsLockHintId={CAPS_LOCK_HINT_ID}
                  />
                </div>
                <FormError>{error}</FormError>
                <Button type="submit" className="w-full" disabled={busy} aria-busy={busy || undefined}>
                  {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
                  {busy ? 'Signing in…' : 'Sign in'}
                </Button>
              </form>

              <p className="mt-4 text-sm text-muted-foreground">{SIGN_IN_COPY.forgotPassword}</p>
              <div className="mt-8 border-t border-border pt-4">
                <SupportLine />
              </div>
            </div>
          </div>

          <AuthFooter className="px-4 pb-6 sm:px-6 lg:px-12" />
        </section>
      </div>
    </TooltipProvider>
  );
}
