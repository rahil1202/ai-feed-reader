import { Pressable, StyleSheet, Text, View } from "react-native";
import { Article } from "@/types/api";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";

type Props = {
  article: Article;
  onOpen: () => void;
  onToggleBookmark?: () => void;
  isBookmarked?: boolean;
};

export function LibraryItemRow({ article, onOpen, onToggleBookmark, isBookmarked }: Props) {
  return (
    <Pressable onPress={onOpen} style={styles.card}>
      <View style={styles.meta}>
        <Text style={styles.title} numberOfLines={2}>{article.title}</Text>
        <Text style={styles.subtitle}>
          {article.status ?? "READY"} · {article.estimatedMins} min
        </Text>
      </View>
      {onToggleBookmark ? (
        <Pressable onPress={onToggleBookmark} style={[styles.bookmark, isBookmarked && styles.bookmarkActive]}>
          <Text style={[styles.bookmarkText, isBookmarked && styles.bookmarkTextActive]}>
            {isBookmarked ? "Saved" : "Save"}
          </Text>
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md
  },
  meta: {
    flex: 1
  },
  title: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "700"
  },
  subtitle: {
    color: colors.textSoft,
    fontSize: 13,
    marginTop: 4
  },
  bookmark: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: colors.paperStrong
  },
  bookmarkActive: {
    backgroundColor: colors.accentSoft
  },
  bookmarkText: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 12
  },
  bookmarkTextActive: {
    color: colors.accentDeep
  }
});
