const PDFDocument = require("pdfkit");

const SELLER_DETAILS = {
  name: process.env.INVOICE_SELLER_NAME || "Stories For You",
  addressLines:
    process.env.INVOICE_SELLER_ADDRESS?.split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean) || ["Stories For You", "8-1-293/E/10, Old Mumbai Hwy, Senore Colony, Al-Hamra Colony, KLM Villa, Shaikpet, Hyderabad, Telangana 500096"],
  email: process.env.INVOICE_SELLER_EMAIL || "info@storiesforu.com",
  phone: process.env.INVOICE_SELLER_PHONE || "+91 7842817788",
  platformTagline: process.env.INVOICE_PLATFORM_TAGLINE || "Powered by Stories For You",
};

const DEFAULT_TAX_RATE = Number.isFinite(Number(process.env.INVOICE_DEFAULT_TAX_RATE))
  ? Number(process.env.INVOICE_DEFAULT_TAX_RATE)
  : 18;
const DEFAULT_TIMEZONE = process.env.DEFAULT_TIMEZONE || "Asia/Kolkata";

const OFFSET_PATTERN = /^([+-])(\d{2}):?(\d{2})$/;

const parseToDate = (value, timezone = DEFAULT_TIMEZONE) => {
  if (!value) {
    return null;
  }
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return new Date(value);
  }
  const raw = String(value).trim();
  if (!raw) return null;
  const naiveDatePattern =
    /^\d{4}-\d{2}-\d{2}(?:[T\s]\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?)?$/;
  if (naiveDatePattern.test(raw)) {
    const [datePart, timePart = "00:00:00"] = raw.split(/[T\s]/);
    const [year, month, day] = datePart.split("-").map(Number);
    const timeChunks = timePart.split(":");
    const hour = Number(timeChunks[0] || 0);
    const minute = Number(timeChunks[1] || 0);
    const secondPart = timeChunks[2] || "00";
    const [second, msFragment = ""] = secondPart.split(".");
    const secondValue = Number(second || 0);
    const millisecond = Number((msFragment + "000").slice(0, 3)) || 0;
    const utcTimestamp = Date.UTC(
      year,
      month - 1,
      day,
      hour,
      minute,
      secondValue,
      millisecond
    );
    const anchorDate = new Date(utcTimestamp);
    const offsetMinutes = getTimezoneOffsetMinutes(anchorDate, timezone);
    return new Date(utcTimestamp - offsetMinutes * 60000);
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getTimezoneOffsetMinutes = (date, timeZone = DEFAULT_TIMEZONE) => {
  if (!timeZone || !date || Number.isNaN(date.getTime())) {
    return 0;
  }
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    timeZoneName: "shortOffset",
  });
  const parts = formatter.formatToParts(date);
  const offsetPart = parts.find((part) => part.type === "timeZoneName");
  if (!offsetPart) {
    return 0;
  }
  const normalized = normalizeOffsetString(offsetPart.value);
  const match = normalized.match(OFFSET_PATTERN);
  if (!match) {
    return 0;
  }
  const [, sign, hours, minutes] = match;
  const total = Number(hours) * 60 + Number(minutes);
  return sign === "-" ? -total : total;
};

const normalizeOffsetString = (raw = "+00:00") => {
  let offset = raw.trim();

  if (!offset) {
    return "+00:00";
  }
  if (offset.startsWith("GMT")) {
    offset = offset.slice(3);
  }
  const sign = offset.startsWith("-") ? "-" : "+";
  const numeric = offset.replace(/^[+-]/, "");

  if (!numeric) {
    return "+00:00";
  }

  let hours = 0;
  let minutes = 0;
  if (numeric.includes(":")) {
    const [hPart, mPart] = numeric.split(":");
    hours = Number(hPart) || 0;
    minutes = Number(mPart) || 0;
  } else if (numeric.length > 2) {
    const padded = numeric.padStart(4, "0");
    hours = Number(padded.slice(0, padded.length - 2)) || 0;
    minutes = Number(padded.slice(-2)) || 0;
  } else {
    hours = Number(numeric) || 0;
  }

  return `${sign}${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
};

const toTimezoneIsoString = (value, timeZone = DEFAULT_TIMEZONE) => {
  const date = parseToDate(value, timeZone) || new Date();
  const fallback = date.toISOString();

  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZoneName: "shortOffset",
    });
    const formatted = formatter.formatToParts(date).reduce((acc, part) => {
      if (part.type !== "literal") {
        acc[part.type] = part.value;
      }
      return acc;
    }, {});

    if (!formatted.year || !formatted.month || !formatted.day) {
      return fallback;
    }

    const isoDate = `${formatted.year}-${formatted.month}-${formatted.day}T${formatted.hour || "00"}:${formatted.minute || "00"}:${formatted.second || "00"}`;
    const offset = normalizeOffsetString(formatted.timeZoneName || "+00:00");
    return `${isoDate}${offset}`;
  } catch (error) {
    return fallback;
  }
};

const formatCurrency = (value, currency = "INR") =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(Number(value || 0));

const roundMoney = (value) => Math.round(Number(value || 0) * 100) / 100;

const parseMaybeJson = (value) => {
  if (!value) return null;
  if (typeof value === "object") return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const resolveAwbNumber = (orderRow, metadata) =>
  orderRow?.awb_number ||
  metadata?.awbNumber ||
  metadata?.awb ||
  metadata?.trackingNumber ||
  metadata?.tracking ||
  null;

function normalizeAddress(addressValue, userFallback = {}) {
  const parsed = parseMaybeJson(addressValue);
  const fallbackLines = [];
  if (userFallback.address) fallbackLines.push(userFallback.address);
  const cityLine = [userFallback.city, userFallback.state, userFallback.pincode].filter(Boolean).join(", ");
  if (cityLine) fallbackLines.push(cityLine);

  if (parsed && typeof parsed === "object") {
    const lines = [];
    ["addressLine1", "addressLine2", "landmark", "city", "state", "postalCode", "pincode"].forEach((key) => {
      const value = parsed[key];
      if (!value) return;
      if (["city", "state", "postalCode", "pincode"].includes(key)) {
        return;
      }
      lines.push(value);
    });

    const cityBits = [parsed.city || parsed.district, parsed.state, parsed.postalCode || parsed.pincode]
      .filter(Boolean)
      .join(", ");
    if (cityBits) {
      lines.push(cityBits);
    }

    if (!lines.length && parsed.address) {
      lines.push(parsed.address);
    }

    return {
      name: parsed.name || userFallback.name || "",
      lines: lines.length ? lines : fallbackLines,
      phone: parsed.phone || parsed.mobile || userFallback.phone || "",
      email: parsed.email || userFallback.email || "",
    };
  }

  const plainLines =
    typeof addressValue === "string"
      ? addressValue
          .split(/\r?\n|,/)
          .map((line) => line.trim())
          .filter(Boolean)
      : [];

  return {
    name: userFallback.name || "",
    lines: plainLines.length ? plainLines : fallbackLines,
    phone: userFallback.phone || "",
    email: userFallback.email || "",
  };
}

function finalizeLineItem(rawItem, fallbackTaxRate = DEFAULT_TAX_RATE) {
  const taxRate = Number.isFinite(Number(rawItem.taxRate)) ? Number(rawItem.taxRate) : fallbackTaxRate;
  const quantity = Number(rawItem.quantity || rawItem.qty || 1);
  const rate = Number(rawItem.rate || rawItem.price || rawItem.amount || 0);
  const total = roundMoney(rate * quantity);
  const taxlessRate = taxRate > 0 ? rate / (1 + taxRate / 100) : rate;
  const taxAmountPerUnit = roundMoney(rate - taxlessRate);
  return {
    name: rawItem.name || rawItem.product_name || rawItem.title || "Line item",
    quantity,
    rate: roundMoney(rate),
    taxRate,
    taxAmount: roundMoney(taxAmountPerUnit * quantity),
    total,
  };
}

function normalizeLineItems(orderItems = [], itemsJson, fallbackTotal) {
  if (Array.isArray(orderItems) && orderItems.length) {
    return orderItems.map((item) =>
      finalizeLineItem(
        {
          name: item.product_name,
          quantity: item.quantity,
          rate: item.price,
          taxRate: parseMaybeJson(item.metadata)?.taxRate,
        },
        DEFAULT_TAX_RATE
      )
    );
  }

  const parsedItems = parseMaybeJson(itemsJson);
  if (Array.isArray(parsedItems) && parsedItems.length) {
    return parsedItems.map((item) => finalizeLineItem(item, DEFAULT_TAX_RATE));
  }

  const name =
    (parsedItems && typeof parsedItems === "string" && parsedItems) ||
    (parsedItems && parsedItems.name) ||
    "Custom Order";
  return [
    finalizeLineItem(
      {
        name,
        quantity: 1,
        rate: Number(fallbackTotal || 0),
        taxRate: DEFAULT_TAX_RATE,
      },
      DEFAULT_TAX_RATE
    ),
  ];
}

function buildInvoiceDetails({ order, items, payments }) {
  const metadata = parseMaybeJson(order.notes) || {};
  const normalizedItems = normalizeLineItems(items, order.items_json, order.total_amount);
  const subTotal = roundMoney(
    normalizedItems.reduce((sum, item) => sum + (item.total - item.taxAmount), 0)
  );
  const taxTotal = roundMoney(normalizedItems.reduce((sum, item) => sum + item.taxAmount, 0));
  const discount = roundMoney(metadata.discountAmount || metadata.discount || 0);
  const payableAmount = roundMoney(Number(order.total_amount || subTotal + taxTotal) - discount);
  const invoiceNumber = metadata.invoiceNumber || order.invoice_number || `INV-${order.order_number || order.id}`;
  const invoiceDate = toTimezoneIsoString(order.updated_at || new Date());
  const orderDate = order.created_at ? toTimezoneIsoString(order.created_at) : invoiceDate;
  const awbNumber = resolveAwbNumber(order, metadata);
  const completedPayment = (payments || []).find((entry) => entry.status === "completed");
  const paymentType =
    metadata.paymentType ||
    metadata.payment_type ||
    completedPayment?.method ||
    (completedPayment ? "ONLINE" : "UNPAID");

  const userFallback = {
    name: order.full_name,
    email: order.email_id,
    phone: order.mobile_no,
    address: order.user_address,
    city: order.user_city,
    pincode: order.user_pincode,
  };

  const shippingAddress = normalizeAddress(order.shipping_address, userFallback);
  const billingAddress = normalizeAddress(order.billing_address || order.shipping_address, userFallback);

  return {
    invoiceNumber,
    invoiceDate,
    orderId: order.id,
    orderNumber: order.order_number,
    orderDate,
    awbNumber,
    paymentType,
    platformTagline: SELLER_DETAILS.platformTagline,
    seller: SELLER_DETAILS,
    shippingAddress,
    billingAddress,
    items: normalizedItems,
    totals: {
      subTotal,
      taxTotal,
      discount,
      payableAmount,
    },
    currency: order.currency || "INR",
  };
}

const formatDisplayDate = (value, timezone = DEFAULT_TIMEZONE) => {
  if (!value) return "-";
  const date = parseToDate(value);
  if (!date) return String(value);
  return date.toLocaleString("en-IN", {
    timeZone: timezone,
    hour12: false,
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  });
};

function renderInvoicePdf(invoice) {
  const doc = new PDFDocument({ size: "A4", margin: 48 });

  doc.fontSize(20).fillColor("#1a1b1f").text("Invoice");
  doc.fontSize(10).fillColor("#5f6f65").text(invoice.platformTagline || SELLER_DETAILS.platformTagline);
  doc.moveDown(0.8);

  doc.fontSize(10).fillColor("#1a1b1f");
  doc.text(`Invoice No: ${invoice.invoiceNumber}`);
  doc.text(`Invoice Date: ${formatDisplayDate(invoice.invoiceDate)}`);
  doc.text(`Order ID: ${invoice.orderNumber}`);
  doc.text(`Order Date: ${formatDisplayDate(invoice.orderDate)}`);
  if (invoice.awbNumber) doc.text(`AWB Number: ${invoice.awbNumber}`);
  doc.text(`Payment Type: ${invoice.paymentType}`);
  doc.moveDown(0.5);
  doc.text(`Platform: ${invoice.platformTagline}`);

  doc.moveDown(1);
  doc.fontSize(12).fillColor("#133a27").text("Bill From");
  doc.fontSize(10).fillColor("#1a1b1f").text(invoice.seller.name);
  invoice.seller.addressLines.forEach((line) => doc.text(line));
  if (invoice.seller.email) doc.text(`Email: ${invoice.seller.email}`);
  if (invoice.seller.phone) doc.text(`Phone: ${invoice.seller.phone}`);

  const addressesTop = doc.y + 12;
  const columnWidth = 240;
  doc.moveDown(1.2);

  const renderAddressBlock = (title, address, x) => {
    doc.fontSize(12).fillColor("#133a27").text(title, x, addressesTop);
    doc.fontSize(10).fillColor("#1a1b1f").text(address.name || "-", x, doc.y + 4, {
      width: columnWidth,
    });
    address.lines.forEach((line) =>
      doc.text(line, x, doc.y, {
        width: columnWidth,
      })
    );
    if (address.phone) doc.text(`Phone: ${address.phone}`, x, doc.y, { width: columnWidth });
    if (address.email) doc.text(`Email: ${address.email}`, x, doc.y, { width: columnWidth });
  };

  renderAddressBlock("Shipping Address", invoice.shippingAddress, 50);
  renderAddressBlock("Billing Address", invoice.billingAddress, 320);

  const tableTop = Math.max(doc.y + 20, addressesTop + 110);
  const columnPositions = {
    item: 50,
    qty: 280,
    rate: 330,
    gst: 400,
    total: 470,
  };

  doc.rect(columnPositions.item, tableTop, 500 - (columnPositions.item - 50), 24).fill("#133a27");
  doc.fillColor("#fff").fontSize(10);
  doc.text("Item", columnPositions.item + 8, tableTop + 8);
  doc.text("Qty", columnPositions.qty + 8, tableTop + 8);
  doc.text("Rate (Incl GST)", columnPositions.rate + 8, tableTop + 8);
  doc.text("GST", columnPositions.gst + 8, tableTop + 8);
  doc.text("Total", columnPositions.total + 8, tableTop + 8);

  doc.fontSize(10).fillColor("#1a1b1f");
  let currentY = tableTop + 24;
  invoice.items.forEach((item, index) => {
    const rowHeight = 22;
    const background = index % 2 === 0 ? "#f7f3eb" : "#ffffff";
    doc.rect(columnPositions.item, currentY, 500 - (columnPositions.item - 50), rowHeight).fill(background);
    doc.fillColor("#1a1b1f");
    doc.text(item.name, columnPositions.item + 8, currentY + 6, { width: 220 });
    doc.text(String(item.quantity), columnPositions.qty + 8, currentY + 6);
    doc.text(formatCurrency(item.rate, invoice.currency), columnPositions.rate + 8, currentY + 6);
    doc.text(`${formatCurrency(item.taxAmount, invoice.currency)} (${item.taxRate}%)`, columnPositions.gst + 8, currentY + 6);
    doc.text(formatCurrency(item.total, invoice.currency), columnPositions.total + 8, currentY + 6);
    currentY += rowHeight;
  });

  const totalsTop = currentY + 16;
  doc.fontSize(10).fillColor("#1a1b1f");
  doc.text(`Subtotal: ${formatCurrency(invoice.totals.subTotal, invoice.currency)}`, columnPositions.total - 120, totalsTop);
  doc.text(`GST: ${formatCurrency(invoice.totals.taxTotal, invoice.currency)}`, columnPositions.total - 120, totalsTop + 14);
  doc.text(`Discount: ${formatCurrency(invoice.totals.discount, invoice.currency)}`, columnPositions.total - 120, totalsTop + 28);
  doc.fontSize(12).fillColor("#133a27");
  doc.text(`Payable Amount: ${formatCurrency(invoice.totals.payableAmount, invoice.currency)}`, columnPositions.total - 120, totalsTop + 46);

  doc.moveDown(2);
  doc.fontSize(9).fillColor("#5f6f65").text("Thank you for trusting Stories For You with your cherished memories.");

  return doc;
}

module.exports = {
  SELLER_DETAILS,
  DEFAULT_TAX_RATE,
  formatCurrency,
  roundMoney,
  parseMaybeJson,
  normalizeAddress,
  normalizeLineItems,
  buildInvoiceDetails,
  renderInvoicePdf,
  formatDisplayDate,
  resolveAwbNumber,
};
