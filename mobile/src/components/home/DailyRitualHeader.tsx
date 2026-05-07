import { StyleSheet, Text, View } from "react-native";
import { DailyReadingStat, EngagementProfile } from "@/types/api";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";

type Props = {
  profile?: EngagementProfile;
  daily?: DailyReadingStat;
};

function formLabel(form?: string) {
  switch (form) {
    case "GLOW":
      return "Lumo is glowing";
    case "BLOOM":
      return "Lumo is blooming";
    case "GUIDE":
      return "Lumo is guiding";
    case "SAGE":
      return "Lumo is radiant";
    default:
      return "Lumo is waking up";
  }
}

export function DailyRitualHeader({ profile, daily }: Props) {
  const insights = daily?.highlightsCreated ?? 0;
  const minutes = daily?.minutesRead ?? 0;
  const streak = profile?.currentStreakDays ?? 0;

  return (
    <View style={styles.wrap}>
      <View style={styles.left}>
        <Text style={styles.kicker}>Daily ritual</Text>
        <Text style={styles.title}>{streak} day streak</Text>
        <Text style={styles.subtitle}>
          {insights} insights today · {minutes} min read
        </Text>
      </View>
      <View style={styles.mascot}>
        <View style={styles.glow} />
        <Text style={styles.mascotFace}>◔</Text>
      </View>
      <Text style={styles.mascotLabel}>{formLabel(profile?.mascot?.currentForm)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.lg,
    borderRadius: 28,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border
  },
  left: {
    paddingRight: 96
  },
  kicker: {
    color: colors.accentDeep,
    textTransform: "uppercase",
    fontSize: 12,
    letterSpacing: 1.2,
    fontWeight: "700",
    marginBottom: 8
  },
  title: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700"
  },
  subtitle: {
    color: colors.textSoft,
    fontSize: 15,
    marginTop: 6
  },
  mascot: {
    position: "absolute",
    right: 18,
    top: 18,
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.accentSoft
  },
  glow: {
    position: "absolute",
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFF0B8"
  },
  mascotFace: {
    fontSize: 26,
    color: colors.text
  },
  mascotLabel: {
    marginTop: spacing.md,
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "600"
  }
});
