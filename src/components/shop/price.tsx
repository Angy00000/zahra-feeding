import { formatPrice } from "@/lib/format";

export function Price({ price, compareAt, className = "" }: { price: number; compareAt?: number | null; className?: string }) {
  const promo = compareAt && compareAt > price;
  return (
    <span className={`inline-flex items-baseline gap-2 ${className}`}>
      <span className={promo ? "font-semibold text-accent" : "font-semibold"}>{formatPrice(price)}</span>
      {promo ? <span className="text-sm text-stone line-through">{formatPrice(compareAt!)}</span> : null}
    </span>
  );
}
