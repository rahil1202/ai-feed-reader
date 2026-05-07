import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { signIn, signUp } from "@/features/auth/api";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";

export function AuthScreen() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedDisplayName = displayName.trim();
    const normalizedPassword = password.trim();

    if (!normalizedEmail || !normalizedPassword || (mode === "signup" && !normalizedDisplayName)) {
      Alert.alert("Missing details", "Fill in all required fields.");
      return;
    }

    try {
      setLoading(true);
      if (mode === "login") {
        await signIn(normalizedEmail, normalizedPassword);
      } else {
        await signUp(normalizedEmail, normalizedPassword, normalizedDisplayName);
        Alert.alert("Check your inbox", "Confirm your email to activate DeepScroll.");
      }
    } catch (error) {
      Alert.alert("Auth error", error instanceof Error ? error.message : "Please try again");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.eyebrow}>DeepScroll</Text>
        <Text style={styles.title}>Text that moves like a feed.</Text>
        <Text style={styles.subtitle}>
          Save articles, books, and ideas. Read them in a calm vertical stream built for attention.
        </Text>

        <View style={styles.segment}>
          <Pressable
            onPress={() => setMode("login")}
            style={[styles.segmentButton, mode === "login" && styles.segmentActive]}
          >
            <Text style={[styles.segmentLabel, mode === "login" && styles.segmentLabelActive]}>Login</Text>
          </Pressable>
          <Pressable
            onPress={() => setMode("signup")}
            style={[styles.segmentButton, mode === "signup" && styles.segmentActive]}
          >
            <Text style={[styles.segmentLabel, mode === "signup" && styles.segmentLabelActive]}>Signup</Text>
          </Pressable>
        </View>

        {mode === "signup" ? (
          <TextInput
            placeholder="Display name"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            value={displayName}
            onChangeText={setDisplayName}
          />
        ) : null}
        <TextInput
          placeholder="Email"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          keyboardType="email-address"
          style={styles.input}
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          placeholder="Password"
          placeholderTextColor={colors.textMuted}
          secureTextEntry
          style={styles.input}
          value={password}
          onChangeText={setPassword}
        />

        <Pressable onPress={handleSubmit} disabled={loading} style={styles.cta}>
          <Text style={styles.ctaText}>{loading ? "Please wait..." : mode === "login" ? "Continue" : "Create account"}</Text>
        </Pressable>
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
    paddingHorizontal: spacing.lg,
    paddingTop: 56
  },
  eyebrow: {
    color: colors.accentDeep,
    textTransform: "uppercase",
    fontSize: 12,
    letterSpacing: 1.2,
    fontWeight: "700",
    marginBottom: spacing.md
  },
  title: {
    color: colors.text,
    fontSize: 40,
    lineHeight: 46,
    fontWeight: "700",
    marginBottom: spacing.md
  },
  subtitle: {
    color: colors.textSoft,
    fontSize: 18,
    lineHeight: 29,
    marginBottom: spacing.xl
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
  segmentLabel: {
    color: colors.textSoft,
    fontWeight: "700"
  },
  segmentLabelActive: {
    color: colors.text
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 16,
    color: colors.text,
    marginBottom: spacing.md
  },
  cta: {
    marginTop: spacing.sm,
    backgroundColor: colors.accentDeep,
    borderRadius: 18,
    paddingVertical: 18,
    alignItems: "center"
  },
  ctaText: {
    color: colors.paper,
    fontSize: 16,
    fontWeight: "700"
  }
});
