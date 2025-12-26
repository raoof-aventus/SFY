const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, AlignmentType, WidthType, HeightRule, VerticalAlign, ShadingType, ImageRun } = require("docx");
const sizeOf = require("image-size");
const { fetchImageBuffer } = require("./imageHelpers");

const PAGE_SIZE_MM = 203;
const PADDING_PX = 10;
const PX_TO_MM = 0.2645833333333333;
const MM_TO_TWIP = 1440 / 25.4;
const MM_TO_EMU = 36000;

const FONT_MAP = {
  Canyon: "Buffalo",
  Moon: "Luna",
  Ember: "Candal",
};

const mmToTwip = (mm) => Math.round(mm * MM_TO_TWIP);
const mmToEmu = (mm) => Math.round(mm * MM_TO_EMU);
const pxToMm = (px) => px * PX_TO_MM;

const normalizeHexColor = (value) => {
  if (!value || typeof value !== "string") {
    return "#0f3a2b";
  }
  const cleaned = value.trim().replace(/^#/, "");
  if (/^[0-9A-Fa-f]{6}$/.test(cleaned)) {
    return `#${cleaned}`;
  }
  if (/^[0-9A-Fa-f]{3}$/.test(cleaned)) {
    return `#${cleaned.split("").map((char) => `${char}${char}`).join("")}`;
  }
  return "#0f3a2b";
};

const hexToRgb = (hex) => {
  const normalized = normalizeHexColor(hex).replace("#", "");
  const numeric = parseInt(normalized, 16);
  return {
    r: (numeric >> 16) & 255,
    g: (numeric >> 8) & 255,
    b: numeric & 255,
  };
};

const isLightColor = (hex) => {
  const { r, g, b } = hexToRgb(hex);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 170;
};

const cleanColorForDocx = (hex) => normalizeHexColor(hex).replace("#", "");

const AVAILABLE_PAGE_HEIGHT_TWIP = mmToTwip(PAGE_SIZE_MM - 2 * pxToMm(PADDING_PX));
const AVAILABLE_IMAGE_WIDTH_EMU = mmToEmu(PAGE_SIZE_MM - 2 * pxToMm(PADDING_PX));
const AVAILABLE_IMAGE_HEIGHT_EMU = mmToEmu(PAGE_SIZE_MM - 2 * pxToMm(PADDING_PX));

const createCoverTable = ({ color, title, subtitle, watermark, fontFamily, isBackCover = false }) => {
  const fill = cleanColorForDocx(color);
  const textColor = isLightColor(color) ? "#111111" : "#ffffff";
  const watermarkSpacingBefore = AVAILABLE_PAGE_HEIGHT_TWIP - mmToTwip(40);

  const rows = [
    new TableRow({
      height: {
        value: AVAILABLE_PAGE_HEIGHT_TWIP,
        rule: HeightRule.AT_LEAST,
      },
      children: [
        new TableCell({
          verticalAlign: VerticalAlign.CENTER,
          margins: {
            top: 0,
            bottom: 0,
            left: 0,
            right: 0,
          },
          shading: {
            fill,
            type: ShadingType.SOLID,
          },
          children: [
            new Paragraph({
              spacing: { after: 200 },
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: title,
                  font: fontFamily,
                  size: 52,
                  color: textColor,
                  bold: true,
                }),
              ],
            }),
            new Paragraph({
              spacing: { after: 200 },
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: subtitle,
                  font: fontFamily,
                  size: 32,
                  color: textColor,
                }),
              ],
            }),
            new Paragraph({
              spacing: { before: watermarkSpacingBefore },
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: watermark,
                  font: "Sarabun, sans-serif",
                  size: 16,
                  color: textColor,
                  bold: true,
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  ];

  return new Table({
    rows,
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
  });
};

const createColoredBlankPage = (color) => {
  const fill = cleanColorForDocx(color);

  return new Table({
    rows: [
      new TableRow({
        height: {
          value: AVAILABLE_PAGE_HEIGHT_TWIP,
          rule: HeightRule.AT_LEAST,
        },
        children: [
          new TableCell({
            verticalAlign: VerticalAlign.CENTER,
            margins: {
              top: 0,
              bottom: 0,
              left: 0,
              right: 0,
            },
            shading: {
              fill,
              type: ShadingType.SOLID,
            },
            children: [new Paragraph({ children: [new TextRun({ text: "" })] })],
          }),
        ],
      }),
    ],
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
  });
};

const createStoryParagraphs = (storyText, options = {}) => {
  const { pageBreakBeforeFirst = true } = options;
  const text = (storyText || "").trim();
  const sections = text
    ? text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    : ["Story details will appear here once confirmed."];

  return sections.map(
    (line, index) =>
      new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: {
          after: 120,
        },
        children: [
          new TextRun({
            text: line,
            font: "Caveat",
            size: 34,
            color: "#0f3a2b",
          }),
        ],
        pageBreakBefore: pageBreakBeforeFirst && index === 0,
      })
  );
};

const createStoryIntro = () =>
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 160 },
    children: [
      new TextRun({
        text: "Describe Your Story",
        font: "Caveat",
        size: 42,
        bold: true,
        color: "#103023",
      }),
    ],
  });

const createImageParagraphs = async (photos = []) => {
  const paragraphs = [];
  for (const photo of photos) {
    const sourceUrl = photo.remoteUrl || photo.url;
    if (!sourceUrl) {
      continue;
    }
    const buffer = await fetchImageBuffer(sourceUrl);
    if (!buffer) {
      continue;
    }
    let widthEmu = AVAILABLE_IMAGE_WIDTH_EMU;
    let heightEmu = AVAILABLE_IMAGE_HEIGHT_EMU;
    try {
      const dimensions = sizeOf(buffer);
      if (dimensions.width && dimensions.height) {
        const ratio = dimensions.height / dimensions.width;
        widthEmu = AVAILABLE_IMAGE_WIDTH_EMU;
        heightEmu = Math.round(widthEmu * ratio);
        if (heightEmu > AVAILABLE_IMAGE_HEIGHT_EMU) {
          heightEmu = AVAILABLE_IMAGE_HEIGHT_EMU;
          widthEmu = Math.round(heightEmu / ratio);
        }
      }
    } catch (error) {
      // fallback to maximum area when size cannot be determined
    }
    paragraphs.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new ImageRun({
            data: buffer,
            transformation: {
              width: widthEmu,
              height: heightEmu,
            },
          }),
        ],
        spacing: { before: 120, after: 120 },
        pageBreakBefore: true,
      })
    );
  }
  return paragraphs;
};

async function generateBookLayoutDocx(snapshot) {
  if (!snapshot || typeof snapshot !== "object") {
    throw new Error("Snapshot data is required for DOCX generation");
  }

  const coverColor = normalizeHexColor(snapshot.coverColor);
  const fontFamily = FONT_MAP[snapshot.font] || "Candal";
  const title = snapshot.customTitle?.trim() || "StoriesForYou";
  const subtitle = snapshot.customSubtitle?.trim() || snapshot.recipientName || "A bespoke keepsake";
  const watermarkText = "StoriesForYou";

  const pageSize = {
    width: mmToTwip(PAGE_SIZE_MM),
    height: mmToTwip(PAGE_SIZE_MM),
  };

  const createCoverSectionProperties = () => ({
    page: {
      size: pageSize,
    },
    margin: {
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
    },
  });

  const storySectionProperties = {
    page: {
      size: pageSize,
    },
    margin: {
      top: mmToTwip(pxToMm(PADDING_PX)),
      bottom: mmToTwip(pxToMm(PADDING_PX)),
      left: mmToTwip(pxToMm(PADDING_PX)),
      right: mmToTwip(pxToMm(PADDING_PX)),
    },
  };

  const photoParagraphs = await createImageParagraphs(snapshot.photos);

  const frontCoverSection = {
    properties: createCoverSectionProperties(),
    children: [
      createCoverTable({
        color: coverColor,
        title,
        subtitle,
        watermark: watermarkText,
        fontFamily,
      }),
    ],
  };

  const frontBlankSection = {
    properties: createCoverSectionProperties(),
    children: [createColoredBlankPage(coverColor)],
  };

  const storySection = {
    properties: storySectionProperties,
    children: [
      createStoryIntro(),
      ...createStoryParagraphs(snapshot.storyDescription, { pageBreakBeforeFirst: false }),
      ...photoParagraphs,
    ],
  };

  const backBlankSection = {
    properties: createCoverSectionProperties(),
    children: [createColoredBlankPage(coverColor)],
  };

  const backCoverSection = {
    properties: createCoverSectionProperties(),
    children: [
      createCoverTable({
        color: coverColor,
        title: "Back Cover",
        subtitle: snapshot.storyDescription?.trim() || "Thank you for sharing your story.",
        watermark: watermarkText,
        fontFamily,
        isBackCover: true,
      }),
    ],
  };

  const document = new Document({
    sections: [
      frontCoverSection,
      frontBlankSection,
      storySection,
      backBlankSection,
      backCoverSection,
    ],
    title: title,
    subject: "Storybook DOCX",
    creator: "StoriesForYou",
    customProperties: [
      {
        name: "snapshot",
        value: JSON.stringify(snapshot),
      },
    ],
  });

  return Packer.toBuffer(document);
}

module.exports = {
  generateBookLayoutDocx,
};
