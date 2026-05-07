export type Chunk = {
  id: string;
  sequence: number;
  title?: string | null;
  content: string;
  wordCount: number;
  estimatedSecs: number;
};

export type Article = {
  id: string;
  title: string;
  author?: string | null;
  imageUrl?: string | null;
  excerpt?: string | null;
  content: string;
  estimatedMins: number;
  status?: "PROCESSING" | "READY" | "FAILED";
  chunks?: Chunk[];
  createdAt: string;
};

export type SavedItem = {
  id: string;
  createdAt: string;
  article: Article;
};

export type Bookmark = {
  id: string;
  createdAt: string;
  article: Article;
};

export type OfflineBundleSummary = {
  downloadedAt: string;
  itemsCount: number;
  bookmarksCount: number;
  highlightsCount: number;
  quotesCount: number;
  pendingSyncCount: number;
  estimatedStorageBytes: number;
};

export type Highlight = {
  id: string;
  text: string;
  note?: string | null;
  savedToQuotes?: boolean;
  reviewCount?: number;
  lastReviewedAt?: string | null;
  article: {
    id: string;
    title: string;
  };
  chunk: {
    id: string;
    sequence: number;
  };
  createdAt: string;
};

export type Quote = {
  id: string;
  text: string;
  note?: string | null;
  topicTagsJson?: string[] | null;
  article: {
    id: string;
    title: string;
  };
  highlight?: {
    id: string;
    text: string;
  } | null;
  createdAt: string;
};

export type EngagementGoal = {
  id: string;
  goalType: string;
  targetValue: number;
  currentValue: number;
  completedAt?: string | null;
  periodStart: string;
  periodEnd: string;
};

export type MascotProgress = {
  level: number;
  xp: number;
  currentForm: "SPARK" | "GLOW" | "BLOOM" | "GUIDE" | "SAGE";
  moodState: string;
  knowledgeScore: number;
  streakDays: number;
};

export type EngagementProfile = {
  knowledgeScore: number;
  currentStreakDays: number;
  longestStreakDays: number;
  weeklyGoalMinutes: number;
  dailyInsightGoal: number;
  mascotLevel: number;
  mascotXp: number;
  mascot: {
    level: number;
    xp: number;
    currentForm: "SPARK" | "GLOW" | "BLOOM" | "GUIDE" | "SAGE";
    moodState?: string | null;
  };
  goals: EngagementGoal[];
};

export type DailyReadingStat = {
  minutesRead: number;
  cardsCompleted: number;
  articlesFinished: number;
  highlightsCreated: number;
  quotesSaved: number;
  streakQualified: boolean;
  knowledgeDelta: number;
};

export type WeeklyLearningReport = {
  minutesRead: number;
  articlesFinished: number;
  highlightsCreated: number;
  quotesSaved: number;
  knowledgeScoreDelta: number;
  summaryText?: string | null;
  topTopicsJson?: Array<{ topic: string; weight: number }> | null;
  weekStart: string;
};

export type NotificationPreferences = {
  dailyReminderEnabled: boolean;
  weeklyReportEnabled: boolean;
  streakReminderEnabled: boolean;
  preferredHour: number;
  timezone: string;
};

export type FeedResponse<T> = {
  items: T[];
  nextCursor: string | null;
};
