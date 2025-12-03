const PACKAGE_PRICES: Record<number, number> = {
  20: 2999,
  30: 3799,
  40: 4499,
  50: 5199,
};

const ADDITIONAL_PAGE_PRICE = 60;

const AVAILABLE_PACKAGE_OPTIONS = Object.keys(PACKAGE_PRICES)
  .map(Number)
  .sort((a, b) => a - b);

export const ALBUM_ADDITIONAL_PAGE_PRICE = ADDITIONAL_PAGE_PRICE;

export const calculateAlbumPrice = (totalPages: number): number => {
  if (AVAILABLE_PACKAGE_OPTIONS.length === 0) {
    return 0;
  }
  const minimumPages = AVAILABLE_PACKAGE_OPTIONS[0];
  const normalizedPages = Math.max(totalPages, minimumPages);
  const basePages = AVAILABLE_PACKAGE_OPTIONS.reduce((matched, option) => {
    if (option <= normalizedPages) {
      return option;
    }
    return matched;
  }, minimumPages);
  const basePrice = PACKAGE_PRICES[basePages] ?? PACKAGE_PRICES[minimumPages];
  const extraPages = Math.max(0, normalizedPages - basePages);
  const total = basePrice + extraPages * ADDITIONAL_PAGE_PRICE;
  return Number(total.toFixed(2));
};
