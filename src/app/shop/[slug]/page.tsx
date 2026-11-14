import { ShopPageClient } from "./shop-page-client";

export const instant = false;

export default async function ShopPage(props: PageProps<"/shop/[slug]">) {
  const { slug } = await props.params;
  return <ShopPageClient slug={slug} />;
}

