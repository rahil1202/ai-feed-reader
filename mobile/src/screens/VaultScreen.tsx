import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { HighlightRow } from "@/components/vault/HighlightRow";
import { QuoteCard } from "@/components/vault/QuoteCard";
import { createQuote, getHighlightsLibrary, getQuotes, reviewHighlight } from "@/features/vault/api";
import { mergeOfflineHighlights, mergeOfflineQuotes, useOfflineStore } from "@/store/offlineStore";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";

export function VaultScreen() {
  const [tab, setTab] = useState<"highlights" | "quotes">("highlights");
  const { bundle, pendingEvents } = useOfflineStore((state) => ({
    bundle: state.bundle,
    pendingEvents: state.pendingEvents
  }));
  const queryClient = useQueryClient();
  const highlightsQuery = useQuery({
    queryKey: ["highlights-library"],
    queryFn: getHighlightsLibrary
  });
  const quotesQuery = useQuery({
    queryKey: ["quotes"],
    queryFn: getQuotes
  });

  const reviewMutation = useMutation({
    mutationFn: reviewHighlight,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["highlights-library"] });
    }
  });

  const quoteMutation = useMutation({
    mutationFn: createQuote,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["quotes"] }),
        queryClient.invalidateQueries({ queryKey: ["highlights-library"] })
      ]);
      Alert.alert("Saved", "Quote added to your collection.");
    }
  });
  const highlights = mergeOfflineHighlights(highlightsQuery.data?.items ?? bundle?.highlights ?? [], pendingEvents);
  const quotes = mergeOfflineQuotes(quotesQuery.data?.items ?? bundle?.quotes ?? [], pendingEvents);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Vault</Text>
        <Text style={styles.subtitle}>Your highlights, quotes, and review moments live here.</Text>

        <View style={styles.segment}>
          <Pressable onPress={() => setTab("highlights")} style={[styles.segmentButton, tab === "highlights" && styles.segmentActive]}>
            <Text style={[styles.segmentText, tab === "highlights" && styles.segmentTextActive]}>Highlights</Text>
          </Pressable>
          <Pressable onPress={() => setTab("quotes")} style={[styles.segmentButton, tab === "quotes" && styles.segmentActive]}>
            <Text style={[styles.segmentText, tab === "quotes" && styles.segmentTextActive]}>Quotes</Text>
          </Pressable>
        </View>

        {tab === "highlights"
          ? highlights.map((item) => (
              <HighlightRow
                key={item.id}
                item={item}
                onReview={() => reviewMutation.mutate(item.id)}
                onSaveQuote={() =>
                  quoteMutation.mutate({
                    articleId: item.article.id,
                    highlightId: item.id,
                    text: item.text
                  })
                }
              />
            ))
          : quotes.map((item) => <QuoteCard key={item.id} item={item} />)}

        {tab === "highlights" && !highlights.length ? (
          <Text style={styles.empty}>Your highlights will appear here once you start saving ideas from the reader.</Text>
        ) : null}
        {tab === "quotes" && !quotes.length ? (
          <Text style={styles.empty}>Save a highlight as a quote to build your personal collection.</Text>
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
  empty: {
    color: colors.textSoft,
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
    paddingTop: spacing.xl
  }
});
