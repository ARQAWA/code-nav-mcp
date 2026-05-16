export interface Subscription {
  id: string;
  customerId: string;
  status: "active" | "cancelled";
  cancelAtPeriodEnd: boolean;
}

export function cancelSubscription(subscription: Subscription): Subscription {
  return {
    ...subscription,
    status: "cancelled",
    cancelAtPeriodEnd: false,
  };
}

export function shouldCreateInvoiceAfterCancellation(subscription: Subscription): boolean {
  return subscription.status !== "cancelled";
}
