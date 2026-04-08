// @ts-nocheck
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/server-session";
import { NotificationSummary, UserRole } from "@/types/domain";

export async function notifyUsers(userIds: string[], title: string, body: string, channel = "IN_APP") {
  if (!process.env.DATABASE_URL || userIds.length === 0) {
    return;
  }

  const uniqueUserIds = [...new Set(userIds)];

  await prisma.notification.createMany({
    data: uniqueUserIds.map((userId) => ({
      userId,
      channel,
      title,
      body,
      sentAt: new Date(),
    })),
  });
}

export async function notifyRoles(roles: UserRole[], title: string, body: string, channel = "IN_APP") {
  if (!process.env.DATABASE_URL || roles.length === 0) {
    return;
  }

  const users = await prisma.user.findMany({
    where: {
      role: {
        in: roles,
      },
    },
    select: {
      id: true,
    },
  });

  await notifyUsers(
    users.map((user) => user.id),
    title,
    body,
    channel,
  );
}

export async function listCurrentUserNotifications(limit = 12): Promise<NotificationSummary[]> {
  const session = await getServerSession();

  if (!session.userId || !process.env.DATABASE_URL) {
    return [];
  }

  const notifications = await prisma.notification.findMany({
    where: {
      userId: session.userId,
    },
    orderBy: [{ sentAt: "desc" }, { id: "desc" }],
    take: limit,
  });

  return notifications.map((notification) => ({
    id: notification.id,
    channel: notification.channel,
    title: notification.title,
    body: notification.body,
    sentAt: notification.sentAt?.toISOString(),
    readAt: notification.readAt?.toISOString(),
  }));
}

export async function markNotificationRead(notificationId: string) {
  if (!process.env.DATABASE_URL) {
    return null;
  }

  return prisma.notification.update({
    where: { id: notificationId },
    data: { readAt: new Date() },
  });
}
