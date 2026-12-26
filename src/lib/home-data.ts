export type BusinessCategory =
  | "All"
  | "Food & Drinks"
  | "Fashion"
  | "Bakery & Café"
  | "Beauty"
  | "Tech & Retail"
  | "Home & Gifts"
  | "Delivery";

export interface BusinessShowcase {
  id: string;
  title: string;
  category: Exclude<BusinessCategory, "All">;
  city: string;
  tagline: string;
  description: string;
  image: string;
  imageAlt: string;
  badge: string;
  sampleOrder: string;
  sampleTotalGhs: number;
  paymentTag: string;
  liveSlug?: string;
  items: { name: string; qty: number; priceGhs: number }[];
}

export interface GalleryMoment {
  id: string;
  title: string;
  category: string;
  caption: string;
  image: string;
  imageAlt: string;
  layoutClass: string;
  objectPosition?: string;
  accent: string;
}

export interface SimulatorProduct {
  id: string;
  name: string;
  note: string;
  priceGhs: number;
}

export interface SimulatorShop {
  id: string;
  name: string;
  category: string;
  city: string;
  image: string;
  imageAlt: string;
  accentClass: string;
  badgeClass: string;
  liveSlug?: string;
  defaultLandmark: string;
  products: SimulatorProduct[];
}

export interface WorkflowStep {
  id: string;
  number: string;
  title: string;
  summary: string;
  detail: string;
  image: string;
  imageAlt: string;
  statLabel: string;
  statValue: string;
  chipText: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const HERO_MEDIA = {
  primary: {
    src: "/images/hero-shopper.jpg",
    alt: "Smiling shopper holding colorful boutique shopping bags outdoors",
    label: "Effortless Shopping",
    sublabel: "Order from link, pay & smile",
  },
  tiles: [
    {
      id: "tile-food",
      src: "/images/biz-food-vendor.jpg",
      alt: "Smiling Ghanaian chef plating Jollof rice and grilled chicken",
      title: "Ama's Kitchen",
      category: "Food & Drinks",
      amount: "GHS 122.00",
    },
    {
      id: "tile-fashion",
      src: "/images/biz-fashion-boutique.jpg",
      alt: "Fashion boutique owner arranging colorful garments on a wooden rack",
      title: "Kente & Co.",
      category: "Fashion",
      amount: "GHS 280.00",
    },
    {
      id: "tile-delivery",
      src: "/images/biz-delivery-rider.jpg",
      alt: "Delivery rider beside a scooter holding a sealed takeout order bag",
      title: "Rider Dispatch",
      category: "East Legon",
      amount: "Order #042",
    },
  ],
};

export const MARQUEE_ITEMS = [
  "Food & Jollof Kitchens",
  "Fashion Boutiques",
  "Artisan Bakeries",
  "Beauty & Skincare",
  "Tech & Phone Shops",
  "Home & Gift Boutiques",
  "MTN MoMo & Telecel Cash",
  "Instant WhatsApp Receipts",
  "Zero Customer Login",
  "Rider-Ready Dispatch Notes",
];

export const SHOWCASE_CATEGORIES: BusinessCategory[] = [
  "All",
  "Food & Drinks",
  "Fashion",
  "Bakery & Café",
  "Beauty",
  "Tech & Retail",
  "Home & Gifts",
  "Delivery",
];

export const BUSINESS_SHOWCASES: BusinessShowcase[] = [
  {
    id: "amas-kitchen",
    title: "Ama's Kitchen",
    category: "Food & Drinks",
    city: "East Legon, Accra",
    tagline: "Home-style Ghanaian meals, paid & ready",
    description:
      "Replace chaotic lunchtime DMs with a visual menu link, live stock toggles, and upfront MoMo payment before the pot opens.",
    image: "/images/biz-food-vendor.jpg",
    imageAlt: "Smiling Ghanaian chef plating smoky Jollof rice with grilled chicken",
    badge: "Live Demo Store",
    sampleOrder: "2x Jollof & Chicken + Asaana",
    sampleTotalGhs: 122,
    paymentTag: "MTN MoMo",
    liveSlug: "amas-kitchen",
    items: [
      { name: "Jollof & Grilled Chicken", qty: 2, priceGhs: 55 },
      { name: "Large Asaana Drink", qty: 1, priceGhs: 12 },
    ],
  },
  {
    id: "kente-and-co",
    title: "Kente & Co. Boutique",
    category: "Fashion",
    city: "Osu, Accra",
    tagline: "Ready-to-wear drops & effortless pre-orders",
    description:
      "Let shoppers pick sizes and reserve pieces directly from your WhatsApp status link with instant digital receipts.",
    image: "/images/biz-fashion-boutique.jpg",
    imageAlt: "Smiling fashion boutique owner arranging dresses on a wooden rack",
    badge: "Template Preview",
    sampleOrder: "1x Linen Wrap Dress + Tote",
    sampleTotalGhs: 280,
    paymentTag: "Card",
    items: [
      { name: "Tailored Linen Wrap Dress", qty: 1, priceGhs: 215 },
      { name: "Woven Market Tote", qty: 1, priceGhs: 65 },
    ],
  },
  {
    id: "sweet-crumb",
    title: "Sweet Crumb Bakery",
    category: "Bakery & Café",
    city: "Airport Residential",
    tagline: "Fresh morning bakes & chilled hibiscus",
    description:
      "Organize same-day pastry boxes, drinks, and pickup slots cleanly so your morning rush never misses a paid item.",
    image: "/images/biz-bakery-cafe.jpg",
    imageAlt: "Cheerful bakery owner standing behind counter with croissants and iced drinks",
    badge: "Template Preview",
    sampleOrder: "1x Croissant Box + 2x Sobolo",
    sampleTotalGhs: 96,
    paymentTag: "Telecel Cash",
    items: [
      { name: "Golden Croissant Box (4pc)", qty: 1, priceGhs: 72 },
      { name: "Chilled Sobolo Bottle", qty: 2, priceGhs: 12 },
    ],
  },
  {
    id: "sheaglow-beauty",
    title: "Sheaglow Botanicals",
    category: "Beauty",
    city: "Cantonments, Accra",
    tagline: "Whipped shea care & curated gift sets",
    description:
      "Showcase clean product bundles, track remaining jar stock, and send polished receipts buyers love to forward.",
    image: "/images/biz-beauty-skincare.jpg",
    imageAlt: "Skincare entrepreneur arranging amber glass serum bottles and shea butter jars",
    badge: "Template Preview",
    sampleOrder: "1x Glow Serum + Shea Butter",
    sampleTotalGhs: 165,
    paymentTag: "MTN MoMo",
    items: [
      { name: "Botanical Glow Serum", qty: 1, priceGhs: 95 },
      { name: "Whipped Shea Jar (250g)", qty: 1, priceGhs: 70 },
    ],
  },
  {
    id: "pulse-gadgets",
    title: "Pulse Gadgets & Tech",
    category: "Tech & Retail",
    city: "Circle, Accra",
    tagline: "Genuine accessories with verifiable receipts",
    description:
      "Give every phone accessory and gadget purchase a clean numbered receipt with item breakdowns and payment verification.",
    image: "/images/biz-electronics-shop.jpg",
    imageAlt: "Friendly electronics shop owner handing a boxed accessory bag to a customer",
    badge: "Template Preview",
    sampleOrder: "1x Fast Charger + Earbuds",
    sampleTotalGhs: 340,
    paymentTag: "Card",
    items: [
      { name: "USB-C 65W Fast Charger", qty: 1, priceGhs: 150 },
      { name: "Wireless Studio Earbuds", qty: 1, priceGhs: 190 },
    ],
  },
  {
    id: "sika-home",
    title: "Sika Home & Living",
    category: "Home & Gifts",
    city: "Labone, Accra",
    tagline: "Handpicked ceramics, linens & curated gifts",
    description:
      "Turn walk-in favorites and repeat DM inquiries into a polished online catalog with kraft pickup prep and instant digital receipts.",
    image: "/images/biz-vendor-counter.jpg",
    imageAlt: "Two smiling small business owners standing behind a sunlit homeware shop counter with kraft bags and a tablet",
    badge: "Template Preview",
    sampleOrder: "1x Ceramic Vase + Linen Set",
    sampleTotalGhs: 195,
    paymentTag: "MTN MoMo",
    items: [
      { name: "Speckled Ceramic Vase", qty: 1, priceGhs: 120 },
      { name: "Handwoven Linen Napkin Set", qty: 1, priceGhs: 75 },
    ],
  },
  {
    id: "swift-dispatch",
    title: "SwiftRider Dispatch",
    category: "Delivery",
    city: "Accra & Kumasi",
    tagline: "One-tap rider notes with landmark details",
    description:
      "Copy ready-made dispatch strings showing order number, customer phone, and exact landmark directions directly to WhatsApp.",
    image: "/images/biz-delivery-rider.jpg",
    imageAlt: "Smiling courier beside a scooter holding a sealed kraft paper takeout bag",
    badge: "Built-In Feature",
    sampleOrder: "Order #042 · Main Gate, East Legon",
    sampleTotalGhs: 122,
    paymentTag: "Paid Upfront",
    liveSlug: "amas-kitchen",
    items: [
      { name: "Jollof & Grilled Chicken", qty: 2, priceGhs: 55 },
      { name: "Large Asaana Drink", qty: 1, priceGhs: 12 },
    ],
  },
  {
    id: "happy-buyers",
    title: "Everyday Loyal Buyers",
    category: "Fashion",
    city: "Takoradi & Beyond",
    tagline: "Shop in seconds, no passwords required",
    description:
      "Customers open your link from Instagram or WhatsApp status, tap their items, pay with Mobile Money, and receive their receipt link immediately.",
    image: "/images/biz-happy-customer.jpg",
    imageAlt: "Smiling young woman at an outdoor cafe with shopping bags checking her phone",
    badge: "Customer Experience",
    sampleOrder: "Instant digital receipt on phone",
    sampleTotalGhs: 95,
    paymentTag: "Telecel Cash",
    items: [
      { name: "Weekend Gift Bundle", qty: 1, priceGhs: 95 },
    ],
  },
];

export const SIMULATOR_SHOPS: SimulatorShop[] = [
  {
    id: "amas",
    name: "Ama's Kitchen",
    category: "Food & Drinks",
    city: "East Legon",
    image: "/images/biz-food-vendor.jpg",
    imageAlt: "Ama plating smoky Jollof rice and chicken",
    accentClass: "from-[#111111] to-[#262626]",
    badgeClass: "bg-[#FFF1E8] text-[#FF5C00] ring-[#FF5C00]/25",
    liveSlug: "amas-kitchen",
    defaultLandmark: "Main Gate, East Legon. Near the big tree",
    products: [
      { id: "jollof", name: "Jollof & Grilled Chicken", note: "Smoky party jollof", priceGhs: 55 },
      { id: "waakye", name: "Waakye Special", note: "Wele, egg, shito & gari", priceGhs: 45 },
      { id: "asaana", name: "Large Asaana Drink", note: "Chilled maize drink", priceGhs: 12 },
      { id: "kelewele", name: "Kelewele", note: "Spicy fried plantain", priceGhs: 15 },
    ],
  },
  {
    id: "kente",
    name: "Kente & Co.",
    category: "Fashion",
    city: "Osu",
    image: "/images/biz-fashion-boutique.jpg",
    imageAlt: "Fashion boutique rack with curated dresses",
    accentClass: "from-amber-600 to-orange-700",
    badgeClass: "bg-amber-50 text-amber-800 ring-amber-200",
    defaultLandmark: "Oxford Street, opposite the bookshop",
    products: [
      { id: "dress", name: "Linen Wrap Dress", note: "Breathable cotton blend", priceGhs: 215 },
      { id: "shirt", name: "Tailored Ankara Shirt", note: "Slim fit · Size M–XL", priceGhs: 140 },
      { id: "tote", name: "Woven Market Tote", note: "Hand-finished handles", priceGhs: 65 },
      { id: "scarf", name: "Silk Head Scarf", note: "Multi-pattern print", priceGhs: 45 },
    ],
  },
  {
    id: "bakery",
    name: "Sweet Crumb",
    category: "Bakery & Café",
    city: "Airport",
    image: "/images/biz-bakery-cafe.jpg",
    imageAlt: "Baker preparing takeout box at sunlit café counter",
    accentClass: "from-rose-600 to-amber-700",
    badgeClass: "bg-rose-50 text-rose-700 ring-rose-200",
    defaultLandmark: "Marina Mall entrance, pickup bay 2",
    products: [
      { id: "croissant", name: "Croissant Box (4pc)", note: "Baked fresh at 7 AM", priceGhs: 72 },
      { id: "cake", name: "Vanilla Celebration Cake", note: "6-inch buttercream", priceGhs: 185 },
      { id: "sobolo", name: "Chilled Sobolo (500ml)", note: "Spiced hibiscus drink", priceGhs: 12 },
      { id: "meatpie", name: "Beef Meat Pie (3pc)", note: "Flaky golden crust", priceGhs: 38 },
    ],
  },
  {
    id: "beauty",
    name: "Sheaglow",
    category: "Beauty",
    city: "Cantonments",
    image: "/images/biz-beauty-skincare.jpg",
    imageAlt: "Skincare bottles and whipped shea jars on marble counter",
    accentClass: "from-[#FF5C00] to-[#111111]",
    badgeClass: "bg-stone-100 text-stone-700 ring-stone-200",
    defaultLandmark: "Labone Junction, blue gate house",
    products: [
      { id: "serum", name: "Botanical Glow Serum", note: "30ml amber dropper", priceGhs: 95 },
      { id: "shea", name: "Whipped Shea Jar", note: "250g unrefined blend", priceGhs: 70 },
      { id: "soap", name: "Black Soap Bar Set", note: "Pack of 2 gentle bars", priceGhs: 48 },
      { id: "lip", name: "Cocoa Lip Balm", note: "Moisturizing tin", priceGhs: 22 },
    ],
  },
];

export const GALLERY_MOMENTS: GalleryMoment[] = [
  {
    id: "m-shopper",
    title: "Joyful Pickup & Delivery Days",
    category: "Customer Moments",
    caption:
      "When checkout takes 30 seconds and receipts arrive on WhatsApp, shopping stays fun from first click to final bag.",
    image: "/images/hero-shopper.jpg",
    imageAlt: "Joyful shopper holding colorful boutique shopping bags in the city",
    layoutClass: "sm:col-span-2 md:col-span-2 md:row-span-2 aspect-[4/3] sm:aspect-[16/10] md:aspect-auto",
    objectPosition: "object-top",
    accent: "bg-[#FF5C00]",
  },
  {
    id: "m-kitchen",
    title: "Hot Kitchens, Zero Missed Tickets",
    category: "Food Vendors",
    caption:
      "Kitchens receive clean, paid itemized orders instead of scrolling through 50 voice notes and blurry screenshots.",
    image: "/images/biz-food-vendor.jpg",
    imageAlt: "Ghanaian chef plating smoky Jollof rice and chicken",
    layoutClass: "aspect-[4/3] md:aspect-auto",
    objectPosition: "object-top",
    accent: "bg-amber-500",
  },
  {
    id: "m-customer",
    title: "Instant Receipts On Every Phone",
    category: "Digital Receipts",
    caption:
      "Every completed payment generates a shareable receipt page with order number, items, and payment channel.",
    image: "/images/biz-happy-customer.jpg",
    imageAlt: "Smiling woman at outdoor café looking at her smartphone with shopping bags",
    layoutClass: "aspect-[4/3] md:aspect-auto",
    objectPosition: "object-top",
    accent: "bg-sky-500",
  },
  {
    id: "m-boutique",
    title: "Boutique Drops That Sell Out Smoothly",
    category: "Fashion Retail",
    caption:
      "Post one storefront link on Instagram or WhatsApp Status and watch paid orders line up in your dashboard.",
    image: "/images/biz-fashion-boutique.jpg",
    imageAlt: "Fashion boutique owner arranging garments on a wooden rack",
    layoutClass: "aspect-[4/3] md:aspect-auto",
    objectPosition: "object-top",
    accent: "bg-rose-500",
  },
  {
    id: "m-bakery",
    title: "Morning Bakery Runs Organized",
    category: "Bakery & Café",
    caption:
      "Track daily pastries and iced drinks, toggle out-of-stock items live, and keep pickup lines moving fast.",
    image: "/images/biz-bakery-cafe.jpg",
    imageAlt: "Smiling baker standing beside croissants and hibiscus drinks",
    layoutClass: "aspect-[4/3] md:aspect-auto",
    objectPosition: "object-top",
    accent: "bg-orange-500",
  },
  {
    id: "m-skincare",
    title: "Polish That Matches Your Brand",
    category: "Beauty & Wellness",
    caption:
      "Give skincare and gift brands a clean, warm storefront experience worthy of every handcrafted bottle.",
    image: "/images/biz-beauty-skincare.jpg",
    imageAlt: "Skincare entrepreneur arranging amber glass bottles and shea butter jars",
    layoutClass: "aspect-[4/3] md:aspect-auto",
    objectPosition: "object-top",
    accent: "bg-purple-500",
  },
  {
    id: "m-tech",
    title: "Trusted Tech & Retail Handovers",
    category: "Electronics",
    caption:
      "Numbered receipts with clear item details give both shopkeepers and gadget buyers complete peace of mind.",
    image: "/images/biz-electronics-shop.jpg",
    imageAlt: "Electronics shop owner handing a boxed accessory bag to a customer",
    layoutClass: "aspect-[4/3] md:aspect-auto",
    objectPosition: "object-top",
    accent: "bg-indigo-500",
  },
  {
    id: "m-merchants",
    title: "Welcoming Counters, Calm Back-Office",
    category: "Home & Gifts",
    caption:
      "Serve walk-in customers with a smile while Buy Sharp keeps every online order, payment status, and receipt neatly lined up.",
    image: "/images/biz-vendor-counter.jpg",
    imageAlt: "Two smiling small business owners behind a bright sunlit shop counter with kraft bags and a tablet",
    layoutClass: "aspect-[4/3] md:aspect-auto",
    objectPosition: "object-top",
    accent: "bg-lime-500",
  },
  {
    id: "m-rider",
    title: "Copy-Paste Rider Dispatch",
    category: "Fast Delivery",
    caption:
      "One click prepares the customer name, phone number, and exact landmark directions for your dispatch rider.",
    image: "/images/biz-delivery-rider.jpg",
    imageAlt: "Smiling delivery courier holding a sealed takeout bag beside a scooter",
    layoutClass: "aspect-[4/3] md:aspect-auto",
    objectPosition: "object-top",
    accent: "bg-teal-500",
  },
];

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    id: "share",
    number: "01",
    title: "Share one clean storefront link",
    summary:
      "Drop your shop link in WhatsApp replies, group chats, Instagram bio, or your Status update.",
    detail:
      "Customers browse real product photos, live prices in GHS, and accurate stock availability with zero app downloads or sign-ups.",
    image: "/images/biz-vendor-counter.jpg",
    imageAlt: "Two smiling small business owners standing behind a modern sunlit boutique counter",
    statLabel: "Buyer friction",
    statValue: "0 logins",
    chipText: "buysharp.app/shop/amas-kitchen",
  },
  {
    id: "pay",
    number: "02",
    title: "Collect Mobile Money upfront",
    summary:
      "Shoppers choose Delivery or Pickup, enter a landmark, and pay with MTN MoMo, Telecel Cash, or Card.",
    detail:
      "Payments run through Paystack with clean status tracking so you cook, pack, and reserve stock for confirmed paid orders first.",
    image: "/images/biz-happy-customer.jpg",
    imageAlt: "Smiling buyer viewing her order confirmation on her phone",
    statLabel: "Payment rails",
    statValue: "MoMo · Card",
    chipText: "Order #042 · Paid GHS 122.00",
  },
  {
    id: "dispatch",
    number: "03",
    title: "Send receipts & dispatch riders",
    summary:
      "Manage every live order from pending to ready inside your mobile-friendly dashboard.",
    detail:
      "Send a formatted WhatsApp receipt link to your buyer and copy a compact rider note containing phone and landmark directions in one tap.",
    image: "/images/biz-delivery-rider.jpg",
    imageAlt: "Courier holding a sealed brown kraft order bag beside a scooter",
    statLabel: "Dispatch handoff",
    statValue: "1 tap copy",
    chipText: "#042 | Kwame | 0244123456 | Main Gate",
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Do my customers need to create an account or download an app?",
    answer:
      "No. Customers tap your storefront link in WhatsApp or Instagram, pick their items, enter their name, phone, and landmark, and check out immediately right in their browser.",
  },
  {
    question: "Which payment methods are supported for Ghana businesses?",
    answer:
      "Buy Sharp supports GHS checkout across MTN MoMo, Telecel Cash, and bank cards through Paystack, plus clean payment verification inside your vendor dashboard.",
  },
  {
    question: "What does the WhatsApp receipt include?",
    answer:
      "Every receipt message formats your shop name, order number, customer name, itemized quantities and prices in GHS, total paid, payment method, delivery landmark or pickup status, and a direct link to the digital receipt page.",
  },
  {
    question: "Can I pause sold-out items during a busy day?",
    answer:
      "Yes. Inside the Vendor Dashboard you can add products, update prices, adjust stock counts, and toggle any item in or out of stock so customers only order what is actually available.",
  },
  {
    question: "Can I use Buy Sharp for non-food businesses too?",
    answer:
      "Absolutely. Although Ama's Kitchen is our live demo store, the storefront, category filters, inventory controls, and WhatsApp receipts work just as well for fashion boutiques, bakeries, beauty brands, electronics sellers, and grocery shops.",
  },
  {
    question: "How do I test it right now?",
    answer:
      "Click 'Try Live Storefront' to explore Ama's Kitchen as a customer, or open the 'Vendor Dashboard' to inspect live orders, products, reports, and vendor onboarding.",
  },
];
