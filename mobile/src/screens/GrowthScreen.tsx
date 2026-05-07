import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { DailyRitualHeader } from "@/components/home/DailyRitualHeader";
import { StatCard } from "@/components/growth/StatCard";
import { getDailyReading, getEngagementProfile, getMascotProgress, getNotificationPreferences, getWeeklyReport, updateNotificationPreferences } from "@/features/engagement/api";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";

export function GrowthScreen() {
  const queryClient = useQueryClient();
  const profileQuery = useQuery({ queryKey: ["engagement-profile"], queryFn: getEngagementProfile });
  const dailyQuery = useQuery({ queryKey: ["daily-reading"], queryFn: getDailyReading });
  const weeklyQuery = useQuery({ queryKey: ["weekly-report"], queryFn: getWeeklyReport });
  const mascotQuery = useQuery({ queryKey: ["mascot-progress"], queryFn: getMascotProgress });
  const notificationQuery = useQuery({ queryKey: ["notification-preferences"], queryFn: getNotificationPreferences });
  const notificationMutation = useMutation({
    mutationFn: updateNotificationPreferences,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["notification-preferences"] });
    }
  });

  const profile = profileQuery.data;
  const daily = dailyQuery.data;
  const weekly = weeklyQuery.data;
  const mascot = mascotQuery.data;
  const notifications = notificationQuery.data;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <DailyRitualHeader profile={profile} daily={daily} />

        <View style={styles.grid}>
          <StatCard label="Knowledge score" value={profile?.knowledgeScore ?? 0} tone="accent" />
          <StatCard label="Longest streak" value={`${profile?.longestStreakDays ?? 0} days`} />
        </View>

        <View style={styles.grid}>
          <StatCard label="Minutes this week" value={weekly?.minutesRead ?? 0} />
          <StatCard label="Highlights this week" value={weekly?.highlightsCreated ?? 0} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Lumo</Text>
          <View style={styles.mascotCard}>
            <View style={styles.mascotOrb}>
              <Text style={styles.mascotFace}>◔</Text>
            </View>
            <View style={styles.mascotMeta}>
              <Text style={styles.mascotTitle}>{mascot?.currentForm ?? "SPARK"}</Text>
              <Text style={styles.mascotBody}>
                Level {mascot?.level ?? 1} · {mascot?.xp ?? 0} xp · {mascot?.moodState ?? "resting"}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Weekly report</Text>
          <View style={styles.reportCard}>
            <Text style={styles.reportSummary}>{weekly?.summaryText ?? "Your weekly reflection will appear after more reading."}</Text>
            <Text style={styles.reportMeta}>
              {weekly?.articlesFinished ?? 0} articles finished · {weekly?.quotesSaved ?? 0} quotes saved
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notification rhythm</Text>
          <View style={styles.prefRow}>
            <Text style={styles.prefLabel}>Daily reminder</Text>
            <Switch
              value={notifications?.dailyReminderEnabled ?? false}
              onValueChange={(value) => notificationMutation.mutate({ dailyReminderEnabled: value })}
            />
          </View>
          <View style={styles.prefRow}>
            <Text style={styles.prefLabel}>Weekly report</Text>
            <Switch
              value={notifications?.weeklyReportEnabled ?? false}
              onValueChange={(value) => notificationMutation.mutate({ weeklyReportEnabled: value })}
            />
          </View>
          <View style={styles.prefRow}>
            <Text style={styles.prefLabel}>Streak reminder</Text>
            <Switch
              value={notifications?.streakReminderEnabled ?? false}
              onValueChange={(value) => notificationMutation.mutate({ streakReminderEnabled: value })}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.cream
  },
  container: {
    paddingBottom: spacing.xxl
  },
  grid: {
    flexDirection: "row",
    gap: spacing.md,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md
  },
  section: {
    marginHorizontal: spacing.md,
    marginTop: spacing.md
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 21,
    fontWeight: "700",
    marginBottom: spacing.md
  },
  mascotCard: {
    borderRadius: 24,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    flexDirection: "row",
    alignItems: "center"
  },
  mascotOrb: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.accentSoft,
    justifyContent: "center",
    alignItems: "center"
  },
  mascotFace: {
    fontSize: 28,
    color: colors.text
  },
  mascotMeta: {
    marginLeft: spacing.md,
    flex: 1
  },
  mascotTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "700"
  },
  mascotBody: {
    color: colors.textSoft,
    fontSize: 15,
    marginTop: 4
  },
  reportCard: {
    borderRadius: 24,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg
  },
  reportSummary: {
    color: colors.text,
    fontSize: 17,
    lineHeight: 28
  },
  reportMeta: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: spacing.md,
    fontWeight: "700"
  },
  prefRow: {
    borderRadius: 18,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  prefLabel: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "600"
  }
});
