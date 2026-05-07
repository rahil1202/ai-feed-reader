import { useMemo, useState } from "react";
import { useNavigation } from "@react-navigation/native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LibraryItemRow } from "@/components/library/LibraryItemRow";
import { createBookmark, getBookmarks, getLibrary, removeBookmark } from "@/features/library/api";
import { buildOfflineEvent, mergeOfflineBookmarks, mergeOfflineSavedItems, useOfflineStore } from "@/store/offlineStore";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";

export function LibraryScreen() {
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"saved" | "bookmarks" | "offline">("saved");
  const {
    bundle,
    pendingEvents,
    isSyncing,
    downloadBundle,
    syncPending,
    queueEvent,
    getEstimatedStorageBytes
  } = useOfflineStore((state) => ({
    bundle: state.bundle,
    pendingEvents: state.pendingEvents,
    isSyncing: state.isSyncing,
    downloadBundle: state.downloadBundle,
    syncPending: state.syncPending,
    queueEvent: state.queueEvent,
    getEstimatedStorageBytes: state.getEstimatedStorageBytes
  }));
  const libraryQuery = useQuery({ queryKey: ["library"], queryFn: getLibrary });
  const bookmarksQuery = useQuery({ queryKey: ["bookmarks"], queryFn: getBookmarks });

  const mergedSavedItems = useMemo(
    () => mergeOfflineSavedItems(libraryQuery.data?.items ?? [], bundle),
    [bundle, libraryQuery.data?.items]
  );
  const mergedBookmarks = useMemo(
    () => mergeOfflineBookmarks(bookmarksQuery.data?.items ?? [], pendingEvents),
    [bookmarksQuery.data?.items, pendingEvents]
  );
  const bookmarkIds = useMemo(() => new Set(mergedBookmarks.map((item) => item.article.id)), [mergedBookmarks]);

  const bookmarkMutation = useMutation({
    mutationFn: async (articleId: string) => {
      if (bookmarkIds.has(articleId)) {
        return removeBookmark(articleId);
      }
      return createBookmark(articleId);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["bookmarks"] });
    },
    onError: async (_error, articleId) => {
      queueEvent(buildOfflineEvent(bookmarkIds.has(articleId) ? "bookmark.remove" : "bookmark.create", { articleId }));
      Alert.alert("Saved offline", "This bookmark action will sync the next time you reconnect.");
    }
  });

  const savedItems = mergedSavedItems;
  const readyItems = savedItems.filter((item) => item.article.status === "READY");
  const processingItems = savedItems.filter((item) => item.article.status !== "READY");
  const bookmarkedItems = mergedBookmarks;
  const offlineItems = bundle?.items ?? [];
  const storageBytes = getEstimatedStorageBytes();

  function formatStorage(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Library</Text>
        <Text style={styles.subtitle}>Manage your saved reading, bookmarks, and offline-ready items.</Text>

        <View style={styles.segment}>
          <Pressable onPress={() => setTab("saved")} style={[styles.segmentButton, tab === "saved" && styles.segmentActive]}>
            <Text style={[styles.segmentText, tab === "saved" && styles.segmentTextActive]}>Saved</Text>
          </Pressable>
          <Pressable onPress={() => setTab("bookmarks")} style={[styles.segmentButton, tab === "bookmarks" && styles.segmentActive]}>
            <Text style={[styles.segmentText, tab === "bookmarks" && styles.segmentTextActive]}>Bookmarks</Text>
          </Pressable>
          <Pressable onPress={() => setTab("offline")} style={[styles.segmentButton, tab === "offline" && styles.segmentActive]}>
            <Text style={[styles.segmentText, tab === "offline" && styles.segmentTextActive]}>Offline</Text>
          </Pressable>
        </View>

        {tab === "saved" ? (
          <>
            <Text style={styles.sectionTitle}>Ready to read</Text>
            {readyItems.map((item) => (
              <LibraryItemRow
                key={item.id}
                article={item.article}
                isBookmarked={bookmarkIds.has(item.article.id)}
                onToggleBookmark={() => bookmarkMutation.mutate(item.article.id)}
                onOpen={() => navigation.navigate("Reader", { articleId: item.article.id, title: item.article.title })}
              />
            ))}

            <Text style={styles.sectionTitle}>Processing</Text>
            {processingItems.map((item) => (
              <LibraryItemRow
                key={item.id}
                article={item.article}
                onOpen={() => {}}
              />
            ))}
          </>
        ) : null}

        {tab === "bookmarks" ? (
          bookmarkedItems.map((item) => (
            <LibraryItemRow
              key={item.id}
              article={item.article}
              isBookmarked
              onToggleBookmark={() => bookmarkMutation.mutate(item.article.id)}
              onOpen={() => navigation.navigate("Reader", { articleId: item.article.id, title: item.article.title })}
            />
          ))
        ) : null}

        {tab === "offline" ? (
          <>
            <Text style={styles.offlineCardTitle}>Offline bundle</Text>
            <View style={styles.offlineCard}>
              <Text style={styles.offlineBig}>{offlineItems.length}</Text>
              <Text style={styles.offlineBody}>articles cached locally with full chunks for low-connectivity reading</Text>
              <View style={styles.metrics}>
                <View style={styles.metricPill}>
                  <Text style={styles.metricLabel}>Storage</Text>
                  <Text style={styles.metricValue}>{formatStorage(storageBytes)}</Text>
                </View>
                <View style={styles.metricPill}>
                  <Text style={styles.metricLabel}>Pending sync</Text>
                  <Text style={styles.metricValue}>{pendingEvents.length}</Text>
                </View>
              </View>
              <Text style={styles.syncMeta}>
                {bundle?.downloadedAt ? `Last updated ${new Date(bundle.downloadedAt).toLocaleString()}` : "No offline bundle downloaded yet"}
              </Text>
              <View style={styles.actions}>
                <Pressable
                  onPress={async () => {
                    try {
                      await downloadBundle();
                      Alert.alert("Offline updated", "Your saved reading is now cached on this device.");
                    } catch (error) {
                      Alert.alert("Could not download", error instanceof Error ? error.message : "Try again");
                    }
                  }}
                  style={styles.primaryAction}
                >
                  <Text style={styles.primaryActionText}>{bundle ? "Refresh bundle" : "Download bundle"}</Text>
                </Pressable>
                <Pressable
                  onPress={async () => {
                    try {
                      const result = await syncPending();
                      Alert.alert("Sync complete", `${result.processed} actions synced${result.failed ? `, ${result.failed} failed` : ""}.`);
                      await Promise.all([
                        queryClient.invalidateQueries({ queryKey: ["bookmarks"] }),
                        queryClient.invalidateQueries({ queryKey: ["highlights-library"] }),
                        queryClient.invalidateQueries({ queryKey: ["quotes"] })
                      ]);
                    } catch (error) {
                      Alert.alert("Could not sync", error instanceof Error ? error.message : "Try again");
                    }
                  }}
                  style={[styles.secondaryAction, isSyncing && styles.secondaryActionDisabled]}
                >
                  <Text style={styles.secondaryActionText}>{isSyncing ? "Syncing..." : "Sync now"}</Text>
                </Pressable>
              </View>
            </View>
            {offlineItems.slice(0, 12).map((item) => (
              <LibraryItemRow
                key={item.id}
                article={item.article}
                isBookmarked={bookmarkIds.has(item.article.id)}
                onToggleBookmark={() => bookmarkMutation.mutate(item.article.id)}
                onOpen={() => navigation.navigate("Reader", { articleId: item.article.id, title: item.article.title })}
              />
            ))}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.cream
  },
  container: {
    padding: spacing.lg
  },
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: "700"
  },
  subtitle: {
    color: colors.textSoft,
    fontSize: 16,
    lineHeight: 25,
    marginTop: 6,
    marginBottom: spacing.lg
  },
  segment: {
    flexDirection: "row",
    backgroundColor: colors.paperStrong,
    borderRadius: 999,
    padding: 4,
    marginBottom: spacing.lg
  },
  segmentButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 999
  },
  segmentActive: {
    backgroundColor: colors.card
  },
  segmentText: {
    color: colors.textSoft,
    fontWeight: "700"
  },
  segmentTextActive: {
    color: colors.text
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: spacing.sm,
    marginTop: spacing.sm
  },
  offlineCardTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: spacing.sm
  },
  offlineCard: {
    borderRadius: 24,
    backgroundColor: colors.accentDeep,
    padding: spacing.lg,
    marginBottom: spacing.md
  },
  offlineBig: {
    color: colors.paper,
    fontSize: 36,
    fontWeight: "700"
  },
  offlineBody: {
    color: colors.paperStrong,
    fontSize: 15,
    lineHeight: 24,
    marginTop: spacing.sm
  },
  metrics: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.md
  },
  metricPill: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 18,
    padding: spacing.md
  },
  metricLabel: {
    color: colors.paperStrong,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.8
  },
  metricValue: {
    color: colors.paper,
    fontSize: 18,
    fontWeight: "700",
    marginTop: 6
  },
  syncMeta: {
    color: colors.paperStrong,
    marginTop: spacing.md,
    lineHeight: 20
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.md
  },
  primaryAction: {
    flex: 1,
    borderRadius: 999,
    backgroundColor: colors.paper,
    paddingVertical: 14,
    alignItems: "center"
  },
  primaryActionText: {
    color: colors.accentDeep,
    fontWeight: "700"
  },
  secondaryAction: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
    paddingVertical: 14,
    alignItems: "center"
  },
  secondaryActionDisabled: {
    opacity: 0.65
  },
  secondaryActionText: {
    color: colors.paper,
    fontWeight: "700"
  }
});
