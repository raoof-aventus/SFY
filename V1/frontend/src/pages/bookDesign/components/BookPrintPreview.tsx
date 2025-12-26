import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import type { BookSnapshot } from '../types';

const FONT_FAMILY_MAP: Record<string, string> = {
  Canyon: "'Buffalo', cursive",
  Moon: "'Luna', cursive",
  Ember: "'Candal', cursive",
};

const DEFAULT_FONT_FAMILY = "'Kanit', sans-serif";

const PAGE_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Buffalo&family=Luna&family=Candal&family=Kanit:wght@400;700&display=swap');

  .book-print-preview__wrapper {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.25rem;
    width: min(100%, 40rem);
  }

  .book-print-preview__pages {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 1.75rem;
    align-items: center;
  }

  .book-print-preview__page {
    width: 8in;
    height: 8in;
    border: 1px solid #cfcfcf;
    box-shadow: 0 18px 36px rgba(0, 0, 0, 0.18);
    page-break-after: always;
    background: #fff;
    display: flex;
    align-items: stretch;
    justify-content: center;
    position: relative;
    overflow: hidden;
    box-sizing: border-box;
  }

  .book-print-preview__page:last-of-type {
    page-break-after: auto;
  }

  .book-print-preview__page.front-cover,
  .book-print-preview__page.back-cover {
    color: var(--book-text-color);
  }

  .book-print-preview__front-content {
    width: 100%;
    padding: 1in;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 0.6rem;
  }

  .book-print-preview__front-content h1 {
    margin: 0;
    font-size: 2.4rem;
    letter-spacing: 0.15em;
    text-transform: uppercase;
  }

  .book-print-preview__front-content .subtitle {
    margin: 0;
    font-size: 1.2rem;
    letter-spacing: 0.25em;
    text-transform: uppercase;
  }

  .book-print-preview__brand {
    position: absolute;
    bottom: 0.6in;
    width: 100%;
    text-align: center;
    letter-spacing: 0.4em;
    font-size: 0.85rem;
    text-transform: uppercase;
    color: var(--book-text-color);
  }

  .book-print-preview__message-content {
    width: 100%;
    padding: 1in;
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .book-print-preview__message-content p {
    margin: 0;
    font-size: 1.35rem;
    line-height: 1.6;
    text-align: center;
    color: #111;
    white-space: pre-wrap;
  }

  .book-print-preview__image-wrapper {
    width: 100%;
    height: 100%;
    padding: 0.4in;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .book-print-preview__image-wrapper img {
    max-width: calc(100% - 0.2in);
    max-height: calc(100% - 0.2in);
    object-fit: contain;
  }

  @media print {
    body {
      background: #fff;
    }
    .book-print-preview__page {
      box-shadow: none;
      border: none;
    }
    .book-print-preview__pages {
      gap: 1rem;
    }
  }
`;

const normalizeHexColor = (value?: string | null): string => {
  if (!value) {
    return '#0f3a2b';
  }
  let normalized = value.trim();
  if (!normalized) {
    return '#0f3a2b';
  }
  if (!normalized.startsWith('#')) {
    normalized = `#${normalized}`;
  }
  const hexWithoutHash = normalized.slice(1);
  if (hexWithoutHash.length === 3) {
    normalized =
      '#' +
      hexWithoutHash
        .split('')
        .map((char) => `${char}${char}`)
        .join('');
  }
  if (/^#[0-9A-Fa-f]{6}$/.test(normalized)) {
    return normalized;
  }
  return '#0f3a2b';
};

const hexToRgb = (hex: string) => {
  const cleaned = hex.replace('#', '');
  return {
    r: parseInt(cleaned.slice(0, 2), 16),
    g: parseInt(cleaned.slice(2, 4), 16),
    b: parseInt(cleaned.slice(4, 6), 16),
  };
};

const isLightColor = (value?: string | null) => {
  const normalized = normalizeHexColor(value);
  const { r, g, b } = hexToRgb(normalized);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 180;
};

type BookPrintPreviewProps = {
  snapshot: BookSnapshot;
};

export function BookPrintPreview({ snapshot }: BookPrintPreviewProps) {
  const backgroundColor = normalizeHexColor(snapshot.coverColor);
  const fontFamily = FONT_FAMILY_MAP[snapshot.font ?? ''] ?? DEFAULT_FONT_FAMILY;
  const textColor = useMemo(() => (isLightColor(backgroundColor) ? '#111' : '#fff'), [backgroundColor]);
  const title = snapshot.customTitle?.trim() || 'Storiesforu';
  const subtitle = snapshot.customSubtitle?.trim();
  const message = snapshot.storyDescription?.trim() || 'Personalized message will appear here.';
  const imageUrls = useMemo(() => {
    const photos = Array.isArray(snapshot.photos) ? snapshot.photos : [];
    return photos
      .map((photo) => photo?.remoteUrl ?? photo?.url ?? '')
      .map((value) => value?.trim())
      .filter(Boolean);
  }, [snapshot.photos]);

  const containerStyle: CSSProperties & { "--book-text-color": string } = {
    fontFamily,
    "--book-text-color": textColor,
  };

  return (
    <div className="book-print-preview__wrapper" style={containerStyle}>
      <style>{PAGE_STYLE}</style>
      <div className="book-print-preview__pages">
        <section
          className="book-print-preview__page front-cover"
          style={{ backgroundColor }}
        >
          <div className="book-print-preview__front-content">
            <h1>{title}</h1>
            {subtitle && <p className="subtitle">{subtitle}</p>}
          </div>
          <div className="book-print-preview__brand">Storiesforu</div>
        </section>

        <section
          className="book-print-preview__page blank-page"
          style={{ backgroundColor }}
        />

        <section className="book-print-preview__page message-page">
          <div className="book-print-preview__message-content">
            <p>{message}</p>
          </div>
        </section>

        {imageUrls.map((src, index) => (
          <section
            key={`image-${index}`}
            className="book-print-preview__page image-page"
          >
            <div className="book-print-preview__image-wrapper">
              <img src={src} alt={`Story image ${index + 1}`} />
            </div>
          </section>
        ))}

        <section
          className="book-print-preview__page back-cover"
          style={{ backgroundColor }}
        >
          <div className="book-print-preview__brand">Storiesforu</div>
        </section>
      </div>
    </div>
  );
}

export default BookPrintPreview;
