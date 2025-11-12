const BASE_PRICE = 1699;
const EXTRA_PAGE_PRICE = 150;
const INCLUDED_PAGES = 20;

export const calculateAlbumPrice = (totalPages: number): number => {
  const extraPages = Math.max(0, totalPages - INCLUDED_PAGES);
  const total = BASE_PRICE + extraPages * EXTRA_PAGE_PRICE;
  return Number(total.toFixed(2));
};
