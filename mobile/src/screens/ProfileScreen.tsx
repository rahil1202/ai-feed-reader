import { useQuery } from "@tanstack/react-query";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiFetch } from "@/api/client";
import { signOut } from "@/features/auth/api";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";

type ProfileResponse = {
  displayName?: string | null;
  email: string;
  interests: Array<{ id: string; topic: string; weight: number }>;
};

export function ProfileScreen() {
  const { data } = useQuery({
    queryKey: ["profile"],
    queryFn: () => apiFetch<ProfileResponse>("/profile")
  });

  async function handleSignOut() {
    try {
      await signOut();
    } catch (error) {
      Alert.alert("Could not sign out", error instanceof Error ? error.message : "Try again");
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{data?.displayName ?? "Reader"}</Text>
        <Text style={styles.email}>{data?.email}</Text>

        <Text style={styles.sectionTitle}>Interests</Text>
        <View style={styles.tags}>
          {data?.interests?.map((interest) => (
            <View key={interest.id} style={styles.tag}>
              <Text style={styles.tagText}>{interest.topic}</Text>
            </View>
          ))}
        </View>

        <Pressable onPress={handleSignOut} style={styles.logout}>
          <Text style={styles.logoutText}>Sign out</Text>
        </Pressable>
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
    fontSize: 32,
    fontWeight: "700",
    color: colors.text
  },
  email: {
    marginTop: 6,
    fontSize: 16,
    color: colors.textSoft
  },
  sectionTitle: {
    marginTop: spacing.xl,
    marginBottom: spacing.md,
    fontSize: 20,
    fontWeight: "700",
    color: colors.text
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  tag: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: colors.accentSoft
  },
  tagText: {
    color: colors.accentDeep,
    fontWeight: "700"
  },
  logout: {
    marginTop: spacing.xl,
    borderRadius: 16,
    backgroundColor: "#EEE5D4",
    paddingVertical: 16,
    alignItems: "center"
  },
  logoutText: {
    color: colors.text,
    fontWeight: "700"
  }
});
