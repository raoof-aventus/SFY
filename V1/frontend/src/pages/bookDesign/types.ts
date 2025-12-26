import type { UploadAsset, SerializableAsset } from '../../types/media';

export type RecipientType = 'CHILD' | 'ADULT' | '';
export type ImageType = 'ORIGINAL' | 'ANIME' | '';
export type BookSize = '8x8' | '10x10' | '';
export type PaymentMethod = 'COD' | 'ONLINE' | '';

export type UploadedPhoto = UploadAsset;
export type SerializedPhoto = SerializableAsset;

export type TextPosition = {
  top: number;
  left: number;
};

export const defaultTitlePosition: TextPosition = {
  top: 36,
  left: 50,
};

export const defaultSubtitlePosition: TextPosition = {
  top: 58,
  left: 50,
};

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
  titlePosition: TextPosition;
  subtitlePosition: TextPosition;
  photos: UploadedPhoto[];
  fullName: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  pincode: string;
  address: string;
  shippingFullName: string;
  shippingPhone: string;
  shippingEmail: string;
  shippingCity: string;
  shippingState: string;
  shippingPincode: string;
  shippingAddress: string;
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
  titlePosition: { ...defaultTitlePosition },
  subtitlePosition: { ...defaultSubtitlePosition },
  photos: [],
  fullName: '',
  phone: '',
  email: '',
  city: '',
  state: '',
  pincode: '',
  address: '',
  shippingFullName: '',
  shippingPhone: '',
  shippingEmail: '',
  shippingCity: '',
  shippingState: '',
  shippingPincode: '',
  shippingAddress: '',
  shippingSameAsBilling: false,
  paymentMethod: '',
});

export const TOTAL_STEPS = 7;

export type UpdateOrderDataFn = (updates: Partial<OrderData> | ((previous: OrderData) => Partial<OrderData>)) => void;

export type BookSnapshotPhoto = SerializableAsset;

export interface BookSnapshot {
  coverColor?: string | null;
  font?: string | null;
  customTitle?: string | null;
  customSubtitle?: string | null;
  storyDescription?: string | null;
  photos?: BookSnapshotPhoto[] | null;
  [key: string]: unknown;
}
