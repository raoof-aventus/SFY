const path = require("path");
const fs = require("fs/promises");

const DOCUMENTS_ROOT = path.resolve(__dirname, "../../documents");
const ORDER_DOCUMENTS_ROOT = path.join(DOCUMENTS_ROOT, "orders");

const buildOrderDocumentDir = (orderId) => path.join(ORDER_DOCUMENTS_ROOT, String(orderId));
const buildDocumentRelativePath = (orderId, fileName) => `/documents/orders/${orderId}/${fileName}`;

const ensureOrderDirectory = async (orderId) => {
  const directory = buildOrderDocumentDir(orderId);
  await fs.mkdir(directory, { recursive: true });
  return directory;
};

const saveOrderDocument = async (orderId, fileName, buffer) => {
  const directory = await ensureOrderDirectory(orderId);
  const targetPath = path.join(directory, fileName);
  await fs.writeFile(targetPath, buffer);
  return targetPath;
};

const resolveOrderDocumentPath = (orderId, fileName) => path.join(buildOrderDocumentDir(orderId), fileName);

module.exports = {
  saveOrderDocument,
  resolveOrderDocumentPath,
  buildDocumentRelativePath,
};
