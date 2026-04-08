"use client";

import { FormEvent, useState } from "react";

interface ChatMessage {
  role: "assistant" | "user";
  content: string;
}

const initialMessages: ChatMessage[] = [
  {
    role: "assistant",
    content:
      "Welcome to StRide concierge. I can help compare vehicles, explain pricing, recommend add-ons, and guide airport bookings.",
  },
];

export function ConciergeChat() {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("Can you recommend the best vehicle for 3 passengers with luggage?");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!input.trim()) return;

    const nextMessages = [...messages, { role: "user" as const, content: input }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/concierge-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: input }),
      });

      const data = (await response.json()) as { reply: string };
      setMessages([...nextMessages, { role: "assistant", content: data.reply }]);
    } catch {
      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content:
            "I can still help with StRide bookings. For now, I recommend the Luxury SUV for that passenger and luggage mix.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel">
      <div className="section-heading">
        <div>
          <div className="eyebrow">AI concierge</div>
          <h2>Get assistance before you book</h2>
        </div>
      </div>
      <div className="chat-thread">
        {messages.map((message, index) => (
          <div
            className={`chat-bubble ${message.role === "assistant" ? "assistant" : "user"}`}
            key={`${message.role}-${index}`}
          >
            {message.content}
          </div>
        ))}
        {loading ? <div className="chat-bubble assistant">Thinking through the best StRide option...</div> : null}
      </div>
      <form className="chat-form" onSubmit={handleSubmit}>
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about vehicles, memberships, add-ons, airport pickups..."
        />
        <button className="button" type="submit">
          Send
        </button>
      </form>
    </div>
  );
}
