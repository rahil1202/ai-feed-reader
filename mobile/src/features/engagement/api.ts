import { apiFetch } from "@/api/client";
import { DailyReadingStat, EngagementGoal, EngagementProfile, MascotProgress, NotificationPreferences, WeeklyLearningReport } from "@/types/api";

export function getEngagementProfile() {
  return apiFetch<EngagementProfile>("/engagement/profile");
}

export function getDailyReading() {
  return apiFetch<DailyReadingStat>("/engagement/daily");
}

export function getWeeklyReport() {
  return apiFetch<WeeklyLearningReport>("/engagement/weekly-report");
}

export function getGoals() {
  return apiFetch<{ items: EngagementGoal[] }>("/engagement/goals");
}

export function getMascotProgress() {
  return apiFetch<MascotProgress>("/mascot/progression");
}

export function getNotificationPreferences() {
  return apiFetch<NotificationPreferences>("/notifications/preferences");
}

export function updateNotificationPreferences(payload: Partial<NotificationPreferences>) {
  return apiFetch<NotificationPreferences>("/notifications/preferences", {
    method: "PATCH",
    body: JSON.stringify(payload)
  });
}
