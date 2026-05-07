import { useMemo, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArticleViewer } from "@/components/reader/ArticleViewer";
import { HighlightOverlay } from "@/components/reader/HighlightOverlay";
import { createBookmark, getBookmarks, removeBookmark } from "@/features/library/api";
import { createHighlight } from "@/features/reader/api";
import { createQuote } from "@/features/vault/api";
import { buildOfflineEvent, mergeOfflineBookmarks, useOfflineStore } from "@/store/offlineStore";
import { Article, SavedItem } from "@/types/api";
import { RootStackParamList } from "@/types/navigation";
import { colors } from "@/theme/colors";

type Props = NativeStackScreenProps<RootStackParamList, "Reader">;

function flattenArticles(items: Array<Article | SavedItem>) {
  return items.map((item) => ("article" in item ? item.article : item));
}

export function ReaderScreen({ route }: Props) {
  const [selectedText, setSelectedText] = useState("");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const { getCachedArticle, queueEvent, pendingEvents } = useOfflineStore((state) => ({
    getCachedArticle: state.getCachedArticle,
    queueEvent: state.queueEvent,
    pendingEvents: state.pendingEvents
  }));

  const discoverCache = queryClient.getQueryData<{ pages: Array<{ items: Article[] }> }>(["discover-feed"]);
  const libraryCache = queryClient.getQueryData<{ pages: Array<{ items: SavedItem[] }> }>(["library-feed"]);
  const bookmarksQuery = useQuery({
    queryKey: ["bookmarks"],
    queryFn: getBookmarks
  });

  const article = useMemo(() => {
    const discoverArticles = discoverCache?.pages.flatMap((page) => page.items) ?? [];
    const libraryArticles = flattenArticles(libraryCache?.pages.flatMap((page) => page.items) ?? []);
    return [...discoverArticles, ...libraryArticles].find((item) => item.id === route.params.articleId) ?? getCachedArticle(route.params.articleId);
  }, [discoverCache, getCachedArticle, libraryCache, route.params.articleId]);
  const mergedBookmarks = useMemo(
    () => mergeOfflineBookmarks(bookmarksQuery.data?.items ?? [], pendingEvents),
    [bookmarksQuery.data?.items, pendingEvents]
  );
  const isBookmarked = !!mergedBookmarks.some((item) => item.article.id === route.params.articleId);

  const highlightMutation = useMutation({
    mutationFn: createHighlight,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["highlights"] });
      setSelectedText("");
      setSelectedIndex(null);
      Alert.alert("Highlighted", "Saved to your highlights.");
    }
  });

  const quoteMutation = useMutation({
    mutationFn: createQuote,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["quotes"] });
      setSelectedText("");
      setSelectedIndex(null);
      Alert.alert("Saved", "Quote added to your vault.");
    }
  });
  const bookmarkMutation = useMutation({
    mutationFn: async () => {
      if (isBookmarked) {
        return removeBookmark(route.params.articleId);
      }
      return createBookmark(route.params.articleId);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["bookmarks"] });
      Alert.alert("Updated", isBookmarked ? "Bookmark removed." : "Saved to bookmarks.");
    },
    onError: () => {
      queueEvent(buildOfflineEvent(isBookmarked ? "bookmark.remove" : "bookmark.create", { articleId: route.params.articleId }));
      Alert.alert("Saved offline", "This bookmark action will sync the next time you reconnect.");
    }
  });

  if (!article) {
    return <View style={styles.fallback} />;
  }

  return (
    <View style={styles.container}>
      <ArticleViewer
        article={article}
        onSelectParagraph={(text, index) => {
          setSelectedText(text);
          setSelectedIndex(index);
        }}
        onBookmark={() => bookmarkMutation.mutate()}
        onSave={() => Alert.alert("Saved", "This article already lives in your reading system.")}
      />
      <HighlightOverlay
        visible={!!selectedText}
        selectedText={selectedText}
        onClose={() => {
          setSelectedText("");
          setSelectedIndex(null);
        }}
        onSaveQuote={() => {
          quoteMutation.mutate(
            {
              articleId: article.id,
              text: selectedText
            },
            {
              onError: () => {
                queueEvent(buildOfflineEvent("quote.create", {
                  articleId: article.id,
                  text: selectedText
                }));
                setSelectedText("");
                setSelectedIndex(null);
                Alert.alert("Saved offline", "Your quote is queued and will sync later.");
              }
            }
          );
        }}
        onHighlight={() => {
          const chunk = article.chunks?.[selectedIndex ?? 0] ?? article.chunks?.[0];
          if (!chunk) return;

          highlightMutation.mutate(
            {
              articleId: article.id,
              chunkId: chunk.id,
              text: selectedText,
              startOffset: 0,
              endOffset: selectedText.length
            },
            {
              onError: () => {
                queueEvent(buildOfflineEvent("highlight.create", {
                  articleId: article.id,
                  chunkId: chunk.id,
                  text: selectedText,
                  startOffset: 0,
                  endOffset: selectedText.length
                }));
                setSelectedText("");
                setSelectedIndex(null);
                Alert.alert("Saved offline", "Your highlight is queued and will sync later.");
              }
            }
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper
  },
  fallback: {
    flex: 1,
    backgroundColor: colors.paper
  }
});
