import { useMemo } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { Article, Chunk, SavedItem } from "@/types/api";
import { ReadingCard } from "@/components/cards/ReadingCard";
import { ProcessingCard } from "@/components/feed/ProcessingCard";
import { colors } from "@/theme/colors";

type FeedCardItem = {
  id: string;
  article: Article;
  chunk?: Chunk;
};

type Props = {
  items: Array<Article | SavedItem>;
  loading?: boolean;
  onEndReached?: () => void;
  onPressCard: (article: Article) => void;
  emptyTitle: string;
  emptyBody: string;
};

function hasArticle(input: Article | SavedItem): input is SavedItem {
  return "article" in input;
}

export function ScrollFeed({ items, loading, onEndReached, onPressCard, emptyTitle, emptyBody }: Props) {
  const cards = useMemo<FeedCardItem[]>(() => {
    return items.flatMap((item) => {
      const article = hasArticle(item) ? item.article : item;
      const chunks = article.chunks?.length ? article.chunks : [];
      if (!chunks.length) {
        return [
          {
            id: `${article.id}:status`,
            article
          }
        ];
      }
      return chunks.slice(0, 1).map((chunk) => ({
        id: `${article.id}:${chunk.id}`,
        article,
        chunk
      }));
    });
  }, [items]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accentDeep} />
      </View>
    );
  }

  if (!cards.length) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyTitle}>{emptyTitle}</Text>
        <Text style={styles.emptyBody}>{emptyBody}</Text>
      </View>
    );
  }

  return (
    <FlashList
      data={cards}
      renderItem={({ item }) => (
        item.chunk ? (
          <ReadingCard
            article={item.article}
            chunk={item.chunk}
            onPress={() => onPressCard(item.article)}
          />
        ) : (
          <ProcessingCard article={item.article} />
        )
      )}
      keyExtractor={(item) => item.id}
      estimatedItemSize={780}
      pagingEnabled
      snapToAlignment="start"
      decelerationRate="fast"
      showsVerticalScrollIndicator={false}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
    />
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    backgroundColor: colors.cream
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 8
  },
  emptyBody: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.textSoft,
    textAlign: "center"
  }
});
