"use client";

import { useState, useTransition } from "react";

interface AddToCartButtonProps {
  merchandiseId: string;
}

export function AddToCartButton({ merchandiseId }: AddToCartButtonProps) {
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="fly-cart-action-wrap">
      <button
        type="button"
        className="fly-card-action"
        disabled={isPending}
        onClick={() => {
          setMessage(null);
          startTransition(async () => {
            const response = await fetch("/api/storefront/cart", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ merchandiseId, quantity: 1 }),
            });

            if (!response.ok) {
              setMessage("Could not add right now.");
              return;
            }

            setMessage("Added to cart");
          });
        }}
      >
        {isPending ? "Adding..." : "Add"}
      </button>
      {message ? <span className="fly-cart-action-note">{message}</span> : null}
    </div>
  );
}
