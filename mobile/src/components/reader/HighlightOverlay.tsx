import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/colors";

type Props = {
  visible: boolean;
  selectedText: string;
  onHighlight: () => void;
  onSaveQuote: () => void;
  onClose: () => void;
};

export function HighlightOverlay({ visible, selectedText, onHighlight, onSaveQuote, onClose }: Props) {
  if (!visible) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.label} numberOfLines={2}>
        {selectedText}
      </Text>
      <View style={styles.actions}>
        <Pressable onPress={onHighlight} style={[styles.button, styles.primary]}>
          <Text style={styles.primaryText}>Highlight</Text>
        </Pressable>
        <Pressable onPress={onSaveQuote} style={[styles.button, styles.tertiary]}>
          <Text style={styles.tertiaryText}>Save quote</Text>
        </Pressable>
        <Pressable onPress={onClose} style={[styles.button, styles.secondary, styles.compact]}>
          <Text style={styles.secondaryText}>Close</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 24,
    borderRadius: 20,
    backgroundColor: colors.text,
    padding: 16,
    gap: 12
  },
  label: {
    color: colors.paper,
    fontSize: 14,
    lineHeight: 20
  },
  actions: {
    flexDirection: "row",
    gap: 12
  },
  button: {
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center"
  },
  primary: {
    flex: 1,
    backgroundColor: colors.accent
  },
  tertiary: {
    flex: 1,
    backgroundColor: colors.paperStrong
  },
  secondary: {
    backgroundColor: "#2E2A24"
  },
  compact: {
    minWidth: 78,
    paddingHorizontal: 12
  },
  primaryText: {
    color: colors.paper,
    fontWeight: "700"
  },
  tertiaryText: {
    color: colors.text,
    fontWeight: "700"
  },
  secondaryText: {
    color: colors.paperStrong,
    fontWeight: "700"
  }
});
