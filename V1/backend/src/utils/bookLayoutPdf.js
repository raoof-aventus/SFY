const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");
const { collectPdfBuffer } = require("./pdfHelpers");
const { fetchImageBuffer } = require("./imageHelpers");

/* =====================================================
   CONSTANTS
===================================================== */

const PAGE_SIZE_MM = 203.2; // 8 inches
const MM_TO_PT = 72 / 25.4;
const PX_TO_PT = 72 / 96;

const CUT_PADDING_PX = 40; // printer cutting safe area
const CUT_PADDING_PT = CUT_PADDING_PX * PX_TO_PT;

const COVER_WATERMARK = "Storiesforyou";

const COVER_TEXT_BLOCK_WIDTH_RATIO = 0.9;

const DEFAULT_TITLE_POSITION = { top: 36, left: 50 };
const DEFAULT_SUBTITLE_POSITION = { top: 58, left: 50 };

const FRONT_COVER_FONTS = {
  Canyon: {
    title: { size: 60, lineHeight: 1.1 },
    subtitle: { size: 50, lineHeight: 0.5 },
  },
  Moon: {
    title: { size: 38, lineHeight: 1.9 },
    subtitle: { size: 34, lineHeight: 1.5 },
  },
  Ember: {
    title: { size: 48, lineHeight: 1.2 },
    subtitle: { size: 38, lineHeight: 1.9 },
  },
};

const DEFAULT_FRONT_COVER_TYPOGRAPHY = {
  title: { size: 42, lineHeight: 1.2 },
  subtitle: { size: 26, lineHeight: 1.2 },
};

const FONT_MAP = {
  Canyon: "Buffalo",
  Moon: "Luna",
  Ember: "Candal",
};

const FONT_FILES = {
  Buffalo: "Buffalo.otf",
  Luna: "Luna.ttf",
  Candal: "Candal-Regular.ttf",
  "Caveat Cursive": "Caveat-VariableFont_wght.ttf",
  Sarabun: "Sarabun-Regular.ttf",
};

const storyFontName = "Caveat Cursive";




const fontsDir = path.resolve(
  __dirname,
  "../../..",
  "frontend",
  "src",
  "assets",
  "fonts"
);

const mmToPt = (mm) => mm * MM_TO_PT;

/* =====================================================
   FONT REGISTER
===================================================== */

const registerCustomFonts = (doc) => {
  for (const [fontName, fileName] of Object.entries(FONT_FILES)) {
    const fontPath = path.join(fontsDir, fileName);
    if (fs.existsSync(fontPath)) {
      try {
        doc.registerFont(fontName, fontPath);
      } catch {}
    }
  }
};

/* =====================================================
   COLOR HELPERS
===================================================== */

const normalizeHexColor = (value) => {
  if (!value || typeof value !== "string") return "#0f3a2b";
  const clean = value.replace("#", "").trim();
  return /^[0-9A-Fa-f]{6}$/.test(clean) ? `#${clean}` : "#0f3a2b";
};

const hexToRgb = (hex) => {
  const h = normalizeHexColor(hex).replace("#", "");
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
};

const isLightColor = (hex) => {
  const { r, g, b } = hexToRgb(hex);
  return (r * 299 + g * 587 + b * 114) / 1000 > 170;
};

/* =====================================================
   SAFE FONT
===================================================== */

const safeFont = (doc, font, fallback = "Helvetica") => {
  try {
    doc.font(font);
  } catch {
    doc.font(fallback);
  }
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const toNumber = (value, fallback) => {
  if (typeof value === "number") {
    return value;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.trim());
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }
  return fallback;
};

const normalizePosition = (position, fallback) => ({
  top: clamp(toNumber(position?.top, fallback.top), 0, 100),
  left: clamp(toNumber(position?.left, fallback.left), 0, 100),
});

const getFrontCoverTypography = (font) => {
  const key = typeof font === "string" ? font.trim() : "";
  return FRONT_COVER_FONTS[key] ?? DEFAULT_FRONT_COVER_TYPOGRAPHY;
};

/* =====================================================
   FRONT & BACK COVER (WITH CUT PADDING)
===================================================== */

const drawCover = (doc, snapshot, isBackCover = false) => {
  const size = mmToPt(PAGE_SIZE_MM);
  const bg = normalizeHexColor(snapshot.coverColor);
  const textColor = isLightColor(bg) ? "#111111" : "#ffffff";
  let coverFont = FONT_MAP[snapshot.font] || "Helvetica-Bold";
  if (snapshot.coverInfo && snapshot.coverInfo.selectedFont && snapshot.coverInfo.selectedFont.fontFamily) {
    const fontFamily = snapshot.coverInfo.selectedFont.fontFamily;
    const match = fontFamily.match(/'([^']+)'/);
    if (match && match[1]) {
      coverFont = match[1];
    } else {
      coverFont = fontFamily.split(',')[0].replace(/['"]/g, '').trim();
    }
  }
  const contentSize = size;

  doc.addPage({ size: [size, size], margin: 0 });

  // Full-color cover
  doc.rect(0, 0, size, size).fill(bg);
  doc.fillColor(textColor);

  if (!isBackCover) {
    safeFont(doc, coverFont);
    const typography = getFrontCoverTypography(snapshot.font);
    const titlePosition = normalizePosition(snapshot.titlePosition, DEFAULT_TITLE_POSITION);
    const subtitlePosition = normalizePosition(snapshot.subtitlePosition, DEFAULT_SUBTITLE_POSITION);
    const textBlockWidth = Math.min(contentSize, contentSize * COVER_TEXT_BLOCK_WIDTH_RATIO);

    const renderCoverText = (value, { size, lineHeight }, position) => {
      const text = (value || "").trim();
      if (!text) {
        return;
      }

      doc.fontSize(size);
      const lineGap = Math.max(0, size * (lineHeight - 1));
      const options = {
        width: textBlockWidth,
        align: "center",
        lineGap,
      };

      const textHeight = doc.heightOfString(text, options);
      const centerX = (position.left / 100) * contentSize;
      const centerY = (position.top / 100) * contentSize;
      const startX = clamp(centerX - textBlockWidth / 2, 0, Math.max(0, contentSize - textBlockWidth));
      const minY = 0;
      const maxY = Math.max(0, contentSize - textHeight);
      const startY = clamp(centerY - textHeight / 2, minY, Math.max(minY, maxY));

      doc.text(text, startX, startY, options);
    };

    renderCoverText(snapshot.customTitle, typography.title, titlePosition);
    renderCoverText(snapshot.customSubtitle, typography.subtitle, subtitlePosition);
  }

// --- WATERMARK (BOTTOM CENTER, SLIGHTLY UP) ---
const watermarkFontSize = 16;
const watermarkOffsetFromBottom = 20; 
const watermarkFontName = "Sarabun, sans-serif";
safeFont(doc, watermarkFontName, "Helvetica-Bold");
doc.fontSize(watermarkFontSize);

// Position watermark relative to full page area
const watermarkY = contentSize - watermarkFontSize - watermarkOffsetFromBottom;

doc.text(COVER_WATERMARK, 0, watermarkY, {
  width: contentSize,
  align: "center",
});
};

const drawColoredBlankPage = (doc, color) => {
  const size = mmToPt(PAGE_SIZE_MM);
  doc.addPage({ size: [size, size], margin: 0 });
  doc.rect(0, 0, size, size).fill(normalizeHexColor(color));
};

/* =====================================================
   BLANK PAGE (BACK OF FRONT COVER)
===================================================== */

// const drawBlankPage = (doc, color) => {
//   const size = mmToPt(PAGE_SIZE_MM);
//   const innerSize = size - CUT_PADDING_PT * 2;

//   doc.addPage({ size: [size, size], margin: 0 });
//   doc.rect(0, 0, size, size).fill("#ffffff");
//   doc
//     .rect(CUT_PADDING_PT, CUT_PADDING_PT, innerSize, innerSize)
//     .fill(normalizeHexColor(color));
// };

/* =====================================================
   STORY PAGE (AUTO FIT + CUT PADDING)
===================================================== */
const drawStoryPage = (doc, snapshot) => {
  const size = mmToPt(PAGE_SIZE_MM);

  // Top & Bottom (cut padding)
  const paddingY = CUT_PADDING_PT;

  // Left & Right (custom story padding)
  const STORY_SIDE_PADDING_PX = 90;
  const STORY_SIDE_PADDING_PT = STORY_SIDE_PADDING_PX * PX_TO_PT;

  const innerWidth = size - STORY_SIDE_PADDING_PT * 2;
  const innerHeight = size - paddingY * 2;

  const text = snapshot.storyDescription?.trim() || "";

  doc.addPage({ size: [size, size], margin: 0 });
  doc.rect(0, 0, size, size).fill("#ffffff");

  safeFont(doc, storyFontName);
  doc.fillColor("#111111");

  let fontSize = 24;
  let textHeight = Infinity;

  while (fontSize > 16) {
    doc.fontSize(fontSize);
    textHeight = doc.heightOfString(text, {
      width: innerWidth,
      align: "center",
      lineGap: Math.round(fontSize * 0.15),
    });
    if (textHeight <= innerHeight) break;
    fontSize -= 2;
  }

  const startY = paddingY + (innerHeight - textHeight) / 2;

  doc.text(text, STORY_SIDE_PADDING_PT, startY, {
    width: innerWidth,
    align: "center",
    lineGap: Math.round(fontSize * 0.15),
  });
};

/* =====================================================
   IMAGE PAGES (WITH CUT PADDING)
===================================================== */

const drawImagePages = async (doc, snapshot) => {
  const size = mmToPt(PAGE_SIZE_MM);
  const padding = CUT_PADDING_PT;
  const innerSize = size - padding * 2;
  const photos = Array.isArray(snapshot.photos) ? snapshot.photos : [];

  for (const photo of photos) {
    const imageUrl = photo.remoteUrl || photo.url;
    if (!imageUrl) continue;

    const buffer = await fetchImageBuffer(imageUrl);
    if (!buffer) continue;

    doc.addPage({ size: [size, size], margin: 0 });

    // White cut area
    doc.rect(0, 0, size, size).fill("#ffffff");

    // Image inside safe area
    doc.image(buffer, padding, padding, {
      width: innerSize,
      height: innerSize,
    });
  }
};

/* =====================================================
   MAIN GENERATOR
===================================================== */

async function generateBookLayoutPdf(snapshot = {}) {
  const size = mmToPt(PAGE_SIZE_MM);

  const doc = new PDFDocument({
    size: [size, size],
    margin: 0,
    autoFirstPage: false, // ✅ removes blank first page
  });

  registerCustomFonts(doc);

  // PAGE ORDER (STARTS FROM FRONT COVER)
  drawCover(doc, snapshot, false); // Front cover
  drawColoredBlankPage(doc, snapshot.coverColor); // Back of front cover (solid color)
  drawStoryPage(doc, snapshot);    // Story page
  await drawImagePages(doc, snapshot); // Image pages
  drawColoredBlankPage(doc, snapshot.coverColor); // Page before back cover (solid color)
  drawCover(doc, snapshot, true);  // Back cover

  return collectPdfBuffer(doc);
}
// PAGE ORDER (IMPORTANT) drawCover(doc, snapshot, false); // 
// Front cover drawBlankPage(doc, snapshot.coverColor); // 
// Back of front cover drawStoryPage(doc, snapshot); // 
// Story page await drawImagePages(doc, snapshot); // 
// Image pages drawCover(doc, snapshot, true); // 
// Back cover//

module.exports = {
  generateBookLayoutPdf,
};
