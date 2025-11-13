const { Router } = require("express");
const { body } = require("express-validator");
const axios = require("axios");

const validateRequest = require("../middleware/validateRequest");

const router = Router();

router.post(
  "/razorpay/order",
  [
    body("amount").isInt({ min: 1 }).withMessage("amount must be a positive integer"),
    body("currency").optional().isString().trim().notEmpty().withMessage("currency must be a valid string"),
    body("receipt").optional().isString().trim(),
  ],
  validateRequest,
  async (req, res, next) => {
    const keyId = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return res.status(500).json({ message: "Razorpay credentials are not configured" });
    }

    try {
      const { amount, currency = "INR", receipt, notes } = req.body;
      const payload = {
        amount,
        currency,
        payment_capture: 1,
      };
      if (receipt) {
        payload.receipt = receipt;
      }
      if (notes && typeof notes === "object" && !Array.isArray(notes)) {
        payload.notes = notes;
      }

      const response = await axios.post("https://api.razorpay.com/v1/orders", payload, {
        auth: {
          username: keyId,
          password: keySecret,
        },
        headers: {
          "Content-Type": "application/json",
        },
      });

      res.json(response.data);
    } catch (error) {
      if (axios.isAxiosError && axios.isAxiosError(error) && error.response) {
        return res.status(error.response.status).json(error.response.data);
      }
      next(error);
    }
  }
);

module.exports = router;
