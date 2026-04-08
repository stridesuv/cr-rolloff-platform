import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { z } from "zod";

const forumFilePath = path.join(process.cwd(), "data", "forum.json");

const replySchema = z.object({
  id: z.string(),
  author: z.string(),
  body: z.string(),
  createdAt: z.string(),
});

const threadSchema = z.object({
  id: z.string(),
  author: z.string(),
  title: z.string(),
  body: z.string(),
  createdAt: z.string(),
  replies: z.array(replySchema),
});

const topicSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  threads: z.array(threadSchema),
});

const forumSchema = z.object({
  topics: z.array(topicSchema),
});

export type ForumState = z.infer<typeof forumSchema>;
export type ForumTopic = z.infer<typeof topicSchema>;
export type ForumThread = z.infer<typeof threadSchema>;

export const createThreadSchema = z.object({
  topicId: z.string().min(1),
  author: z.string().trim().min(2).max(40),
  title: z.string().trim().min(4).max(120),
  body: z.string().trim().min(10).max(800),
});

export const createReplySchema = z.object({
  topicId: z.string().min(1),
  threadId: z.string().min(1),
  author: z.string().trim().min(2).max(40),
  body: z.string().trim().min(2).max(400),
});

async function readForumState() {
  const raw = await fs.readFile(forumFilePath, "utf8");
  return forumSchema.parse(JSON.parse(raw));
}

async function writeForumState(state: ForumState) {
  await fs.writeFile(forumFilePath, JSON.stringify(state, null, 2));
}

export async function listForumState() {
  return readForumState();
}

export async function createForumThread(input: z.infer<typeof createThreadSchema>) {
  const state = await readForumState();
  const topic = state.topics.find((item) => item.id === input.topicId);

  if (!topic) {
    throw new Error("Topic not found.");
  }

  const thread: ForumThread = {
    id: randomUUID(),
    author: input.author,
    title: input.title,
    body: input.body,
    createdAt: new Date().toISOString(),
    replies: [],
  };

  topic.threads.unshift(thread);
  await writeForumState(state);

  return thread;
}

export async function createForumReply(input: z.infer<typeof createReplySchema>) {
  const state = await readForumState();
  const topic = state.topics.find((item) => item.id === input.topicId);

  if (!topic) {
    throw new Error("Topic not found.");
  }

  const thread = topic.threads.find((item) => item.id === input.threadId);

  if (!thread) {
    throw new Error("Thread not found.");
  }

  const reply = {
    id: randomUUID(),
    author: input.author,
    body: input.body,
    createdAt: new Date().toISOString(),
  };

  thread.replies.push(reply);
  await writeForumState(state);

  return reply;
}
