
/**
 * Browser Notification Utility
 * Sends native browser notifications for important events
 */

export interface NotificationOptions {
  title: string;
  body?: string;
  icon?: string;
  badge?: string;
  tag?: string;
  requireInteraction?: boolean;
}

/**
 * Check whether browser notifications are supported
 */
function isNotificationSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "Notification" in window
  );
}

/**
 * Request notification permission from user
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!isNotificationSupported()) {
    console.log("This browser does not support notifications");
    return false;
  }

  if (Notification.permission === "granted") {
    return true;
  }

  if (Notification.permission === "denied") {
    return false;
  }

  try {
    const permission = await Notification.requestPermission();
    return permission === "granted";
  } catch (error) {
    console.error("Notification permission error:", error);
    return false;
  }
}

/**
 * Send a notification
 */
export function sendNotification(
  options: NotificationOptions
): Notification | null {
  if (!isNotificationSupported()) {
    return null;
  }

  if (Notification.permission !== "granted") {
    return null;
  }

  try {
    const notification = new Notification(options.title, {
      body: options.body,
      icon: options.icon || "/favicon.ico",
      badge: options.badge,
      tag: options.tag,
      requireInteraction: options.requireInteraction ?? false,
    });

    return notification;
  } catch (error) {
    console.error("Failed to send notification:", error);
    return null;
  }
}

/**
 * Send budget warning notification
 */
export function notifyBudgetWarning(
  category: string,
  percentUsed: number,
  remainingAmount: number
): Notification | null {
  return sendNotification({
    title: `${category} Budget Warning`,
    body: `You've spent ${percentUsed.toFixed(0)}% of your budget. Only ₹${remainingAmount.toFixed(2)} left.`,
    icon: "/favicon.ico",
    tag: `budget-${category}`,
    requireInteraction: percentUsed > 90,
  });
}

/**
 * Send budget exceeded notification
 */
export function notifyBudgetExceeded(
  category: string,
  overspentAmount: number
): Notification | null {
  return sendNotification({
    title: `⚠️ Budget Exceeded: ${category}`,
    body: `You've overspent by ₹${overspentAmount.toFixed(2)} in ${category}.`,
    icon: "/favicon.ico",
    tag: `budget-exceeded-${category}`,
    requireInteraction: true,
  });
}

/**
 * Send savings goal notification
 */
export function notifySavingsGoalReached(
  goalName: string
): Notification | null {
  return sendNotification({
    title: "🎉 Savings Goal Reached!",
    body: `Congratulations! You've reached your ${goalName} savings goal.`,
    icon: "/favicon.ico",
    tag: `savings-${goalName}`,
    requireInteraction: false,
  });
}

/**
 * Send grant/scholarship reminder
 */
export function notifyGrantReminder(
  grantName: string,
  daysUntilDeadline: number
): Notification | null {
  let urgency = "";

  if (daysUntilDeadline <= 1) {
    urgency = "🚨";
  } else if (daysUntilDeadline <= 7) {
    urgency = "⏰";
  } else {
    urgency = "📋";
  }

  return sendNotification({
    title: `${urgency} Grant Deadline Coming`,
    body: `${grantName} deadline in ${daysUntilDeadline} day${
      daysUntilDeadline !== 1 ? "s" : ""
    }.`,
    icon: "/favicon.ico",
    tag: `grant-${grantName}`,
    requireInteraction: daysUntilDeadline <= 3,
  });
}

/**
 * Send subscription reminder
 */
export function notifySubscriptionDue(
  subscriptionName: string,
  amount: number,
  daysUntilDue: number
): Notification | null {
  return sendNotification({
    title: "💳 Subscription Coming Due",
    body: `${subscriptionName} (₹${amount.toFixed(2)}) is due in ${daysUntilDue} day${
      daysUntilDue !== 1 ? "s" : ""
    }.`,
    icon: "/favicon.ico",
    tag: `subscription-${subscriptionName}`,
    requireInteraction: false,
  });
}

/**
 * Send daily spending check-in
 */
export function notifyDailyCheckin(
  dailySpent: number,
  dailyBudget: number
): Notification | null {
  const percentUsed =
    dailyBudget > 0 ? (dailySpent / dailyBudget) * 100 : 0;

  let message = "";

  if (percentUsed > 100) {
    message = `You've spent ₹${dailySpent.toFixed(2)} today (₹${(
      dailySpent - dailyBudget
    ).toFixed(2)} over daily budget).`;
  } else if (percentUsed > 75) {
    message = `You've spent ₹${dailySpent.toFixed(2)} today (${percentUsed.toFixed(
      0
    )}% of daily budget).`;
  } else {
    message = `You've spent ₹${dailySpent.toFixed(
      2
    )} today. Keep it up! 💪`;
  }

  return sendNotification({
    title: "📊 Daily Spending Check-in",
    body: message,
    icon: "/favicon.ico",
    tag: "daily-checkin",
    requireInteraction: false,
  });
}

/**
 * Check if notifications are supported and permitted
 */
export function canSendNotifications(): boolean {
  return (
    isNotificationSupported() &&
    Notification.permission === "granted"
  );
}
