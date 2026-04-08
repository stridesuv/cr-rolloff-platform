"use client";

import { FormEvent, useEffect, useState } from "react";
import { MessageCircleMore, Sparkles, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { readOnboardingComplete, readStoredRole } from "@/lib/client-session";

interface ChatMessage {
  role: "assistant" | "user";
  content: string;
}

const initialMessages: ChatMessage[] = [
  {
    role: "assistant",
    content:
      "Welcome to Create House. I can help with memberships, studio bookings, events, profiles, services, and the MVP roadmap.",
  },
];

export function FloatingAiChat() {
  const pathname = usePathname();
  const [hiddenForOnboarding, setHiddenForOnboarding] = useState(false);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("Which MVP features should launch first for Create House?");
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([
    "How should memberships and approvals work?",
    "What should the booking MVP include first?",
    "How do services and events fit into the app?",
  ]);

  useEffect(() => {
    const hide = pathname === "/" && !readStoredRole() && !readOnboardingComplete();
    setHiddenForOnboarding(hide);
  }, [pathname]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  if (hiddenForOnboarding) {
    return null;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!input.trim()) return;

    const nextMessages = [...messages, { role: "user" as const, content: input }];
    const question = input;
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/concierge-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: question, messages: nextMessages }),
      });

      const data = (await response.json()) as { reply?: string; suggestions?: string[] };
      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content:
            data.reply ??
            "I can help prioritize memberships, bookings, events, discovery, admin tools, and payment flows for Create House.",
        },
      ]);
      if (Array.isArray(data.suggestions) && data.suggestions.length) {
        setSuggestions(data.suggestions);
      }
    } catch {
      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content:
            "I can still help shape Create House. Ask about memberships, booking flows, events, services, discovery, or admin logic.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="floating-ai-shell">
      {open ? (
        <section className="floating-ai-panel">
          <div className="floating-ai-head">
            <div className="floating-ai-title">
              <span className="floating-ai-icon">
                <Sparkles size={16} />
              </span>
              <div>
                <strong>Create House AI Concierge</strong>
                <div className="meta">Ask about memberships, bookings, events, discovery, services, or product architecture.</div>
              </div>
            </div>
            <button
              type="button"
              className="floating-ai-close"
              onClick={() => setOpen(false)}
              aria-label="Close AI concierge"
            >
              <X size={16} />
            </button>
          </div>

          <div className="floating-ai-thread">
            {messages.map((message, index) => (
              <div
                className={`chat-bubble ${message.role === "assistant" ? "assistant" : "user"}`}
                key={`${message.role}-${index}`}
              >
                {message.content}
              </div>
            ))}
            {loading ? <div className="chat-bubble assistant">Thinking through the best Create House guidance...</div> : null}
          </div>

          {suggestions.length ? (
            <div className="floating-ai-suggestions">
              {suggestions.map((suggestion) => (
                <button key={suggestion} type="button" className="route-chip" onClick={() => setInput(suggestion)}>
                  {suggestion}
                </button>
              ))}
            </div>
          ) : null}

          <form className="chat-form" onSubmit={handleSubmit}>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about memberships, booking flows, events, services..."
            />
            <button className="button" type="submit">
              Send
            </button>
          </form>
        </section>
      ) : null}

      <button
        type="button"
        className="floating-ai-toggle"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-label="Open AI concierge"
      >
        <MessageCircleMore size={22} />
      </button>
    </div>
  );
}
