import { Pressable, StyleSheet, Text, View } from "react-native";
import { Highlight } from "@/types/api";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";

type Props = {
  item: Highlight;
  onReview: () => void;
  onSaveQuote: () => void;
};

export function HighlightRow({ item, onReview, onSaveQuote }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.text}>{item.text}</Text>
      <Text style={styles.meta}>
        {item.article.title} · Card {item.chunk.sequence + 1}
      </Text>
      <View style={styles.actions}>
        <Pressable onPress={onReview} style={styles.secondary}>
          <Text style={styles.secondaryText}>Review</Text>
        </Pressable>
        <Pressable onPress={onSaveQuote} style={styles.primary}>
          <Text style={styles.primaryText}>{item.savedToQuotes ? "Saved quote" : "Save quote"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 22,
    padding: spacing.md,
    marginBottom: spacing.md
  },
  text: {
    fontSize: 18,
    lineHeight: 28,
    color: colors.text,
    marginBottom: spacing.sm
  },
  meta: {
    color: colors.textMuted,
    fontSize: 13,
    marginBottom: spacing.md
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm
  },
  primary: {
    flex: 1,
    backgroundColor: colors.accentDeep,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center"
  },
  secondary: {
    flex: 1,
    backgroundColor: colors.paperStrong,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center"
  },
  primaryText: {
    color: colors.paper,
    fontWeight: "700"
  },
  secondaryText: {
    color: colors.text,
    fontWeight: "700"
  }
});
