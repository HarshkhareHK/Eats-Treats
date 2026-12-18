export type OrderStatus =
  | "received"
  | "preparing"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type DietaryType = "veg" | "non-veg" | "vegan";
export type FulfillmentType = "delivery" | "pickup";
export type PaymentMethod = "gpay" | "razorpay" | "payu" | "cod";
export type UserRole = "customer" | "admin";

export interface CustomizationChoice {
  id: string;
  label: string;
  priceDeltaPaise: number;
}

export interface CustomizationGroup {
  id: string;
  title: string;
  required: boolean;
  choices: CustomizationChoice[];
}

export interface AddonOption {
  id: string;
  label: string;
  pricePaise: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface MenuItem {
  id: string;
  category_id: string;
  name: string;
  description: string;
  price_paise: number;
  image_url: string | null;
  model_url?: string | null;
  dietary: DietaryType;
  is_spicy: boolean;
  is_available: boolean;
  is_featured: boolean;
  prep_time_minutes: number;
  rating: number;
  tags: string[];
  accentColor?: string;
  customization_groups: CustomizationGroup[];
  addons: AddonOption[];
}

export interface SelectedOption {
  groupId: string;
  groupTitle: string;
  choiceId: string;
  choiceLabel: string;
  priceDeltaPaise: number;
}

export interface CartItem {
  cartItemId: string;
  item: MenuItem;
  quantity: number;
  selectedOptions: SelectedOption[];
  selectedAddons: AddonOption[];
  specialInstructions?: string;
  unitPricePaise: number;
}

export interface StoreSettings {
  store_name: string;
  city: string;
  is_open: boolean;
  estimated_delivery_minutes: number;
  delivery_fee_paise: number;
  min_order_paise: number;
  tax_percent: number;
}

export interface PromoCode {
  code: string;
  discount_type: "percent" | "flat";
  discount_value: number;
  min_order_paise: number;
  is_active: boolean;
}

export interface OrderRecord {
  id: string;
  user_id?: string | null;
  order_number: string;
  fulfillment_type: FulfillmentType;
  scheduled_slot: string;
  payment_method: PaymentMethod;
  payment_status: "pending" | "paid" | "failed";
  status: OrderStatus;
  subtotal_paise: number;
  discount_paise: number;
  delivery_fee_paise: number;
  tax_paise: number;
  total_paise: number;
  promo_code?: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  delivery_address?: string;
  notes?: string;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  payu_txnid?: string | null;
  payu_mihpayid?: string | null;
  items: CartItem[];
  created_at: string;
}
