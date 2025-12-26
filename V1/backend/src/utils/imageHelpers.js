const axios = require("axios");

const fetchImageBuffer = async (url) => {
  if (!url) {
    return null;
  }
  try {
    const response = await axios.get(url, {
      responseType: "arraybuffer",
      timeout: 10000,
      headers: {
        "User-Agent": "StoriesForYou/1.0",
      },
    });
    if (!response.data) {
      return null;
    }
    return Buffer.from(response.data);
  } catch (error) {
    console.warn("Unable to fetch remote asset", url, error?.message ?? error);
    return null;
  }
};

module.exports = {
  fetchImageBuffer,
};
