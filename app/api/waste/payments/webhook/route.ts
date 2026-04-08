import { headers } from "next/headers";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { syncPrismaInvoicePaymentState } from "@/lib/waste-db";
import { getStripeClient, getStripeWebhookSecret } from "@/lib/stripe";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const stripe = getStripeClient();
  const webhookSecret = getStripeWebhookSecret();

  if (!stripe || !webhookSecret) {
    return NextResponse.json({ error: "Stripe webhook is not configured." }, { status: 503 });
  }

  const signature = (await headers()).get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing Stripe signature." }, { status: 400 });
  }

  const body = await request.text();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to verify Stripe webhook." },
      { status: 400 },
    );
  }

  try {
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_failed") {
      const session = event.data.object as Stripe.Checkout.Session;

      if (session.metadata?.tenantSlug && session.metadata?.invoiceId) {
        await syncPrismaInvoicePaymentState({
          tenantSlug: session.metadata.tenantSlug,
          invoiceId: session.metadata.invoiceId,
          customerId: session.metadata.customerId ?? undefined,
          orderId: session.metadata.bookingId ?? undefined,
          providerReference: typeof session.payment_intent === "string" ? session.payment_intent : session.id,
          sessionId: session.id,
          amountMinor: session.amount_total ?? undefined,
          succeeded: event.type === "checkout.session.completed" && session.payment_status === "paid",
        });
      }
    }

    if (event.type === "payment_intent.succeeded" || event.type === "payment_intent.payment_failed") {
      const intent = event.data.object as Stripe.PaymentIntent;

      if (intent.metadata?.tenantSlug && intent.metadata?.invoiceId) {
        await syncPrismaInvoicePaymentState({
          tenantSlug: intent.metadata.tenantSlug,
          invoiceId: intent.metadata.invoiceId,
          customerId: intent.metadata.customerId ?? undefined,
          orderId: intent.metadata.bookingId ?? undefined,
          providerReference: intent.id,
          amountMinor: intent.amount_received || intent.amount,
          succeeded: event.type === "payment_intent.succeeded",
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to process Stripe webhook." },
      { status: 500 },
    );
  }
}
