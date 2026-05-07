import { StyleSheet, Text, View } from "react-native";
import { Quote } from "@/types/api";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";

type Props = {
  item: Quote;
};

export function QuoteCard({ item }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.quoteMark}>“</Text>
      <Text style={styles.text}>{item.text}</Text>
      <Text style={styles.meta}>{item.article.title}</Text>
      {item.note ? <Text style={styles.note}>{item.note}</Text> : null}
      {item.topicTagsJson?.length ? (
        <View style={styles.tags}>
          {item.topicTagsJson.map((tag) => (
            <View key={tag} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    padding: spacing.lg,
    marginBottom: spacing.md
  },
  quoteMark: {
    color: colors.accentDeep,
    fontSize: 36,
    lineHeight: 36,
    marginBottom: spacing.sm
  },
  text: {
    color: colors.text,
    fontSize: 19,
    lineHeight: 30,
    marginBottom: spacing.md
  },
  meta: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700"
  },
  note: {
    marginTop: spacing.sm,
    color: colors.textSoft,
    fontSize: 14,
    lineHeight: 22
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.md
  },
  tag: {
    backgroundColor: colors.accentSoft,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  tagText: {
    color: colors.accentDeep,
    fontWeight: "700",
    fontSize: 12
  }
});
