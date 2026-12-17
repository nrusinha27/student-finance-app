"use client";

import { useState, useEffect } from "react";
import { Bell, Check, AlertCircle } from "lucide-react";
import { requestNotificationPermission, canSendNotifications } from "@/lib/notifications";

interface NotificationPreferences {
  budgetAlerts: boolean;
  subscriptionReminders: boolean;
  savingsGoalAlerts: boolean;
  grantDeadlineReminders: boolean;
  dailyCheckin: boolean;
}

export default function NotificationPreferences() {
  const [prefs, setPrefs] = useState<NotificationPreferences>({
    budgetAlerts: true,
    subscriptionReminders: true,
    savingsGoalAlerts: true,
    grantDeadlineReminders: true,
    dailyCheckin: false,
  });

  const [notificationsSupported, setNotificationsSupported] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supported = "Notification" in window;
    setNotificationsSupported(supported);
    setNotificationsEnabled(
      supported && ("Notification" in window && window.Notification.permission === "granted")
    );

    // Load saved preferences
    const saved = localStorage.getItem("notificationPrefs");
    if (saved) {
      setPrefs(JSON.parse(saved));
    }
  }, []);

  const handleEnableNotifications = async () => {
    setLoading(true);
    const granted = await requestNotificationPermission();
    setNotificationsEnabled(granted);
    setLoading(false);
  };

  const handleTogglePref = (key: keyof NotificationPreferences) => {
    const newPrefs = { ...prefs, [key]: !prefs[key] };
    setPrefs(newPrefs);
    localStorage.setItem("notificationPrefs", JSON.stringify(newPrefs));
  };

  if (!notificationsSupported) {
    return (
      <div className="bg-clay/10 border border-clay/30 rounded-lg p-4 flex items-start gap-3">
        <AlertCircle className="text-clay flex-shrink-0 mt-0.5" size={20} />
        <div>
          <p className="font-semibold text-clay">Notifications Not Supported</p>
          <p className="text-sm text-clay/70 mt-1">
            Your browser doesn't support push notifications.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-ink/5 rounded-lg border border-mint/30 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-moss flex items-center gap-2">
              <Bell size={20} />
              Notifications
            </h3>
            <p className="text-sm text-clay mt-1">
              Get alerts about your finances right in your browser
            </p>
          </div>
          {notificationsEnabled && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-moss/10 text-moss rounded-lg text-sm font-medium">
              <Check size={16} />
              Enabled
            </div>
          )}
        </div>

        {!notificationsEnabled && (
          <button
            onClick={handleEnableNotifications}
            disabled={loading}
            className="w-full px-4 py-2.5 bg-moss text-sand rounded-lg hover:bg-moss/90 transition-colors font-medium disabled:opacity-50 mb-6"
          >
            {loading ? "Requesting Permission..." : "Enable Notifications"}
          </button>
        )}

        {notificationsEnabled && (
          <div className="space-y-3">
            {Object.entries(prefs).map(([key, value]) => (
              <label
                key={key}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-sand/30 cursor-pointer transition-colors"
              >
                <input
                  type="checkbox"
                  checked={value}
                  onChange={() =>
                    handleTogglePref(key as keyof NotificationPreferences)
                  }
                  className="w-4 h-4 rounded border-mint/30 cursor-pointer accent-moss"
                />
                <div>
                  <p className="font-medium text-ink capitalize">
                    {key
                      .replace(/([A-Z])/g, " $1")
                      .trim()
                      .replace(/^./, (c) => c.toUpperCase())}
                  </p>
                  <p className="text-xs text-clay">
                    {getDescription(key)}
                  </p>
                </div>
              </label>
            ))}
          </div>
        )}
      </div>

      <p className="text-xs text-clay/60 text-center">
        💡 Tip: Enable notifications to stay on top of your finances!
      </p>
    </div>
  );
}

function getDescription(key: string): string {
  const descriptions: Record<string, string> = {
    budgetAlerts:
      "Alert when approaching or exceeding budget limits",
    subscriptionReminders:
      "Remind you about upcoming subscription charges",
    savingsGoalAlerts:
      "Celebrate when you reach savings goals",
    grantDeadlineReminders:
      "Remind you about grant and scholarship deadlines",
    dailyCheckin:
      "Daily summary of your spending",
  };
  return descriptions[key] || "";
}
