import { StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";

type Props = {
  label: string;
  value: string | number;
  tone?: "paper" | "accent";
};

export function StatCard({ label, value, tone = "paper" }: Props) {
  return (
    <View style={[styles.card, tone === "accent" && styles.accentCard]}>
      <Text style={[styles.value, tone === "accent" && styles.accentValue]}>{value}</Text>
      <Text style={[styles.label, tone === "accent" && styles.accentLabel]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 22,
    padding: spacing.md
  },
  accentCard: {
    backgroundColor: colors.accentDeep,
    borderColor: colors.accentDeep
  },
  value: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 4
  },
  label: {
    color: colors.textSoft,
    fontSize: 14
  },
  accentValue: {
    color: colors.paper
  },
  accentLabel: {
    color: colors.paperStrong
  }
});
