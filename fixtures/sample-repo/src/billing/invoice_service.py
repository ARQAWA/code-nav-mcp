class InvoiceService:
    def __init__(self, gateway, settings):
        self.gateway = gateway
        self.settings = settings

    def create_recurring_invoice(self, subscription):
        if subscription.status == "cancelled":
            return None
        if not self.settings.get("billing.recurring_invoice.enabled", True):
            return None
        return self.gateway.create_invoice(
            customer_id=subscription.customer_id,
            amount_cents=subscription.plan_amount_cents,
            reason="recurring_subscription",
        )

    def create_final_invoice(self, subscription):
        return self.gateway.create_invoice(
            customer_id=subscription.customer_id,
            amount_cents=0,
            reason="subscription_cancelled",
        )
