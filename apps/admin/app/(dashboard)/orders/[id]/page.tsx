import { OrderDetailSurface } from "@/components/cod/order-detail-surface";

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderDetailSurface orderId={id} />;
}
