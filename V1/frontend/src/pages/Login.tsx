import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle, Clock, RotateCw, UserRound } from 'lucide-react';
import logo from '../assets/logo.png';
import { clearUserSession, saveUserSession, StoredUserSession } from '../utils/userSession';
import { resolveApiUrl } from '../utils/apiBase';

type LoginPageProps = {
  onNavigateHome: () => void;
  onLoginSuccess?: () => void;
};

type Stage = 'request' | 'verify' | 'email' | 'profile' | 'account';

type EmailOtpStage = 'idle' | 'requested' | 'verified';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isEmailValid = (value: string) => EMAIL_REGEX.test(value);

type UserRecord = {
  id?: number | string;
  name: string;
  mobile_no: string;
  email_id: string;
  city: string;
  pincode: string;
  address: string;
  created_by: string;
  created_at?: string;
};

const emptyUserRecord: UserRecord = {
  id: undefined,
  name: '',
  mobile_no: '',
  email_id: '',
  city: '',
  pincode: '',
  address: '',
  created_by: 'SFU',
  created_at: new Date().toISOString(),
};

const normalizeUserRecord = (payload: Partial<UserRecord> | null | undefined, fallbackMobile: string): UserRecord => ({
  id: payload?.id,
  name: payload?.name ?? '',
  mobile_no: payload?.mobile_no ?? fallbackMobile,
  email_id: payload?.email_id ?? '',
  city: payload?.city ?? '',
  pincode: payload?.pincode ?? '',
  address: payload?.address ?? '',
  created_by: payload?.created_by ?? emptyUserRecord.created_by,
  created_at: payload?.created_at,
});

const LoginPage = ({ onNavigateHome, onLoginSuccess }: LoginPageProps) => {
  const userProfileBaseUrl = resolveApiUrl('/api/user-profile', import.meta.env.VITE_USER_PROFILE_BASE_URL);
  const otpRequestUrl = resolveApiUrl('/api/auth/otp/request', import.meta.env.VITE_AUTH_OTP_REQUEST_URL);
  const otpVerifyUrl = resolveApiUrl('/api/auth/otp/verify', import.meta.env.VITE_AUTH_OTP_VERIFY_URL);
  const emailRequestUrl = resolveApiUrl('/api/auth/email-otp/request', import.meta.env.VITE_AUTH_EMAIL_OTP_REQUEST_URL);
  const emailVerifyUrl = resolveApiUrl('/api/auth/email-otp/verify', import.meta.env.VITE_AUTH_EMAIL_OTP_VERIFY_URL);

  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [stage, setStage] = useState<Stage>('request');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const [emailOtpStage, setEmailOtpStage] = useState<EmailOtpStage>('idle');
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [isEmailOtpSending, setIsEmailOtpSending] = useState(false);

  const [userData, setUserData] = useState<UserRecord>(emptyUserRecord);
  const [isExistingUser, setIsExistingUser] = useState(false);
  const [profileLookupPending, setProfileLookupPending] = useState(false);
  const [profileHint, setProfileHint] = useState('');
  const [profileFetchError, setProfileFetchError] = useState<string | null>(null);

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

  useEffect(() => {
    if (!normalizedPhone) {
      setUserData(emptyUserRecord);
      setIsExistingUser(false);
      setProfileHint('');
      setProfileFetchError(null);
      return;
    }
    setUserData((previous) => ({
      ...previous,
      mobile_no: normalizedPhone,
    }));
  }, [normalizedPhone]);

  const fetchUserProfile = useCallback(
    async (mobile: string): Promise<UserRecord | null> => {
      if (!mobile || mobile.length < 10) {
        return null;
      }
      setProfileLookupPending(true);
      setProfileFetchError(null);
      try {
        const response = await fetch(`${userProfileBaseUrl}?mobile=${mobile}`, {
          cache: 'no-store',
          headers: {
            Accept: 'application/json',
            'Cache-Control': 'no-cache',
          },
        });
        if (response.status === 404) {
          setIsExistingUser(false);
          setProfileHint('No saved profile found. Complete the form after verifying your OTP.');
          setUserData(normalizeUserRecord(null, mobile));
          clearUserSession();
          return null;
        }
        if (!response.ok) {
          throw new Error('Unable to fetch your saved details. You can continue after verifying OTP.');
        }
        const payload = await response.json();
        const record = normalizeUserRecord(payload, mobile);
        setUserData(record);
        setIsExistingUser(true);
        setProfileHint('We found your saved details. Confirm they are still correct.');
        return record;
      } catch (lookupError) {
        const fallbackMessage =
          lookupError instanceof TypeError
            ? 'Unable to reach the server. Continue after verifying OTP.'
            : lookupError instanceof Error
            ? lookupError.message
            : 'Unable to reach the server. Continue after verifying OTP.';
        setProfileFetchError(fallbackMessage);
        setIsExistingUser(false);
        setProfileHint('');
        setUserData(normalizeUserRecord(null, mobile));
        clearUserSession();
        return null;
      } finally {
        setProfileLookupPending(false);
      }
    },
    [userProfileBaseUrl]
  );

  useEffect(() => {
    if (normalizedPhone.length === 10 && stage === 'request') {
      fetchUserProfile(normalizedPhone);
    }
  }, [normalizedPhone, stage, fetchUserProfile]);

  const handlePhoneInput = (value: string) => {
    setPhone(value);
    setStatusMessage(null);
    setErrorMessage(null);
    setProfileHint('');
    setProfileFetchError(null);
    if (stage !== 'request') {
      setStage('request');
      setOtp('');
      setCooldown(0);
    }
  };

  const handleUserFieldChange = (
    field: keyof UserRecord
  ) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { value } = event.target;
      setUserData((previous) => ({ ...previous, [field]: value }));
      if (field === 'email_id') {
        setEmailOtpStage('idle');
        setEmailOtpCode('');
      }
    };

  const handleRequestOtp = async () => {
    if (normalizedPhone.length !== 10) {
      setErrorMessage('Enter a valid 10-digit mobile number.');
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const response = await fetch(otpRequestUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile: normalizedPhone }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || 'Unable to send OTP. Please try again.');
      }
      setOtp('');
      setStage('verify');
      setStatusMessage(`We sent an OTP to ${maskedPhone}. Enter it below.`);
      if (typeof data?.expiresIn === 'number') {
        setCooldown(data.expiresIn);
      } else {
        setCooldown(45);
      }
      if (data?.debugOtp && import.meta.env.DEV) {
        setStatusMessage(`Dev OTP for ${maskedPhone}: ${data.debugOtp}`);
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Something went wrong.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp.trim()) {
      setErrorMessage('Enter the OTP you received.');
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const response = await fetch(otpVerifyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile: normalizedPhone, otp: otp.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || 'OTP verification failed.');
      }
      setOtp('');
      setCooldown(0);
      if (data?.existingUser && data?.user) {
        const record = normalizeUserRecord(data.user, normalizedPhone);
        setUserData(record);
        setIsExistingUser(true);
        setStage('account');
        setStatusMessage('OTP verified. Welcome back!');
        if (record.id !== undefined && record.id !== null) {
          saveUserSession(record as StoredUserSession);
        }
        onLoginSuccess?.();
      } else {
        setUserData((previous) => normalizeUserRecord(previous, normalizedPhone));
        setIsExistingUser(false);
        /*
          Email verification is temporarily skipped so first-time users can proceed immediately.
          Uncomment the block below to re-enable the verification flow in the future.
        */
        setStage('profile');
        setEmailOtpStage('idle');
        setEmailOtpCode('');
        setStatusMessage('OTP verified. Please confirm your details to continue.');
        setErrorMessage(null);
        /*
        setStage('email');
        setEmailOtpStage('idle');
        setEmailOtpCode('');
        setStatusMessage('OTP verified. Please confirm your email before continuing.');
        setErrorMessage(null);
        */
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Verification failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestEmailOtp = async () => {
    const email = userData.email_id.trim().toLowerCase();
    if (!email) {
      setErrorMessage('Enter your email address.');
      return;
    }
    if (!isEmailValid(email)) {
      setErrorMessage('Enter a valid email address.');
      return;
    }
    setIsEmailOtpSending(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const response = await fetch(emailRequestUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || 'Unable to send the verification email. Please try again.');
      }
      setEmailOtpStage('requested');
      setEmailOtpCode('');
      setStatusMessage(`We sent a verification code to ${email} via SMTP. Enter it below to continue.`);
    } catch (requestError) {
      setErrorMessage(requestError instanceof Error ? requestError.message : 'Failed to send verification email.');
    } finally {
      setIsEmailOtpSending(false);
    }
  };

  const handleVerifyEmailOtp = async () => {
    const email = userData.email_id.trim().toLowerCase();
    if (!email) {
      setErrorMessage('Enter your email address.');
      return;
    }
    if (!emailOtpCode.trim()) {
      setErrorMessage('Enter the verification code you received.');
      return;
    }
    setIsEmailOtpSending(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const response = await fetch(emailVerifyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: emailOtpCode.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || 'Unable to verify the email code.');
      }
      setEmailOtpStage('verified');
      setEmailOtpCode('');
      setStatusMessage('Email verified. Click continue to complete your profile.');
    } catch (verifyError) {
      setErrorMessage(verifyError instanceof Error ? verifyError.message : 'Email verification failed.');
    } finally {
      setIsEmailOtpSending(false);
    }
  };

  const handleEmailStageSubmit = () => {
    if (emailOtpStage !== 'verified') {
      setErrorMessage('Verify your email before continuing.');
      return;
    }
    setStage('profile');
    setStatusMessage('Email verified. Please confirm your details to continue.');
    setErrorMessage(null);
  };

  const handleProfileSubmit = async () => {
    if (normalizedPhone.length !== 10) {
      setErrorMessage('Mobile number is required.');
      return;
    }
    if (!userData.name.trim()) {
      setErrorMessage('Please enter your name.');
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const payload = { ...userData, mobile_no: normalizedPhone };
      const hasExistingRecord = Boolean(isExistingUser && userData.id);
      const method = hasExistingRecord ? 'PUT' : 'POST';
      const endpoint = hasExistingRecord ? `${userProfileBaseUrl}/${userData.id}` : userProfileBaseUrl;
      const response = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || 'Unable to save your details. Please try again.');
      }
      const record = normalizeUserRecord(data, normalizedPhone);
      setUserData(record);
      setIsExistingUser(true);
        setStage('account');
        setStatusMessage('Profile saved successfully. You can update your details anytime below.');
        if (record.id !== undefined && record.id !== null) {
          saveUserSession(record as StoredUserSession);
        }
        onLoginSuccess?.();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save your details.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (stage === 'request') {
      await handleRequestOtp();
      return;
    }
    if (stage === 'verify') {
      await handleVerifyOtp();
      return;
    }
    if (stage === 'email') {
      handleEmailStageSubmit();
      return;
    }
    await handleProfileSubmit();
  };

  const renderHelperText = () => {
    if (statusMessage) {
      return (
        <div className="flex items-center gap-2 rounded-2xl bg-[#e8f5ef] px-4 py-3 text-sm text-[#133a27]">
          <CheckCircle className="h-4 w-4" />
          {statusMessage}
        </div>
      );
    }
    if (errorMessage) {
      return (
        <div className="rounded-2xl bg-[#fdecea] px-4 py-3 text-sm text-[#b9382d]">
          {errorMessage}
        </div>
      );
    }
    if (stage === 'profile') {
      return (
        <div className="rounded-2xl bg-[#f7f3eb] px-4 py-3 text-sm text-[#5f6f65]">
          Confirm the details below to finish logging in.
        </div>
      );
    }
    if (stage === 'account') {
      return (
        <div className="rounded-2xl bg-[#e8f5ef] px-4 py-3 text-sm text-[#133a27]">
          Profile updated instantly. You can change your contact details here anytime (mobile number stays locked).
        </div>
      );
    }
    if (stage === 'email') {
      return (
        <div className="rounded-2xl bg-[#f7f3eb] px-4 py-3 text-sm text-[#5f6f65]">
          We need to verify your email via SMTP before showing your profile details.
        </div>
      );
    }
    return (
      <div className="rounded-2xl bg-[#f7f3eb] px-4 py-3 text-sm text-[#5f6f65]">
        One-time passwords work for both first-time visitors and existing customers.
      </div>
    );
  };

  const renderEmailVerificationForm = () => {
    if (stage !== 'email') {
      return null;
    }
    const trimmedEmail = userData.email_id.trim();
    const sendDisabled = isEmailOtpSending || !trimmedEmail || !isEmailValid(trimmedEmail);
    const verifyDisabled = isEmailOtpSending || emailOtpStage !== 'requested' || !emailOtpCode.trim();
    const buttonLabel = emailOtpStage === 'requested' ? 'Resend verification code' : 'Send verification code';

    return (
      <section className="space-y-4 rounded-[24px] bg-[#f1eee6] px-5 py-6">
        <div className="flex items-center gap-3 text-[#133a27]">
          <UserRound className="h-5 w-5" />
          <p className="text-sm font-semibold">Email confirmation</p>
        </div>
        <label className="text-sm font-semibold text-[#133a27]">
          Email Address<span className="text-[#e07a5f]">*</span>
          <input
            type="email"
            value={userData.email_id}
            onChange={handleUserFieldChange('email_id')}
            className="mt-2 w-full rounded-2xl border border-[#e2e7e4] bg-white px-5 py-3 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/30"
            placeholder="name@example.com"
          />
        </label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <button
            type="button"
            onClick={handleRequestEmailOtp}
            disabled={sendDisabled}
            className="w-full sm:w-auto rounded-full bg-[#1a4d3f] px-5 py-3 text-sm font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {buttonLabel}
          </button>
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={emailOtpCode}
              onChange={(event) => setEmailOtpCode(event.target.value)}
              disabled={emailOtpStage !== 'requested'}
              placeholder="Enter verification code"
              className="w-full rounded-2xl border border-[#e2e7e4] bg-white px-5 py-3 text-sm text-[#133a27] disabled:cursor-not-allowed disabled:bg-[#f7f3eb]"
            />
            <button
              type="button"
              onClick={handleVerifyEmailOtp}
              disabled={verifyDisabled}
              className="w-full sm:w-auto rounded-full bg-[#1a4d3f] px-5 py-3 text-sm font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Verify OTP
            </button>
          </div>
        </div>
        <p className="text-xs text-[#5f6f65]">
          We will send the verification code via SMTP so we can confirm this email before showing your profile.
        </p>
      </section>
    );
  };

  const renderProfileForm = () => {
    if (stage !== 'profile' && stage !== 'account') {
      return null;
    }
    const isAccountStage = stage === 'account';
    return (
      <section className="space-y-4 rounded-[24px] bg-[#f1eee6] px-5 py-6">
        <div className="flex items-center gap-3 text-[#133a27]">
          <UserRound className="h-5 w-5" />
          <p className="text-sm font-semibold">
            {isAccountStage ? 'Your Stories For You profile' : 'Verify your contact information'}
          </p>
        </div>
        {profileLookupPending && (
          <p className="text-sm text-[#5f6f65]">Loading saved details for this mobile number...</p>
        )}
        {profileFetchError && stage !== 'account' && (
          <div className="rounded-2xl bg-[#fdecea] px-4 py-3 text-sm text-[#b9382d]">
            {profileFetchError}
          </div>
        )}
        {profileHint && <p className="text-sm text-[#5f6f65]">{profileHint}</p>}
        {isAccountStage && (
          <p className="text-xs text-[#5f6f65]">
            Update your name, address, email, city, or pincode here. Your verified mobile number stays read-only.
          </p>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold text-[#133a27]">
            Full Name<span className="text-[#e07a5f]">*</span>
            <input
              type="text"
              value={userData.name}
              onChange={handleUserFieldChange('name')}
              className="mt-2 w-full rounded-2xl border border-[#e2e7e4] bg-white px-5 py-3 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/30"
              placeholder="Your Name"
            />
          </label>
          <label className="text-sm font-semibold text-[#133a27]">
            Email ID
            <input
              type="email"
              value={userData.email_id}
              onChange={handleUserFieldChange('email_id')}
              className="mt-2 w-full rounded-2xl border border-[#e2e7e4] bg-white px-5 py-3 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/30"
              placeholder="name@example.com"
            />
          </label>
          <label className="text-sm font-semibold text-[#133a27]">
            City<span className="text-[#e07a5f]">*</span>
            <input
              type="text"
              value={userData.city}
              onChange={handleUserFieldChange('city')}
              className="mt-2 w-full rounded-2xl border border-[#e2e7e4] bg-white px-5 py-3 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/30"
              placeholder="City"
            />
          </label>
          <label className="text-sm font-semibold text-[#133a27]">
            Pincode
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={userData.pincode}
              onChange={handleUserFieldChange('pincode')}
              className="mt-2 w-full rounded-2xl border border-[#e2e7e4] bg-white px-5 py-3 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/30"
              placeholder="Postal Code"
            />
          </label>
          <label className="text-sm font-semibold text-[#133a27] sm:col-span-2">
            Mobile Number
            <input
              type="text"
              value={userData.mobile_no}
              readOnly
              className="mt-2 w-full cursor-not-allowed rounded-2xl border border-[#e2e7e4] bg-[#f7f3eb] px-5 py-3 text-sm text-[#133a27]"
            />
          </label>
        </div>
        <label className="text-sm font-semibold text-[#133a27]">
          Address
          <textarea
            rows={3}
            value={userData.address}
            onChange={handleUserFieldChange('address')}
            className="mt-2 w-full rounded-2xl border border-[#e2e7e4] bg-white px-5 py-3 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/30"
            placeholder="Street, area, landmark"
          />
        </label>
      </section>
    );
  };

  return (
    <main id="login" className="bg-[#f4efdc] py-8 px-4 sm:px-6 min-h-[calc(100vh-240px)] flex items-center">
      <div className="max-w-xl mx-auto w-full">
        <div className="rounded-[24px] bg-white shadow-[0_20px_45px_rgba(26,77,58,0.08)] px-6 py-12 sm:px-12 sm:py-14">
          <div className="text-center space-y-6">
            <img src={logo} alt="Stories For You" className="mx-auto h-16 w-auto" />
            <p className="text-sm sm:text-base text-[#6a6f89]">
              Login with your <span className="font-semibold text-[#133a27]">Stories For You</span> account
            </p>
            <p className="text-xs text-[#6a6f89]">
              Enter your mobile number to receive a secure OTP and update your profile in one flow.
            </p>
          </div>

          <form className="mt-10 space-y-6" onSubmit={handleSubmit}>
            <label className="block text-sm font-semibold text-[#133a27] text-left sm:text-base">
              Phone Number<span className="text-[#e07a5f]">*</span>
              <input
                type="tel"
                inputMode="tel"
                placeholder="Your Phone"
                value={phone}
                onChange={(event) => handlePhoneInput(event.target.value)}
                disabled={stage !== 'request'}
                className="mt-3 w-full rounded-2xl border border-[#e2e7e4] bg-white px-5 py-4 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/30 disabled:cursor-not-allowed"
              />
            </label>

            {stage === 'verify' && (
              <label className="block text-sm font-semibold text-[#133a27] text-left sm:text-base">
                Enter OTP<span className="text-[#e07a5f]">*</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6-digit code"
                  value={otp}
                  onChange={(event) => setOtp(event.target.value)}
                  className="mt-3 w-full rounded-2xl border border-[#e2e7e4] bg-white px-5 py-4 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/30"
                />
              </label>
            )}

            {renderEmailVerificationForm()}

            {renderHelperText()}

            {renderProfileForm()}

            <button
              type="submit"
              disabled={isSubmitting || (stage === 'email' && emailOtpStage !== 'verified')}
              className="group mx-auto flex w-full max-w-md items-center justify-center gap-5 rounded-full bg-[#121b16] px-8 sm:px-12 py-4 text-white text-lg font-semibold shadow-[0_18px_36px_rgba(18,27,22,0.28)] transition-transform disabled:opacity-60 disabled:cursor-not-allowed hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#133a27]"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#133a27] transition-colors group-hover:bg-[#245f47]">
                <ArrowRight size={22} className="transition-transform group-hover:translate-x-0.5" />
              </span>
              {stage === 'request' && 'Send OTP'}
              {stage === 'verify' && 'Verify OTP'}
              {stage === 'email' && 'Continue to Profile'}
              {stage === 'profile' && 'Save & Continue'}
              {stage === 'account' && 'Update Profile'}
            </button>

            {stage === 'verify' && (
              <div className="flex items-center justify-between rounded-2xl bg-[#f7f3eb] px-4 py-3 text-sm text-[#5f6f65]">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  {cooldown > 0 ? `Resend available in ${cooldown}s` : 'Did not get the code?'}
                </div>
                <button
                  type="button"
                  disabled={cooldown > 0 || isSubmitting}
                  onClick={handleRequestOtp}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[#133a27] disabled:opacity-40"
                >
                  <RotateCw className="h-4 w-4" />
                  Resend OTP
                </button>
              </div>
            )}
          </form>

          <button
            type="button"
            onClick={onNavigateHome}
            className="mt-10 w-full text-center text-sm font-semibold text-[#133a27] underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#133a27] rounded-full py-2"
          >
            Back to Home
          </button>
        </div>
      </div>
    </main>
  );
};

export default LoginPage;
