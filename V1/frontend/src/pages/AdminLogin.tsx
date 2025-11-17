import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle, RotateCw, ShieldCheck } from 'lucide-react';
import logo from '../assets/logo.png';
import { resolveApiUrl } from '../utils/apiBase';
import { clearAdminSession, saveAdminSession, StoredAdminSession } from '../utils/adminSession';

type AdminLoginPageProps = {
  onNavigateHome: () => void;
  onLoginSuccess?: (session: StoredAdminSession) => void;
};

type Stage = 'request' | 'verify';

const AdminLoginPage = ({ onNavigateHome, onLoginSuccess }: AdminLoginPageProps) => {
  const otpRequestUrl = resolveApiUrl(
    '/api/admin/auth/otp/request',
    import.meta.env.VITE_ADMIN_AUTH_OTP_REQUEST_URL ?? import.meta.env.VITE_AUTH_OTP_REQUEST_URL
  );
  const otpVerifyUrl = resolveApiUrl(
    '/api/admin/auth/otp/verify',
    import.meta.env.VITE_ADMIN_AUTH_OTP_VERIFY_URL ?? import.meta.env.VITE_AUTH_OTP_VERIFY_URL
  );

  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [stage, setStage] = useState<Stage>('request');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const normalizedPhone = useMemo(() => phone.replace(/\D/g, ''), [phone]);
  const maskedPhone = useMemo(() => {
    if (normalizedPhone.length < 4) return normalizedPhone;
    return normalizedPhone.replace(/.(?=.{4})/g, '*');
  }, [normalizedPhone]);

  useEffect(() => {
    if (stage === 'verify' && cooldown > 0) {
      const id = setInterval(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
      return () => clearInterval(id);
    }
    return undefined;
  }, [stage, cooldown]);

  const handleRequestOtp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (normalizedPhone.length !== 10) {
      setErrorMessage('Enter a valid 10-digit phone number.');
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);
    clearAdminSession();
    try {
      const response = await fetch(otpRequestUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile_no: normalizedPhone }),
      });
      if (!response.ok) {
        throw new Error('Unable to send OTP. Try again in a moment.');
      }
      setStage('verify');
      setStatusMessage(`OTP sent securely to +91 ${maskedPhone}`);
      setCooldown(45);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to send OTP.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!otp || otp.length < 4) {
      setErrorMessage('Enter the OTP received on your phone.');
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const response = await fetch(otpVerifyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile_no: normalizedPhone, otp }),
      });
      if (!response.ok) {
        throw new Error('Incorrect OTP. Please try again.');
      }
      const payload = await response.json();
      const session: StoredAdminSession = {
        id: payload?.admin?.id ?? payload?.id ?? normalizedPhone,
        name: payload?.admin?.name ?? payload?.name ?? 'Admin User',
        mobile_no: normalizedPhone,
        token: payload?.token ?? '',
        role: payload?.admin?.role ?? 'ADMIN',
      };
      saveAdminSession(session);
      setStatusMessage('OTP verified. Redirecting to your admin dashboard.');
      onLoginSuccess?.(session);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to verify OTP currently.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setStage('request');
    setOtp('');
    setStatusMessage(null);
    setErrorMessage(null);
    setCooldown(0);
    clearAdminSession();
  };

  const isSubmitDisabled =
    stage === 'request' ? normalizedPhone.length !== 10 || isSubmitting : otp.length < 4 || isSubmitting;

  const submitLabel = stage === 'request' ? 'Send OTP' : 'Verify OTP';

  return (
    <div className="min-h-screen bg-[#f5efe1] px-4 py-12 sm:px-6">
      <div className="mx-auto flex max-w-xl flex-col gap-6">
        <button
          type="button"
          onClick={onNavigateHome}
          className="mx-auto text-sm font-semibold text-[#1a4d3a] transition hover:text-[#0f3322]"
        >
          Back to Home
        </button>
        <section className="rounded-[32px] bg-white px-6 py-10 text-center shadow-[0_25px_80px_rgba(0,0,0,0.08)] sm:px-12">
          <div className="flex flex-col items-center justify-center gap-3">
            <img src={logo} alt="Stories For You" className="h-16 w-auto" />
            <ShieldCheck className="h-8 w-8 text-[#1a4d3a]" />
            <h1 className="text-2xl font-serif text-[#1a4d3a]">Admin Sign In</h1>
            <p className="text-sm text-[#5f6f65]">
              Securely access the Stories For You admin console using your registered mobile number.
            </p>
          </div>
          <div className="mt-8 space-y-4 text-left">
            {statusMessage && (
              <div className="flex items-center gap-2 rounded-2xl bg-[#e8f5ef] px-4 py-3 text-sm text-[#1a4d3a]">
                <CheckCircle className="h-4 w-4" />
                <span>{statusMessage}</span>
              </div>
            )}
            {errorMessage && (
              <div className="rounded-2xl bg-[#fdecea] px-4 py-3 text-sm text-[#b9382d]">{errorMessage}</div>
            )}
            <form onSubmit={stage === 'request' ? handleRequestOtp : handleVerifyOtp} className="space-y-5">
              {stage === 'request' && (
                <label className="block text-sm font-semibold text-[#1a4d3a]">
                  Admin Phone Number<span className="text-[#e07a5f]">*</span>
                  <input
                    type="text"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="Enter registered number"
                    className="mt-2 w-full rounded-2xl border border-[#e2e7e4] bg-white px-5 py-3 text-sm text-[#1a4d3a] placeholder:text-[#9ab0a8] focus:border-[#1a4d3a] focus:outline-none focus:ring-2 focus:ring-[#1a4d3a]/20"
                  />
                </label>
              )}
              {stage === 'verify' && (
                <label className="block text-sm font-semibold text-[#1a4d3a]">
                  Enter OTP
                  <input
                    type="text"
                    value={otp}
                    onChange={(event) => setOtp(event.target.value)}
                    placeholder="6-digit code"
                    className="mt-2 w-full rounded-2xl border border-[#e2e7e4] bg-white px-5 py-3 text-sm text-[#1a4d3a] placeholder:text-[#9ab0a8] focus:border-[#1a4d3a] focus:outline-none focus:ring-2 focus:ring-[#1a4d3a]/20"
                  />
                </label>
              )}
              <div className="rounded-2xl bg-[#f7f3eb] px-4 py-3 text-sm text-[#5f6f65]">
                One-time passwords secure privileged access for SFY staff. Your admin role is verified instantly.
              </div>
              <button
                type="submit"
                disabled={isSubmitDisabled}
                className="flex w-full items-center justify-center gap-3 rounded-full bg-[#0b1f17] px-6 py-4 text-base font-semibold text-white transition hover:bg-[#143528] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? (
                  <RotateCw className="h-5 w-5 animate-spin" />
                ) : (
                  <span className="flex items-center gap-3">
                    <span>{submitLabel}</span>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#134733]">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </span>
                )}
              </button>
              {stage === 'verify' && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="w-full text-center text-sm font-semibold text-[#1a4d3a] transition hover:text-[#0f3322]"
                >
                  Use a different number
                </button>
              )}
              {cooldown > 0 && (
                <p className="text-center text-xs text-[#5f6f65]">Resend available in {cooldown}s</p>
              )}
            </form>
          </div>
        </section>
      </div>
    </div>
  );
};

export default AdminLoginPage;
