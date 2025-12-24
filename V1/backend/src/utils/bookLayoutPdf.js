const PDFDocument = require('pdfkit');
const axios = require('axios');
const { collectPdfBuffer } = require('./pdfHelpers');

const DEFAULT_COVER_COLOR = '#0f3a2b';
const DEFAULT_TITLE = 'Your Storybook';
const DEFAULT_SUBTITLE = 'A bespoke layout crafted for your memories.';
const GRID_GAP = 18;

const normalizeHex = (value) => {
  if (!value || typeof value !== 'string') {
    return DEFAULT_COVER_COLOR;
  }
  const cleaned = value.trim().replace(/^#/, '');
  if (/^[0-9A-Fa-f]{6}$/.test(cleaned)) {
    return `#${cleaned}`;
  }
  if (/^[0-9A-Fa-f]{3}$/.test(cleaned)) {
    return `#${cleaned
      .split('')
      .map((char) => `${char}${char}`)
      .join('')}`;
  }
  return DEFAULT_COVER_COLOR;
};

const hexToRgb = (value) => {
  const hex = normalizeHex(value).replace('#', '');
  const num = parseInt(hex, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
};

const isLightColor = (value) => {
  const { r, g, b } = hexToRgb(value);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 170;
};

const fetchImageBuffer = async (url) => {
  if (!url) {
    return null;
  }
  try {
    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      timeout: 10000,
      headers: {
        'User-Agent': 'StoriesForYou/1.0',
      },
    });
    if (!response.data) {
      return null;
    }
    return Buffer.from(response.data);
  } catch (error) {
    console.warn('Unable to fetch layout image', url, error?.message ?? error);
    return null;
  }
};

const getAssetKey = (asset, fallbackKey) => {
  if (!asset || typeof asset !== 'object') {
    return fallbackKey ?? null;
  }
  return asset.id || asset.url || asset.remoteUrl || fallbackKey || null;
};

const createImageProvider = (photos = [], coverPhoto = null) => {
  const normalizedPhotos = Array.isArray(photos) ? photos : [];
  const queue = [...normalizedPhotos];
  const map = new Map();
  const cache = new Map();

  const registerAsset = (asset, fallbackKey = null) => {
    const key = getAssetKey(asset, fallbackKey);
    if (key) {
      map.set(key, asset);
    }
  };

  normalizedPhotos.forEach((photo) => registerAsset(photo));
  if (coverPhoto) {
    registerAsset(coverPhoto, 'cover-photo');
  }

  const resolveAsset = async (asset) => {
    const sourceUrl = asset.remoteUrl || asset.url;
    if (!sourceUrl) {
      return null;
    }
    const buffer = await fetchImageBuffer(sourceUrl);
    if (!buffer) {
      return null;
    }
    return {
      buffer,
      label: asset.originalFileName || asset.fileName || asset.id || 'Story photo',
    };
  };

  const getBufferById = async (imageId) => {
    if (!imageId) {
      return null;
    }
    if (cache.has(imageId)) {
      return cache.get(imageId);
    }
    const asset = map.get(imageId);
    if (!asset) {
      return null;
    }
    const entry = await resolveAsset(asset);
    if (entry) {
      cache.set(imageId, entry);
      return entry;
    }
    return null;
  };

  const getNextFallback = async () => {
    while (queue.length) {
      const asset = queue.shift();
      const key = getAssetKey(asset);
      if (!key) {
        continue;
      }
    if (cache.has(key)) {
      continue;
    }
      const entry = await resolveAsset(asset);
      if (!entry) {
        continue;
      }
      cache.set(key, entry);
      return entry;
    }
    return null;
  };

  return {
    getBufferById,
    getNextFallback,
  };
};

const addSummarySection = (doc, snapshot, textColor) => {
  const coverDetails = snapshot.coverDetails || {};
  const details = [
    ['Size', snapshot.bookSize || coverDetails.selectedPages || 'Custom'],
    ['Pages', snapshot.pages ? `${snapshot.pages}` : coverDetails.selectedPages || 'TBD'],
    ['Recipient', snapshot.recipientName || coverDetails.albumTitle || 'You'],
    ['Cover Color', snapshot.coverColor || coverDetails.coverColor || 'Custom'],
    ['Font', snapshot.font || coverDetails.selectedFont || 'Custom'],
  ];
  doc.moveDown();
  doc.fontSize(12).fillColor(textColor);
  details.forEach(([label, value]) => {
    doc.text(`${label}: ${value}`, {
      width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
      align: 'center',
    });
  });
};

const renderCoverFace = async (doc, snapshot, options, provider) => {
  const coverColor = normalizeHex(options.coverColor || DEFAULT_COVER_COLOR);
  doc.save();
  doc.rect(0, 0, doc.page.width, doc.page.height).fill(coverColor);
  let imageData = null;
  if (options.coverPhotoId) {
    imageData = await provider.getBufferById(options.coverPhotoId);
  }
  if (imageData) {
    const width = doc.page.width - doc.page.margins.left * 2;
    const height = doc.page.height - doc.page.margins.top - doc.page.margins.bottom;
    doc.image(imageData.buffer, doc.page.margins.left, doc.page.margins.top, {
      fit: [width, height],
      align: 'center',
      valign: 'center',
    });
    doc
      .rect(0, 0, doc.page.width, doc.page.height)
      .fillColor(coverColor)
      .opacity(0.65)
      .fill();
    doc.opacity(1);
  }

  const textColor = isLightColor(coverColor) ? '#111111' : '#ffffff';
  doc.fillColor(textColor);
  // Use custom font family if provided, else fallback
  const titleFont = options.fontFamily || 'Helvetica-Bold';
  const subtitleFont = options.fontFamily || 'Helvetica';
  try {
    doc.font(titleFont).fontSize(36);
  } catch (e) {
    doc.font('Helvetica-Bold').fontSize(36);
  }
  doc.text(options.title || DEFAULT_TITLE, {
    align: 'center',
    width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
  });
  doc.moveDown(0.4);
  try {
    doc.font(subtitleFont).fontSize(18);
  } catch (e) {
    doc.font('Helvetica').fontSize(18);
  }
  doc.text(options.subtitle || DEFAULT_SUBTITLE, {
    align: 'center',
    width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
  });
  if (options.fontLabel) {
    doc.moveDown(0.25);
    doc.font('Helvetica').fontSize(12).text(options.fontLabel, {
      align: 'center',
      width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
    });
  }
  addSummarySection(doc, snapshot, textColor);
  if (options.isBackCover && options.extraText) {
    doc.moveDown(1);
    doc.font('Helvetica').fontSize(12).text(options.extraText, {
      align: 'center',
      width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
    });
  }
  doc.restore();
};

const renderBuilderPage = async (doc, page, provider) => {
  const slots = Array.isArray(page.slots) && page.slots.length ? page.slots : [{ id: `${page.id}-slot`, imageId: null }];
  const columns = Math.min(2, slots.length);
  const rows = Math.ceil(slots.length / columns);
  const cellWidth = (doc.page.width - doc.page.margins.left - doc.page.margins.right - GRID_GAP * (columns - 1)) / columns;
  const cellHeight =
    (doc.page.height - doc.page.margins.top - doc.page.margins.bottom - 64 - GRID_GAP * (rows - 1)) / rows;

  for (let index = 0; index < slots.length; index += 1) {
    const slot = slots[index];
    const row = Math.floor(index / columns);
    const col = index % columns;
    const x = doc.page.margins.left + col * (cellWidth + GRID_GAP);
    const y = doc.page.margins.top + row * (cellHeight + GRID_GAP);
    const imageHeight = cellHeight - 22;
    let imageData = null;
    if (slot.imageId) {
      imageData = await provider.getBufferById(slot.imageId);
    }
    if (!imageData) {
      imageData = await provider.getNextFallback();
    }
    if (imageData) {
      doc.image(imageData.buffer, x, y, {
        fit: [cellWidth, imageHeight],
        align: 'center',
        valign: 'center',
      });
      if (imageData.label) {
        doc.font('Helvetica').fontSize(10).fillColor('#2f3b35').text(imageData.label, x, y + imageHeight + 4, {
          width: cellWidth,
          align: 'center',
        });
      }
    } else {
      doc
        .rect(x, y, cellWidth, imageHeight)
        .lineWidth(1)
        .strokeColor('#c5c9ca')
        .stroke();
      doc.font('Helvetica').fontSize(10).fillColor('#7a7f85').text('Image pending', x, y + imageHeight / 2 - 6, {
        width: cellWidth,
        align: 'center',
      });
    }
  }

  const textY = doc.page.height - doc.page.margins.bottom - 70;
  doc.font('Helvetica-Bold').fontSize(16).fillColor('#1b3b32').text(page.name || 'Page', doc.page.margins.left, textY, {
    width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
    align: 'center',
  });
  if (page.text) {
    doc.font('Helvetica').fontSize(12).fillColor('#35403a').text(page.text, doc.page.margins.left, textY + 20, {
      width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
      align: 'center',
    });
  }
};

const renderAutoPage = async (doc, provider, pageIndex, totalPages) => {
  const gridColumns = 2;
  const gridRows = 2;
  const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const contentHeight = doc.page.height - doc.page.margins.top - doc.page.margins.bottom - 90;
  const cellWidth = (contentWidth - GRID_GAP * (gridColumns - 1)) / gridColumns;
  const cellHeight = (contentHeight - GRID_GAP * (gridRows - 1)) / gridRows;
  const slots = gridColumns * gridRows;
  const images = [];
  for (let index = 0; index < slots; index += 1) {
    const imageData = await provider.getNextFallback();
    if (!imageData) {
      break;
    }
    images.push(imageData);
  }

  for (let index = 0; index < slots; index += 1) {
    const row = Math.floor(index / gridColumns);
    const col = index % gridColumns;
    const x = doc.page.margins.left + col * (cellWidth + GRID_GAP);
    const y = doc.page.margins.top + row * (cellHeight + GRID_GAP);
    const imageHeight = cellHeight - 18;
    const imageData = images[index];
    if (imageData) {
      doc.image(imageData.buffer, x, y, {
        fit: [cellWidth, imageHeight],
        align: 'center',
        valign: 'center',
      });
      if (imageData.label) {
        doc.font('Helvetica').fontSize(10).fillColor('#2f3b35').text(imageData.label, x, y + imageHeight + 4, {
          width: cellWidth,
          align: 'center',
        });
      }
    } else {
      doc
        .rect(x, y, cellWidth, imageHeight)
        .lineWidth(0.9)
        .strokeColor('#d1d5d7')
        .stroke();
      doc.font('Helvetica').fontSize(10).fillColor('#7a7f85').text('Photo pending', x, y + imageHeight / 2 - 6, {
        width: cellWidth,
        align: 'center',
      });
    }
  }

  const totalBookPages = totalPages + 2;
  const labelY = doc.page.height - doc.page.margins.bottom - 70;
  doc.font('Helvetica-Bold').fontSize(16).fillColor('#1c3026').text(`Page ${pageIndex + 2}`, doc.page.margins.left, labelY, {
    width: contentWidth,
    align: 'center',
  });
  doc.font('Helvetica').fontSize(12).fillColor('#3d4a45').text(`${totalBookPages}-page book preview`, doc.page.margins.left, labelY + 20, {
    width: contentWidth,
    align: 'center',
  });
};

const getSnapshotPageCount = (snapshot) => {
  if (typeof snapshot.pages === 'number' && snapshot.pages > 0) {
    return snapshot.pages;
  }
  const selectedPages = snapshot.coverDetails?.selectedPages;
  if (typeof selectedPages === 'string') {
    const parsed = parseInt(selectedPages.replace(/\D/g, ''), 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return 20;
};

async function generateBookLayoutPdf(bookSnapshot = {}) {
  const snapshot = typeof bookSnapshot === 'object' && bookSnapshot ? bookSnapshot : {};
  const doc = new PDFDocument({ size: 'A4', margin: 48 });
  doc.info.Title = snapshot.customTitle || snapshot.coverDetails?.albumTitle || DEFAULT_TITLE;
  doc.info.Author = 'Stories for You';
  doc.info.Subject = 'Storybook layout preview';

  const coverColor = snapshot.coverDetails?.coverColor || snapshot.coverColor || DEFAULT_COVER_COLOR;
  const title =
    snapshot.customTitle || snapshot.coverDetails?.albumTitle || snapshot.recipientName || DEFAULT_TITLE;
  const subtitle =
    snapshot.customSubtitle ||
    snapshot.coverDetails?.albumSubtitle ||
    snapshot.storyDescription ||
    DEFAULT_SUBTITLE;
  const coverPhotoAsset = snapshot.coverPhoto || null;
  const coverPhotoKey = getAssetKey(coverPhotoAsset, 'cover-photo');
  const provider = createImageProvider(snapshot.photos, coverPhotoAsset);

  let fontFamily = null;
  if (snapshot.coverInfo?.selectedFont?.fontFamily) {
    fontFamily = snapshot.coverInfo.selectedFont.fontFamily.replace(/['"]/g, '');
  } else if (snapshot.coverDetails?.selectedFont?.fontFamily) {
    fontFamily = snapshot.coverDetails.selectedFont.fontFamily.replace(/['"]/g, '');
  }

  await renderCoverFace(
    doc,
    snapshot,
    {
      title,
      subtitle,
      coverColor,
      coverPhotoId: coverPhotoKey,
      fontLabel: snapshot.coverDetails?.selectedFont,
      fontFamily,
    },
    provider
  );

  const builderPages = Array.isArray(snapshot.builderState?.pages) ? snapshot.builderState.pages : [];
  const interiorPages = builderPages.filter((page) => {
    const name = (page?.name || '').toLowerCase();
    return !name.includes('cover');
  });

  if (interiorPages.length) {
    for (let index = 0; index < interiorPages.length; index += 1) {
      doc.addPage();
      await renderBuilderPage(doc, interiorPages[index], provider);
    }
  } else {
    const totalPages = getSnapshotPageCount(snapshot);
    const interiorCount = Math.max(totalPages - 2, 1);
    for (let index = 0; index < interiorCount; index += 1) {
      doc.addPage();
      await renderAutoPage(doc, provider, index, interiorCount);
    }
  }

  doc.addPage();
  const backCoverSubtitle = snapshot.coverDetails?.specialNotes || snapshot.storyDescription || '';
  await renderCoverFace(
    doc,
    snapshot,
    {
      title: 'Back Cover',
      subtitle: backCoverSubtitle || 'Thank you for sharing your story.',
      coverColor,
      coverPhotoId: coverPhotoKey,
      fontLabel: snapshot.coverDetails?.selectedFont,
      fontFamily,
      isBackCover: true,
      extraText: backCoverSubtitle,
    },
    provider
  );

  return collectPdfBuffer(doc);
}

module.exports = {
  generateBookLayoutPdf,
};
