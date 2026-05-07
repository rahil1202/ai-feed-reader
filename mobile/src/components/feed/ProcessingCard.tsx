import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Article } from "@/types/api";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";

type Props = {
  article: Article;
};

export function ProcessingCard({ article }: Props) {
  const { height } = useWindowDimensions();
  const failed = article.status === "FAILED";

  return (
    <View style={[styles.page, { minHeight: height - 32 }]}>
      <View style={styles.card}>
        <Text style={styles.kicker}>{failed ? "Import failed" : "Import in progress"}</Text>
        <Text style={styles.title}>{article.title}</Text>
        <Text style={styles.body}>
          {failed
            ? "This source could not be processed. Try saving it again or use a different source."
            : "We are parsing this source into reading cards. It will appear in your library once ready."}
        </Text>
        <View style={[styles.badge, failed && styles.badgeFailed]}>
          <Text style={[styles.badgeText, failed && styles.badgeTextFailed]}>{article.status ?? "PROCESSING"}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    justifyContent: "center",
    backgroundColor: colors.cream
  },
  card: {
    borderRadius: 28,
    padding: spacing.lg,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 320,
    justifyContent: "center"
  },
  kicker: {
    color: colors.accentDeep,
    fontSize: 12,
    textTransform: "uppercase",
    fontWeight: "700",
    letterSpacing: 1.1,
    marginBottom: spacing.sm
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    color: colors.text,
    fontWeight: "700",
    marginBottom: spacing.md
  },
  body: {
    color: colors.textSoft,
    fontSize: 17,
    lineHeight: 28
  },
  badge: {
    marginTop: spacing.lg,
    alignSelf: "flex-start",
    backgroundColor: colors.accentSoft,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  badgeFailed: {
    backgroundColor: "#F3DDD8"
  },
  badgeText: {
    color: colors.accentDeep,
    fontWeight: "700"
  },
  badgeTextFailed: {
    color: colors.danger
  }
});
