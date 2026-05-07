import { colors } from "./colors";
import { spacing } from "./spacing";

export const theme = {
  colors,
  spacing,
  radius: {
    sm: 10,
    md: 18,
    lg: 28,
    pill: 999
  },
  type: {
    title: {
      fontSize: 30,
      lineHeight: 36,
      fontWeight: "700" as const
    },
    section: {
      fontSize: 20,
      lineHeight: 26,
      fontWeight: "700" as const
    },
    cardTitle: {
      fontSize: 22,
      lineHeight: 28,
      fontWeight: "700" as const
    },
    body: {
      fontSize: 17,
      lineHeight: 28,
      fontWeight: "400" as const
    },
    caption: {
      fontSize: 13,
      lineHeight: 18,
      fontWeight: "500" as const
    }
  }
};
