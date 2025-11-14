const MOBILE_REGEX = /^\d{10}$/;
const EMAIL_REGEX =
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isValidMobile = (value) => Boolean(MOBILE_REGEX.test(value));
const isValidEmail = (value) => Boolean(EMAIL_REGEX.test(value));

module.exports = {
  isValidEmail,
  isValidMobile,
};
