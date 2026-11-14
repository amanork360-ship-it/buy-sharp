import { ReceiptClient } from "@/components/receipt-client";

export const instant = false;

export default async function ReceiptPage(
  props: PageProps<"/receipt/[orderId]">,
) {
  const { orderId } = await props.params;
  return <ReceiptClient orderId={orderId} />;
}

