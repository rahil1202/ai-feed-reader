import { useInfiniteQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { DailyRitualHeader } from "@/components/home/DailyRitualHeader";
import { GoalChips } from "@/components/home/GoalChips";
import { getDailyReading, getEngagementProfile } from "@/features/engagement/api";
import { getDiscoverFeed, getLibraryFeed } from "@/features/feed/api";
import { ScrollFeed } from "@/components/feed/ScrollFeed";
import { useSessionStore } from "@/store/sessionStore";
import { Article, SavedItem } from "@/types/api";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { useQuery } from "@tanstack/react-query";

export function HomeScreen() {
  const navigation = useNavigation<any>();
  const feedTab = useSessionStore((state) => state.feedTab);
  const setFeedTab = useSessionStore((state) => state.setFeedTab);
  const profileQuery = useQuery({ queryKey: ["engagement-profile"], queryFn: getEngagementProfile });
  const dailyQuery = useQuery({ queryKey: ["daily-reading"], queryFn: getDailyReading });

  const discoverQuery = useInfiniteQuery({
    queryKey: ["discover-feed"],
    queryFn: ({ pageParam }) => getDiscoverFeed(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor
  });

  const libraryQuery = useInfiniteQuery({
    queryKey: ["library-feed"],
    queryFn: ({ pageParam }) => getLibraryFeed(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor
  });

  const discoverItems = useMemo(
    () => discoverQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [discoverQuery.data]
  );
  const libraryItems = useMemo(
    () => libraryQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [libraryQuery.data]
  );
  const processingCount = useMemo(
    () => libraryItems.filter((item) => item.article.status === "PROCESSING").length,
    [libraryItems]
  );

  const activeItems = (feedTab === "discover" ? discoverItems : libraryItems) as Array<Article | SavedItem>;
  const activeLoading = feedTab === "discover" ? discoverQuery.isLoading : libraryQuery.isLoading;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>DeepScroll</Text>
        <Text style={styles.subtitle}>A vertical reading ritual for your saved ideas.</Text>
      </View>
      <DailyRitualHeader profile={profileQuery.data} daily={dailyQuery.data} />
      <GoalChips profile={profileQuery.data} daily={dailyQuery.data} />

      <View style={styles.tabs}>
        <Pressable
          onPress={() => setFeedTab("discover")}
          style={[styles.tab, feedTab === "discover" && styles.tabActive]}
        >
          <Text style={[styles.tabText, feedTab === "discover" && styles.tabTextActive]}>Discover</Text>
        </Pressable>
        <Pressable
          onPress={() => setFeedTab("library")}
          style={[styles.tab, feedTab === "library" && styles.tabActive]}
        >
          <Text style={[styles.tabText, feedTab === "library" && styles.tabTextActive]}>
            My Library{processingCount ? ` · ${processingCount} processing` : ""}
          </Text>
        </Pressable>
      </View>

      <ScrollFeed
        items={activeItems}
        loading={activeLoading}
        onEndReached={() => {
          if (feedTab === "discover") {
            discoverQuery.fetchNextPage();
          } else {
            libraryQuery.fetchNextPage();
          }
        }}
        onPressCard={(article) => navigation.navigate("Reader", { articleId: article.id, title: article.title })}
        emptyTitle={feedTab === "discover" ? "Your discover feed is quiet" : "Your library is empty"}
        emptyBody={
          feedTab === "discover"
            ? "Add interests and saved reading to shape what shows up here."
            : "Paste a URL or save a text snippet to start building your reading stream."
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.cream
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "700"
  },
  subtitle: {
    marginTop: 6,
    color: colors.textSoft,
    fontSize: 15
  },
  tabs: {
    flexDirection: "row",
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.paperStrong,
    borderRadius: 999,
    padding: 4
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 999
  },
  tabActive: {
    backgroundColor: colors.card
  },
  tabText: {
    color: colors.textSoft,
    fontWeight: "700"
  },
  tabTextActive: {
    color: colors.text
  }
});
