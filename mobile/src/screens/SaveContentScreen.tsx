import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { SafeAreaView } from "react-native-safe-area-context";
import { getLibraryFeed } from "@/features/feed/api";
import { createSignedPdfUpload, savePdfFromStorage, saveText, saveUrl } from "@/features/save/api";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";

export function SaveContentScreen() {
  const [mode, setMode] = useState<"url" | "pdf" | "text">("url");
  const [url, setUrl] = useState("");
  const [textTitle, setTextTitle] = useState("");
  const [textBody, setTextBody] = useState("");
  const queryClient = useQueryClient();
  const recentImportsQuery = useQuery({
    queryKey: ["recent-library-imports"],
    queryFn: () => getLibraryFeed(),
    select: (data) => data.items.slice(0, 4)
  });

  function normalizeAndValidateUrl(value: string) {
    const trimmed = value.trim();
    const parsed = new URL(trimmed);
    const isLocalhost = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    if (!["https:", "http:"].includes(parsed.protocol)) {
      throw new Error("Only HTTP and HTTPS URLs are allowed");
    }
    if (parsed.protocol !== "https:" && !isLocalhost) {
      throw new Error("Only HTTPS URLs are allowed outside local development");
    }
    return parsed.toString();
  }

  const mutation = useMutation({
    mutationFn: saveUrl,
    onSuccess: async () => {
      setUrl("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["library-feed"] }),
        queryClient.invalidateQueries({ queryKey: ["discover-feed"] }),
        queryClient.invalidateQueries({ queryKey: ["recent-library-imports"] })
      ]);
      Alert.alert("Saved", "This article is now part of your library feed.");
    },
    onError: (error) => {
      Alert.alert("Could not save URL", error instanceof Error ? error.message : "Try again.");
    }
  });

  const pdfMutation = useMutation({
    mutationFn: async () => {
      const picked = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        multiple: false,
        copyToCacheDirectory: true
      });

      if (picked.canceled || !picked.assets[0]) {
        throw new Error("PDF selection cancelled");
      }

      const asset = picked.assets[0];
      const signedUpload = await createSignedPdfUpload(asset.name);
      const fileResponse = await fetch(asset.uri);
      const fileBuffer = await fileResponse.arrayBuffer();

      const uploadResponse = await fetch(signedUpload.signedUrl, {
        method: "PUT",
        headers: {
          "Content-Type": "application/pdf"
        },
        body: fileBuffer
      });

      if (!uploadResponse.ok) {
        throw new Error("Signed PDF upload failed");
      }

      return savePdfFromStorage(signedUpload.storagePath, asset.name);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["library-feed"] }),
        queryClient.invalidateQueries({ queryKey: ["discover-feed"] }),
        queryClient.invalidateQueries({ queryKey: ["recent-library-imports"] })
      ]);
      Alert.alert("PDF queued", "Your PDF is uploading and will appear after processing.");
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : "Try again.";
      if (message !== "PDF selection cancelled") {
        Alert.alert("Could not upload PDF", message);
      }
    }
  });

  const textMutation = useMutation({
    mutationFn: async () => saveText(textTitle.trim(), textBody.trim()),
    onSuccess: async () => {
      setTextTitle("");
      setTextBody("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["library-feed"] }),
        queryClient.invalidateQueries({ queryKey: ["discover-feed"] }),
        queryClient.invalidateQueries({ queryKey: ["recent-library-imports"] })
      ]);
      Alert.alert("Saved", "Your text snippet is now part of your library.");
    },
    onError: (error) => {
      Alert.alert("Could not save text", error instanceof Error ? error.message : "Try again.");
    }
  });

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.title}>Save something worth reading.</Text>
        <Text style={styles.subtitle}>
          Paste a URL and DeepScroll will parse it into reading cards for your library feed.
        </Text>

        <View style={styles.segment}>
          <Pressable onPress={() => setMode("url")} style={[styles.segmentButton, mode === "url" && styles.segmentActive]}>
            <Text style={[styles.segmentLabel, mode === "url" && styles.segmentLabelActive]}>URL</Text>
          </Pressable>
          <Pressable onPress={() => setMode("pdf")} style={[styles.segmentButton, mode === "pdf" && styles.segmentActive]}>
            <Text style={[styles.segmentLabel, mode === "pdf" && styles.segmentLabelActive]}>PDF</Text>
          </Pressable>
          <Pressable onPress={() => setMode("text")} style={[styles.segmentButton, mode === "text" && styles.segmentActive]}>
            <Text style={[styles.segmentLabel, mode === "text" && styles.segmentLabelActive]}>Text</Text>
          </Pressable>
        </View>

        {mode === "url" ? (
          <>
            <TextInput
              value={url}
              onChangeText={setUrl}
              placeholder="https://example.com/article"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              keyboardType="url"
              style={styles.input}
            />

            <Pressable
              onPress={() => {
                try {
                  mutation.mutate(normalizeAndValidateUrl(url));
                } catch (error) {
                  Alert.alert("Invalid URL", error instanceof Error ? error.message : "Enter a valid URL");
                }
              }}
              disabled={mutation.isPending || !url.trim()}
              style={[styles.button, (!url.trim() || mutation.isPending) && styles.buttonDisabled]}
            >
              <Text style={styles.buttonText}>{mutation.isPending ? "Saving..." : "Save URL"}</Text>
            </Pressable>
          </>
        ) : mode === "pdf" ? (
          <Pressable
            onPress={() => pdfMutation.mutate()}
            disabled={pdfMutation.isPending}
            style={[styles.button, pdfMutation.isPending && styles.buttonDisabled]}
          >
            <Text style={styles.buttonText}>{pdfMutation.isPending ? "Uploading..." : "Choose PDF"}</Text>
          </Pressable>
        ) : (
          <>
            <TextInput
              value={textTitle}
              onChangeText={setTextTitle}
              placeholder="Snippet title"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <TextInput
              value={textBody}
              onChangeText={setTextBody}
              placeholder="Paste a note, quote, or excerpt to turn into cards"
              placeholderTextColor={colors.textMuted}
              multiline
              textAlignVertical="top"
              style={[styles.input, styles.textArea]}
            />
            <Pressable
              onPress={() => textMutation.mutate()}
              disabled={textMutation.isPending || textTitle.trim().length < 3 || textBody.trim().length < 100}
              style={[
                styles.button,
                (textMutation.isPending || textTitle.trim().length < 3 || textBody.trim().length < 100) && styles.buttonDisabled
              ]}
            >
              <Text style={styles.buttonText}>{textMutation.isPending ? "Saving..." : "Save text"}</Text>
            </Pressable>
          </>
        )}

        <View style={styles.recentSection}>
          <Text style={styles.recentTitle}>Recent imports</Text>
          {(recentImportsQuery.data ?? []).map((item) => (
            <View key={item.id} style={styles.recentRow}>
              <View style={styles.recentMeta}>
                <Text style={styles.recentItemTitle} numberOfLines={1}>{item.article.title}</Text>
                <Text style={styles.recentItemSubtitle}>{item.article.status ?? "READY"}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.cream
  },
  container: {
    flex: 1,
    padding: spacing.lg
  },
  title: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: "700",
    color: colors.text,
    marginBottom: spacing.sm
  },
  subtitle: {
    fontSize: 17,
    lineHeight: 28,
    color: colors.textSoft,
    marginBottom: spacing.lg
  },
  segment: {
    flexDirection: "row",
    backgroundColor: colors.paperStrong,
    borderRadius: 999,
    padding: 4,
    marginBottom: spacing.md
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
  segmentLabel: {
    color: colors.textSoft,
    fontWeight: "700"
  },
  segmentLabelActive: {
    color: colors.text
  },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 18,
    fontSize: 16,
    color: colors.text,
    marginBottom: spacing.md
  },
  textArea: {
    minHeight: 160
  },
  button: {
    backgroundColor: colors.accentDeep,
    borderRadius: 18,
    paddingVertical: 18,
    alignItems: "center"
  },
  buttonDisabled: {
    opacity: 0.6
  },
  buttonText: {
    color: colors.paper,
    fontSize: 16,
    fontWeight: "700"
  },
  recentSection: {
    marginTop: spacing.xl
  },
  recentTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: spacing.md
  },
  recentRow: {
    borderRadius: 16,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm
  },
  recentMeta: {
    gap: 4
  },
  recentItemTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700"
  },
  recentItemSubtitle: {
    color: colors.textSoft,
    fontSize: 13
  }
});
