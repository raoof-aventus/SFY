const { sendEmail } = require("./emailSender");
const { formatCurrency, formatDisplayDate } = require("./orderInvoice");

const ADMIN_ORDER_ALERT_EMAILS =
  (process.env.ADMIN_ORDER_ALERT_EMAIL || "info@storiesforu.com")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

const PLATFORM_NAME = process.env.PLATFORM_NAME || "Stories for You";
const FEEDBACK_URL =
  process.env.FEEDBACK_URL || "https://storiesforu.com/contact";
const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || "info@storiesforu.com";

const stripTrailingSlash = (value = "") => value.replace(/\/+$/, "");
const CLIENT_ORIGIN =
  (process.env.CLIENT_ORIGIN || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)[0] || "";
const ORDER_LINK_BASE =
  process.env.ORDER_LINK_BASE_URL || stripTrailingSlash(CLIENT_ORIGIN) || "https://storiesforu.com";
const COMPANY_ADDRESS =
  process.env.COMPANY_ADDRESS ||
  "8-1-293/E/10, Old Mumbai Hwy, Senore Colony, Al-Hamra Colony, KLM Villa, Shaikpet, Hyderabad, Telangana 500096";
const COMPANY_LOGO_URL =
  process.env.COMPANY_LOGO_URL ||
  "logo.png";
const FALLBACK_PRODUCT_IMAGE =
  process.env.FALLBACK_PRODUCT_IMAGE_URL ||
  "https://via.placeholder.com/64x64.png?text=Product";

const tryParseJson = (value) => {
  if (!value) return null;
  if (typeof value === "object") return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const buildOrderLink = (orderNumber, overrideLink) => {
  if (overrideLink) {
    return overrideLink;
  }
  if (!orderNumber) {
    return ORDER_LINK_BASE;
  }
  return `${ORDER_LINK_BASE}/orders/${encodeURIComponent(orderNumber)}`;
};

const buildProductRows = (items = [], currency = "INR") => {
  if (!items.length) {
    return `
      <tr>
        <td colspan="3" style="padding:12px;border-bottom:1px solid #e0e0e0;text-align:center;color:#6b6b6b;">
          No products recorded.
        </td>
      </tr>
    `;
  }
  return items
    .map((item) => {
      const metadata = tryParseJson(item.metadata);
      const displayName =
        item.product_name || item.name || item.title || "Product";
      const quantity = Number(item.quantity ?? item.qty ?? 1);
      const price = Number(item.price ?? item.rate ?? item.amount ?? 0);
      const imageUrl =
        metadata?.image ||
        metadata?.previewImage ||
        metadata?.thumbnail ||
        item.image ||
        FALLBACK_PRODUCT_IMAGE;
      return `
        <tr>
          <td style="padding:12px;border-bottom:1px solid #e0e0e0;">
            <table border="0" cellpadding="0" cellspacing="0" width="100%">
              <tr>
                <td style="padding-right:8px;vertical-align:middle;width:68px;">
                  <img
                    src="${imageUrl}"
                    alt="${displayName}"
                    width="64"
                    height="64"
                    style="width:64px;height:64px;border-radius:8px;display:block;object-fit:cover;"
                  />
                </td>
                <td style="vertical-align:middle;font-size:14px;color:#1f1f1f;">
                  <strong style="font-size:14px;color:#1f1f1f;">${displayName}</strong>
                </td>
              </tr>
            </table>
          </td>
          <td style="padding:12px;border-bottom:1px solid #e0e0e0;text-align:center;font-size:14px;color:#1f1f1f;">
            ${quantity}
          </td>
          <td style="padding:12px;border-bottom:1px solid #e0e0e0;text-align:right;font-size:14px;color:#1f1f1f;">
            ${formatCurrency(price, currency)}
          </td>
        </tr>
      `;
    })
    .join("");
};

const buildOrderConfirmationHtml = ({
  customerName,
  companyName = PLATFORM_NAME,
  orderId,
  orderDate,
  paymentMethod,
  transactionId,
  paymentStatus = "Successful",
  items = [],
  currency = "INR",
  subtotal = 0,
  tax = 0,
  shipping = 0,
  total = 0,
  orderLink,
  supportEmail = SUPPORT_EMAIL,
  isAdmin = false,
  greetingOverride,
  messageOverride,
  extraDetails = [],
}) => {
  const displayDate = orderDate ? formatDisplayDate(orderDate) : "";
  const greeting = greetingOverride || (customerName ? `Hi ${customerName},` : "Hello,");
  const message =
    messageOverride ||
    "Thanks for your order! We have received your payment and your order is now confirmed.";
  const details = [
    ["Customer", customerName || companyName],
    ["Order ID", orderId || "—"],
    ["Order Date", displayDate || "—"],
    ["Payment Method", paymentMethod || "—"],
    ["Transaction ID", transactionId || "—"],
    ["Payment Status", paymentStatus],
  ];
  const combinedDetails = [...details, ...extraDetails];
  const detailsRows = details
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:10px;border-bottom:1px solid #e3e3e3;font-size:13px;color:#555555;width:150px;">${label}</td>
          <td style="padding:10px;border-bottom:1px solid #e3e3e3;font-size:13px;color:#1f1f1f;">${value}</td>
        </tr>
      `
    )
    .join("");
  const productRows = buildProductRows(items, currency);
  const summary = [
    ["Subtotal", subtotal],
    ["Tax", tax],
    ["Shipping", shipping],
  ];
  const summaryRows = summary
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:8px 12px;font-size:13px;color:#555555;">${label}</td>
          <td style="padding:8px 12px;text-align:right;font-size:13px;color:#1f1f1f;">${formatCurrency(
            value,
            currency
          )}</td>
        </tr>
      `
    )
    .join("");
  const totalRow = `
    <tr>
      <td style="padding:12px;font-size:15px;color:#1f1f1f;font-weight:700;">Total</td>
      <td style="padding:12px;text-align:right;font-size:15px;color:#1f1f1f;font-weight:700;background:#f7f8fa;border-radius:4px;">
        ${formatCurrency(total, currency)}
      </td>
    </tr>
  `;
  const ctaLabel = isAdmin ? "View Order" : "View Order";
  const ctaLink = buildOrderLink(orderId, orderLink);

  return `
    <table width="100%" border="0" cellspacing="0" cellpadding="0" bgcolor="#f5f5f5" style="font-family:Arial,Helvetica,sans-serif;background:#f5f5f5;">
      <tr>
        <td align="center" style="padding:24px;">
          <table width="600" border="0" cellspacing="0" cellpadding="0" bgcolor="#ffffff" style="width:100%;max-width:600px;border-radius:8px;overflow:hidden;">
            <tr>
              <td style="padding:24px 32px 20px;">
                <table width="100%" border="0" cellspacing="0" cellpadding="0">
                  <tr>
                    <td align="left" style="vertical-align:middle;">
                      <img src="${COMPANY_LOGO_URL}" alt="${companyName} logo" width="140" style="width:140px;max-width:140px;height:auto;display:block;" />
                    </td>
                    <td align="right" style="vertical-align:middle;font-size:16px;color:#1f1f1f;font-weight:600;">
                      ${companyName}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 20px;">
                <h1 style="margin:0;font-size:32px;line-height:36px;color:#111111;">Order Confirmed</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 16px;">
                <p style="margin:0 0 12px;font-size:16px;color:#1f1f1f;">${greeting}</p>
                <p style="margin:0 0 12px;font-size:16px;color:#1f1f1f;">${message}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 18px;">
                <table width="100%" border="0" cellspacing="0" cellpadding="0" style="border:1px solid #e3e3e3;border-radius:6px;border-collapse:collapse;">
                  ${detailsRows}
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px;">
                <p style="margin:0 0 10px;font-size:16px;font-weight:600;color:#1f1f1f;">Product details</p>
                <table width="100%" border="0" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #e3e3e3;border-radius:6px;">
                  <tr>
                    <th align="left" style="padding:12px;font-size:13px;text-transform:uppercase;color:#6b6b6b;border-bottom:1px solid #e3e3e3;">Product</th>
                    <th align="center" style="padding:12px;font-size:13px;text-transform:uppercase;color:#6b6b6b;border-bottom:1px solid #e3e3e3;">Qty</th>
                    <th align="right" style="padding:12px;font-size:13px;text-transform:uppercase;color:#6b6b6b;border-bottom:1px solid #e3e3e3;">Price</th>
                  </tr>
                  ${productRows}
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px;">
                <p style="margin:0 0 10px;font-size:16px;font-weight:600;color:#1f1f1f;">Price summary</p>
                <table width="100%" border="0" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #e3e3e3;border-radius:6px;">
                  ${summaryRows}
                  ${totalRow}
                </table>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:24px 32px;">
                <table border="0" cellspacing="0" cellpadding="0">
                  <tr>
                    <td align="center" bgcolor="#1f7ef2" style="border-radius:6px;">
                      <a href="${ctaLink}" target="_blank" style="display:inline-block;padding:14px 30px;font-family:Arial,Helvetica,sans-serif;font-size:16px;color:#ffffff;text-decoration:none;font-weight:600;border-radius:6px;">
                        ${ctaLabel}
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 24px;">
                <p style="margin:0;font-size:12px;color:#6b6b6b;">Need help? <a href="mailto:${supportEmail}" style="color:#1f7ef2;text-decoration:none;">${supportEmail}</a></p>
                <p style="margin:4px 0;font-size:12px;color:#6b6b6b;">${companyName} • ${COMPANY_ADDRESS}</p>
                <p style="margin:6px 0 0;font-size:11px;color:#9a9a9a;">This message is auto-generated. Please do not reply directly.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  `;
};

const buildAddressHtml = (address) => {
  if (!address) return "<p>N/A</p>";
  if (typeof address === "string") {
    return `<p style="margin:0;">${address.replace(/\n/g, "<br/>")}</p>`;
  }
  const lines = (address.lines || [])
    .filter(Boolean)
    .map((line) => `<span style="display:block;">${line}</span>`)
    .join("");
  const nameLine = address.name ? `<strong>${address.name}</strong><br/>` : "";
  const phoneLine = address.phone ? `<span style="display:block;">Phone: ${address.phone}</span>` : "";
  const emailLine = address.email ? `<span style="display:block;">Email: ${address.email}</span>` : "";
  return `<p style="margin:0;">${nameLine}${lines}${phoneLine}${emailLine}</p>`;
};

const buildItemsHtml = (items = [], currency = "INR") => {
  if (!items.length) {
    return `<p style="margin:0;">No items recorded.</p>`;
  }
  const rows = items
    .map((item) => {
      const displayName = item.product_name || item.name || item.title || "Product";
      const quantity = item.quantity ?? 1;
      const price = Number(item.price ?? item.rate ?? item.total ?? 0);
      const total = Number(item.total ?? price * quantity);
      return `
        <tr>
          <td style="padding:6px 8px;border-bottom:1px solid #eee;">${displayName}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:center;">${quantity}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right;">${formatCurrency(price, currency)}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right;">${formatCurrency(total, currency)}</td>
        </tr>
      `;
    })
    .join("");
  return `
    <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:12px;">
      <thead>
        <tr>
          <th style="text-align:left;padding:6px 8px;color:#556061;">Item</th>
          <th style="text-align:center;padding:6px 8px;color:#556061;">Qty</th>
          <th style="text-align:right;padding:6px 8px;color:#556061;">Price</th>
          <th style="text-align:right;padding:6px 8px;color:#556061;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
  `;
};

const buildOrderTotalsHtml = (totals = {}, currency = "INR") => {
  const { subTotal = 0, discount = 0, taxTotal = 0, payableAmount = 0 } = totals;
  const rows = [
    ["Subtotal", subTotal],
    ["Discount", -Math.abs(discount)],
    ["Tax", taxTotal],
    ["Total", payableAmount],
  ];
  return `
    <div style="font-size:14px;margin-bottom:12px;">
      ${rows
        .map(
          ([label, value]) => `
            <div style="display:flex;justify-content:space-between;padding:2px 0;">
              <span style="color:#556061;">${label}</span>
              <span style="font-weight:600;">${formatCurrency(value, currency)}</span>
            </div>
          `
        )
        .join("")}
    </div>
  `;
};

const getTrackingUrl = (trackingId, overrideUrl) => {
  if (overrideUrl) {
    return overrideUrl;
  }
  if (!trackingId) {
    return null;
  }
  return `https://www.google.com/search?q=${encodeURIComponent(trackingId)}`;
};

async function sendOrderConfirmationEmail({
  to,
  customerName,
  orderNumber,
  createdAt,
  items,
  totals,
  currency,
  paymentMethod,
  billingAddress,
  shippingAddress,
  productImage,
}) {
  if (!to) {
    return;
  }
  const greeting = customerName ? `Hi ${customerName},` : "Hello,";
  const completedAt = createdAt ? formatDisplayDate(createdAt) : formatDisplayDate(new Date().toISOString());
  const coverImage = productImage
    ? `<img src="${productImage}" alt="Product preview" style="max-width:140px;border-radius:12px;margin-bottom:12px;object-fit:cover;" />`
    : "";
  const html = `
    <div style="font-family:sans-serif;color:#1a1b1f;">
      <p style="margin-bottom:0;">${greeting}</p>
      <h2 style="margin:4px 0 12px;">Thank you for your order</h2>
      <p style="margin:0 0 12px;">Order <strong>#${orderNumber}</strong> has been confirmed on ${completedAt}. Your payment via ${paymentMethod} has been received.</p>
      ${coverImage}
      <h3 style="margin:12px 0 6px;">Order summary</h3>
      ${buildItemsHtml(items, currency)}
      ${buildOrderTotalsHtml(totals, currency)}
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin-top:16px;">
        <div style="background:#f6f6f6;padding:12px;border-radius:10px;">
          <p style="margin:0 0 6px;font-size:13px;color:#556061;font-weight:600;">Billing address</p>
          ${buildAddressHtml(billingAddress)}
        </div>
        <div style="background:#f6f6f6;padding:12px;border-radius:10px;">
          <p style="margin:0 0 6px;font-size:13px;color:#556061;font-weight:600;">Shipping address</p>
          ${buildAddressHtml(shippingAddress)}
        </div>
      </div>
      <p style="margin:16px 0 0;font-size:12px;color:#7b8a83;">${PLATFORM_NAME} | You can view order updates in your account dashboard.</p>
    </div>
  `;
  await sendEmail({
    to,
    subject: `Thank you for your order #${orderNumber}`,
    html,
  });
}

async function sendInvoiceEmail({ to, orderNumber, currency, totals, pdfBuffer }) {
  if (!to || !pdfBuffer) {
    return;
  }
  const html = `
    <div style="font-family:sans-serif;color:#1a1b1f;">
      <h2 style="margin:0 0 8px;">Invoice attached</h2>
      <p style="margin:0 0 12px;">We’ve received your order and payment successfully. Please find the invoice attached for your records.</p>
      ${buildOrderTotalsHtml(totals, currency)}
      <p style="margin-top:12px;font-size:12px;color:#7b8a83;">${PLATFORM_NAME}</p>
    </div>
  `;
  await sendEmail({
    to,
    subject: `Invoice for order #${orderNumber}`,
    html,
    attachments: [
      {
        filename: `Invoice-${orderNumber}.pdf`,
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ],
  });
}

async function sendOrderCancelledEmail({
  to,
  customerName,
  orderNumber,
  cancellationReason,
  items,
  totals,
  currency,
  refundAmount,
  refundStatus,
  paymentMethod,
  refundExpected,
  supportEmail = SUPPORT_EMAIL,
}) {
  if (!to) {
    return;
  }
  const greeting = customerName ? `Hi ${customerName},` : "Hello,";
  const reasonLine = cancellationReason
    ? `<p style="margin:0 0 12px;font-size:14px;">Cancellation reason: <strong>${cancellationReason}</strong></p>`
    : "";
  const refundLines = `
    <div style="background:#f4f6f7;padding:12px;border-radius:12px;margin-bottom:16px;font-size:14px;">
      <p style="margin:0 0 4px;font-weight:600;">Refund details</p>
      <p style="margin:0;">Amount: <strong>${formatCurrency(refundAmount ?? 0, currency)}</strong></p>
      <p style="margin:0;">Payment method: <strong>${paymentMethod || "N/A"}</strong></p>
      <p style="margin:0;">Status: <strong>${refundStatus || "Pending"}</strong></p>
      <p style="margin:0;">Expected refund time: <strong>${refundExpected || "3-7 working days"}</strong></p>
    </div>
  `;
  const html = `
    <div style="font-family:sans-serif;color:#1a1b1f;">
      <p style="margin-bottom:4px;">${greeting}</p>
      <h2 style="margin:2px 0 12px;">Your order #${orderNumber} has been cancelled</h2>
      ${reasonLine}
      <h3 style="margin:12px 0 6px;">Order summary</h3>
      ${buildItemsHtml(items, currency)}
      ${buildOrderTotalsHtml(totals, currency)}
      ${refundLines}
      <p style="margin:0 0 12px;font-size:12px;">If you have any questions, reach out at <a href="mailto:${supportEmail}">${supportEmail}</a>.</p>
    </div>
  `;
  await sendEmail({
    to,
    subject: `Your Order #${orderNumber} Has Been Cancelled`,
    html,
  });
}

async function sendAdminOrderAlertEmail({
  orderNumber,
  customerName,
  phone,
  paymentStatus = "PAID",
  total,
  currency,
  items,
}) {
  if (!ADMIN_ORDER_ALERT_EMAILS.length) {
    return;
  }
  const firstItem = items?.[0];
  const productName = firstItem?.product_name || firstItem?.name || "Product";
  const html = `
    <div style="font-family:sans-serif;color:#1a1b1f;">
      <h2 style="margin:0 0 8px;">New order received</h2>
      <p style="margin:0 0 6px;">Order <strong>#${orderNumber}</strong> has been paid.</p>
      <ul style="margin:0;padding-left:18px;font-size:14px;">
        <li>Customer: ${customerName || "Unknown"}</li>
        <li>Phone: ${phone || "N/A"}</li>
        <li>Product: ${productName}</li>
        <li>Amount paid: ${formatCurrency(total, currency)}</li>
        <li>Payment status: ${paymentStatus}</li>
      </ul>
    </div>
  `;
  await sendEmail({
    to: ADMIN_ORDER_ALERT_EMAILS,
    subject: `New paid order ${orderNumber}`,
    html,
  });
}

async function sendShippedEmail({
  to,
  customerName,
  orderNumber,
  courierName,
  trackingId,
  trackingUrl,
  estimatedDelivery,
}) {
  if (!to) {
    return;
  }
  const anchor = trackingUrl ? `<a href="${trackingUrl}" target="_blank" rel="noreferrer">${trackingId}</a>` : trackingId;
  const deliveryLine = estimatedDelivery ? formatDisplayDate(estimatedDelivery) : null;
  const html = `
    <div style="font-family:sans-serif;color:#1a1b1f;">
      <h2 style="margin:0 0 8px;">Your order is on the move</h2>
      <p style="margin:0 0 6px;">Hi ${customerName || ""}, order <strong>#${orderNumber}</strong> has been shipped.</p>
      <p style="margin:0 0 6px;">Courier: <strong>${courierName || "N/A"}</strong></p>
      <p style="margin:0 0 6px;">Tracking ID: ${anchor || "N/A"}</p>
      ${deliveryLine ? `<p style="margin:0 0 6px;">Estimated delivery: ${deliveryLine}</p>` : ""}
      <p style="margin-top:12px;font-size:12px;color:#7b8a83;">Track your shipment anytime to stay updated.</p>
    </div>
  `;
  await sendEmail({
    to,
    subject: `Your order #${orderNumber} is shipped`,
    html,
  });
}

async function sendDeliveredEmail({ to, customerName, orderNumber }) {
  if (!to) {
    return;
  }
  const html = `
    <div style="font-family:sans-serif;color:#1a1b1f;">
      <h2 style="margin:0 0 8px;">Order delivered</h2>
      <p style="margin:0 0 6px;">Hi ${customerName || ""}, your order <strong>#${orderNumber}</strong> has been delivered.</p>
      <p style="margin:0 0 6px;">We hope you love it! If you have a moment, please share feedback.</p>
      <p style="margin:0;"><a href="${FEEDBACK_URL}" style="color:#1a1b1f;font-weight:600;">Share feedback</a></p>
    </div>
  `;
  await sendEmail({
    to,
    subject: `Order #${orderNumber} delivered`,
    html,
  });
}

module.exports = {
  sendOrderConfirmationEmail,

  sendInvoiceEmail,
  sendAdminOrderAlertEmail,
  sendOrderCancelledEmail,
  sendShippedEmail,
  sendDeliveredEmail,
  getTrackingUrl,
};
