import type {
  AddonOption,
  Category,
  CustomizationGroup,
  MenuItem,
  OrderRecord,
  PromoCode,
  StoreSettings,
} from "@/types/database";

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  store_name: "Eats&Treats",
  city: "Delhi",
  is_open: true,
  estimated_delivery_minutes: 30,
  delivery_fee_paise: 4000, // ₹40
  min_order_paise: 19900, // ₹199
  tax_percent: 5,
};

export const INITIAL_PROMO_CODES: PromoCode[] = [
  { code: "DELHI20", discount_type: "percent", discount_value: 20, min_order_paise: 49900, is_active: true },
  { code: "EATS100", discount_type: "flat", discount_value: 10000, min_order_paise: 59900, is_active: true },
  { code: "FIRST50", discount_type: "flat", discount_value: 5000, min_order_paise: 29900, is_active: true },
];

export const MOCK_CATEGORIES: Category[] = [
  { id: "cat-starters", name: "Starters", slug: "starters", image_url: null, sort_order: 1, is_active: true },
  { id: "cat-mains", name: "Mains", slug: "mains", image_url: null, sort_order: 2, is_active: true },
  { id: "cat-sweets", name: "Sweets & Desserts", slug: "sweets", image_url: null, sort_order: 3, is_active: true },
  { id: "cat-drinks", name: "Drinks", slug: "drinks", image_url: null, sort_order: 4, is_active: true },
];

const SPICE_GROUP: CustomizationGroup = {
  id: "spice",
  title: "Spice Level",
  required: true,
  choices: [
    { id: "mild", label: "Mild & Aromatic", priceDeltaPaise: 0 },
    { id: "medium", label: "Delhi Classic", priceDeltaPaise: 0 },
    { id: "fiery", label: "Extra Fiery", priceDeltaPaise: 0 },
  ],
};

const PORTION_GROUP: CustomizationGroup = {
  id: "portion",
  title: "Portion Size",
  required: true,
  choices: [
    { id: "regular", label: "Regular (Serves 1)", priceDeltaPaise: 0 },
    { id: "jumbo", label: "Royal Handi (Serves 2)", priceDeltaPaise: 18000 },
  ],
};

const BREAD_GROUP: CustomizationGroup = {
  id: "bread",
  title: "Accompaniment",
  required: true,
  choices: [
    { id: "butter-naan", label: "2x Butter Naan", priceDeltaPaise: 0 },
    { id: "garlic-naan", label: "2x Roasted Garlic Naan", priceDeltaPaise: 3000 },
    { id: "jeera-rice", label: "Saffron Jeera Rice", priceDeltaPaise: 4000 },
  ],
};

const SAVORY_ADDONS: AddonOption[] = [
  { id: "addon-raita", label: "Roasted Boondi Raita", pricePaise: 4500 },
  { id: "addon-chutney", label: "Mint & Tamarind Chutney Duo", pricePaise: 2500 },
  { id: "addon-cheese", label: "Extra Amul Butter & Cheese", pricePaise: 5500 },
  { id: "addon-laccha", label: "Masala Laccha Onion", pricePaise: 2000 },
];

const SWEET_SIZE_GROUP: CustomizationGroup = {
  id: "box-size",
  title: "Box Size",
  required: true,
  choices: [
    { id: "250g", label: "250g Tasting Box", priceDeltaPaise: 0 },
    { id: "500g", label: "500g Celebration Box", priceDeltaPaise: 24000 },
    { id: "1kg", label: "1kg Royal Gift Box", priceDeltaPaise: 48000 },
  ],
};

const SWEET_ADDONS: AddonOption[] = [
  { id: "addon-rabri", label: "Warm Kesar Rabri Drizzle", pricePaise: 6000 },
  { id: "addon-pista", label: "Extra Roasted Pistachios", pricePaise: 4500 },
];

const DRINK_SIZE_GROUP: CustomizationGroup = {
  id: "glass-size",
  title: "Serving Size",
  required: true,
  choices: [
    { id: "350ml", label: "Kulhad Classic (350ml)", priceDeltaPaise: 0 },
    { id: "500ml", label: "Tall Pitcher (500ml)", priceDeltaPaise: 5000 },
  ],
};

const DRINK_ADDONS: AddonOption[] = [
  { id: "addon-malai", label: "Extra Malai Cream Top", pricePaise: 3000 },
  { id: "addon-sabja", label: "Soaked Basil Seeds (Sabja)", pricePaise: 2000 },
];

export const MOCK_MENU_ITEMS: MenuItem[] = [
  // STARTERS (3)
  {
    id: "item-1",
    category_id: "cat-starters",
    name: "Old Delhi Tandoori Chicken Tikka",
    description: "Char-grilled boneless chicken marinated in Kashmiri chili, hung curd, and roasted cumin over glowing coal.",
    price_paise: 34900,
    image_url: "/images/old-delhi-tandoori-chicken-tikka.jpeg",
    dietary: "non-veg",
    is_spicy: true,
    is_available: true,
    is_featured: true,
    prep_time_minutes: 18,
    rating: 4.9,
    tags: ["Bestseller", "Tandoor-Fired"],
    accentColor: "#FF5500",
    customization_groups: [PORTION_GROUP, SPICE_GROUP],
    addons: SAVORY_ADDONS,
  },
  {
    id: "item-2",
    category_id: "cat-starters",
    name: "Smoked Malai Paneer Tikka",
    description: "Velvety cottage cheese cubes glazed with cardamom cream, charred bell peppers, and black salt.",
    price_paise: 31900,
    image_url: "/images/smoked-malai-paneer-tikka.jpg",
    dietary: "veg",
    is_spicy: false,
    is_available: true,
    is_featured: true,
    prep_time_minutes: 15,
    rating: 4.8,
    tags: ["Bestseller", "Charcoal"],
    accentColor: "#F59E0B",
    customization_groups: [PORTION_GROUP, SPICE_GROUP],
    addons: SAVORY_ADDONS,
  },
  {
    id: "item-3",
    category_id: "cat-starters",
    name: "Purani Dilli Crispy Samosa Chaat",
    description: "Flaky Punjabi samosas crushed with spiced chickpeas, chilled yogurt, pomegranate, and tangy chutneys.",
    price_paise: 18900,
    image_url: "/images/purani-dilli-crispy-samosa-chaat.jpeg",
    dietary: "veg",
    is_spicy: true,
    is_available: true,
    is_featured: false,
    prep_time_minutes: 12,
    rating: 4.7,
    tags: ["Street Classic"],
    accentColor: "#EA580C",
    customization_groups: [SPICE_GROUP],
    addons: SAVORY_ADDONS,
  },

  // MAINS (4)
  {
    id: "item-4",
    category_id: "cat-mains",
    name: "Royal Dum Chicken Biryani",
    description: "Slow-sealed copper handi biryani layered with aged Dehraduni basmati, saffron milk, caramelized onions, and succulent chicken.",
    price_paise: 42900,
    image_url: "/images/royal-dum-chicken-biryani.jpeg",
    dietary: "non-veg",
    is_spicy: true,
    is_available: true,
    is_featured: true,
    prep_time_minutes: 25,
    rating: 4.9,
    tags: ["Signature", "Handi Dum"],
    accentColor: "#FF5500",
    customization_groups: [PORTION_GROUP, SPICE_GROUP],
    addons: SAVORY_ADDONS,
  },
  {
    id: "item-5",
    category_id: "cat-mains",
    name: "Moti Mahal Style Butter Chicken",
    description: "Tandoor-charred chicken simmered in a rich velvety tomato-cashew makhani gravy finished with kasuri methi.",
    price_paise: 44900,
    image_url: "/images/moti-mahal-style-butter-chicken.jpg",
    dietary: "non-veg",
    is_spicy: false,
    is_available: true,
    is_featured: true,
    prep_time_minutes: 22,
    rating: 4.9,
    tags: ["Delhi Icon"],
    accentColor: "#FF6B1A",
    customization_groups: [BREAD_GROUP, SPICE_GROUP],
    addons: SAVORY_ADDONS,
  },
  {
    id: "item-6",
    category_id: "cat-mains",
    name: "24-Hour Slow-Simmered Dal Makhani",
    description: "Whole black urad lentils slow-cooked overnight on dying embers with white butter, ginger juliennes, and cream.",
    price_paise: 32900,
    image_url: "/images/24-hour-slow-simmered-dal-makhani.jpeg",
    dietary: "veg",
    is_spicy: false,
    is_available: true,
    is_featured: false,
    prep_time_minutes: 18,
    rating: 4.8,
    tags: ["House Special"],
    accentColor: "#D97706",
    customization_groups: [BREAD_GROUP, SPICE_GROUP],
    addons: SAVORY_ADDONS,
  },
  {
    id: "item-7",
    category_id: "cat-mains",
    name: "Subz Nizami Handi",
    description: "Seasonal vegetables and jackfruit simmered in a fragrant coconut-saffron gravy with toasted whole spices.",
    price_paise: 29900,
    image_url: "/images/handi.jpg",
    dietary: "vegan",
    is_spicy: true,
    is_available: true,
    is_featured: false,
    prep_time_minutes: 20,
    rating: 4.6,
    tags: ["Plant-Based"],
    accentColor: "#16A34A",
    customization_groups: [
      {
        id: "vegan-bread",
        title: "Accompaniment",
        required: true,
        choices: [
          { id: "tandoori-roti", label: "2x Whole Wheat Tandoori Roti", priceDeltaPaise: 0 },
          { id: "steamed-basmati", label: "Steamed Basmati Rice", priceDeltaPaise: 2000 },
        ],
      },
      SPICE_GROUP,
    ],
    addons: [
      { id: "addon-chutney", label: "Mint & Tamarind Chutney Duo", pricePaise: 2500 },
      { id: "addon-laccha", label: "Masala Laccha Onion", pricePaise: 2000 },
    ],
  },

  // SWEETS & DESSERTS (3)
  {
    id: "item-8",
    category_id: "cat-sweets",
    name: "Saffron Pistachio Gulab Jamun",
    description: "Melt-in-mouth khoya dumplings soaked in warm rose-cardamom syrup, crowned with slivered Iranian pistachios.",
    price_paise: 17900,
    image_url: "/images/saffron-pistachio-gulab-jamun.jpeg",
    dietary: "veg",
    is_spicy: false,
    is_available: true,
    is_featured: true,
    prep_time_minutes: 10,
    rating: 4.9,
    tags: ["Warm Dessert"],
    accentColor: "#F59E0B",
    customization_groups: [SWEET_SIZE_GROUP],
    addons: SWEET_ADDONS,
  },
  {
    id: "item-9",
    category_id: "cat-sweets",
    name: "Chandni Chowk Desi Ghee Jalebi",
    description: "Crisp golden spirals fried in pure A2 desi ghee and dipped in saffron-infused sugar syrup.",
    price_paise: 19900,
    image_url: "/images/chandni-chowk-desi-ghee-jalebi.jpeg",
    dietary: "veg",
    is_spicy: false,
    is_available: true,
    is_featured: false,
    prep_time_minutes: 12,
    rating: 4.8,
    tags: ["Pure Ghee"],
    accentColor: "#F97316",
    customization_groups: [SWEET_SIZE_GROUP],
    addons: SWEET_ADDONS,
  },
  {
    id: "item-10",
    category_id: "cat-sweets",
    name: "Royal Kesar Rasmalai",
    description: "Delicate poached chenna discs steeped in chilled saffron-cardamom thickened milk.",
    price_paise: 21900,
    image_url: "/images/royal-kesar-rasmalai.jpeg",
    dietary: "veg",
    is_spicy: false,
    is_available: true,
    is_featured: false,
    prep_time_minutes: 8,
    rating: 4.9,
    tags: ["Chilled Classic"],
    accentColor: "#EAB308",
    customization_groups: [SWEET_SIZE_GROUP],
    addons: SWEET_ADDONS,
  },

  // DRINKS (2)
  {
    id: "item-11",
    category_id: "cat-drinks",
    name: "Alphonso Mango Kesariya Lassi",
    description: "Churned clay-pot dahi blended with Alphonso mango pulp, Kashmiri saffron, and toasted almond flakes.",
    price_paise: 14900,
    image_url: "/images/alphonso-mango-kesariya-lassi.jpeg",
    dietary: "veg",
    is_spicy: false,
    is_available: true,
    is_featured: true,
    prep_time_minutes: 6,
    rating: 4.9,
    tags: ["Kulhad Served"],
    accentColor: "#F59E0B",
    customization_groups: [DRINK_SIZE_GROUP],
    addons: DRINK_ADDONS,
  },
  {
    id: "item-12",
    category_id: "cat-drinks",
    name: "Old Delhi Spiced Masala Shikanji",
    description: "Zesty kagzi limeade infused with roasted cumin, black salt, fresh mint, and crushed ice.",
    price_paise: 11900,
    image_url: "/images/old-delhi-spiced-masala-shikanji.jpeg",
    dietary: "vegan",
    is_spicy: false,
    is_available: true,
    is_featured: false,
    prep_time_minutes: 5,
    rating: 4.7,
    tags: ["Refreshing", "Vegan"],
    accentColor: "#10B981",
    customization_groups: [DRINK_SIZE_GROUP],
    addons: [{ id: "addon-sabja", label: "Soaked Basil Seeds (Sabja)", pricePaise: 2000 }],
  },
];

export const INITIAL_DEMO_ORDERS: OrderRecord[] = [
  {
    id: "ord-demo-101",
    order_number: "ET-4821",
    fulfillment_type: "delivery",
    scheduled_slot: "ASAP (25-35 min)",
    payment_method: "razorpay",
    payment_status: "paid",
    status: "preparing",
    subtotal_paise: 77800,
    discount_paise: 0,
    delivery_fee_paise: 4000,
    tax_paise: 3890,
    total_paise: 85690,
    customer_name: "Aarav Sharma",
    customer_phone: "+91 98110 00101",
    delivery_address: "Block C, Greater Kailash I, Delhi",
    notes: "Please include extra mint chutney.",
    items: [
      {
        cartItemId: "demo-1",
        item: MOCK_MENU_ITEMS[3],
        quantity: 1,
        selectedOptions: [
          { groupId: "portion", groupTitle: "Portion Size", choiceId: "regular", choiceLabel: "Regular (Serves 1)", priceDeltaPaise: 0 },
          { groupId: "spice", groupTitle: "Spice Level", choiceId: "medium", choiceLabel: "Delhi Classic", priceDeltaPaise: 0 },
        ],
        selectedAddons: [{ id: "addon-raita", label: "Roasted Boondi Raita", pricePaise: 4500 }],
        unitPricePaise: 47400,
      },
      {
        cartItemId: "demo-2",
        item: MOCK_MENU_ITEMS[1],
        quantity: 1,
        selectedOptions: [
          { groupId: "portion", groupTitle: "Portion Size", choiceId: "regular", choiceLabel: "Regular (Serves 1)", priceDeltaPaise: 0 },
          { groupId: "spice", groupTitle: "Spice Level", choiceId: "mild", choiceLabel: "Mild & Aromatic", priceDeltaPaise: 0 },
        ],
        selectedAddons: [],
        unitPricePaise: 31900,
      },
    ],
    created_at: new Date(Date.now() - 8 * 60 * 1000).toISOString(),
  },
];

export function formatINR(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}
