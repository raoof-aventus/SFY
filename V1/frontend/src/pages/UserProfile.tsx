import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle, UsersRound } from 'lucide-react';
import { resolveApiUrl } from '../utils/apiBase';
import useProtectedSession from '../hooks/useProtectedSession';
import { formatDate, userProfileBaseUrl } from './dashboardHelpers';
import { detectContactChanges, normalizeProfileForm, ProfileFormValues } from './userProfileHelpers';
import { saveUserSession, StoredUserSession } from '../utils/userSession';

type DashboardPageProps = {
  onNavigateHome: () => void;
  onNavigateDashboard: () => void;
  onLogout?: () => void;
};

type OtpStage = 'idle' | 'requested' | 'verified';

const UserProfilePage = ({ onNavigateHome, onNavigateDashboard, onLogout }: DashboardPageProps) => {
  const session = useProtectedSession(onNavigateHome);
  const [profile, setProfile] = useState<StoredUserSession | null>(null);
  const [formValues, setFormValues] = useState<ProfileFormValues>(() => normalizeProfileForm(null));
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [smsOtpStage, setSmsOtpStage] = useState<OtpStage>('idle');
  const [smsOtpCode, setSmsOtpCode] = useState('');
  const [smsOtpSending, setSmsOtpSending] = useState(false);
  const [smsOtpError, setSmsOtpError] = useState<string | null>(null);

  const [emailOtpStage, setEmailOtpStage] = useState<OtpStage>('idle');
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [emailOtpSending, setEmailOtpSending] = useState(false);
  const [emailOtpError, setEmailOtpError] = useState<string | null>(null);

  const smsRequestUrl = resolveApiUrl('/api/auth/otp/request', import.meta.env.VITE_AUTH_OTP_REQUEST_URL);
  const smsVerifyUrl = resolveApiUrl('/api/auth/otp/verify', import.meta.env.VITE_AUTH_OTP_VERIFY_URL);
  const emailRequestUrl = resolveApiUrl(
    '/api/auth/email-otp/request',
    import.meta.env.VITE_AUTH_EMAIL_OTP_REQUEST_URL
  );
  const emailVerifyUrl = resolveApiUrl(
    '/api/auth/email-otp/verify',
    import.meta.env.VITE_AUTH_EMAIL_OTP_VERIFY_URL
  );

  useEffect(() => {
    if (!session?.id) {
      return;
    }
    const controller = new AbortController();
    const fetchProfile = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const response = await fetch(`${userProfileBaseUrl}/${session.id}`, { signal: controller.signal });
        if (!response.ok) {
          throw new Error('Unable to load your profile.');
        }
        const data = await response.json();
        setProfile(data);
        setFormValues(normalizeProfileForm(data));
      } catch (fetchError) {
        if (
          fetchError instanceof DOMException &&
          (fetchError.name === 'AbortError' || fetchError.name === 'AbortError')
        ) {
          return;
        }
        setErrorMessage(fetchError instanceof Error ? fetchError.message : 'Failed to load profile.');
        setProfile(null);
        setFormValues(normalizeProfileForm(null));
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
    return () => controller.abort();
  }, [session]);

  const contactChanges = useMemo(() => detectContactChanges(profile, formValues), [profile, formValues]);

  const requiresEmailVerification = contactChanges.emailChanged && smsOtpStage !== 'verified';
  const requiresMobileVerification = contactChanges.mobileChanged && emailOtpStage !== 'verified';

  const handleFieldChange =
    (field: keyof ProfileFormValues) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const rawValue = event.target.value;
      const value = field === 'mobile_no' ? rawValue.replace(/\D/g, '') : rawValue;
      setFormValues((previous) => ({ ...previous, [field]: value }));
      if (field === 'email_id') {
        setSmsOtpStage('idle');
        setSmsOtpCode('');
        setSmsOtpError(null);
      }
      if (field === 'mobile_no') {
        setEmailOtpStage('idle');
        setEmailOtpCode('');
        setEmailOtpError(null);
      }
    };

  const bulkSmsTestUsername = import.meta.env.VITE_BULKSMS_JSON_USERNAME || '';
  const bulkSmsTestPassword = import.meta.env.VITE_BULKSMS_JSON_PASSWORD || '';

  const handleRequestSmsOtp = async () => {
    const mobileForOtp = profile?.mobile_no ?? session?.mobile_no;
    if (!mobileForOtp) {
      setSmsOtpError('No verified mobile found. Update after signing in again.');
      return;
    }

    setSmsOtpSending(true);
    setSmsOtpError(null);
    setStatusMessage(null);
    try {
      const payload: Record<string, string> = { mobile: mobileForOtp };
      if (bulkSmsTestUsername && bulkSmsTestPassword) {
        payload.testApiUsername = bulkSmsTestUsername;
        payload.testApiPassword = bulkSmsTestPassword;
      }
      const response = await fetch(smsRequestUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || 'Failed to send SMS OTP.');
      }
      setSmsOtpStage('requested');
      setSmsOtpCode('');
      setStatusMessage(`OTP sent to ${mobileForOtp}. Enter it below to verify email updates.`);
    } catch (error) {
      setSmsOtpError(error instanceof Error ? error.message : 'Unable to send SMS OTP.');
    } finally {
      setSmsOtpSending(false);
    }
  };

  const handleVerifySmsOtp = async () => {
    const mobileForOtp = profile?.mobile_no ?? session?.mobile_no;
    if (!mobileForOtp) {
      setSmsOtpError('No verified mobile found. Update after signing in again.');
      return;
    }
    if (!smsOtpCode.trim()) {
      setSmsOtpError('Enter the SMS OTP you received.');
      return;
    }
    setSmsOtpError(null);
    setSmsOtpSending(true);
    try {
      const response = await fetch(smsVerifyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile: mobileForOtp, otp: smsOtpCode.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || 'SMS OTP verification failed.');
      }
      setSmsOtpStage('verified');
      setStatusMessage('Email change verified via SMS OTP.');
    } catch (error) {
      setSmsOtpError(error instanceof Error ? error.message : 'Unable to verify SMS OTP.');
    } finally {
      setSmsOtpSending(false);
    }
  };

  const handleRequestEmailOtp = async () => {
    const emailForOtp = profile?.email_id;
    if (!emailForOtp) {
      setEmailOtpError('Save an email address before changing your mobile number.');
      return;
    }

    setEmailOtpSending(true);
    setEmailOtpError(null);
    setStatusMessage(null);
    try {
      const response = await fetch(emailRequestUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailForOtp }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || 'Failed to send email OTP.');
      }
      setEmailOtpStage('requested');
      setEmailOtpCode('');
      setStatusMessage(`OTP sent to ${emailForOtp}. Use it to verify the mobile change.`);
    } catch (error) {
      setEmailOtpError(error instanceof Error ? error.message : 'Unable to send email OTP.');
    } finally {
      setEmailOtpSending(false);
    }
  };

  const handleVerifyEmailOtp = async () => {
    const emailForOtp = profile?.email_id;
    if (!emailForOtp) {
      setEmailOtpError('Save an email address before changing your mobile number.');
      return;
    }
    if (!emailOtpCode.trim()) {
      setEmailOtpError('Enter the email OTP you received.');
      return;
    }
    setEmailOtpError(null);
    setEmailOtpSending(true);
    try {
      const response = await fetch(emailVerifyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailForOtp, otp: emailOtpCode.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || 'Email OTP verification failed.');
      }
      setEmailOtpStage('verified');
      setStatusMessage('Mobile change verified via email OTP.');
    } catch (error) {
      setEmailOtpError(error instanceof Error ? error.message : 'Unable to verify email OTP.');
    } finally {
      setEmailOtpSending(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!session?.id) {
      return;
    }
    if (requiresEmailVerification) {
      setErrorMessage('Verify the email change with the SMS OTP before saving.');
      return;
    }
    if (requiresMobileVerification) {
      setErrorMessage('Verify the mobile change with the email OTP before saving.');
      return;
    }
    if (!formValues.name.trim()) {
      setErrorMessage('Name is required.');
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    const payload = {
      name: formValues.name.trim(),
      email_id: formValues.email_id.trim() || null,
      mobile_no: contactChanges.normalizedMobile || null,
      city: formValues.city.trim() || null,
      pincode: formValues.pincode.trim() || null,
      address: formValues.address.trim() || null,
    };

    try {
      const response = await fetch(`${userProfileBaseUrl}/${session.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || 'Unable to save your profile. Please try again.');
      }
      setProfile(data);
      setFormValues(normalizeProfileForm(data));
      setSmsOtpStage('idle');
      setEmailOtpStage('idle');
      setSmsOtpCode('');
      setEmailOtpCode('');
      setStatusMessage('Profile saved successfully.');
      saveUserSession(data);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save your profile.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!session) {
    return null;
  }

  const displayedProfile = profile ?? session;
  const formattedCreatedAt = formatDate(displayedProfile.created_at);

  return (
    <main className="bg-[#f5f1e8] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e7e4] pb-4">
          <div>
            <p className="text-sm uppercase tracking-wide text-[#6a6f89]">Profile</p>
            <h1 className="text-2xl font-semibold text-[#1a1b1f]">User Details</h1>
            <p className="text-sm text-[#6a6f89]">
              Keep your contact details up to date so we can reach you with delivery updates.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onNavigateDashboard}
              className="rounded-full border border-[#d7e3db] px-4 py-2 text-sm font-semibold text-[#1a4d3a] hover:bg-[#f5f1e8]"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={onNavigateHome}
              className="rounded-full border border-[#d7e3db] px-4 py-2 text-sm font-semibold text-[#1a4d3a] hover:bg-[#f5f1e8]"
            >
              Home
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="rounded-full border border-[#b9382d] px-4 py-2 text-sm font-semibold text-[#b9382d] hover:bg-[#fee2e2]"
              >
                Logout
              </button>
            )}
          </div>
        </header>

        <section className="space-y-4 rounded-3xl border border-[#e2e7e4] bg-white p-6 shadow-sm">
          {isLoading && <p className="text-sm text-[#5f6f65]">Loading profile...</p>}
          {errorMessage && !isLoading && (
            <p className="text-sm text-[#b9382d]">{errorMessage}</p>
          )}
          {!isLoading && !errorMessage && (
            <>
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f1eee6]">
                  <UsersRound className="text-[#1a4d3a]" />
                </div>
                <div>
                  <p className="text-lg font-semibold text-[#1a1b1f]">{displayedProfile.name}</p>
                  <p className="text-sm text-[#6a6f89]">{displayedProfile.mobile_no}</p>
                </div>
              </div>
              <dl className="grid grid-cols-1 gap-4 text-sm text-[#1a1b1f] sm:grid-cols-2">
                <div>
                  <dt className="text-xs uppercase tracking-wide text-[#6a6f89]">Email</dt>
                  <dd>{displayedProfile.email_id || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-[#6a6f89]">City</dt>
                  <dd>{displayedProfile.city || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-[#6a6f89]">Pincode</dt>
                  <dd>{displayedProfile.pincode || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-[#6a6f89]">Address</dt>
                  <dd>{displayedProfile.address || '—'}</dd>
                </div>
              </dl>
              <p className="text-xs text-[#6a6f89]">
                Created on <span className="font-semibold">{formattedCreatedAt}</span>
              </p>
            </>
          )}
        </section>

        <section className="space-y-4 rounded-3xl border border-[#e2e7e4] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f1eee6]">
              <CheckCircle className="text-[#1a4d3a]" />
            </div>
            <div>
              <p className="text-base font-semibold text-[#1a1b1f]">Update profile</p>
              <p className="text-sm text-[#6a6f89]">
                Email changes need SMS verification, and mobile changes require email verification.
              </p>
              <p className="text-xs text-[#5f6f65]">
                Use the BulkSMS test API key plus the SMTP test API key (via env vars) when exercising these OTP flows in staging.
              </p>
            </div>
          </div>

          {statusMessage && (
            <div className="rounded-2xl bg-[#e8f5ef] px-4 py-3 text-sm text-[#1a4d3a]">
              {statusMessage}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-[#1a4d3a]">
                Full Name<span className="text-[#e07a5f]">*</span>
                <input
                  type="text"
                  value={formValues.name}
                  onChange={handleFieldChange('name')}
                  className="mt-2 w-full rounded-2xl border border-[#e2e7e4] bg-white px-5 py-3 text-sm text-[#1a4d3a] placeholder:text-[#9ab0a8] focus:border-[#1a4d3a] focus:outline-none focus:ring-2 focus:ring-[#1a4d3a]/30"
                  placeholder="Your Name"
                />
              </label>
              <label className="text-sm font-semibold text-[#1a4d3a]">
                Email ID
                <input
                  type="email"
                  value={formValues.email_id}
                  onChange={handleFieldChange('email_id')}
                  className="mt-2 w-full rounded-2xl border border-[#e2e7e4] bg-white px-5 py-3 text-sm text-[#1a4d3a] placeholder:text-[#9ab0a8] focus:border-[#1a4d3a] focus:outline-none focus:ring-2 focus:ring-[#1a4d3a]/30"
                  placeholder="name@example.com"
                />
              </label>
              <label className="text-sm font-semibold text-[#1a4d3a]">
                City<span className="text-[#e07a5f]">*</span>
                <input
                  type="text"
                  value={formValues.city}
                  onChange={handleFieldChange('city')}
                  className="mt-2 w-full rounded-2xl border border-[#e2e7e4] bg-white px-5 py-3 text-sm text-[#1a4d3a] placeholder:text-[#9ab0a8] focus:border-[#1a4d3a] focus:outline-none focus:ring-2 focus:ring-[#1a4d3a]/30"
                  placeholder="City"
                />
              </label>
              <label className="text-sm font-semibold text-[#1a4d3a]">
                Pincode
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={formValues.pincode}
                  onChange={handleFieldChange('pincode')}
                  className="mt-2 w-full rounded-2xl border border-[#e2e7e4] bg-white px-5 py-3 text-sm text-[#1a4d3a] placeholder:text-[#9ab0a8] focus:border-[#1a4d3a] focus:outline-none focus:ring-2 focus:ring-[#1a4d3a]/30"
                  placeholder="Postal Code"
                />
              </label>
            </div>

            <label className="text-sm font-semibold text-[#1a4d3a]">
              Mobile Number
              <input
                type="tel"
                inputMode="numeric"
                value={formValues.mobile_no}
                onChange={handleFieldChange('mobile_no')}
                className="mt-2 w-full rounded-2xl border border-[#e2e7e4] bg-white px-5 py-3 text-sm text-[#1a4d3a] placeholder:text-[#9ab0a8] focus:border-[#1a4d3a] focus:outline-none focus:ring-2 focus:ring-[#1a4d3a]/30"
                placeholder="10-digit mobile number"
              />
            </label>

            <label className="text-sm font-semibold text-[#1a4d3a]">
              Address
              <textarea
                rows={3}
                value={formValues.address}
                onChange={handleFieldChange('address')}
                className="mt-2 w-full rounded-2xl border border-[#e2e7e4] bg-white px-5 py-3 text-sm text-[#1a4d3a] placeholder:text-[#9ab0a8] focus:border-[#1a4d3a] focus:outline-none focus:ring-2 focus:ring-[#1a4d3a]/30"
                placeholder="Street, area, landmark"
              />
            </label>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2 rounded-2xl border border-dashed border-[#d7e3db] bg-[#fdfdfb] p-4">
                <p className="text-sm font-semibold text-[#1a1b1f]">Verify email changes</p>
                <p className="text-xs text-[#5f6f65]">
                  We will send an SMS to <strong>{profile?.mobile_no ?? session.mobile_no}</strong> before saving
                  a new email address.
                </p>
                <button
                  type="button"
                  disabled={smsOtpSending}
                  onClick={handleRequestSmsOtp}
                  className="inline-flex items-center justify-center rounded-full border border-[#e2e7e4] px-4 py-2 text-xs font-semibold text-[#1a4d3a] transition hover:border-[#1a1b1f] hover:text-[#1a1b1f] disabled:opacity-50"
                >
                  Send SMS OTP
                </button>
                {smsOtpStage === 'requested' && (
                  <div className="space-y-2">
                    <label className="text-xs font-semibold uppercase tracking-wide text-[#6a6f89]">
                      Enter OTP
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={smsOtpCode}
                        onChange={(event) => setSmsOtpCode(event.target.value)}
                        className="mt-2 w-full rounded-2xl border border-[#e2e7e4] bg-white px-3 py-2 text-sm text-[#1a1b1f]"
                        placeholder="6-digit code"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleVerifySmsOtp}
                      disabled={smsOtpSending}
                      className="inline-flex items-center justify-center rounded-full bg-[#1a4d3a] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0f2e1f] disabled:opacity-50"
                    >
                      Verify OTP
                    </button>
                  </div>
                )}
                {smsOtpStage === 'verified' && (
                  <p className="text-xs text-[#1a4d3a]">New email validated via SMS.</p>
                )}
                {smsOtpError && <p className="text-xs text-[#b9382d]">{smsOtpError}</p>}
              </div>
              <div className="space-y-2 rounded-2xl border border-dashed border-[#d7e3db] bg-[#fdfdfb] p-4">
                <p className="text-sm font-semibold text-[#1a1b1f]">Verify mobile changes</p>
                <p className="text-xs text-[#5f6f65]">
                  We will send a one-time code to <strong>{profile?.email_id || 'your registered email'}</strong>{' '}
                  before saving a new mobile number.
                </p>
                <button
                  type="button"
                  disabled={emailOtpSending}
                  onClick={handleRequestEmailOtp}
                  className="inline-flex items-center justify-center rounded-full border border-[#e2e7e4] px-4 py-2 text-xs font-semibold text-[#1a4d3a] transition hover:border-[#1a1b1f] hover:text-[#1a1b1f] disabled:opacity-50"
                >
                  Send Email OTP
                </button>
                {emailOtpStage === 'requested' && (
                  <div className="space-y-2">
                    <label className="text-xs font-semibold uppercase tracking-wide text-[#6a6f89]">
                      Enter OTP
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={emailOtpCode}
                        onChange={(event) => setEmailOtpCode(event.target.value)}
                        className="mt-2 w-full rounded-2xl border border-[#e2e7e4] bg-white px-3 py-2 text-sm text-[#1a1b1f]"
                        placeholder="6-digit code"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleVerifyEmailOtp}
                      disabled={emailOtpSending}
                      className="inline-flex items-center justify-center rounded-full bg-[#1a4d3a] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0f2e1f] disabled:opacity-50"
                    >
                      Verify OTP
                    </button>
                  </div>
                )}
                {emailOtpStage === 'verified' && (
                  <p className="text-xs text-[#1a4d3a]">Mobile change confirmed via email.</p>
                )}
                {emailOtpError && <p className="text-xs text-[#b9382d]">{emailOtpError}</p>}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="group mx-auto flex w-full max-w-md items-center justify-center gap-5 rounded-full bg-[#121b16] px-8 sm:px-12 py-4 text-white text-lg font-semibold shadow-[0_18px_36px_rgba(18,27,22,0.28)] transition-transform disabled:opacity-60 disabled:cursor-not-allowed hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1a4d3a]"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1a4d3a] transition-colors group-hover:bg-[#245f47]">
                <ArrowRight size={22} className="transition-transform group-hover:translate-x-0.5" />
              </span>
              Save changes
            </button>
          </form>
        </section>

        <section className="flex flex-wrap items-center gap-3 text-sm text-[#6a6f89]">
          <p className="flex-1">Need to view orders or saved work?</p>
          <button
            type="button"
            onClick={() => onNavigateDashboard()}
            className="inline-flex items-center gap-2 rounded-full border border-[#e2e7e4] px-4 py-2 font-semibold text-[#1a1b1f]"
          >
            Go to dashboard
            <ArrowRight size={14} />
          </button>
        </section>
      </div>
    </main>
  );
};

export default UserProfilePage;
