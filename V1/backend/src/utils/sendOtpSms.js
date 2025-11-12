const axios = require("axios");

const SMS_MODE = (process.env.BULKSMS_MODE || "template").toLowerCase();
const DEBUG_OTP = process.env.EXPOSE_DEBUG_OTP === "true";

const DEFAULT_TEMPLATE_URL =
  "http://sms.bulkssms.com/submitsms.jsp?user=storiesfu&key=0fab0ffa6cXX&mobile=XXXXXXXX&message=Dear Customer, Your OTP is XXXXXX for Stories For You. Please do not share this OTP. Regards&senderid=OTPSSS&accusage=1";

const buildTemplateUrl = (mobile, otp) => {
  const template = process.env.BULKSMS_SUBMIT_URL_TEMPLATE || DEFAULT_TEMPLATE_URL;
  return template.replace(/XXXXXXXX/g, encodeURIComponent(mobile)).replace(/XXXXXX/g, encodeURIComponent(otp));
};

async function sendViaTemplate(mobile, otp) {
  const url = buildTemplateUrl(mobile, otp);
  await axios.get(url);
}

async function sendViaJson(mobile, otp) {
  const baseUrl = (process.env.BULKSMS_JSON_BASE_URL || "https://api.bulksms.com/v1").replace(/\/+$/, "");
  const username = process.env.BULKSMS_JSON_USERNAME;
  const password = process.env.BULKSMS_JSON_PASSWORD;
  const sender = process.env.BULKSMS_JSON_SENDER || "StoriesForYou";
  const countryPrefix = process.env.BULKSMS_JSON_COUNTRY_PREFIX || "+91";
  if (!username || !password) {
    throw new Error("BulkSMS JSON credentials missing");
  }
  const template =
    process.env.BULKSMS_JSON_TEMPLATE ||
    "Dear Customer, Your OTP is {otp} for Stories For You. Please do not share this OTP. Regards";
  const body = template.replace(/\{otp\}/gi, otp);
  const payload = {
    to: [`${countryPrefix}${mobile}`],
    from: sender,
    body,
  };
  const authToken = Buffer.from(`${username}:${password}`).toString("base64");
  await axios.post(`${baseUrl}/messages`, payload, {
    headers: {
      Authorization: `Basic ${authToken}`,
      "Content-Type": "application/json",
    },
  });
}

async function sendOtpSms({ mobile, otp }) {
  if (process.env.DISABLE_SMS === "true") {
    console.info(`[OTP] SMS disabled. OTP for ${mobile}: ${otp}`);
    return;
  }
  if (SMS_MODE === "json") {
    await sendViaJson(mobile, otp);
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
