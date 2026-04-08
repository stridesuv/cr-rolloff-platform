"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { writeOnboardingComplete, writeStoredRole } from "@/lib/client-session";

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (options: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: {
              theme?: "outline" | "filled_black" | "filled_blue";
              size?: "large" | "medium" | "small";
              shape?: "pill" | "rectangular" | "circle" | "square";
              text?: "signin_with" | "signup_with" | "continue_with" | "signin";
              width?: number;
              logo_alignment?: "left" | "center";
            },
          ) => void;
        };
      };
    };
  }
}

type GoogleAuthButtonProps = {
  intent: "sign-in" | "sign-up";
  nextPath?: string;
  className?: string;
};

function destinationForRole(role?: string) {
  return role === "CUSTOMER"
    ? "/customer/book"
    : role === "DRIVER"
      ? "/driver"
      : role === "SECURITY"
        ? "/security"
        : role === "ADMIN"
          ? "/admin"
          : "/customer/profile";
}

export function GoogleAuthButton({ intent, nextPath, className }: GoogleAuthButtonProps) {
  const router = useRouter();
  const buttonRef = useRef<HTMLDivElement | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  const buttonText = useMemo(() => {
    if (intent === "sign-up") {
      return "signup_with";
    }

    return "continue_with";
  }, [intent]);

  useEffect(() => {
    if (!clientId || !buttonRef.current) {
      return;
    }

    const render = () => {
      if (!window.google?.accounts?.id || !buttonRef.current) {
        return;
      }

      buttonRef.current.innerHTML = "";
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (!response.credential) {
            setMessage("Google did not return a credential. Please try again.");
            return;
          }

          startTransition(async () => {
            setMessage(null);

            const result = await fetch("/api/auth/google", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                credential: response.credential,
                intent,
              }),
            });
            const data = (await result.json()) as {
              error?: string;
              session?: { role?: string };
            };

            if (!result.ok || !data.session?.role) {
              setMessage(data.error ?? "Unable to continue with Google.");
              return;
            }

            writeOnboardingComplete(true);
            writeStoredRole(data.session.role);
            router.push(nextPath ?? destinationForRole(data.session.role));
          });
        },
      });

      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: "outline",
        size: "large",
        shape: "pill",
        text: buttonText,
        width: 320,
        logo_alignment: "left",
      });
    };

    if (window.google?.accounts?.id) {
      render();
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener("load", render, { once: true });
      return () => existing.removeEventListener("load", render);
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.addEventListener("load", render, { once: true });
    document.head.appendChild(script);

    return () => {
      script.removeEventListener("load", render);
    };
  }, [buttonText, clientId, intent, nextPath, router]);

  if (!clientId) {
    return (
      <div className={className}>
        <button type="button" className="button-secondary" disabled>
          Google sign-in not configured
        </button>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="google-auth-stack">
        <div ref={buttonRef} className={isPending ? "google-auth-button pending" : "google-auth-button"} />
        {message ? <div className="inline-note">{message}</div> : null}
      </div>
    </div>
  );
}
