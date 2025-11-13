export const coverColors = [
  '#ffffff',
  '#f4e4d7',
  '#f6d9ff',
  '#f5c6d7',
  '#d6d0f5',
  '#cde3b3',
  '#8cc4d4',
  '#0f7192',
  '#b18cff',
  '#f5c150',
  '#a9682d',
  '#017b87',
  '#006844',
  '#8b0e13',
  '#0c3a9e',
  '#0f3b2c',
  '#000000',
];

export type FontOption = {
  label: string;
  fontFamily: string;
};

export const fontOptions: FontOption[] = [
  {
    label: 'Cursive',
    fontFamily: '"Brush Script MT","Lucida Handwriting",cursive',
  },
  {
    label: 'Elegant',
    fontFamily: '"Playfair Display","Times New Roman",serif',
  },
  {
    label: 'Ember',
    fontFamily: '"Poppins","Helvetica Neue",sans-serif',
  },
  {
    label: 'Breeze',
    fontFamily: '"Comic Sans MS","Comic Sans",cursive',
  },
];

export const pageOptions = ['20 Pages', '30 Pages', '40 Pages', '50 Pages'];

const basePageFallback = 20;

const parseNumericSelection = (value: string) => {
  const numeric = parseInt(value.replace(/\D/g, ''), 10);
  if (Number.isFinite(numeric) && numeric > 0) {
    return numeric;
  }
  return basePageFallback;
};

export const getTotalPages = (selection: string) => {
  const base = parseNumericSelection(selection);
  return base;
};

export const defaultCover =
  'https://images.pexels.com/photos/2781814/pexels-photo-2781814.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop';

export const MIN_PHOTOS = 5;
export const MAX_PHOTOS = 75;
