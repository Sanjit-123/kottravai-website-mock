export interface StorefrontProduct {
  product_id: string;
  product_name: string;
  category: string;
  subcategory: string;
  selling_price: number;
  original_price: number | null;
  discount_percentage: number | null;
  short_description: string;
  full_description: string;
  product_images: string[];
  product_url: string;
  availability_status: string;
  sku: string;
}

export interface StorefrontCategory {
  name: string;
  slug: string;
  parent_category: string | null;
  displayed_product_count: number;
}

export interface TriggerOrderPayload {
  externalOrderRef?: string;
  orderType: 'individual' | 'bulk';
  confirmImmediately?: boolean;
  createQuotation?: boolean;
  paidAmount?: number;
  paymentMethod?: 'upi' | 'bank_transfer' | 'cash' | 'cheque';
  customer: {
    name: string;
    type?: 'individual' | 'retail' | 'wholesaler' | 'corporate' | 'ecommerce' | 'government' | 'exporter';
    contactPerson?: string;
    email?: string;
    phone: string;
    address: string;
    city?: string;
    state?: string;
    gstNumber?: string;
  };
  product: {
    sku: string;
    name: string;
    category?: string;
    subcategory?: string;
    unitPrice: number;
    imageUrl?: string;
    description?: string;
  };
  quantity: number;
  unitPrice?: number;
  deliveryDeadline?: string;
  deliveryLocation: string;
  specifications?: string;
  qualityRequirements?: string;
  packagingRequirements?: string;
  paymentTerms?: string;
  advancePaymentRequired?: number;
  specialInstructions?: string;
}
