import type { Metadata } from "next";
import { getShopBySlug, listProducts } from "@/lib/data/repository";
import { DEMO_SHOP_SLUG } from "@/lib/data/seed";
import { pickShareImage } from "@/lib/site-url";
import { ShopPageClient } from "./shop-page-client";

export const dynamic = "force-dynamic";

export async function generateMetadata(
  props: PageProps<"/shop/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  const shop = await getShopBySlug(slug);

  if (!shop) {
    return {
      title: "Shop Not Found",
      description: "This Buy Sharp storefront could not be found.",
      robots: { index: false, follow: false },
    };
  }

  const title = `${shop.name} — Order Online`;
  const description =
    shop.tagline?.trim() ||
    shop.description?.trim() ||
    `Browse ${shop.name}, pay securely with Mobile Money or Card, and get an instant WhatsApp receipt.`;

  const defaultShopPhoto =
    slug === DEMO_SHOP_SLUG
      ? "/images/biz-food-vendor.jpg"
      : "/images/og-buy-sharp.jpg";
  const shareImage = pickShareImage(
    shop.coverUrl,
    pickShareImage(shop.logoUrl, defaultShopPhoto),
  );

  return {
    title,
    description,
    alternates: {
      canonical: `/shop/${slug}`,
    },
    openGraph: {
      type: "website",
      locale: "en_GH",
      url: `/shop/${slug}`,
      siteName: "Buy Sharp",
      title: `${shop.name} · Order on Buy Sharp`,
      description,
      images: [
        {
          url: shareImage,
          width: 1200,
          height: 630,
          alt: `${shop.name} storefront on Buy Sharp`,
        },
        {
          url: "/images/og-square.png",
          width: 600,
          height: 600,
          alt: "Buy Sharp emblem",
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${shop.name} · Order on Buy Sharp`,
      description,
      images: [shareImage],
    },
  };
}

export default async function ShopPage(props: PageProps<"/shop/[slug]">) {
  const { slug } = await props.params;
  const shop = await getShopBySlug(slug);
  const products = shop ? await listProducts(shop.id) : [];
  return (
    <ShopPageClient
      slug={slug}
      initialShop={shop}
      initialProducts={products}
    />
  );
}
