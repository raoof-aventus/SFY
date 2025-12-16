const express = require("express");
const { Router } = require("express");
const path = require("path");
const fs = require("fs/promises");
const { body, param } = require("express-validator");

const validateRequest = require("../middleware/validateRequest");
const { pool, withTransaction } = require("../../config/db");
const { ensureTable } = require("../utils/dbHelpers");

const router = Router();
const OCCASION_ASSETS_DIR = path.resolve(__dirname, "../../../frontend/src/assets/occasions-uploads");
const BANNER_ASSETS_DIR = path.resolve(__dirname, "../../../frontend/src/assets/banner-uploads");

const OCCASION_GALLERY_LIMIT = 5;
const dataUrlRegex = /^data:(.*?);base64,(.*)$/;
const MAX_UPLOAD_FILE_SIZE = 12 * 1024 * 1024;
const allowedImageExtensions = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif"]);
const mimeToExtension = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

async function ensureDirectory(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function ensureOccasionAssetsDir() {
  await ensureDirectory(OCCASION_ASSETS_DIR);
}

async function ensureBannerAssetsDir() {
  await ensureDirectory(BANNER_ASSETS_DIR);
}

function sanitizeFileName(fileName) {
  const ext = path.extname(fileName || "").toLowerCase();
  const baseName = path.basename(fileName || "occasion-asset", ext);
  return slugifyValue(baseName) || "occasion-asset";
}

function pickExtension(fileName, mimeType) {
  const providedExt = path.extname(fileName || "").toLowerCase();
  if (allowedImageExtensions.has(providedExt)) {
    return providedExt;
  }
  if (mimeType && mimeToExtension[mimeType]) {
    return mimeToExtension[mimeType];
  }
  return ".png";
}

async function persistCmsAsset(directory, routeSegment, fileName, inputData) {
  await ensureDirectory(directory);
  let mimeType = null;
  let base64Payload = inputData;
  const match = typeof inputData === "string" ? inputData.match(dataUrlRegex) : null;
  if (match) {
    mimeType = match[1];
    base64Payload = match[2];
  }
  if (!base64Payload) {
    throw new Error("Invalid image payload");
  }
  const buffer = Buffer.from(base64Payload, "base64");
  if (!buffer.length) {
    throw new Error("Provided image is empty");
  }
  if (buffer.length > MAX_UPLOAD_FILE_SIZE) {
    throw new Error("Image exceeds 12 MB upload limit");
  }
  const extension = pickExtension(fileName, mimeType);
  const safeBase = sanitizeFileName(fileName);
  const finalName = `${safeBase}-${Date.now()}${extension}`;
  await fs.writeFile(path.join(directory, finalName), buffer);
  return `/cms/${routeSegment}/assets/${finalName}`;
}

async function persistOccasionAsset(fileName, inputData) {
  return persistCmsAsset(OCCASION_ASSETS_DIR, "occasions", fileName, inputData);
}

async function persistBannerAsset(fileName, inputData) {
  return persistCmsAsset(BANNER_ASSETS_DIR, "banners", fileName, inputData);
}

const slugifyValue = (value) =>
  (value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 128)
    || `occasion-${Date.now()}`;

const sanitizeGallery = (input) =>
  Array.isArray(input)
    ? input
        .map((url) => (typeof url === "string" ? url.trim() : ""))
        .filter(Boolean)
        .slice(0, OCCASION_GALLERY_LIMIT)
    : [];

const sanitizeFaqs = (input) =>
  Array.isArray(input)
    ? input
        .map((faq) => ({
          question: typeof faq?.question === "string" ? faq.question.trim() : "",
          answer: typeof faq?.answer === "string" ? faq.answer.trim() : "",
        }))
        .filter((faq) => faq.question && faq.answer)
    : [];

const groupByOccasionId = (rows, key) =>
  rows.reduce((acc, row) => {
    if (!acc[row.occasion_id]) {
      acc[row.occasion_id] = [];
    }
    acc[row.occasion_id].push(
      key === "gallery"
        ? {
            id: row.id,
            image_url: row.image_url,
            display_order: row.display_order,
          }
        : {
            id: row.id,
            question: row.question,
            answer: row.answer,
            display_order: row.display_order,
          }
    );
    return acc;
  }, {});

async function attachOccasionRelations(rows) {
  if (!rows.length) {
    return [];
  }
  const occasionIds = rows.map((row) => row.id);
  const [galleryRows] = await pool.query(
    `
      SELECT id, occasion_id, image_url, display_order
      FROM occasion_gallery_images
      WHERE occasion_id IN (?)
      ORDER BY display_order ASC, id ASC
    `,
    [occasionIds]
  );
  const [faqRows] = await pool.query(
    `
      SELECT id, occasion_id, question, answer, display_order
      FROM occasion_faqs
      WHERE occasion_id IN (?)
      ORDER BY display_order ASC, id ASC
    `,
    [occasionIds]
  );

  const galleryMap = groupByOccasionId(galleryRows, "gallery");
  const faqMap = groupByOccasionId(faqRows, "faq");

  return rows.map((row) => ({
    ...row,
    gallery_images: galleryMap[row.id] || [],
    faqs: faqMap[row.id] || [],
  }));
}

const blogPostBaseQuery = `
      SELECT bp.*, au.full_name
      FROM blog_posts bp
      LEFT JOIN admin_users au ON au.id = bp.author_id
    `;

const normalizeBlogRow = (row) => ({
  ...row,
  admin_users: row.full_name ? { full_name: row.full_name } : null,
});

async function fetchBlogPostWithAuthor(blogId) {
  const [rows] = await pool.query(`${blogPostBaseQuery} WHERE bp.id = ?`, [blogId]);
  return rows.length ? normalizeBlogRow(rows[0]) : null;
}

async function assertOccasionSlugUnique(slug, excludeId) {
  const params = [slug];
  let query = "SELECT id FROM occasion_pages WHERE slug = ?";
  if (excludeId) {
    query += " AND id <> ?";
    params.push(Number(excludeId));
  }
  const [rows] = await pool.query(query, params);
  if (rows.length) {
    const err = new Error("Occasion slug already exists");
    err.statusCode = 409;
    throw err;
  }
}

ensureOccasionAssetsDir().catch((error) => console.error("Failed to ensure occasion uploads directory", error));
ensureBannerAssetsDir().catch((error) => console.error("Failed to ensure banner uploads directory", error));

router.use("/occasions/assets", express.static(OCCASION_ASSETS_DIR));
router.use("/banners/assets", express.static(BANNER_ASSETS_DIR));

async function ensureCmsTables() {
  await ensureTable(`
    CREATE TABLE IF NOT EXISTS banners (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      image_url TEXT NOT NULL,
      link_url TEXT NULL,
      display_order INT NOT NULL DEFAULT 0,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS cms_pages (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      slug VARCHAR(128) NOT NULL UNIQUE,
      body LONGTEXT NOT NULL,
      status ENUM('draft','published') NOT NULL DEFAULT 'draft',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS blog_posts (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      content LONGTEXT NOT NULL,
      author_id BIGINT UNSIGNED NULL,
      status ENUM('draft','published') NOT NULL DEFAULT 'draft',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS occasion_pages (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      slug VARCHAR(160) NOT NULL UNIQUE,
      banner_heading VARCHAR(255) NOT NULL,
      banner_content TEXT NOT NULL,
      banner_image_url TEXT NOT NULL,
      about_heading VARCHAR(255) NOT NULL,
      about_content LONGTEXT NOT NULL,
      meta_title VARCHAR(255) NULL,
      primary_cta_label VARCHAR(128) NOT NULL DEFAULT 'Design Your Book',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS occasion_gallery_images (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      occasion_id BIGINT UNSIGNED NOT NULL,
      image_url TEXT NOT NULL,
      display_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT occasion_gallery_fk FOREIGN KEY (occasion_id) REFERENCES occasion_pages(id) ON DELETE CASCADE,
      INDEX occasion_gallery_idx (occasion_id)
    )
  `);

  await ensureTable(`
    CREATE TABLE IF NOT EXISTS occasion_faqs (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      occasion_id BIGINT UNSIGNED NOT NULL,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      display_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT occasion_faqs_fk FOREIGN KEY (occasion_id) REFERENCES occasion_pages(id) ON DELETE CASCADE,
      INDEX occasion_faqs_idx (occasion_id)
    )
  `);
}

ensureCmsTables().catch((error) => console.error("CMS tables ensure failed", error));

router.get("/banners", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM banners ORDER BY display_order ASC");
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.post(
  "/banners",
  [body("title").notEmpty(), body("image_url").trim().notEmpty()],
  validateRequest,
  async (req, res, next) => {
    try {
      const { title, image_url, link_url = null, display_order = 0, is_active = 1 } = req.body;
      const [result] = await pool.query(
        `
        INSERT INTO banners (title, image_url, link_url, display_order, is_active)
        VALUES (?, ?, ?, ?, ?)
        `,
        [title, image_url, link_url, display_order, is_active ? 1 : 0]
      );
      const [[banner]] = await pool.query("SELECT * FROM banners WHERE id = ?", [result.insertId]);
      res.status(201).json(banner);
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/banners/:id",
  [param("id").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const bannerId = Number(req.params.id);
      const { title, image_url, link_url, display_order, is_active } = req.body;
      const [result] = await pool.query(
        `
        UPDATE banners
        SET title = COALESCE(?, title),
            image_url = COALESCE(?, image_url),
            link_url = COALESCE(?, link_url),
            display_order = COALESCE(?, display_order),
            is_active = COALESCE(?, is_active)
        WHERE id = ?
        `,
        [title ?? null, image_url ?? null, link_url ?? null, display_order ?? null, is_active ?? null, bannerId]
      );
      if (!result.affectedRows) {
        return res.status(404).json({ message: "Banner not found" });
      }
      const [[banner]] = await pool.query("SELECT * FROM banners WHERE id = ?", [bannerId]);
      res.json(banner);
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/banners/:id",
  [param("id").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const bannerId = Number(req.params.id);
      const [result] = await pool.query("DELETE FROM banners WHERE id = ?", [bannerId]);
      if (!result.affectedRows) {
        return res.status(404).json({ message: "Banner not found" });
      }
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

router.get("/pages", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT id, title, slug, status FROM cms_pages ORDER BY title ASC");
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.get("/blog-posts", async (_req, res, next) => {
  try {
    const [rows] = await pool.query(
      `
      ${blogPostBaseQuery}
      ORDER BY bp.created_at DESC
      LIMIT 200
      `
    );
    res.json(rows.map(normalizeBlogRow));
  } catch (error) {
    next(error);
  }
});

router.post(
  "/blog-posts",
  [
    body("title").trim().notEmpty(),
    body("content").trim().notEmpty(),
    body("status").optional().isIn(["draft", "published", "archived"]),
    body("author_id").optional({ nullable: true }).isInt({ min: 1 }),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { title, content, status = "draft", author_id = null } = req.body;
      const [result] = await pool.query(
        `
        INSERT INTO blog_posts (title, content, status, author_id)
        VALUES (?, ?, ?, ?)
      `,
        [title, content, status, author_id ?? null]
      );
      const blogPost = await fetchBlogPostWithAuthor(result.insertId);
      res.status(201).json(blogPost);
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/blog-posts/:id",
  [
    param("id").isInt({ min: 1 }),
    body("title").optional().trim().notEmpty(),
    body("content").optional().trim().notEmpty(),
    body("status").optional().isIn(["draft", "published", "archived"]),
    body("author_id").optional({ nullable: true }).isInt({ min: 1 }),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const blogId = Number(req.params.id);
      const existing = await fetchBlogPostWithAuthor(blogId);
      if (!existing) {
        return res.status(404).json({ message: "Blog post not found" });
      }

      const {
        title = existing.title,
        content = existing.content,
        status = existing.status,
        author_id,
      } = req.body;

      const nextAuthorId =
        author_id === undefined ? existing.author_id ?? null : author_id ?? null;

      await pool.query(
        `
        UPDATE blog_posts
        SET title = ?, content = ?, status = ?, author_id = ?
        WHERE id = ?
      `,
        [title, content, status, nextAuthorId, blogId]
      );

      const updated = await fetchBlogPostWithAuthor(blogId);
      res.json(updated);
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/blog-posts/:id",
  [param("id").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const blogId = Number(req.params.id);
      const [result] = await pool.query("DELETE FROM blog_posts WHERE id = ?", [blogId]);
      if (!result.affectedRows) {
        return res.status(404).json({ message: "Blog post not found" });
      }
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/occasions/uploads",
  [body("fileName").trim().notEmpty(), body("data").notEmpty()],
  validateRequest,
  async (req, res, next) => {
    try {
      const { fileName, data } = req.body;
      const assetUrl = await persistOccasionAsset(fileName, data);
      res.status(201).json({ url: assetUrl });
    } catch (error) {
      if (error.message && /image/i.test(error.message)) {
        return res.status(400).json({ message: error.message });
      }
      next(error);
    }
  }
);

router.post(
  "/banners/uploads",
  [body("fileName").trim().notEmpty(), body("data").notEmpty()],
  validateRequest,
  async (req, res, next) => {
    try {
      const { fileName, data } = req.body;
      const assetUrl = await persistBannerAsset(fileName, data);
      res.status(201).json({ url: assetUrl });
    } catch (error) {
      if (error.message && /image/i.test(error.message)) {
        return res.status(400).json({ message: error.message });
      }
      next(error);
    }
  }
);

router.get("/occasions", async (_req, res, next) => {
  try {
    const [rows] = await pool.query(
      `
        SELECT id, title, slug, banner_heading, banner_content, banner_image_url, about_heading, about_content, meta_title, primary_cta_label, created_at, updated_at
        FROM occasion_pages
        ORDER BY created_at DESC
      `
    );
    const occasions = await attachOccasionRelations(rows);
    res.json(occasions);
  } catch (error) {
    next(error);
  }
});

router.get("/occasions/:slug", async (req, res, next) => {
  try {
    const slug = req.params.slug.toLowerCase();
    const [rows] = await pool.query(
      `
        SELECT id, title, slug, banner_heading, banner_content, banner_image_url, about_heading, about_content, meta_title, primary_cta_label, created_at, updated_at
        FROM occasion_pages
        WHERE slug = ?
      `,
      [slug]
    );
    if (!rows.length) {
      return res.status(404).json({ message: "Occasion not found" });
    }
    const [occasion] = await attachOccasionRelations(rows);
    res.json(occasion);
  } catch (error) {
    next(error);
  }
});

const occasionValidators = [
  body("title").trim().notEmpty().withMessage("Occasion title is required"),
  body("slug")
    .optional()
    .isString()
    .matches(/^[a-z0-9-]+$/i)
    .withMessage("Slug may only contain letters, numbers, and hyphens"),
  body("banner_heading").trim().notEmpty().withMessage("Banner heading is required"),
  body("banner_content").trim().notEmpty().withMessage("Banner content is required"),
  body("banner_image_url").isString().notEmpty().withMessage("Banner image URL is required"),
  body("about_heading").trim().notEmpty().withMessage("Occasion about heading is required"),
  body("about_content").trim().notEmpty().withMessage("Occasion about content is required"),
  body("gallery_images")
    .isArray({ max: OCCASION_GALLERY_LIMIT })
    .withMessage(`Provide up to ${OCCASION_GALLERY_LIMIT} gallery images`)
    .optional({ nullable: true }),
  body("gallery_images.*").optional().isString().notEmpty().withMessage("Each gallery image URL must be a string"),
  body("faqs").optional().isArray().withMessage("FAQs must be an array"),
  body("faqs.*.question").optional().isString().trim().notEmpty().withMessage("FAQ question must be provided"),
  body("faqs.*.answer").optional().isString().trim().notEmpty().withMessage("FAQ answer must be provided"),
  body("meta_title").optional().isString().isLength({ max: 255 }),
  body("primary_cta_label").optional().isString().isLength({ max: 128 }),
];

router.post("/occasions", occasionValidators, validateRequest, async (req, res, next) => {
  try {
    const {
      title,
      slug,
      banner_heading,
      banner_content,
      banner_image_url,
      about_heading,
      about_content,
      gallery_images = [],
      faqs = [],
      meta_title = null,
      primary_cta_label = "Design Your Book",
    } = req.body;

    const normalizedSlug = slugifyValue(slug || title);
    await assertOccasionSlugUnique(normalizedSlug);
    const sanitizedGallery = sanitizeGallery(gallery_images);
    const sanitizedFaqs = sanitizeFaqs(faqs);

    const createdRow = await withTransaction(async (connection) => {
      const [result] = await connection.query(
        `
          INSERT INTO occasion_pages
            (title, slug, banner_heading, banner_content, banner_image_url, about_heading, about_content, meta_title, primary_cta_label)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [title, normalizedSlug, banner_heading, banner_content, banner_image_url, about_heading, about_content, meta_title, primary_cta_label]
      );
      const occasionId = result.insertId;

      for (const [index, imageUrl] of sanitizedGallery.entries()) {
        await connection.query(
          `
            INSERT INTO occasion_gallery_images (occasion_id, image_url, display_order)
            VALUES (?, ?, ?)
          `,
          [occasionId, imageUrl, index]
        );
      }

      for (const [index, faq] of sanitizedFaqs.entries()) {
        await connection.query(
          `
            INSERT INTO occasion_faqs (occasion_id, question, answer, display_order)
            VALUES (?, ?, ?, ?)
          `,
          [occasionId, faq.question, faq.answer, index]
        );
      }

      const [[row]] = await connection.query(
        `
          SELECT id, title, slug, banner_heading, banner_content, banner_image_url, about_heading, about_content, meta_title, primary_cta_label, created_at, updated_at
          FROM occasion_pages
          WHERE id = ?
        `,
        [occasionId]
      );
      return row;
    });

    const [occasion] = await attachOccasionRelations([createdRow]);
    res.status(201).json(occasion);
  } catch (error) {
    if (error.statusCode === 409) {
      res.status(409).json({ message: error.message });
    } else {
      next(error);
    }
  }
});

router.put(
  "/occasions/:id",
  [param("id").isInt({ min: 1 }), ...occasionValidators],
  validateRequest,
  async (req, res, next) => {
    try {
      const occasionId = Number(req.params.id);
      const [[existing]] = await pool.query(
        `
          SELECT id, title, slug, banner_heading, banner_content, banner_image_url, about_heading, about_content, meta_title, primary_cta_label
          FROM occasion_pages
          WHERE id = ?
        `,
        [occasionId]
      );
      if (!existing) {
        return res.status(404).json({ message: "Occasion not found" });
      }

      const {
        title,
        slug,
        banner_heading,
        banner_content,
        banner_image_url,
        about_heading,
        about_content,
        gallery_images = [],
        faqs = [],
        meta_title = null,
        primary_cta_label = existing.primary_cta_label,
      } = req.body;

      const normalizedSlug = slugifyValue(slug || title || existing.title);
      if (normalizedSlug !== existing.slug) {
        await assertOccasionSlugUnique(normalizedSlug, occasionId);
      }

      const sanitizedGallery = sanitizeGallery(gallery_images);
      const sanitizedFaqs = sanitizeFaqs(faqs);

      await withTransaction(async (connection) => {
        await connection.query(
          `
            UPDATE occasion_pages
            SET title = ?, slug = ?, banner_heading = ?, banner_content = ?, banner_image_url = ?, about_heading = ?, about_content = ?, meta_title = ?, primary_cta_label = ?
            WHERE id = ?
          `,
          [title, normalizedSlug, banner_heading, banner_content, banner_image_url, about_heading, about_content, meta_title, primary_cta_label, occasionId]
        );

        await connection.query("DELETE FROM occasion_gallery_images WHERE occasion_id = ?", [occasionId]);
        await connection.query("DELETE FROM occasion_faqs WHERE occasion_id = ?", [occasionId]);

        for (const [index, imageUrl] of sanitizedGallery.entries()) {
          await connection.query(
            `
              INSERT INTO occasion_gallery_images (occasion_id, image_url, display_order)
              VALUES (?, ?, ?)
            `,
            [occasionId, imageUrl, index]
          );
        }

        for (const [index, faq] of sanitizedFaqs.entries()) {
          await connection.query(
            `
              INSERT INTO occasion_faqs (occasion_id, question, answer, display_order)
              VALUES (?, ?, ?, ?)
            `,
            [occasionId, faq.question, faq.answer, index]
          );
        }
      });

      const [rows] = await pool.query(
        `
          SELECT id, title, slug, banner_heading, banner_content, banner_image_url, about_heading, about_content, meta_title, primary_cta_label, created_at, updated_at
          FROM occasion_pages
          WHERE id = ?
        `,
        [occasionId]
      );
      const [occasion] = await attachOccasionRelations(rows);
      res.json(occasion);
    } catch (error) {
      if (error.statusCode === 409) {
        res.status(409).json({ message: error.message });
      } else {
        next(error);
      }
    }
  }
);

router.delete(
  "/occasions/:id",
  [param("id").isInt({ min: 1 })],
  validateRequest,
  async (req, res, next) => {
    try {
      const occasionId = Number(req.params.id);
      const [result] = await pool.query("DELETE FROM occasion_pages WHERE id = ?", [occasionId]);
      if (!result.affectedRows) {
        return res.status(404).json({ message: "Occasion not found" });
      }
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
