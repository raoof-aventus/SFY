import { StoredUserSession } from '../utils/userSession';

export type ProfileFormValues = {
  name: string;
  email_id: string;
  mobile_no: string;
  city: string;
  pincode: string;
  address: string;
};

export const normalizeMobile = (value: string): string => value.replace(/\D/g, '');

export const normalizeProfileForm = (profile: StoredUserSession | null): ProfileFormValues => ({
  name: profile?.name ?? '',
  email_id: profile?.email_id ?? '',
  mobile_no: profile?.mobile_no ?? '',
  city: profile?.city ?? '',
  pincode: profile?.pincode ?? '',
  address: profile?.address ?? '',
});

export const detectContactChanges = (
  profile: StoredUserSession | null,
  form: ProfileFormValues
) => {
  const cleanedMobile = normalizeMobile(form.mobile_no);
  const existingMobile = profile?.mobile_no ?? '';
  const existingEmail = profile?.email_id ?? '';
  const emailChanged =
    existingEmail.trim().toLowerCase() !== form.email_id.trim().toLowerCase();
  const mobileChanged = existingMobile !== cleanedMobile;

  return {
    emailChanged,
    mobileChanged,
    normalizedMobile: cleanedMobile,
  };
};
