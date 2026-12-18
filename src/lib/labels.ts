export const ORDER_STATUS_LABELS = {
  pending: "En attente",
  paid: "Payée",
  preparing: "En préparation",
  shipped: "En route ou prête",
  delivered: "Livrée",
  cancelled: "Annulée",
} as const;

export type OrderStatus = keyof typeof ORDER_STATUS_LABELS;

export const PAYMENT_METHOD_LABELS = {
  cod: "Paiement à la livraison ou au retrait",
  wave: "Wave",
  orange_money: "Orange Money",
} as const;

export type PaymentMethod = keyof typeof PAYMENT_METHOD_LABELS;

export const PAYMENT_STATUS_LABELS = {
  awaiting: "En attente",
  to_verify: "À vérifier",
  succeeded: "Confirmé",
  failed: "Échoué",
  refunded: "Remboursé",
} as const;

/** Transitions autorisées depuis l'administration. */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["paid", "preparing", "cancelled"],
  paid: ["preparing", "cancelled"],
  preparing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};
