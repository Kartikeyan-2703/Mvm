export interface AuthResponse {
  ok: false;
  pendingIntegration: true;
  message: string;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function loginWithEmail(_email: string, _password: string): Promise<AuthResponse> {
  await delay(450);
  return {
    ok: false,
    pendingIntegration: true,
    message:
      'Authentication backend is not connected yet. Your email and password passed client validation and are ready for API integration.',
  };
}

export async function sendEmailOtp(_email: string, purpose: 'register' | 'reset'): Promise<AuthResponse> {
  await delay(450);
  return {
    ok: false,
    pendingIntegration: true,
    message:
      purpose === 'register'
        ? 'Email OTP service is not connected yet. No email was sent—enter any 6-digit format only after backend integration is wired.'
        : 'Password-reset OTP service is not connected yet. No email was sent—backend OTP verification will be connected in the next phase.',
  };
}

export async function verifyEmailOtp(_email: string, _otp: string): Promise<AuthResponse> {
  await delay(350);
  return {
    ok: false,
    pendingIntegration: true,
    message:
      'Email OTP verification requires the backend API. Real verification is disabled until the OTP service is integrated.',
  };
}

export async function registerAccount(_payload: {
  fullName: string;
  email: string;
  phone: string;
  otp: string;
  password: string;
}): Promise<AuthResponse> {
  await delay(450);
  return {
    ok: false,
    pendingIntegration: true,
    message:
      'Account registration backend is not connected yet. No account was created.',
  };
}

export async function resetPassword(_payload: {
  email: string;
  otp: string;
  newPassword: string;
}): Promise<AuthResponse> {
  await delay(450);
  return {
    ok: false,
    pendingIntegration: true,
    message:
      'Password reset backend is not connected yet. Your password was not changed.',
  };
}
