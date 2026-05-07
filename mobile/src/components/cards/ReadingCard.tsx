import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Article, Chunk } from "@/types/api";
import { ProgressBar } from "@/components/feed/ProgressBar";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { progressFromChunk } from "@/utils/content";

type Props = {
  article: Article;
  chunk: Chunk;
  onPress: () => void;
};

export function ReadingCard({ article, chunk, onPress }: Props) {
  const { height } = useWindowDimensions();
  const progress = progressFromChunk(chunk.sequence, article.chunks?.length ?? 1);

  return (
    <Pressable onPress={onPress} style={[styles.page, { minHeight: height - 32 }]}>
      <LinearGradient
        colors={[colors.paper, colors.cream]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        {article.imageUrl ? <Image source={{ uri: article.imageUrl }} style={styles.image} resizeMode="cover" /> : null}

        <View style={styles.metaRow}>
          <Text style={styles.kicker}>DeepScroll</Text>
          <Text style={styles.time}>{article.estimatedMins} min read</Text>
        </View>

        <Text style={styles.title}>{article.title}</Text>
        {!!article.author && <Text style={styles.author}>By {article.author}</Text>}

        <Text style={styles.chunk}>{chunk.content}</Text>

        <View style={styles.footer}>
          <ProgressBar value={progress} />
          <View style={styles.footerRow}>
            <Text style={styles.caption}>
              Card {chunk.sequence + 1} of {article.chunks?.length ?? 1}
            </Text>
            <Text style={styles.caption}>Tap to open reader</Text>
          </View>
        </View>
      </LinearGradient>
    </Pressable>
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
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#8D856F",
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 4
  },
  image: {
    height: 220,
    borderRadius: 22,
    marginBottom: spacing.md
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm
  },
  kicker: {
    color: colors.accentDeep,
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    fontWeight: "700"
  },
  time: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "600"
  },
  title: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700",
    marginBottom: spacing.xs
  },
  author: {
    color: colors.textSoft,
    fontSize: 15,
    marginBottom: spacing.md
  },
  chunk: {
    color: colors.text,
    fontSize: 18,
    lineHeight: 30,
    flexShrink: 1
  },
  footer: {
    marginTop: spacing.lg,
    gap: spacing.sm
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "space-between"
  },
  caption: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "600"
  }
});
