export type Locale = "en" | "ar";

export interface LocalizedValue {
  en: string;
  ar: string;
}

export interface CategoryDTO {
  id: string;
  name: LocalizedValue;
  slug: string;
  description: LocalizedValue;
  image?: string;
  sortOrder: number;
}

export interface ProductColorDTO {
  name: LocalizedValue;
  hex: string;
  images?: string[];
}

export interface ProductVariantDTO {
  id: string;
  sku: string;
  color: string;
  colorHex?: string;
  size: string;
  stockQuantity: number;
  soldQuantity: number;
}

export interface ProductCustomOptionChoiceDTO {
  id: string;
  label: LocalizedValue;
  extraPrice: number;
}

export interface ProductCustomOptionGroupDTO {
  id: string;
  name: LocalizedValue;
  required: boolean;
  choices: ProductCustomOptionChoiceDTO[];
}

export interface ProductDTO {
  id: string;
  name: LocalizedValue;
  slug: string;
  description: LocalizedValue;
  sku: string;
  price: number;
  discountPrice: number | null;
  shippingPrice: number | null;
  images: string[];
  videos?: string[];
  category: CategoryDTO | null;
  sizes: string[];
  colors: ProductColorDTO[];
  variants: ProductVariantDTO[];
  customOptions: ProductCustomOptionGroupDTO[];
  stockQuantity: number;
  isActive: boolean;
  isFeatured: boolean;
  createdAt: string;
}

export interface StoreSettingsDTO {
  storeName: LocalizedValue;
  tagline: LocalizedValue;
  logoUrl?: string;
  currency: string;
  currencySymbol: LocalizedValue;
  timezone: string;
  invoicePrefix: string;
  customerCodePrefix: string;
  defaultShippingFee: number;
  freeShippingThreshold: number;
  defaultInvoiceLanguage: "en" | "ar";
  taxEnabled: boolean;
  taxRate: number;
  taxLabel: LocalizedValue;
  whatsappNumber: string;
  supportEmail: string;
  supportPhone: string;
  address: LocalizedValue;
  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
  whatsappUrl?: string;
  youtubeUrl?: string;
}

export interface CartSelectedOption {
  groupId: string;
  groupName: string;
  choiceId: string;
  choiceLabel: string;
  extraPrice: number;
}

export interface CartItem {
  productId: string;
  variantId?: string;
  slug: string;
  sku: string;
  name: LocalizedValue;
  image: string;
  size: string;
  color: string;
  colorHex: string;
  selectedOptions?: CartSelectedOption[];
  shippingPrice?: number | null;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
  maxStock: number;
}

export interface OrderDTO {
  orderNumber: string;
  customerCode: string;
  invoiceNumber?: string;
  guestInfo: {
    fullName: string;
    phone: string;
    whatsapp?: string;
    city: string;
    address: string;
    notes?: string;
  };
  items: Array<{
    productId: string;
    sku: string;
    slug: string;
    name: LocalizedValue;
    image?: string;
    size: string;
    color: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }>;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  status: string;
  paymentMethod: string;
  whatsappPrepared: boolean;
  whatsappMessagePreview: string;
  whatsappUrl: string;
  locale: Locale;
  createdAt: string;
}
