import { useState, type FormEvent } from 'react';

interface AuthModalProps {
  isOpen: boolean;
  mode: 'signin' | 'signup';
  onClose: () => void;
}

export function AuthModal({ isOpen, mode, onClose }: AuthModalProps) {
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const title = mode === 'signup' ? 'Create your Moveon account' : 'Sign in to Moveon';
  const submitLabel = mode === 'signup' ? 'Create Account' : 'Sign In';

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitted(true);
  }

  function handleClose() {
    setSubmitted(false);
    onClose();
  }

  return (
    <div
      id="auth-modal"
      className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-surface rounded-xl border border-outline-variant shadow-xl max-w-md w-full p-6 flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <h2
            id="auth-modal-title"
            className="font-headline text-headline-md text-on-surface"
            data-design-text-token="headline-md"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full border border-outline-variant flex items-center justify-center hover:bg-surface-low"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
              Mobile number or Email
            </span>
            <input
              type="text"
              required
              placeholder="+91 98400 12345 or you@domain.com"
              className="w-full px-4 py-3 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
              Password
            </span>
            <input
              type="password"
              required
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </label>
          <button
            type="submit"
            className="w-full py-3 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover transition-colors"
          >
            <span id="auth-submit-label" data-design-text-token="label-lg">
              {submitLabel}
            </span>
          </button>
          {submitted && (
            <p id="auth-feedback" className="text-label-sm text-success text-center" data-design-text-token="label-sm">
              Demo mode: Authentication request captured.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
