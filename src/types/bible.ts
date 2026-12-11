export type Testament = 'OT' | 'NT';

export interface BibleBook {
  id: number;
  slug: string;
  nameRu: string;
  shortRu: string;
  aliases: string[];
  nameEn: string;
  shortEn: string;
  chapters: number;
  testament: Testament;
  categoryRu: string;
}

export interface BibleVerse {
  book: number;
  chapter: number;
  verse: number;
  text: string;
}

export interface TranslationMeta {
  code: string;
  name: string;
  shortLabel: string;
  languageLabel: string;
  year: string;
  description: string;
  approxSizeMb: number;
  url: string;
  hasStarter: boolean;
}

export interface DownloadedTranslationInfo {
  code: string;
  verseCount: number;
  sizeBytes: number;
  downloadedAt: number;
}

export type HighlightColor = 'gold' | 'azure' | 'emerald' | 'terracotta' | 'amethyst';

export interface HighlightColorMeta {
  id: HighlightColor;
  label: string;
  meaning: string;
  swatchClass: string;
  bgClassDark: string;
  bgClassLight: string;
  bgClassSepia: string;
  ringClass: string;
}

export interface VerseAnnotation {
  key: string; // `${book}:${chapter}:${verse}`
  book: number;
  chapter: number;
  verse: number;
  highlight?: HighlightColor;
  note?: string;
  bookmark?: boolean;
  updatedAt: number;
  translationCode: string;
  previewText?: string;
}

export interface ReadingPlanDay {
  day: number;
  title: string;
  readings: { book: number; chapter: number }[];
  reflection: string;
}

export interface ReadingPlan {
  id: string;
  title: string;
  subtitle: string;
  durationDays: number;
  image: string;
  category: string;
  days: ReadingPlanDay[];
}

export interface PlanProgress {
  planId: string;
  startedAt: number;
  completedDays: number[];
  lastReadAt?: number;
}

export type ReadingTheme = 'obsidian' | 'sepia' | 'daylight';

export interface ReaderSettings {
  theme: ReadingTheme;
  fontSize: number; // 15..26
  lineHeight: number; // 1.55..2.1
  fontFamily: 'serif' | 'sans';
  showVerseNumbers: boolean;
  paragraphMode: boolean;
  cleanMode: boolean;
  primaryTranslation: string;
  secondaryTranslation: string | null;
}

export interface ParsedReference {
  book: number;
  chapter: number;
  verseStart?: number;
  verseEnd?: number;
  endChapter?: number;
}

export interface SearchHit {
  book: number;
  chapter: number;
  verse: number;
  text: string;
  translationCode: string;
}

export type AppTab = 'today' | 'reader' | 'search' | 'notes' | 'translations';
