"use client";

import { FormEvent, useState } from "react";

type ChatEntry = {
  role: "customer" | "driver";
  content: string;
};

interface DriverChatPanelProps {
  driverName: string;
  id?: string;
}

const starterMessages = (driverName: string): ChatEntry[] => [
  {
    role: "driver",
    content: `${driverName} is connected through StRide chat. Messages stay private and masked.`,
  },
];

export function DriverChatPanel({ driverName, id }: DriverChatPanelProps) {
  const [messages, setMessages] = useState<ChatEntry[]>(starterMessages(driverName));
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!input.trim()) {
      return;
    }

    const nextCustomerMessage: ChatEntry = { role: "customer", content: input.trim() };
    setMessages((current) => [...current, nextCustomerMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/driver-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          driverName,
          message: nextCustomerMessage.content,
        }),
      });

      const data = (await response.json()) as { reply?: string };
      setMessages((current) => [
        ...current,
        {
          role: "driver",
          content: data.reply ?? `${driverName} received your message.`,
        },
      ]);
    } catch {
      setMessages((current) => [
        ...current,
        {
          role: "driver",
          content: `${driverName} could not be reached right now, but StRide support has your message.`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel" id={id}>
      <div className="section-heading">
        <div>
          <div className="eyebrow">Message chauffeur</div>
          <h3>Chat with {driverName}</h3>
        </div>
      </div>
      <div className="chat-thread">
        {messages.map((message, index) => (
          <div
            className={`chat-bubble ${message.role === "driver" ? "assistant" : "user"}`}
            key={`${message.role}-${index}`}
          >
            {message.content}
          </div>
        ))}
        {loading ? <div className="chat-bubble assistant">Sending through StRide...</div> : null}
      </div>
      <form className="chat-form" onSubmit={handleSubmit}>
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Message your chauffeur"
        />
        <button className="button" type="submit" disabled={loading}>
          Send
        </button>
      </form>
    </div>
  );
}
