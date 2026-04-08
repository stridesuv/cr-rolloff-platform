"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import type { StorefrontCart } from "@/types/storefront";

export function CartShell() {
  const [cart, setCart] = useState<StorefrontCart | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    void refreshCart();
  }, []);

  async function refreshCart() {
    const response = await fetch("/api/storefront/cart", { cache: "no-store" });
    const data = (await response.json()) as { cart: StorefrontCart };
    setCart(data.cart);
  }

  async function updateLine(lineId: string, quantity: number) {
    setError(null);
    startTransition(async () => {
      const response = await fetch("/api/storefront/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lineId, quantity }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        setError(payload.error ?? "Could not update cart.");
        return;
      }

      const data = (await response.json()) as { cart: StorefrontCart };
      setCart(data.cart);
    });
  }

  async function removeLine(lineId: string) {
    setError(null);
    startTransition(async () => {
      const response = await fetch("/api/storefront/cart", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lineId }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        setError(payload.error ?? "Could not remove item.");
        return;
      }

      const data = (await response.json()) as { cart: StorefrontCart };
      setCart(data.cart);
    });
  }

  if (!cart) {
    return <div className="panel fly-cart-shell">Loading cart...</div>;
  }

  return (
    <div className="fly-cart-layout">
      <section className="panel fly-cart-shell">
        <div className="fly-cart-header">
          <div>
            <div className="eyebrow">Cart</div>
            <h2>Your bag</h2>
          </div>
          <span className="pill">{cart.totalQuantity} items</span>
        </div>

        {cart.lines.length === 0 ? (
          <div className="fly-empty-cart">
            <p className="meta">Your cart is empty right now.</p>
            <Link href="/" className="button">
              Keep shopping
            </Link>
          </div>
        ) : (
          <div className="fly-cart-lines">
            {cart.lines.map((line) => (
              <article key={line.id} className="fly-cart-line">
                <div className="fly-cart-line-copy">
                  <strong>{line.title}</strong>
                  <span className="fly-product-brand">{line.vendor}</span>
                  <span className="meta">{line.variantTitle}</span>
                </div>
                <div className="fly-cart-line-controls">
                  <div className="fly-quantity-controls">
                    <button type="button" className="fly-qty-button" onClick={() => updateLine(line.id, line.quantity - 1)}>
                      -
                    </button>
                    <span>{line.quantity}</span>
                    <button type="button" className="fly-qty-button" onClick={() => updateLine(line.id, line.quantity + 1)}>
                      +
                    </button>
                  </div>
                  <strong>{line.totalPrice}</strong>
                  <button type="button" className="fly-remove-link" onClick={() => removeLine(line.id)}>
                    Remove
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <aside className="panel fly-cart-summary">
        <div className="fly-cart-summary-row">
          <span>Subtotal</span>
          <strong>{cart.subtotal}</strong>
        </div>
        <div className="fly-cart-summary-row">
          <span>Total</span>
          <strong>{cart.total}</strong>
        </div>
        <div className="fly-cart-summary-note">
          {cart.mode === "shopify"
            ? "Checkout goes directly to Shopify payment."
            : "Demo mode is active. Add your Shopify credentials to enable live checkout."}
        </div>
        {cart.checkoutUrl ? (
          <a href={cart.checkoutUrl} className="button" target="_blank" rel="noreferrer">
            Checkout
          </a>
        ) : (
          <button type="button" className="button" disabled>
            Checkout
          </button>
        )}
        {error ? <span className="fly-form-error">{error}</span> : null}
        {isPending ? <span className="meta">Updating cart...</span> : null}
      </aside>
    </div>
  );
}
