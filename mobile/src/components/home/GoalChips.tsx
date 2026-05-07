import { StyleSheet, Text, View } from "react-native";
import { DailyReadingStat, EngagementProfile } from "@/types/api";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";

type Props = {
  profile?: EngagementProfile;
  daily?: DailyReadingStat;
};

export function GoalChips({ profile, daily }: Props) {
  const chips = [
    `${Math.max(0, 5 - (daily?.minutesRead ?? 0))} min left`,
    `${Math.max(0, (profile?.dailyInsightGoal ?? 3) - (daily?.highlightsCreated ?? 0))} insights left`,
    `${daily?.articlesFinished ?? 0} finished`
  ];

  return (
    <View style={styles.row}>
      {chips.map((chip) => (
        <View key={chip} style={styles.chip}>
          <Text style={styles.text}>{chip}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: spacing.sm,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    flexWrap: "wrap"
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: colors.paperStrong
  },
  text: {
    color: colors.accentDeep,
    fontWeight: "700",
    fontSize: 13
  }
});
