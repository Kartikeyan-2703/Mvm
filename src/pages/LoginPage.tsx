import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  loginWithEmail,
  registerAccount,
  resetPassword,
  sendEmailOtp,
  verifyEmailOtp,
} from '../services/authService';

type AuthMode = 'login' | 'register' | 'forgot';
type ServiceTab = 'rentals' | 'builds' | 'how-it-works';

interface LoginPageProps {
  defaultMode?: AuthMode;
}

const ROTATING_TAGLINES = [
  'The Smarter Way to Start on Wheels.',
  'Everything You Need to Get Rolling.',
  'Your Vision. Our Wheels. Your Success.',
  'Your Business, Now on Wheels.',
  'Build It. Rent It. Grow It.',
];

const SERVICE_TABS: Array<{ id: ServiceTab; label: string }> = [
  { id: 'rentals', label: 'Moveon Rentals' },
  { id: 'builds', label: 'Moveon Builds' },
  { id: 'how-it-works', label: 'How Moveon Works' },
];

const RENTALS_SERVICES = [
  'Browse Food Trucks',
  'Browse Food Carts',
  'Browse Food Trailers',
  'List Your Vehicle',
  'Daily, Weekly and Monthly Rentals',
  'Event Rentals',
];

const BUILDS_SERVICES = [
  'Custom Food Truck Manufacturing',
  'Food Cart Fabrication',
  'Food Trailer Construction',
  'Kitchen Interior Setup',
  'Equipment Installation',
  'Vehicle Customization and Branding',
];

const RENTAL_CUSTOMER_STEPS = [
  {
    step: 'STEP 1',
    title: 'Explore Verified Vehicles',
    description: 'Browse food trucks, carts, and trailers filtered by city, kitchen setup, and rental duration.',
  },
  {
    step: 'STEP 2',
    title: 'Submit Your Rental Enquiry',
    description: 'Select daily, weekly, monthly, or event dates and connect with verified owners through Moveon.',
  },
  {
    step: 'STEP 3',
    title: 'Launch & Start Serving',
    description: 'Finalize your rental agreement, complete handover, and get your food business on the road.',
  },
];

const CUSTOM_BUILD_STEPS = [
  {
    step: 'STEP 1',
    title: 'Share Your Vehicle Concept',
    description: 'Tell our team your menu, preferred vehicle type, equipment needs, and target budget.',
  },
  {
    step: 'STEP 2',
    title: 'Design & Fabrication',
    description: 'Finalize the stainless kitchen layout, utilities, safety fittings, and exterior branding.',
  },
  {
    step: 'STEP 3',
    title: 'Delivery & Business Launch',
    description: 'Receive your custom-built, road-ready food vehicle built to commercial operating standards.',
  },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PARTNER_HEADING = 'Partner with Moveon Motors!';
let hasPlayedPartnerTypewriter = false;

export function LoginPage({ defaultMode = 'login' }: LoginPageProps) {
  const [searchParams] = useSearchParams();
  const modeParam = searchParams.get('mode');
  const mode: AuthMode =
    modeParam === 'register'
      ? 'register'
      : modeParam === 'forgot'
        ? 'forgot'
        : modeParam === 'login'
          ? 'login'
          : defaultMode;

  const [taglineIdx, setTaglineIdx] = useState(0);
  const [typedCount, setTypedCount] = useState<number>(() => {
    if (hasPlayedPartnerTypewriter) return PARTNER_HEADING.length;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return PARTNER_HEADING.length;
    }
    return 0;
  });
  const [showCursor, setShowCursor] = useState<boolean>(() => !hasPlayedPartnerTypewriter);
  const [activeTab, setActiveTab] = useState<ServiceTab>('rentals');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Shared feedback state
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regOtp, setRegOtp] = useState('');
  const [regOtpSent, setRegOtpSent] = useState(false);
  const [regOtpVerified, setRegOtpVerified] = useState(false);
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [showRegConfirmPwd, setShowRegConfirmPwd] = useState(false);

  // Forgot password state
  const [forgotStep, setForgotStep] = useState<1 | 2 | 3>(1);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotPassword, setForgotPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [showForgotPwd, setShowForgotPwd] = useState(false);
  const [showForgotConfirmPwd, setShowForgotConfirmPwd] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTaglineIdx((prev) => (prev + 1) % ROTATING_TAGLINES.length);
    }, 3500);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (hasPlayedPartnerTypewriter) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      hasPlayedPartnerTypewriter = true;
      return;
    }

    let current = 0;
    let hideTimer: number | undefined;
    const typeInterval = window.setInterval(() => {
      current += 1;
      setTypedCount(current);
      if (current >= PARTNER_HEADING.length) {
        window.clearInterval(typeInterval);
        hasPlayedPartnerTypewriter = true;
        hideTimer = window.setTimeout(() => {
          setShowCursor(false);
        }, 900);
      }
    }, 52);

    return () => {
      window.clearInterval(typeInterval);
      if (hideTimer !== undefined) window.clearTimeout(hideTimer);
    };
  }, []);

  function clearFeedback() {
    setErrorMsg(null);
    setStatusNotice(null);
  }

  function handleTabKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight') nextIndex = (index + 1) % SERVICE_TABS.length;
    if (e.key === 'ArrowLeft') nextIndex = (index - 1 + SERVICE_TABS.length) % SERVICE_TABS.length;
    if (e.key === 'Home') nextIndex = 0;
    if (e.key === 'End') nextIndex = SERVICE_TABS.length - 1;

    if (nextIndex !== null) {
      e.preventDefault();
      setActiveTab(SERVICE_TABS[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  async function handleLoginSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    clearFeedback();

    const email = loginEmail.trim();
    if (!email) {
      setErrorMsg('Please enter your registered email address.');
      return;
    }
    if (!EMAIL_REGEX.test(email)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!loginPassword) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await loginWithEmail(email, loginPassword);
      setStatusNotice(res.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSendRegisterOtp() {
    clearFeedback();

    const email = regEmail.trim();
    if (!email || !EMAIL_REGEX.test(email)) {
      setErrorMsg('Enter a valid email address before requesting an OTP.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await sendEmailOtp(email, 'register');
      setRegOtpSent(true);
      setRegOtpVerified(false);
      setStatusNotice(res.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleVerifyRegisterOtp() {
    clearFeedback();

    if (!regOtp.trim() || regOtp.trim().length < 4) {
      setErrorMsg('Please enter the verification OTP sent to your email.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await verifyEmailOtp(regEmail.trim(), regOtp.trim());
      setStatusNotice(res.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleRegisterSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    clearFeedback();

    if (!regName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!regEmail.trim() || !EMAIL_REGEX.test(regEmail.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!regOtp.trim()) {
      setErrorMsg('Email OTP verification is mandatory before creating an account.');
      return;
    }
    if (!regOtpVerified) {
      setErrorMsg('Please verify your email OTP before creating your account.');
      return;
    }
    const digits = regPhone.replace(/\D/g, '');
    if (digits.length < 10) {
      setErrorMsg('Please enter a valid 10-digit phone number.');
      return;
    }
    if (regPassword.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Password and Confirm Password do not match.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await registerAccount({
        fullName: regName.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim(),
        otp: regOtp.trim(),
        password: regPassword,
      });
      setStatusNotice(res.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleForgotSendOtp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    clearFeedback();

    if (!forgotEmail.trim() || !EMAIL_REGEX.test(forgotEmail.trim())) {
      setErrorMsg('Please enter your registered email address.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await sendEmailOtp(forgotEmail.trim(), 'reset');
      setForgotStep(2);
      setStatusNotice(res.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleForgotVerifyOtp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    clearFeedback();

    if (!forgotOtp.trim() || forgotOtp.trim().length < 4) {
      setErrorMsg('Please enter the OTP sent to your email.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await verifyEmailOtp(forgotEmail.trim(), forgotOtp.trim());
      setStatusNotice(res.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleForgotResetSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    clearFeedback();

    if (forgotPassword.length < 8) {
      setErrorMsg('New password must be at least 8 characters long.');
      return;
    }
    if (forgotPassword !== forgotConfirmPassword) {
      setErrorMsg('New password and confirm password do not match.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await resetPassword({
        email: forgotEmail.trim(),
        otp: forgotOtp.trim(),
        newPassword: forgotPassword,
      });
      setStatusNotice(res.message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface-low text-on-surface font-body antialiased overflow-x-hidden">
      {/* Compact Top Hero Section */}
      <section className="relative bg-[#101D18] text-white">
        {/* Background Food Truck Image with Subtle Blur & Balanced Dark Overlay */}
        <div className="absolute inset-0 overflow-hidden">
          <img
            src="/images/login_hero_moveon.jpg"
            alt="Moveon Motors food truck fleet and custom fabrication workshop"
            className="w-full h-full object-cover object-center blur-[1px] scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0C1914]/75 via-[#0F211B]/55 to-[#0C1914]/60" />
        </div>

        {/* Minimal Top Bar */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center shrink-0">
            <img
              src="/images/moveon_logo_dark.png"
              alt="Moveon Motors"
              className="h-12 sm:h-14 w-auto object-contain"
            />
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-label-sm text-white transition-colors"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
            <span>Back to Home</span>
          </Link>
        </div>

        {/* Compact Hero Content + Right Auth Card */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-12 sm:pb-14 lg:pt-6 lg:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Promotional Content */}
            <div className="lg:col-span-6 flex flex-col gap-3.5">
              <div className="inline-flex items-center gap-3 self-start min-h-[30px]">
                <span className="w-[3px] h-5 sm:h-6 rounded-full bg-[#08B18A] shrink-0" aria-hidden="true" />
                <p
                  className="font-['Roboto_Slab',serif] font-medium text-[17px] sm:text-[20px] leading-snug tracking-[0.01em] text-white/95"
                  aria-label={PARTNER_HEADING}
                >
                  <span>{PARTNER_HEADING.slice(0, typedCount)}</span>
                  {showCursor && (
                    <span
                      className="inline-block w-[0.52em] h-[1.05em] bg-[#08B18A] ml-1 align-[-0.12em] animate-box-cursor"
                      aria-hidden="true"
                    />
                  )}
                </p>
              </div>

              <div className="min-h-[76px] sm:min-h-[92px] flex items-center">
                <h1
                  key={taglineIdx}
                  className="font-display font-bold text-headline-lg-mobile sm:text-headline-lg lg:text-[40px] lg:leading-[46px] tracking-[-0.03em] text-white text-balance animate-tagline-in"
                >
                  {ROTATING_TAGLINES[taglineIdx]}
                </h1>
              </div>

              {/* Continuous Straight Track Indicator (Swiggy Style) */}
              <div className="pt-1">
                <div
                  className="relative w-28 h-1 rounded-full bg-white/30 overflow-hidden grid grid-cols-5"
                  role="group"
                  aria-label="Tagline indicators"
                >
                  <span
                    className="pointer-events-none absolute inset-y-0 rounded-full bg-white transition-all duration-300 ease-out"
                    style={{
                      width: `${100 / ROTATING_TAGLINES.length}%`,
                      left: `${(taglineIdx / ROTATING_TAGLINES.length) * 100}%`,
                    }}
                    aria-hidden="true"
                  />
                  {ROTATING_TAGLINES.map((tagline, idx) => (
                    <button
                      key={tagline}
                      type="button"
                      aria-label={`View tagline ${idx + 1}`}
                      aria-pressed={idx === taglineIdx}
                      onClick={() => setTaglineIdx(idx)}
                      className="relative z-10 h-full w-full cursor-pointer focus-visible:outline-none"
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Right White Authentication Card */}
            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <div className="w-full max-w-[420px] bg-surface text-on-surface rounded-xl border border-outline-variant shadow-xl p-5 sm:p-6 flex flex-col gap-4">
                {/* Card Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-headline font-bold tracking-[-0.02em] text-headline-md text-on-surface" data-design-text-token="headline-md">
                      {mode === 'login' && 'Sign In'}
                      {mode === 'register' && 'Create Account'}
                      {mode === 'forgot' && 'Forgot Password'}
                    </h2>
                    <p className="text-body-md text-on-surface-variant mt-0.5" data-design-text-token="body-md">
                      {mode === 'login' && 'Enter your email and password to continue'}
                      {mode === 'register' && 'Register as a Moveon Motors customer or owner'}
                      {mode === 'forgot' && 'Verify your email with OTP to reset your password'}
                    </p>
                  </div>
                  <span className="w-9 h-9 rounded-full bg-surface-low border border-outline-variant flex items-center justify-center text-primary shrink-0">
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {mode === 'login' ? 'login' : mode === 'register' ? 'person_add' : 'lock_reset'}
                    </span>
                  </span>
                </div>

                {/* Validation / Integration Feedback */}
                {errorMsg && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-error-container text-on-error-container text-body-md flex items-start gap-2"
                  >
                    <span className="material-symbols-outlined text-title-md shrink-0 mt-0.5" aria-hidden="true">
                      error
                    </span>
                    <span>{errorMsg}</span>
                  </div>
                )}

                {statusNotice && (
                  <div
                    role="status"
                    className="p-3 rounded-lg bg-warning-container text-on-warning-container text-body-md flex items-start gap-2"
                  >
                    <span className="material-symbols-outlined text-title-md shrink-0 mt-0.5" aria-hidden="true">
                      info
                    </span>
                    <span>{statusNotice}</span>
                  </div>
                )}

                {/* LOGIN FORM */}
                {mode === 'login' && (
                  <form onSubmit={handleLoginSubmit} noValidate className="flex flex-col gap-3.5">
                    <label className="flex flex-col gap-1">
                      <span className="text-label-sm text-on-surface" data-design-text-token="label-sm">
                        Email Address
                      </span>
                      <input
                        type="email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="you@moveonmotors.in"
                        autoComplete="email"
                        required
                        className="w-full h-11 px-3.5 rounded-lg bg-surface-low border border-outline-variant text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                      />
                    </label>

                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <label htmlFor="login-password" className="text-label-sm text-on-surface" data-design-text-token="label-sm">
                          Password
                        </label>
                        <Link
                          to="/forgot-password"
                          onClick={clearFeedback}
                          className="text-label-sm text-primary hover:underline"
                        >
                          Forgot password?
                        </Link>
                      </div>
                      <div className="relative flex items-center">
                        <input
                          id="login-password"
                          type={showLoginPwd ? 'text' : 'password'}
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="••••••••"
                          autoComplete="current-password"
                          required
                          className="w-full h-11 pl-3.5 pr-11 rounded-lg bg-surface-low border border-outline-variant text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPwd((v) => !v)}
                          aria-label={showLoginPwd ? 'Hide password' : 'Show password'}
                          className="absolute right-3 text-on-surface-variant hover:text-primary p-1"
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            {showLoginPwd ? 'visibility_off' : 'visibility'}
                          </span>
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full h-11 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
                    >
                      {isLoading && (
                        <span className="w-4 h-4 border-2 border-on-primary/40 border-t-on-primary rounded-full animate-spin" />
                      )}
                      <span>{isLoading ? 'Signing In...' : 'Sign In'}</span>
                    </button>
                  </form>
                )}

                {/* CREATE ACCOUNT FORM */}
                {mode === 'register' && (
                  <form onSubmit={handleRegisterSubmit} noValidate className="flex flex-col gap-3">
                    <label className="flex flex-col gap-1">
                      <span className="text-label-sm text-on-surface">Full Name *</span>
                      <input
                        type="text"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="e.g. Karthik Sundaram"
                        autoComplete="name"
                        required
                        className="w-full h-10 px-3.5 rounded-lg bg-surface-low border border-outline-variant text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                      />
                    </label>

                    <div className="flex flex-col gap-1">
                      <span className="text-label-sm text-on-surface">Email Address *</span>
                      <div className="flex gap-2">
                        <input
                          type="email"
                          value={regEmail}
                          onChange={(e) => {
                            setRegEmail(e.target.value);
                            setRegOtpSent(false);
                            setRegOtpVerified(false);
                          }}
                          placeholder="you@domain.com"
                          autoComplete="email"
                          required
                          className="flex-1 min-w-0 h-10 px-3.5 rounded-lg bg-surface-low border border-outline-variant text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleSendRegisterOtp}
                          disabled={isLoading}
                          className="h-10 px-3.5 rounded-lg bg-primary-container text-on-primary-container text-label-sm font-semibold hover:bg-primary hover:text-on-primary transition-colors shrink-0 disabled:opacity-60"
                        >
                          {regOtpSent ? 'Resend OTP' : 'Send OTP'}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="text-label-sm text-on-surface">Email OTP Verification *</span>
                        <span className="text-[11px] font-mono text-on-surface-variant">
                          {regOtpVerified ? 'Verified' : 'Required'}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={regOtp}
                          onChange={(e) => setRegOtp(e.target.value)}
                          placeholder="6-digit OTP"
                          className="flex-1 min-w-0 h-10 px-3.5 rounded-lg bg-surface-low border border-outline-variant font-mono text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyRegisterOtp}
                          disabled={isLoading}
                          className="h-10 px-3.5 rounded-lg border border-primary text-primary text-label-sm font-semibold hover:bg-primary hover:text-on-primary transition-colors shrink-0 disabled:opacity-60"
                        >
                          Verify OTP
                        </button>
                      </div>
                    </div>

                    <label className="flex flex-col gap-1">
                      <span className="text-label-sm text-on-surface">Phone Number *</span>
                      <input
                        type="tel"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="+91 98400 12345"
                        autoComplete="tel"
                        required
                        className="w-full h-10 px-3.5 rounded-lg bg-surface-low border border-outline-variant text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                      />
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <label className="flex flex-col gap-1">
                        <span className="text-label-sm text-on-surface">Password *</span>
                        <div className="relative flex items-center">
                          <input
                            type={showRegPwd ? 'text' : 'password'}
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            placeholder="Min 8 chars"
                            autoComplete="new-password"
                            required
                            className="w-full h-10 pl-3 pr-9 rounded-lg bg-surface-low border border-outline-variant text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegPwd((v) => !v)}
                            aria-label={showRegPwd ? 'Hide password' : 'Show password'}
                            className="absolute right-2 text-on-surface-variant hover:text-primary"
                          >
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                              {showRegPwd ? 'visibility_off' : 'visibility'}
                            </span>
                          </button>
                        </div>
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="text-label-sm text-on-surface">Confirm Password *</span>
                        <div className="relative flex items-center">
                          <input
                            type={showRegConfirmPwd ? 'text' : 'password'}
                            value={regConfirmPassword}
                            onChange={(e) => setRegConfirmPassword(e.target.value)}
                            placeholder="Re-enter"
                            autoComplete="new-password"
                            required
                            className="w-full h-10 pl-3 pr-9 rounded-lg bg-surface-low border border-outline-variant text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegConfirmPwd((v) => !v)}
                            aria-label={showRegConfirmPwd ? 'Hide confirm password' : 'Show confirm password'}
                            className="absolute right-2 text-on-surface-variant hover:text-primary"
                          >
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                              {showRegConfirmPwd ? 'visibility_off' : 'visibility'}
                            </span>
                          </button>
                        </div>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full h-11 mt-1 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
                    >
                      {isLoading && (
                        <span className="w-4 h-4 border-2 border-on-primary/40 border-t-on-primary rounded-full animate-spin" />
                      )}
                      <span>{isLoading ? 'Creating Account...' : 'Create Account'}</span>
                    </button>
                  </form>
                )}

                {/* FORGOT PASSWORD FORM */}
                {mode === 'forgot' && (
                  <div className="flex flex-col gap-3.5">
                    <div className="flex items-center justify-between text-label-sm text-on-surface-variant bg-surface-low rounded-lg px-3 py-2 border border-outline-variant">
                      <span className={forgotStep === 1 ? 'text-primary font-semibold' : ''}>1. Email</span>
                      <span aria-hidden="true">›</span>
                      <span className={forgotStep === 2 ? 'text-primary font-semibold' : ''}>2. Verify OTP</span>
                      <span aria-hidden="true">›</span>
                      <span className={forgotStep === 3 ? 'text-primary font-semibold' : ''}>3. New Password</span>
                    </div>

                    {forgotStep === 1 && (
                      <form onSubmit={handleForgotSendOtp} noValidate className="flex flex-col gap-3.5">
                        <label className="flex flex-col gap-1">
                          <span className="text-label-sm text-on-surface">Registered Email Address</span>
                          <input
                            type="email"
                            value={forgotEmail}
                            onChange={(e) => setForgotEmail(e.target.value)}
                            placeholder="you@moveonmotors.in"
                            required
                            className="w-full h-11 px-3.5 rounded-lg bg-surface-low border border-outline-variant text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                          />
                        </label>
                        <button
                          type="submit"
                          disabled={isLoading}
                          className="w-full h-11 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors disabled:opacity-60"
                        >
                          {isLoading ? 'Sending OTP...' : 'Send OTP'}
                        </button>
                      </form>
                    )}

                    {forgotStep === 2 && (
                      <form onSubmit={handleForgotVerifyOtp} noValidate className="flex flex-col gap-3.5">
                        <label className="flex flex-col gap-1">
                          <span className="text-label-sm text-on-surface">Enter Email OTP</span>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={forgotOtp}
                            onChange={(e) => setForgotOtp(e.target.value)}
                            placeholder="6-digit OTP"
                            required
                            className="w-full h-11 px-3.5 rounded-lg bg-surface-low border border-outline-variant font-mono text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                          />
                        </label>
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={isLoading}
                            className="flex-1 h-11 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors disabled:opacity-60"
                          >
                            {isLoading ? 'Verifying...' : 'Verify OTP'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              clearFeedback();
                              setForgotStep(3);
                            }}
                            className="h-11 px-4 rounded-full border border-outline-variant text-on-surface text-label-sm hover:bg-surface-low"
                          >
                            Next Step
                          </button>
                        </div>
                      </form>
                    )}

                    {forgotStep === 3 && (
                      <form onSubmit={handleForgotResetSubmit} noValidate className="flex flex-col gap-3">
                        <label className="flex flex-col gap-1">
                          <span className="text-label-sm text-on-surface">New Password</span>
                          <div className="relative flex items-center">
                            <input
                              type={showForgotPwd ? 'text' : 'password'}
                              value={forgotPassword}
                              onChange={(e) => setForgotPassword(e.target.value)}
                              placeholder="Min 8 characters"
                              required
                              className="w-full h-10 pl-3.5 pr-10 rounded-lg bg-surface-low border border-outline-variant text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setShowForgotPwd((v) => !v)}
                              aria-label={showForgotPwd ? 'Hide new password' : 'Show new password'}
                              className="absolute right-2.5 text-on-surface-variant hover:text-primary"
                            >
                              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                {showForgotPwd ? 'visibility_off' : 'visibility'}
                              </span>
                            </button>
                          </div>
                        </label>

                        <label className="flex flex-col gap-1">
                          <span className="text-label-sm text-on-surface">Confirm New Password</span>
                          <div className="relative flex items-center">
                            <input
                              type={showForgotConfirmPwd ? 'text' : 'password'}
                              value={forgotConfirmPassword}
                              onChange={(e) => setForgotConfirmPassword(e.target.value)}
                              placeholder="Re-enter new password"
                              required
                              className="w-full h-10 pl-3.5 pr-10 rounded-lg bg-surface-low border border-outline-variant text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setShowForgotConfirmPwd((v) => !v)}
                              aria-label={showForgotConfirmPwd ? 'Hide confirm password' : 'Show confirm password'}
                              className="absolute right-2.5 text-on-surface-variant hover:text-primary"
                            >
                              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                {showForgotConfirmPwd ? 'visibility_off' : 'visibility'}
                              </span>
                            </button>
                          </div>
                        </label>

                        <button
                          type="submit"
                          disabled={isLoading}
                          className="w-full h-11 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors disabled:opacity-60"
                        >
                          {isLoading ? 'Resetting...' : 'Reset Password'}
                        </button>
                      </form>
                    )}
                  </div>
                )}

                {/* Divider + Account Switch + Legal Links */}
                <div className="pt-3.5 border-t border-outline-variant flex flex-col gap-2.5 text-center">
                  {mode === 'login' ? (
                    <p className="text-label-sm text-on-surface-variant">
                      New to Moveon?{' '}
                      <Link to="/register" onClick={clearFeedback} className="text-primary font-semibold hover:underline">
                        Create an account
                      </Link>
                    </p>
                  ) : (
                    <p className="text-label-sm text-on-surface-variant">
                      Already have an account?{' '}
                      <Link to="/login" onClick={clearFeedback} className="text-primary font-semibold hover:underline">
                        Back to Sign In
                      </Link>
                    </p>
                  )}

                  <p className="text-[12px] text-on-surface-variant leading-relaxed">
                    By logging in, you agree to Moveon&apos;s{' '}
                    <a href="#terms" className="underline text-on-surface hover:text-primary">
                      Terms &amp; Conditions
                    </a>{' '}
                    and{' '}
                    <a href="#privacy" className="underline text-on-surface hover:text-primary">
                      Privacy Policy
                    </a>
                    .
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Swiggy-Style Interactive 3-Tab Pill Container Connected to Shared Content Below */}
      <section className="flex-1 bg-surface-low pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Overlapping Pill Tablist */}
          <div className="relative z-20 -mt-7 mb-10 flex justify-start">
            <div
              role="tablist"
              aria-label="Moveon Services and Process"
              className="inline-flex items-center gap-1 bg-surface rounded-full p-1.5 shadow-md border border-outline-variant max-w-full overflow-x-auto"
            >
              {SERVICE_TABS.map((tab, idx) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    id={`tab-${tab.id}`}
                    role="tab"
                    type="button"
                    aria-selected={isSelected}
                    aria-controls={`panel-${tab.id}`}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setActiveTab(tab.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={`whitespace-nowrap shrink-0 px-4 sm:px-6 py-2.5 rounded-full text-label-lg transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 ${
                      isSelected
                        ? 'bg-primary text-on-primary shadow-sm'
                        : 'text-on-surface-variant hover:text-primary hover:bg-surface-low'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Shared Content Grid: Left = One Active Tab Panel | Right = Compact Need Assistance */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT: Single Shared Tab Panel (Replaces Content Smoothly on Tab Switch) */}
            <div className="lg:col-span-8">
              {activeTab === 'rentals' && (
                <article
                  key="rentals"
                  id="panel-rentals"
                  role="tabpanel"
                  aria-labelledby="tab-rentals"
                  className="bg-surface rounded-xl border border-outline-variant shadow-sm overflow-hidden animate-tagline-in"
                >
                  <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
                    <div className="md:col-span-5 aspect-[16/10] md:aspect-auto bg-surface-container overflow-hidden">
                      <img
                        src="/images/moveon_rentals_fleet.jpg"
                        alt="Moveon Motors rental food truck and trailer serving customers"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5">
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-label-sm">
                            Rentals &amp; Fleet Listing
                          </span>
                        </div>
                        <h2 className="font-headline font-bold tracking-[-0.02em] text-headline-md text-on-surface" data-design-text-token="headline-md">
                          Moveon Rentals
                        </h2>
                        <p className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
                          Rent food trucks, food carts, and trailers for your business or events. Vehicle owners can also list
                          their vehicles on Moveon and earn steady rental income.
                        </p>

                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-outline-variant">
                          {RENTALS_SERVICES.map((service) => (
                            <li key={service} className="flex items-center gap-2 text-body-md text-on-surface">
                              <span className="material-symbols-outlined text-primary text-title-md shrink-0" aria-hidden="true">
                                check_circle
                              </span>
                              <span>{service}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <Link
                          to="/browse"
                          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors"
                        >
                          <span>Explore Rentals</span>
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            arrow_forward
                          </span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              )}

              {activeTab === 'builds' && (
                <article
                  key="builds"
                  id="panel-builds"
                  role="tabpanel"
                  aria-labelledby="tab-builds"
                  className="bg-surface rounded-xl border border-outline-variant shadow-sm overflow-hidden animate-tagline-in"
                >
                  <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
                    <div className="md:col-span-5 aspect-[16/10] md:aspect-auto bg-surface-container overflow-hidden">
                      <img
                        src="/images/moveon_builds_workshop.jpg"
                        alt="Moveon Motors custom food truck fabrication workshop"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5">
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1 rounded-full bg-accent-container text-on-accent-container text-label-sm">
                            Custom Manufacturing
                          </span>
                        </div>
                        <h2 className="font-headline font-bold tracking-[-0.02em] text-headline-md text-on-surface" data-design-text-token="headline-md">
                          Moveon Builds
                        </h2>
                        <p className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
                          Moveon Motors manufactures and customizes food trucks, food carts, and trailers designed around your
                          menu, kitchen workflow, and business requirements.
                        </p>

                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-outline-variant">
                          {BUILDS_SERVICES.map((service) => (
                            <li key={service} className="flex items-center gap-2 text-body-md text-on-surface">
                              <span className="material-symbols-outlined text-primary text-title-md shrink-0" aria-hidden="true">
                                check_circle
                              </span>
                              <span>{service}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <a
                          href="#need-assistance"
                          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors"
                        >
                          <span>Explore Builds</span>
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            arrow_forward
                          </span>
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              )}

              {activeTab === 'how-it-works' && (
                <article
                  key="how-it-works"
                  id="panel-how-it-works"
                  role="tabpanel"
                  aria-labelledby="tab-how-it-works"
                  className="bg-surface rounded-xl border border-outline-variant shadow-sm p-6 sm:p-7 flex flex-col gap-6 animate-tagline-in"
                >
                  <div>
                    <p className="text-label-sm uppercase tracking-wider text-primary font-semibold">In 3 simple steps</p>
                    <h2 className="font-headline font-bold tracking-[-0.02em] text-headline-md text-on-surface mt-1" data-design-text-token="headline-md">
                      How Moveon Works
                    </h2>
                    <p className="text-body-md text-on-surface-variant mt-1">
                      Whether you want to rent an existing vehicle or build a custom kitchen from scratch, getting started is
                      straightforward.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Track 1: For Rental Customers */}
                    <div className="bg-surface-low rounded-xl border border-outline-variant p-5 flex flex-col gap-4">
                      <div className="flex items-center gap-2 pb-3 border-b border-outline-variant">
                        <span className="material-symbols-outlined text-primary text-title-md" aria-hidden="true">
                          key
                        </span>
                        <h3 className="font-title text-title-md text-on-surface">For Customers Renting a Vehicle</h3>
                      </div>

                      <ol className="flex flex-col gap-4">
                        {RENTAL_CUSTOMER_STEPS.map((item, idx) => (
                          <li key={item.step} className="relative flex items-start gap-3.5">
                            {idx < RENTAL_CUSTOMER_STEPS.length - 1 && (
                              <span
                                className="absolute left-[9px] top-6 bottom-[-16px] border-l-2 border-dashed border-primary/30"
                                aria-hidden="true"
                              />
                            )}
                            <span
                              className="relative z-10 mt-1 w-5 h-5 rounded-full bg-primary-container border-2 border-primary flex items-center justify-center shrink-0"
                              aria-hidden="true"
                            >
                              <span className="w-2 h-2 rounded-full bg-primary" />
                            </span>
                            <div>
                              <span className="font-mono text-mono-sm text-primary">{item.step}</span>
                              <h4 className="font-title text-title-md text-on-surface">{item.title}</h4>
                              <p className="text-body-md text-on-surface-variant mt-0.5">{item.description}</p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>

                    {/* Track 2: For Custom-Build Business Owners */}
                    <div className="bg-surface-low rounded-xl border border-outline-variant p-5 flex flex-col gap-4">
                      <div className="flex items-center gap-2 pb-3 border-b border-outline-variant">
                        <span className="material-symbols-outlined text-primary text-title-md" aria-hidden="true">
                          construction
                        </span>
                        <h3 className="font-title text-title-md text-on-surface">For Owners Ordering a Custom Build</h3>
                      </div>

                      <ol className="flex flex-col gap-4">
                        {CUSTOM_BUILD_STEPS.map((item, idx) => (
                          <li key={item.step} className="relative flex items-start gap-3.5">
                            {idx < CUSTOM_BUILD_STEPS.length - 1 && (
                              <span
                                className="absolute left-[9px] top-6 bottom-[-16px] border-l-2 border-dashed border-primary/30"
                                aria-hidden="true"
                              />
                            )}
                            <span
                              className="relative z-10 mt-1 w-5 h-5 rounded-full bg-primary-container border-2 border-primary flex items-center justify-center shrink-0"
                              aria-hidden="true"
                            >
                              <span className="w-2 h-2 rounded-full bg-primary" />
                            </span>
                            <div>
                              <span className="font-mono text-mono-sm text-primary">{item.step}</span>
                              <h4 className="font-title text-title-md text-on-surface">{item.title}</h4>
                              <p className="text-body-md text-on-surface-variant mt-0.5">{item.description}</p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </article>
              )}
            </div>

            {/* RIGHT: Clean & Compact Need Assistance? Card */}
            <aside
              id="need-assistance"
              className="lg:col-span-4 bg-surface rounded-xl border border-outline-variant p-6 shadow-sm flex flex-col gap-4"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    support_agent
                  </span>
                </span>
                <h2 className="font-headline font-bold tracking-[-0.02em] text-title-lg text-on-surface" data-design-text-token="title-lg">
                  Need Assistance?
                </h2>
              </div>

              <p className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
                Reach out to the Moveon team for help with rentals, owner listings, or custom vehicle builds.
              </p>

              <div className="flex flex-col gap-2.5 pt-1">
                <a
                  href="mailto:support@moveonmotors.in"
                  className="h-11 px-4 rounded-lg bg-surface-low border border-outline-variant flex items-center justify-between text-label-lg text-on-surface hover:border-primary hover:text-primary transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-primary text-title-md" aria-hidden="true">
                      mail
                    </span>
                    <span>Contact Moveon</span>
                  </span>
                  <span className="material-symbols-outlined text-on-surface-variant text-title-md" aria-hidden="true">
                    chevron_right
                  </span>
                </a>

                <a
                  href="https://wa.me/919840012345"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-11 px-4 rounded-lg bg-primary text-on-primary flex items-center justify-between text-label-lg hover:bg-primary-hover transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      chat
                    </span>
                    <span>WhatsApp Support</span>
                  </span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    open_in_new
                  </span>
                </a>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Clean 5-Column Footer */}
      <footer className="bg-surface border-t border-outline-variant py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-12 gap-8 pb-8 border-b border-outline-variant">
            <div className="col-span-2 sm:col-span-3 lg:col-span-4 flex flex-col gap-2">
              <span className="font-headline font-extrabold tracking-[0.04em] text-headline-md text-primary">MOVEON MOTORS</span>
              <p className="text-label-sm text-on-surface-variant">Rent. Launch. Grow.</p>
              <p className="text-body-md text-on-surface-variant max-w-xs">
                Partner and customer portal for food truck rentals and custom mobile kitchen builds across Tamil Nadu.
              </p>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-2">
              <h3 className="font-title text-title-md text-on-surface">Moveon</h3>
              <Link to="/" className="text-body-md text-on-surface-variant hover:text-primary">
                About Us
              </Link>
              <a href="#need-assistance" className="text-body-md text-on-surface-variant hover:text-primary">
                Contact Us
              </a>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-2">
              <h3 className="font-title text-title-md text-on-surface">Rentals</h3>
              <Link to="/browse" className="text-body-md text-on-surface-variant hover:text-primary">
                Browse Vehicles
              </Link>
              <Link to="/list-vehicle" className="text-body-md text-on-surface-variant hover:text-primary">
                List Your Vehicle
              </Link>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-2">
              <h3 className="font-title text-title-md text-on-surface">Builds</h3>
              <button
                type="button"
                onClick={() => setActiveTab('builds')}
                className="text-left text-body-md text-on-surface-variant hover:text-primary"
              >
                Custom Builds
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('builds')}
                className="text-left text-body-md text-on-surface-variant hover:text-primary"
              >
                Our Services
              </button>
            </div>

            <div className="lg:col-span-1 flex flex-col gap-2">
              <h3 className="font-title text-title-md text-on-surface">Support</h3>
              <a href="#need-assistance" className="text-body-md text-on-surface-variant hover:text-primary">
                FAQs
              </a>
              <a href="#need-assistance" className="text-body-md text-on-surface-variant hover:text-primary">
                Help Centre
              </a>
            </div>

            <div className="lg:col-span-1 flex flex-col gap-2">
              <h3 className="font-title text-title-md text-on-surface">Legal</h3>
              <a id="terms" href="#terms" className="text-body-md text-on-surface-variant hover:text-primary">
                Terms &amp; Conditions
              </a>
              <a id="privacy" href="#privacy" className="text-body-md text-on-surface-variant hover:text-primary">
                Privacy Policy
              </a>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-label-sm text-on-surface-variant">
            <p>© 2026 Moveon Motors. Chennai, Tamil Nadu.</p>
            <Link to="/admin" className="text-primary font-medium hover:underline">
              Admin Portal
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
