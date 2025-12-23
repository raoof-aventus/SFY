const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");


const SELLER_DETAILS = {
  name: process.env.INVOICE_SELLER_NAME || "Stories For You",
  addressLines:
    process.env.INVOICE_SELLER_ADDRESS?.split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean) || ["Stories For You", "2nd floor, Aparna astute, Jubileehills road no: 79 , Hyderabad - 500033"],
  email: process.env.INVOICE_SELLER_EMAIL || "info@storiesforu.com",
  phone: process.env.INVOICE_SELLER_PHONE || "+91 7842817788",
  platformTagline: process.env.INVOICE_PLATFORM_TAGLINE || "Powered by Stories For You",
};

const DEFAULT_TAX_RATE = Number.isFinite(Number(process.env.INVOICE_DEFAULT_TAX_RATE))
  ? Number(process.env.INVOICE_DEFAULT_TAX_RATE)
  : 18;
const DEFAULT_TIMEZONE = process.env.DEFAULT_TIMEZONE || "Asia/Kolkata";
const LOGO_PATH = path.join(__dirname, "..", "logo.png");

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

const formatCurrency = (value, currency = " ") => {
  const numberValue = Number(value || 0);
  const formatted = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    currencyDisplay: "code",
  }).format(numberValue);
  return formatted.replace(/\u00A0/g, " "); // normalize non-breaking spaces for PDF rendering
};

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
 // const awbNumber = resolveAwbNumber(order, metadata);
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
    // awbNumber,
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
    currency: order.currency || "",
  };
}

const formatDisplayDate = (value, timezone = DEFAULT_TIMEZONE) => {
  if (!value) return "-";
  const date = parseToDate(value);
  if (!date) return String(value);
  return date.toLocaleString("en-IN", {
    timeZone: timezone,
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
};

function renderInvoicePdf(invoice) {
  const doc = new PDFDocument({ size: "A4", margin: 40 });

  if (fs.existsSync(LOGO_PATH)) {
    const logoWidth = 90;
    const logoX = doc.page.width - doc.page.margins.right - logoWidth;
    doc.image(LOGO_PATH, logoX, doc.page.margins.top, { width: logoWidth });
  }

  const currency = invoice.currency || "";
  const normalizedOrderId = invoice.orderNumber || invoice.orderId || "N/A";
  const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;

  doc.font("Helvetica").fillColor("#1a1b1f");
  doc.fontSize(18).text("Invoice", doc.page.margins.left, doc.page.margins.top);
  doc.moveDown(0.2);
  doc.fontSize(10).text(`Invoice No: ${invoice.invoiceNumber || normalizedOrderId}`);
  doc.text(`Generated: ${formatDisplayDate(invoice.invoiceDate)}`);
  doc.moveDown(0.5);

  doc.font("Helvetica-Bold").fontSize(12).text("Bill From");
  doc.font("Helvetica").fontSize(10).text(invoice.seller.name);
  invoice.seller.addressLines.forEach((line) => doc.text(line));
  if (invoice.seller.email) doc.text(`Email: ${invoice.seller.email}`);
  if (invoice.seller.phone) doc.text(`Phone: ${invoice.seller.phone}`);

  doc.moveDown(0.5);

  const addressGap = 16;
  const addressColumnWidth = (pageWidth - addressGap) / 2;
  const addressesTop = doc.y;
  const shippingX = doc.page.margins.left;
  const billingX = doc.page.margins.left + addressColumnWidth + addressGap;

  const safeAddress = (addressInput) => {
    const address = addressInput || {};
    const lines =
      Array.isArray(address.lines) && address.lines.length
        ? address.lines
        : ["-"];
    return {
      name: address.name || "-",
      lines,
      phone: address.phone,
      email: address.email,
    };
  };

  const shippingAddress = safeAddress(invoice.shippingAddress);
  const billingAddress = safeAddress(invoice.billingAddress || invoice.shippingAddress);

  const renderAddressBlock = (title, address, x, y) => {
    doc.font("Helvetica-Bold").fontSize(11).text(title, x, y, { width: addressColumnWidth });
    let cursorY = doc.y;
    doc.font("Helvetica").fontSize(10);
    const drawLine = (value) => {
      doc.text(value, x, cursorY + 2, { width: addressColumnWidth });
      cursorY = doc.y;
    };
    drawLine(address.name);
    address.lines.forEach((line) => drawLine(line));
    if (address.phone) drawLine(`Phone: ${address.phone}`);
    if (address.email) drawLine(`Email: ${address.email}`);
    return cursorY;
  };

  const shippingBottom = renderAddressBlock("Shipping Address", shippingAddress, shippingX, addressesTop);
  const billingBottom = renderAddressBlock("Billing Address", billingAddress, billingX, addressesTop);
  doc.y = Math.max(shippingBottom, billingBottom) + 16;
  doc.x = doc.page.margins.left;

  const metadataStartY = doc.y;
  // const awbValue = invoice.awbNumber || "AWB will be updated after dispatch";
  const metadataColumns = [
   { label: "Order ID", value: normalizedOrderId },
   // { label: "AWB Number", value: awbValue },
   { label: "Order Date", value: formatDisplayDate(invoice.orderDate) },
  ];
  const metadataColumnWidth = pageWidth / metadataColumns.length;
  metadataColumns.forEach((column, index) => {
    const columnX = doc.page.margins.left + index * metadataColumnWidth;
    doc.font("Helvetica-Bold").fontSize(10).text(column.label, columnX, metadataStartY, {
      width: metadataColumnWidth,
      lineBreak: false,
    });
    doc.font("Helvetica").fontSize(10).text(column.value, columnX, metadataStartY + 12, {
      width: metadataColumnWidth,
      lineBreak: false,
    });
  });
  doc.y = metadataStartY + 32;

  doc.moveDown(0.2);
  doc.font("Helvetica-Bold").fontSize(12).text("Items");
  doc.moveDown(0.2);

  const tableLeft = doc.page.margins.left;
  const tableWidth = pageWidth;
  const tableTop = doc.y;
const columnSpecs = [
  { title: "Item Description", ratio: 0.32, align: "left" },
  { title: "Qty",              ratio: 0.06, align: "center" },
  { title: "Rate",             ratio: 0.14, align: "right" },
  { title: "Discount",         ratio: 0.10, align: "right" },
  { title: "Product",          ratio: 0.12, align: "right" },
  { title: "GST",              ratio: 0.12, align: "right" },
  { title: "Total",            ratio: 0.14, align: "right" },
];

  const positionedColumns = [];
  let columnCursor = tableLeft;
  columnSpecs.forEach((spec, index) => {
    const availableWidth =
      index === columnSpecs.length - 1
        ? tableLeft + tableWidth - columnCursor
        : Math.round(spec.ratio * tableWidth);
    positionedColumns.push({
      ...spec,
      x: columnCursor,
      width: availableWidth,
    });
    columnCursor += availableWidth;
  });

  const headerHeight = 22;
  doc.rect(tableLeft, tableTop, tableWidth, headerHeight).fill("#f2f2f2");
  doc.fillColor("#1a1b1f").font("Helvetica-Bold").fontSize(9.5);
  const headerOptions = (column) => ({
    width: column.width - 8,
    align: column.align,
    lineBreak: false,
  });
  positionedColumns.forEach((column) => {
    doc.text(column.title, column.x + 4, tableTop + 6, headerOptions(column));
  });

  let bodyY = tableTop + headerHeight;
  doc.fillColor("#1a1b1f").font("Helvetica").fontSize(9);
  if (!invoice.items.length) {
    const emptyHeight = 22;
    doc.rect(tableLeft, bodyY, tableWidth, emptyHeight).fill("#ffffff");
    doc.fillColor("#6b6b6b");
    doc.text("No items available for this order.", tableLeft + 4, bodyY + 6, {
      width: tableWidth - 8,
      align: "left",
    });
    bodyY += emptyHeight;
  } else {
    invoice.items.forEach((item, index) => {
      const rowHeight = 22;
      const background = index % 2 === 0 ? "#ffffff" : "#f8f8f8";
      doc.rect(tableLeft, bodyY, tableWidth, rowHeight).fill(background);
      doc.fillColor("#1a1b1f").font("Helvetica").fontSize(9);
      const taxableAmount = roundMoney((item.total || 0) - (item.taxAmount || 0));
      const gstAmount = roundMoney(item.taxAmount || 0);
      const discountAmount = roundMoney(item.discount || 0);
      const rowValues = [
        item.name,
        `${item.quantity ?? 0}`,
        formatCurrency(item.rate, currency),
        formatCurrency(discountAmount, currency),
        formatCurrency(taxableAmount, currency),
        formatCurrency(gstAmount, currency),
        formatCurrency(item.total, currency),
      ];

      positionedColumns.forEach((column, columnIndex) => {
        doc.text(rowValues[columnIndex], column.x + 4, bodyY + 6, {
          width: column.width - 8,
          align: column.align,
        });
      });
      bodyY += rowHeight;
    });
  }

  doc.y = bodyY + 12;
  doc.x = doc.page.margins.left;

  const totals = invoice.totals || {};
  const totalDiscount = roundMoney(totals.discount);
  const taxableTotal = roundMoney(totals.subTotal);
  const gstTotal = roundMoney(totals.taxTotal);
  const grandTotal = roundMoney(
    invoice.items.reduce((sum, next) => sum + (Number(next.total) || 0), 0)
  );
  const payableAmount = roundMoney(totals.payableAmount);

  doc.font("Helvetica-Bold").fontSize(10).text("Taxable Total", tableLeft, doc.y, {
    width: 150,
  });
  doc.font("Helvetica").text(formatCurrency(taxableTotal, currency), tableLeft + 150, doc.y, {
    width: tableWidth - 150,
    align: "right",
  });
  doc.moveDown(0.3);
  doc.font("Helvetica-Bold").text("GST Total", tableLeft, doc.y, {
    width: 150,
  });
  doc.font("Helvetica").text(formatCurrency(gstTotal, currency), tableLeft + 150, doc.y, {
    width: tableWidth - 150,
    align: "right",
  });
  doc.moveDown(0.6);

  const summaryRows = [
    { label: "Total Amount", value: grandTotal },
    { label: "Discount", value: totalDiscount },
    { label: "Final Payable Amount", value: payableAmount },
  ];

  const summaryValueWidth = 140;
  let summaryY = doc.y;
  summaryRows.forEach((row) => {
    doc.font("Helvetica").fontSize(10).text(row.label, tableLeft, summaryY, {
      width: tableWidth - summaryValueWidth,
    });
    doc.font("Helvetica-Bold").text(formatCurrency(row.value, currency), tableLeft + tableWidth - summaryValueWidth, summaryY, {
      width: summaryValueWidth - 4,
      align: "right",
    });
    summaryY += 16;
  });
  doc.y = summaryY;
  doc.moveDown(0.5);

  doc.font("Helvetica-Bold").fontSize(10).text(
    `Payment Type: ${(invoice.paymentType || "UNPAID").toUpperCase()}`
  );

  doc.moveDown(1);
  doc.font("Helvetica").fontSize(9).fillColor("#5f6f65").text(
    invoice.platformTagline || SELLER_DETAILS.platformTagline,
    { align: "center" }
  );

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
