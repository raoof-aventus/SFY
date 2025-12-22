const axios = require("axios");

const SMS_MODE = (process.env.BULKSMS_MODE || "template").toLowerCase();
const DEBUG_OTP = process.env.EXPOSE_DEBUG_OTP === "true";

const DEFAULT_TEMPLATE_URL =
  "http://sms.bulkssms.com/submitsms.jsp?user=storiesfu&key=0fab0ffa6cXX&mobile=XXXXXXXX&message=Dear Customer, Your OTP is XXXXXX for Stories For You. Please do not share this OTP. Regards&senderid=OTPSSS&accusage=1&entityid=1201159543060917386&tempid=1207161729866691748";

const buildTemplateUrl = (mobile, otp) => {
  const template = process.env.BULKSMS_SUBMIT_URL_TEMPLATE || DEFAULT_TEMPLATE_URL;
  return template.replace(/XXXXXXXX/g, encodeURIComponent(mobile)).replace(/XXXXXX/g, encodeURIComponent(otp));
};

async function sendViaTemplate(mobile, otp) {
  const url = buildTemplateUrl(mobile, otp);
  await axios.get(url);
}

const placeholderKeys = ["YOUR_TEST_USERNAME", "YOUR_TEST_PASSWORD"];
const hasJsonCredentials = (credentials = {}) => {
  const { username, password } = credentials;
  if (!username || !password) return false;
  return !placeholderKeys.includes(username) && !placeholderKeys.includes(password);
};

const DEFAULT_JSON_BASE_URL = "http://sms.bulkssms.com/REST/sendsms/";

async function sendViaJson(
  mobile,
  otp,
  {
    username = process.env.BULKSMS_JSON_USERNAME,
    password = process.env.BULKSMS_JSON_PASSWORD,
    baseUrl = process.env.BULKSMS_JSON_BASE_URL,
    sender = process.env.BULKSMS_JSON_SENDER,
    countryPrefix = process.env.BULKSMS_JSON_COUNTRY_PREFIX,
    template = process.env.BULKSMS_JSON_TEMPLATE,
  } = {}
) {
  const resolvedBaseUrl = ((baseUrl || DEFAULT_JSON_BASE_URL) + "").replace(/\/+$/, "");
  const resolvedSender = sender || "StoriesForYou";
  const resolvedTemplate =
    template || "Dear Customer, Your OTP is {otp} for Stories For You. Please do not share this OTP. Regards";
  const resolvedCountryPrefix = countryPrefix || "+91";
  if (!username || !password || !hasJsonCredentials({ username, password })) {
    throw new Error("Valid BulkSMS JSON credentials are required");
  }
  const resolvedMessage = resolvedTemplate.replace(/\{otp\}/gi, otp);
  const isLegacyApi = resolvedBaseUrl.toLowerCase().includes("/rest/sendsms");
  const postUrl = isLegacyApi ? `${resolvedBaseUrl}/` : `${resolvedBaseUrl}/messages`;
  if (isLegacyApi) {
    const payload = {
      user: username,
      password,
      listsms: [
        {
          sms: resolvedMessage,
          mobiles: mobile,
          senderid: resolvedSender,
          clientsmsid: `${Date.now()}-${mobile}`,
          accountusagetypeid: 1,
        },
      ],
    };
    try {
      await axios.post(postUrl, payload, {
        headers: {
          "Content-Type": "application/json",
        },
      });
    } catch (error) {
      if (error.response && error.response.status === 401) {
        throw new Error("BulkSMS JSON authentication failed. Verify username/password or API key.");
      }
      throw error;
    }
    return;
  }
  const body = resolvedMessage;
  const payload = {
    to: [`${resolvedCountryPrefix}${mobile}`],
    from: resolvedSender,
    body,
  };
  try {
    await axios.post(postUrl, payload, {
      auth: {
        username,
        password,
      },
    });
  } catch (error) {
    if (error.response && error.response.status === 401) {
      throw new Error("BulkSMS JSON authentication failed. Verify username/password or API key.");
    }
    throw error;
  }
}

async function sendOtpSms({ mobile, otp, testApiUsername, testApiPassword }) {
  if (process.env.DISABLE_SMS === "true") {
    console.info(`[OTP] SMS disabled. OTP for ${mobile}: ${otp}`);
    return;
  }
  if (SMS_MODE === "json") {
    const jsonCredentials =
      testApiUsername && testApiPassword
        ? { username: testApiUsername, password: testApiPassword }
        : {};
    if (hasJsonCredentials(jsonCredentials) || hasJsonCredentials()) {
      await sendViaJson(mobile, otp, jsonCredentials);
    } else {
      console.warn("[OTP] Missing BulkSMS JSON credentials — falling back to template mode.");
      await sendViaTemplate(mobile, otp);
    }
  } else {
    await sendViaTemplate(mobile, otp);
  }
  if (DEBUG_OTP) {
    console.info(`[OTP] Debug code for ${mobile}: ${otp}`);
  }
}

module.exports = {
  sendOtpSms,
};
