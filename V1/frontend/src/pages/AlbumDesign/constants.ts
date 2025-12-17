import coverImage from '../../assets/1.jpg';

export const coverColors = [
  
  '#ffffff',
  '#f2efeb',
  '#fcc0c5',
  '#edb8cf',
  '#d5e597',
  '#c8d9ee', 
  '#b99cc8',
  '#7564ab',
  '#c8713c',
  '#1848a0',
];

export const lightCoverFontColors = ['#b99cc8', '#7564ab', '#c8713c', '#1848a0',];
export const darkCoverFontColors = ['#ffffff', '#f2efeb', '#fcc0c5', '#edb8cf', '#d5e597', '#c8d9ee'];

export type FontOption = {
  label: string;
  fontFamily: string;
};

export const fontOptions: FontOption[] = [
  {
    label: 'Canyon',
    fontFamily: "'Buffalo', cursive",
  },
  {
    label: 'Moon',
    fontFamily: "'Luna', cursive",
  },
  // {
  //   label: 'Rova',
  //   fontFamily: "'Rumba', cursive",
  // },
  {
    label: 'Ember',
    fontFamily: "'Candal', cursive",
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

export const defaultCover = coverImage;

export const MIN_PHOTOS = 5;
export const MAX_PHOTOS = 75;
