import React, { useState } from 'react';
import { AlertCircle, Eye, EyeOff, Lock } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { appConfig } from '../config/appConfig';
import { usePreviewStore } from '../context/PreviewStoreContext';
import { ApiError } from '../services/apiClient';
import { AppLogo } from '../components/ui/AppLogo';
import { Button } from '../components/ui/Button';
import { Field, Input } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';

export function LoginPage() {
  const { signIn, session, isAuthChecking, settings } = usePreviewStore();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [forgotOpen, setForgotOpen] = useState(false);

  if (!isAuthChecking && session.authenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim()) {
      nextErrors.email = 'Please enter your admin email.';
    }
    if (!password.trim()) {
      nextErrors.password = 'Please enter your password.';
    }

    setFieldErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : 'Unable to sign in. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white lg:bg-surface-subtle">
      <header className="mx-auto flex w-full max-w-[460px] items-center justify-between gap-3 px-5 pb-4 pt-6 lg:max-w-5xl lg:px-8 lg:pt-8">
        <div className="flex min-w-0 items-center gap-3">
          <AppLogo src={settings.logoUrl} alt={settings.appDisplayName} size="md" />
          <div className="min-w-0">
            <span className="block text-[16px] font-extrabold leading-tight tracking-tight text-ink sm:text-[19px]">
              {settings.appDisplayName}
            </span>
            <span className="block text-[11px] font-semibold italic text-accent-green">
              {settings.tagline}
            </span>
          </div>
        </div>
        <span className="shrink-0 whitespace-nowrap rounded-full bg-success-bg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-success-text sm:text-xs">
          {appConfig.accessLabel}
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-[460px] flex-1 flex-col px-5 pb-10 pt-2 lg:max-w-5xl lg:justify-center lg:px-8 lg:pb-16">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch lg:gap-8">
          <section className="login-hero-surface flex flex-col justify-between rounded-[22px] p-6 text-white lg:col-span-6 lg:p-10">
            <div>
              <div className="inline-flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-accent-green text-white">
                  <Lock className="h-[18px] w-[18px]" strokeWidth={2} />
                </span>
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-white/90">
                  Private Admin Workspace
                </span>
              </div>

              <div className="mt-6 inline-flex rounded-[18px] bg-white p-3 shadow-md">
                <img
                  src={settings.logoUrl}
                  alt={settings.appDisplayName}
                  className="h-20 w-auto object-contain sm:h-24"
                />
              </div>

              <h1 className="mt-6 text-[28px] font-extrabold leading-[1.15] tracking-tight lg:text-[36px]">
                Care for your team.
                <br />
                Keep admin simple.
              </h1>

              <p className="mt-3 text-sm leading-relaxed text-white/85 lg:max-w-md lg:text-base">
                Manage employees, clients, staff assignments &amp; replacements,
                attendance, advances, monthly salaries, and A4 payslips in one
                place.
              </p>
            </div>

            <div className="mt-7 space-y-1.5 border-t border-white/15 pt-4 text-xs font-medium text-white/85">
              <p>
                {settings.appDisplayName} · {settings.tagline}
              </p>
              <p className="text-white/65">
                Admin access only · No employee login or self-service portal.
              </p>
            </div>
          </section>

          <section className="rounded-[22px] border border-border bg-white p-6 shadow-[0_1px_2px_rgba(15,27,45,0.04)] lg:col-span-6 lg:flex lg:flex-col lg:justify-center lg:p-10">
            <div>
              <h2 className="text-[28px] font-extrabold tracking-tight text-ink">
                Welcome back
              </h2>
              <p className="mt-1.5 text-[15px] text-ink-secondary">
                Sign in to manage {settings.appDisplayName}.
              </p>
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-[12px] border border-danger-bg bg-danger-bg/70 px-3.5 py-3 text-sm font-medium text-danger-text"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <Field
                label="Admin email"
                htmlFor="login-email"
                error={fieldErrors.email}
              >
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  placeholder={appConfig.ownerEmailPlaceholder}
                  className="h-12"
                />
              </Field>

              <Field
                label="Password"
                htmlFor="login-password"
                error={fieldErrors.password}
              >
                <div className="flex items-center gap-2">
                  <Input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          password: undefined,
                        }));
                      }
                    }}
                    placeholder="Enter admin password"
                    className="h-12 flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-lavender text-brand transition-colors hover:bg-lavender-hover"
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </Field>

              <div className="space-y-3 pt-2">
                <Button type="submit" size="lg" fullWidth disabled={submitting}>
                  {submitting ? 'Signing in...' : 'Sign in'}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  fullWidth
                  onClick={() => setForgotOpen(true)}
                >
                  Forgot password?
                </Button>
              </div>
            </form>
          </section>
        </div>

        <footer className="mt-6 text-xs font-medium text-ink-muted">
          {settings.appDisplayName} / {settings.tagline}
        </footer>
      </main>

      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Forgot password"
        subtitle="Administrator recovery"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-secondary">
            Only one authorised administrator exists for this workspace. If you
            need to reset the password, update it via the backend CLI seed or
            contact your system maintainer.
          </p>
          <div className="flex justify-end">
            <Button onClick={() => setForgotOpen(false)}>Close</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
