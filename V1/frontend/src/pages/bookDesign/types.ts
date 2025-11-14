export type RecipientType = 'CHILD' | 'ADULT' | '';
export type ImageType = 'ORIGINAL' | 'ANIME' | '';
export type BookSize = '8x8' | '10x10' | '';
export type PaymentMethod = 'COD' | 'ONLINE' | '';

export interface OrderData {
  recipientType: RecipientType;
  imageType: ImageType;
  ageGroup: number;
  recipientName: string;
  bookSize: BookSize;
  pages: number | null;
  coverColor: string;
  font: string;
  storyDescription: string;
  customTitle: string;
  customSubtitle: string;
  photos: File[];
  fullName: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  pincode: string;
  address: string;
  shippingSameAsBilling: boolean;
  paymentMethod: PaymentMethod | '';
}

export const createInitialOrderData = (): OrderData => ({
  recipientType: '',
  imageType: '',
  ageGroup: 0,
  recipientName: '',
  bookSize: '',
  pages: null,
  coverColor: '',
  font: '',
  storyDescription: '',
  customTitle: '',
  customSubtitle: '',
  photos: [],
  fullName: '',
  phone: '',
  email: '',
  city: '',
  state: '',
  pincode: '',
  address: '',
  shippingSameAsBilling: false,
  paymentMethod: '',
});

export const TOTAL_STEPS = 7;
