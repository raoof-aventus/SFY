export type ViewMode = 'large' | 'small' | 'list';

export interface UploadedImage {
  id: string;
  image_url: string;
  file_name: string;
}

export type CartItem = {
  id: string;
  title: string;
  subtitle: string;
  color: string;
  size: string;
  format: string;
  price: number;
  compareAtPrice?: number;
  quantity: number;
  image?: string;
  personalization?: string;
};

export type CheckoutFormData = {
  email: string;
  subscribeEmail: boolean;
  country: string;
  firstName: string;
  lastName: string;
  address: string;
  apartment: string;
  city: string;
  state: string;
  postalCode: string;
  phone: string;
  saveForNextTime: boolean;
  textUpdates: boolean;
  paymentMethod: 'card' | 'cashfree';
  cardNumber: string;
  cardExpiry: string;
  cardCvv: string;
  cardName: string;
  billingMatchesShipping: boolean;
  discountCode?: string;
};
