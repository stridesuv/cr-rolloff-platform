"use client";

import { FormEvent, useMemo, useState, useTransition } from "react";

type ForumReply = {
  id: string;
  author: string;
  body: string;
  createdAt: string;
};

type ForumThread = {
  id: string;
  author: string;
  title: string;
  body: string;
  createdAt: string;
  replies: ForumReply[];
};

type ForumTopic = {
  id: string;
  slug: string;
  title: string;
  description: string;
  threads: ForumThread[];
};

interface ForumShellProps {
  initialTopics: ForumTopic[];
}

export function ForumShell({ initialTopics }: ForumShellProps) {
  const [topics, setTopics] = useState(initialTopics);
  const [selectedTopicId, setSelectedTopicId] = useState(initialTopics[0]?.id ?? "");
  const [threadAuthor, setThreadAuthor] = useState("");
  const [threadTitle, setThreadTitle] = useState("");
  const [threadBody, setThreadBody] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, { author: string; body: string }>>({});
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedTopic = useMemo(
    () => topics.find((topic) => topic.id === selectedTopicId) ?? topics[0],
    [selectedTopicId, topics]
  );

  async function refreshForum() {
    const response = await fetch("/api/forum", { cache: "no-store" });
    const data = (await response.json()) as { forum: { topics: ForumTopic[] } };
    setTopics(data.forum.topics);
  }

  function submitThread(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const response = await fetch("/api/forum", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "thread",
          topicId: selectedTopic?.id,
          author: threadAuthor,
          title: threadTitle,
          body: threadBody,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        setError(payload.error ?? "Could not post thread.");
        return;
      }

      setThreadAuthor("");
      setThreadTitle("");
      setThreadBody("");
      await refreshForum();
    });
  }

  function submitReply(event: FormEvent<HTMLFormElement>, topicId: string, threadId: string) {
    event.preventDefault();
    setError(null);
    const draft = replyDrafts[threadId] ?? { author: "", body: "" };

    startTransition(async () => {
      const response = await fetch("/api/forum", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "reply",
          topicId,
          threadId,
          author: draft.author,
          body: draft.body,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        setError(payload.error ?? "Could not post reply.");
        return;
      }

      setReplyDrafts((current) => ({
        ...current,
        [threadId]: { author: "", body: "" },
      }));
      await refreshForum();
    });
  }

  return (
    <div className="fly-forum-shell">
      <aside className="panel fly-forum-sidebar">
        <div className="fly-sidebar-block">
          <strong>Topics</strong>
          <div className="fly-forum-topic-picker">
            {topics.map((topic) => (
              <button
                key={topic.id}
                type="button"
                className={`fly-topic-button ${topic.id === selectedTopic?.id ? "is-active" : ""}`}
                onClick={() => setSelectedTopicId(topic.id)}
              >
                <span>{topic.title}</span>
                <small>{topic.threads.length} threads</small>
              </button>
            ))}
          </div>
        </div>
      </aside>

      <div className="fly-forum-main">
        {selectedTopic ? (
          <>
            <section className="panel fly-forum-composer">
              <div>
                <div className="eyebrow">{selectedTopic.title}</div>
                <h2>{selectedTopic.description}</h2>
              </div>
              <form className="fly-forum-form" onSubmit={submitThread}>
                <input
                  value={threadAuthor}
                  onChange={(event) => setThreadAuthor(event.target.value)}
                  placeholder="Your name"
                  className="fly-input"
                />
                <input
                  value={threadTitle}
                  onChange={(event) => setThreadTitle(event.target.value)}
                  placeholder="Start a thread title"
                  className="fly-input"
                />
                <textarea
                  value={threadBody}
                  onChange={(event) => setThreadBody(event.target.value)}
                  placeholder="What do you want to talk about?"
                  className="fly-textarea"
                  rows={4}
                />
                <div className="fly-form-actions">
                  <button type="submit" className="button" disabled={isPending}>
                    {isPending ? "Posting..." : "Post thread"}
                  </button>
                  {error ? <span className="fly-form-error">{error}</span> : null}
                </div>
              </form>
            </section>

            <section className="fly-thread-list">
              {selectedTopic.threads.map((thread) => (
                <article key={thread.id} className="panel fly-thread-card">
                  <div className="fly-thread-head">
                    <div>
                      <h3>{thread.title}</h3>
                      <p className="meta">
                        by {thread.author} • {formatDate(thread.createdAt)}
                      </p>
                    </div>
                    <span className="pill">{thread.replies.length} replies</span>
                  </div>
                  <p className="fly-thread-body">{thread.body}</p>

                  <div className="fly-reply-list">
                    {thread.replies.map((reply) => (
                      <div key={reply.id} className="fly-reply-card">
                        <strong>{reply.author}</strong>
                        <p className="meta">{reply.body}</p>
                        <span className="fly-reply-date">{formatDate(reply.createdAt)}</span>
                      </div>
                    ))}
                  </div>

                  <form className="fly-reply-form" onSubmit={(event) => submitReply(event, selectedTopic.id, thread.id)}>
                    <input
                      value={replyDrafts[thread.id]?.author ?? ""}
                      onChange={(event) =>
                        setReplyDrafts((current) => ({
                          ...current,
                          [thread.id]: {
                            author: event.target.value,
                            body: current[thread.id]?.body ?? "",
                          },
                        }))
                      }
                      placeholder="Name"
                      className="fly-input"
                    />
                    <textarea
                      value={replyDrafts[thread.id]?.body ?? ""}
                      onChange={(event) =>
                        setReplyDrafts((current) => ({
                          ...current,
                          [thread.id]: {
                            author: current[thread.id]?.author ?? "",
                            body: event.target.value,
                          },
                        }))
                      }
                      placeholder="Write a reply"
                      className="fly-textarea"
                      rows={3}
                    />
                    <button type="submit" className="button-secondary" disabled={isPending}>
                      Reply
                    </button>
                  </form>
                </article>
              ))}
            </section>
          </>
        ) : null}
      </div>
    </div>
  );
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));
}
