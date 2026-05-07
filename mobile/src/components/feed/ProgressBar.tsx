import { View, StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

type Props = {
  value: number;
};

export function ProgressBar({ value }: Props) {
  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: `${Math.max(6, value * 100)}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 6,
    backgroundColor: colors.accentSoft,
    borderRadius: 999,
    overflow: "hidden"
  },
  fill: {
    height: "100%",
    backgroundColor: colors.accentDeep,
    borderRadius: 999
  }
});
