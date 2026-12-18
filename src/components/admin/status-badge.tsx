import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, type OrderStatus } from "@/lib/labels";

const ORDER_COLORS: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-900",
  paid: "bg-sky-100 text-sky-900",
  preparing: "bg-violet-100 text-violet-900",
  shipped: "bg-indigo-100 text-indigo-900",
  delivered: "bg-emerald-100 text-emerald-900",
  cancelled: "bg-stone-200 text-stone-700",
};

export function OrderBadge({ status }: { status: OrderStatus }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${ORDER_COLORS[status]}`}>{ORDER_STATUS_LABELS[status]}</span>;
}

export function PaymentBadge({ status }: { status: keyof typeof PAYMENT_STATUS_LABELS }) {
  const c = status === "succeeded" ? "bg-emerald-100 text-emerald-900" : status === "to_verify" ? "bg-accent text-cream" : status === "failed" ? "bg-red-100 text-red-900" : "bg-stone-100 text-stone-700";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${c}`}>{PAYMENT_STATUS_LABELS[status]}</span>;
}
