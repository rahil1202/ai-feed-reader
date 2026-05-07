import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Article } from "@/types/api";
import { colors } from "@/theme/colors";
import { paragraphize } from "@/utils/content";

type Props = {
  article: Article;
  onSelectParagraph: (text: string, index: number) => void;
  onBookmark: () => void;
  onSave: () => void;
};

export function ArticleViewer({ article, onSelectParagraph, onBookmark, onSave }: Props) {
  const paragraphs = paragraphize(article.content);

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <Pressable onPress={onBookmark} style={styles.toolbarButton}>
          <Text style={styles.toolbarText}>Bookmark</Text>
        </Pressable>
        <Pressable onPress={onSave} style={styles.toolbarButton}>
          <Text style={styles.toolbarText}>Save</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>{article.title}</Text>
        {!!article.author && <Text style={styles.author}>By {article.author}</Text>}
        {paragraphs.map((paragraph, index) => (
          <Pressable key={`${index}-${paragraph.slice(0, 12)}`} onLongPress={() => onSelectParagraph(paragraph, index)}>
            <Text style={styles.paragraph}>{paragraph}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper
  },
  toolbar: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 6
  },
  toolbarButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.accentSoft,
    borderRadius: 999
  },
  toolbarText: {
    color: colors.accentDeep,
    fontWeight: "700"
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 120
  },
  title: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 8
  },
  author: {
    fontSize: 15,
    color: colors.textSoft,
    marginBottom: 24
  },
  paragraph: {
    fontSize: 18,
    lineHeight: 31,
    color: colors.text,
    marginBottom: 18
  }
});
