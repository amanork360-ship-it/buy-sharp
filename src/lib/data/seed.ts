import type { Order, Product, Shop } from "@/lib/types";

export const DEMO_SHOP_SLUG = "amas-kitchen";

export const seedShop: Shop = {
  id: "shop_ama",
  name: "Ama's Kitchen",
  slug: DEMO_SHOP_SLUG,
  logoUrl: "/shop-logo.svg",
  whatsappPhone: "0244123456",
  tagline: "Home-style Ghanaian meals, paid & ready",
};

export const seedProducts: Product[] = [
  {
    id: "prod_jollof",
    shopId: "shop_ama",
    name: "Jollof & Grilled Chicken",
    category: "Rice Dishes",
    description: "Smoky party jollof with juicy grilled chicken",
    priceGhs: 55,
    imageUrl:
      "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&q=80",
    inStock: true,
  },
  {
    id: "prod_waakye",
    shopId: "shop_ama",
    name: "Waakye Special",
    category: "Rice Dishes",
    description: "Waakye with wele, egg, shito & gari",
    priceGhs: 45,
    imageUrl:
      "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=80",
    inStock: true,
  },
  {
    id: "prod_fried_rice",
    shopId: "shop_ama",
    name: "Fried Rice & Fish",
    category: "Rice Dishes",
    description: "Vegetable fried rice with crispy tilapia",
    priceGhs: 60,
    imageUrl:
      "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600&q=80",
    inStock: true,
  },
  {
    id: "prod_banku",
    shopId: "shop_ama",
    name: "Banku & Okro Stew",
    category: "Rice Dishes",
    description: "Soft banku with rich okro stew & crab",
    priceGhs: 50,
    imageUrl:
      "https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?w=600&q=80",
    inStock: false,
  },
  {
    id: "prod_asaana",
    shopId: "shop_ama",
    name: "Large Asaana Drink",
    category: "Drinks",
    description: "Chilled fermented maize drink",
    priceGhs: 12,
    imageUrl:
      "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=600&q=80",
    inStock: true,
  },
  {
    id: "prod_sobolo",
    shopId: "shop_ama",
    name: "Sobolo (Hibiscus)",
    category: "Drinks",
    description: "Sweet-spicy bissap in a bottle",
    priceGhs: 10,
    imageUrl:
      "https://images.unsplash.com/photo-1622597467836-f3285f2131b8?w=600&q=80",
    inStock: true,
  },
  {
    id: "prod_malt",
    shopId: "shop_ama",
    name: "Malta Guinness",
    category: "Drinks",
    description: "Ice-cold bottled malta",
    priceGhs: 8,
    imageUrl:
      "https://images.unsplash.com/photo-1625772299848-391b6a87d7b3?w=600&q=80",
    inStock: true,
  },
  {
    id: "prod_kelewele",
    shopId: "shop_ama",
    name: "Kelewele",
    category: "Extras",
    description: "Spicy fried plantain cubes",
    priceGhs: 15,
    imageUrl:
      "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=600&q=80",
    inStock: true,
  },
  {
    id: "prod_chicken_wings",
    shopId: "shop_ama",
    name: "Extra Chicken Wings",
    category: "Extras",
    description: "3 pieces grilled wings",
    priceGhs: 25,
    imageUrl:
      "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=600&q=80",
    inStock: true,
  },
  {
    id: "prod_shito",
    shopId: "shop_ama",
    name: "Extra Shito",
    category: "Extras",
    description: "Homemade black pepper sauce",
    priceGhs: 5,
    imageUrl:
      "https://images.unsplash.com/photo-1472476443507-c7a5948772fc?w=600&q=80",
    inStock: true,
  },
];

export const seedOrders: Order[] = [
  {
    id: "order_demo_042",
    shopId: "shop_ama",
    orderNumber: 42,
    customerName: "Kwame",
    customerPhone: "0244123456",
    fulfillment: "delivery",
    landmark: "Main Gate, East Legon. Near the big tree",
    status: "preparing",
    paymentStatus: "paid",
    paymentMethod: "mtn_momo",
    totalGhs: 122,
    items: [
      {
        productId: "prod_jollof",
        name: "Jollof & Grilled Chicken",
        quantity: 2,
        unitPriceGhs: 55,
      },
      {
        productId: "prod_asaana",
        name: "Large Asaana Drink",
        quantity: 1,
        unitPriceGhs: 12,
      },
    ],
    createdAt: new Date().toISOString(),
  },
];

export const PRODUCT_CATEGORIES = [
  "All",
  "Rice Dishes",
  "Drinks",
  "Extras",
] as const;
