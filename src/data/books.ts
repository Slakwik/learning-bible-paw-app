import { BibleBook, HighlightColorMeta, ParsedReference } from '../types/bible';

export const HIGHLIGHT_COLORS: HighlightColorMeta[] = [
  {
    id: 'gold',
    label: 'Золото',
    meaning: 'Ключевая истина',
    swatchClass: 'bg-[#D4A553]',
    bgClassDark: 'bg-[#D4A553]/18 decoration-[#D4A553]/50',
    bgClassLight: 'bg-amber-200/65',
    bgClassSepia: 'bg-amber-400/25',
    ringClass: 'ring-[#D4A553]',
  },
  {
    id: 'azure',
    label: 'Лазурь',
    meaning: 'Обетование',
    swatchClass: 'bg-[#4E92D0]',
    bgClassDark: 'bg-[#4E92D0]/18',
    bgClassLight: 'bg-sky-200/65',
    bgClassSepia: 'bg-sky-500/20',
    ringClass: 'ring-[#4E92D0]',
  },
  {
    id: 'emerald',
    label: 'Изумруд',
    meaning: 'Духовный рост',
    swatchClass: 'bg-[#4AA878]',
    bgClassDark: 'bg-[#4AA878]/18',
    bgClassLight: 'bg-emerald-200/65',
    bgClassSepia: 'bg-emerald-500/20',
    ringClass: 'ring-[#4AA878]',
  },
  {
    id: 'terracotta',
    label: 'Терракота',
    meaning: 'Предостережение',
    swatchClass: 'bg-[#C96B4B]',
    bgClassDark: 'bg-[#C96B4B]/20',
    bgClassLight: 'bg-orange-200/70',
    bgClassSepia: 'bg-orange-500/20',
    ringClass: 'ring-[#C96B4B]',
  },
  {
    id: 'amethyst',
    label: 'Аметист',
    meaning: 'Молитва и хвала',
    swatchClass: 'bg-[#9C78D0]',
    bgClassDark: 'bg-[#9C78D0]/20',
    bgClassLight: 'bg-violet-200/65',
    bgClassSepia: 'bg-violet-500/20',
    ringClass: 'ring-[#9C78D0]',
  },
];

export const BIBLE_BOOKS: BibleBook[] = [
  // Ветхий Завет (1-39)
  { id: 1, slug: 'gen', nameRu: 'Бытие', shortRu: 'Быт', aliases: ['быт', 'бытие', 'gen', 'genesis'], nameEn: 'Genesis', shortEn: 'Gen', chapters: 50, testament: 'OT', categoryRu: 'Пятикнижие' },
  { id: 2, slug: 'exo', nameRu: 'Исход', shortRu: 'Исх', aliases: ['исх', 'исход', 'exo', 'exodus'], nameEn: 'Exodus', shortEn: 'Exo', chapters: 40, testament: 'OT', categoryRu: 'Пятикнижие' },
  { id: 3, slug: 'lev', nameRu: 'Левит', shortRu: 'Лев', aliases: ['лев', 'левит', 'lev', 'leviticus'], nameEn: 'Leviticus', shortEn: 'Lev', chapters: 27, testament: 'OT', categoryRu: 'Пятикнижие' },
  { id: 4, slug: 'num', nameRu: 'Числа', shortRu: 'Чис', aliases: ['чис', 'числа', 'num', 'numbers'], nameEn: 'Numbers', shortEn: 'Num', chapters: 36, testament: 'OT', categoryRu: 'Пятикнижие' },
  { id: 5, slug: 'deu', nameRu: 'Второзаконие', shortRu: 'Втор', aliases: ['втор', 'второзаконие', 'deu', 'deut', 'deuteronomy'], nameEn: 'Deuteronomy', shortEn: 'Deu', chapters: 34, testament: 'OT', categoryRu: 'Пятикнижие' },
  { id: 6, slug: 'jos', nameRu: 'Иисус Навин', shortRu: 'Нав', aliases: ['нав', 'иисус навин', 'навин', 'jos', 'joshua'], nameEn: 'Joshua', shortEn: 'Jos', chapters: 24, testament: 'OT', categoryRu: 'Исторические' },
  { id: 7, slug: 'jdg', nameRu: 'Судьи', shortRu: 'Суд', aliases: ['суд', 'судьи', 'jdg', 'judges'], nameEn: 'Judges', shortEn: 'Jdg', chapters: 21, testament: 'OT', categoryRu: 'Исторические' },
  { id: 8, slug: 'rut', nameRu: 'Руфь', shortRu: 'Руфь', aliases: ['руфь', 'руф', 'rut', 'ruth'], nameEn: 'Ruth', shortEn: 'Rut', chapters: 4, testament: 'OT', categoryRu: 'Исторические' },
  { id: 9, slug: '1sa', nameRu: '1 Царств', shortRu: '1Цар', aliases: ['1цар', '1 царств', '1 цар', '1sa', '1 samuel'], nameEn: '1 Samuel', shortEn: '1Sa', chapters: 31, testament: 'OT', categoryRu: 'Исторические' },
  { id: 10, slug: '2sa', nameRu: '2 Царств', shortRu: '2Цар', aliases: ['2цар', '2 царств', '2 цар', '2sa', '2 samuel'], nameEn: '2 Samuel', shortEn: '2Sa', chapters: 24, testament: 'OT', categoryRu: 'Исторические' },
  { id: 11, slug: '1ki', nameRu: '3 Царств', shortRu: '3Цар', aliases: ['3цар', '3 царств', '3 цар', '1ki', '1 kings'], nameEn: '1 Kings', shortEn: '1Ki', chapters: 22, testament: 'OT', categoryRu: 'Исторические' },
  { id: 12, slug: '2ki', nameRu: '4 Царств', shortRu: '4Цар', aliases: ['4цар', '4 царств', '4 цар', '2ki', '2 kings'], nameEn: '2 Kings', shortEn: '2Ki', chapters: 25, testament: 'OT', categoryRu: 'Исторические' },
  { id: 13, slug: '1ch', nameRu: '1 Паралипоменон', shortRu: '1Пар', aliases: ['1пар', '1 паралипоменон', '1ch', '1 chronicles'], nameEn: '1 Chronicles', shortEn: '1Ch', chapters: 29, testament: 'OT', categoryRu: 'Исторические' },
  { id: 14, slug: '2ch', nameRu: '2 Паралипоменон', shortRu: '2Пар', aliases: ['2пар', '2 паралипоменон', '2ch', '2 chronicles'], nameEn: '2 Chronicles', shortEn: '2Ch', chapters: 36, testament: 'OT', categoryRu: 'Исторические' },
  { id: 15, slug: 'ezr', nameRu: 'Ездра', shortRu: 'Ездр', aliases: ['ездр', 'ездра', 'ezr', 'ezra'], nameEn: 'Ezra', shortEn: 'Ezr', chapters: 10, testament: 'OT', categoryRu: 'Исторические' },
  { id: 16, slug: 'neh', nameRu: 'Неемия', shortRu: 'Неем', aliases: ['неем', 'неемия', 'neh', 'nehemiah'], nameEn: 'Nehemiah', shortEn: 'Neh', chapters: 13, testament: 'OT', categoryRu: 'Исторические' },
  { id: 17, slug: 'est', nameRu: 'Есфирь', shortRu: 'Есф', aliases: ['есф', 'есфирь', 'est', 'esther'], nameEn: 'Esther', shortEn: 'Est', chapters: 10, testament: 'OT', categoryRu: 'Исторические' },
  { id: 18, slug: 'job', nameRu: 'Иов', shortRu: 'Иов', aliases: ['иов', 'job'], nameEn: 'Job', shortEn: 'Job', chapters: 42, testament: 'OT', categoryRu: 'Поэтические' },
  { id: 19, slug: 'psa', nameRu: 'Псалтирь', shortRu: 'Пс', aliases: ['пс', 'псалом', 'псалмы', 'псалтирь', 'псалтир', 'ps', 'psa', 'psalm', 'psalms'], nameEn: 'Psalms', shortEn: 'Psa', chapters: 150, testament: 'OT', categoryRu: 'Поэтические' },
  { id: 20, slug: 'pro', nameRu: 'Притчи', shortRu: 'Притч', aliases: ['притч', 'притчи', 'пр', 'pro', 'prov', 'proverbs'], nameEn: 'Proverbs', shortEn: 'Pro', chapters: 31, testament: 'OT', categoryRu: 'Поэтические' },
  { id: 21, slug: 'ecc', nameRu: 'Екклесиаст', shortRu: 'Еккл', aliases: ['еккл', 'екклесиаст', 'ecc', 'ecclesiastes'], nameEn: 'Ecclesiastes', shortEn: 'Ecc', chapters: 12, testament: 'OT', categoryRu: 'Поэтические' },
  { id: 22, slug: 'sng', nameRu: 'Песнь Песней', shortRu: 'Песн', aliases: ['песн', 'песнь песней', 'sng', 'song'], nameEn: 'Song of Solomon', shortEn: 'Sng', chapters: 8, testament: 'OT', categoryRu: 'Поэтические' },
  { id: 23, slug: 'isa', nameRu: 'Исаия', shortRu: 'Ис', aliases: ['ис', 'исаия', 'исаии', 'isa', 'isaiah'], nameEn: 'Isaiah', shortEn: 'Isa', chapters: 66, testament: 'OT', categoryRu: 'Большие пророки' },
  { id: 24, slug: 'jer', nameRu: 'Иеремия', shortRu: 'Иер', aliases: ['иер', 'иеремия', 'jer', 'jeremiah'], nameEn: 'Jeremiah', shortEn: 'Jer', chapters: 52, testament: 'OT', categoryRu: 'Большие пророки' },
  { id: 25, slug: 'lam', nameRu: 'Плач Иеремии', shortRu: 'Плач', aliases: ['плач', 'плач иеремии', 'lam', 'lamentations'], nameEn: 'Lamentations', shortEn: 'Lam', chapters: 5, testament: 'OT', categoryRu: 'Большие пророки' },
  { id: 26, slug: 'ezk', nameRu: 'Иезекииль', shortRu: 'Иез', aliases: ['иез', 'иезекииль', 'ezk', 'ezekiel'], nameEn: 'Ezekiel', shortEn: 'Ezk', chapters: 48, testament: 'OT', categoryRu: 'Большие пророки' },
  { id: 27, slug: 'dan', nameRu: 'Даниил', shortRu: 'Дан', aliases: ['дан', 'даниил', 'dan', 'daniel'], nameEn: 'Daniel', shortEn: 'Dan', chapters: 12, testament: 'OT', categoryRu: 'Большие пророки' },
  { id: 28, slug: 'hos', nameRu: 'Осия', shortRu: 'Ос', aliases: ['ос', 'осия', 'hos', 'hosea'], nameEn: 'Hosea', shortEn: 'Hos', chapters: 14, testament: 'OT', categoryRu: 'Малые пророки' },
  { id: 29, slug: 'jol', nameRu: 'Иоиль', shortRu: 'Иоил', aliases: ['иоил', 'иоиль', 'jol', 'joel'], nameEn: 'Joel', shortEn: 'Jol', chapters: 3, testament: 'OT', categoryRu: 'Малые пророки' },
  { id: 30, slug: 'amo', nameRu: 'Амос', shortRu: 'Ам', aliases: ['ам', 'амос', 'amo', 'amos'], nameEn: 'Amos', shortEn: 'Amo', chapters: 9, testament: 'OT', categoryRu: 'Малые пророки' },
  { id: 31, slug: 'oba', nameRu: 'Авдий', shortRu: 'Авд', aliases: ['авд', 'авдий', 'oba', 'obadiah'], nameEn: 'Obadiah', shortEn: 'Oba', chapters: 1, testament: 'OT', categoryRu: 'Малые пророки' },
  { id: 32, slug: 'jon', nameRu: 'Иона', shortRu: 'Ион', aliases: ['ион', 'иона', 'jon', 'jonah'], nameEn: 'Jonah', shortEn: 'Jon', chapters: 4, testament: 'OT', categoryRu: 'Малые пророки' },
  { id: 33, slug: 'mic', nameRu: 'Михей', shortRu: 'Мих', aliases: ['мих', 'михей', 'mic', 'micah'], nameEn: 'Micah', shortEn: 'Mic', chapters: 7, testament: 'OT', categoryRu: 'Малые пророки' },
  { id: 34, slug: 'nah', nameRu: 'Наум', shortRu: 'Наум', aliases: ['наум', 'nah', 'nahum'], nameEn: 'Nahum', shortEn: 'Nah', chapters: 3, testament: 'OT', categoryRu: 'Малые пророки' },
  { id: 35, slug: 'hab', nameRu: 'Аввакум', shortRu: 'Авв', aliases: ['авв', 'аввакум', 'hab', 'habakkuk'], nameEn: 'Habakkuk', shortEn: 'Hab', chapters: 3, testament: 'OT', categoryRu: 'Малые пророки' },
  { id: 36, slug: 'zep', nameRu: 'Софония', shortRu: 'Соф', aliases: ['соф', 'софония', 'zep', 'zephaniah'], nameEn: 'Zephaniah', shortEn: 'Zep', chapters: 3, testament: 'OT', categoryRu: 'Малые пророки' },
  { id: 37, slug: 'hag', nameRu: 'Аггей', shortRu: 'Агг', aliases: ['агг', 'аггей', 'hag', 'haggai'], nameEn: 'Haggai', shortEn: 'Hag', chapters: 2, testament: 'OT', categoryRu: 'Малые пророки' },
  { id: 38, slug: 'zec', nameRu: 'Захария', shortRu: 'Зах', aliases: ['зах', 'захария', 'zec', 'zechariah'], nameEn: 'Zechariah', shortEn: 'Zec', chapters: 14, testament: 'OT', categoryRu: 'Малые пророки' },
  { id: 39, slug: 'mal', nameRu: 'Малахия', shortRu: 'Мал', aliases: ['мал', 'малахия', 'mal', 'malachi'], nameEn: 'Malachi', shortEn: 'Mal', chapters: 4, testament: 'OT', categoryRu: 'Малые пророки' },

  // Новый Завет (40-66)
  { id: 40, slug: 'mat', nameRu: 'От Матфея', shortRu: 'Мф', aliases: ['мф', 'матф', 'матфей', 'матфея', 'от матфея', 'mat', 'matt', 'matthew'], nameEn: 'Matthew', shortEn: 'Mat', chapters: 28, testament: 'NT', categoryRu: 'Евангелия' },
  { id: 41, slug: 'mrk', nameRu: 'От Марка', shortRu: 'Мк', aliases: ['мк', 'марк', 'марка', 'от марка', 'mrk', 'mark'], nameEn: 'Mark', shortEn: 'Mrk', chapters: 16, testament: 'NT', categoryRu: 'Евангелия' },
  { id: 42, slug: 'luk', nameRu: 'От Луки', shortRu: 'Лк', aliases: ['лк', 'лук', 'лука', 'луки', 'от луки', 'luk', 'luke'], nameEn: 'Luke', shortEn: 'Luk', chapters: 24, testament: 'NT', categoryRu: 'Евангелия' },
  { id: 43, slug: 'jhn', nameRu: 'От Иоанна', shortRu: 'Ин', aliases: ['ин', 'иоанн', 'иоанна', 'от иоанна', 'jhn', 'john'], nameEn: 'John', shortEn: 'Jhn', chapters: 21, testament: 'NT', categoryRu: 'Евангелия' },
  { id: 44, slug: 'act', nameRu: 'Деяния', shortRu: 'Деян', aliases: ['деян', 'деяния', 'act', 'acts'], nameEn: 'Acts', shortEn: 'Act', chapters: 28, testament: 'NT', categoryRu: 'История' },
  { id: 45, slug: 'rom', nameRu: 'Римлянам', shortRu: 'Рим', aliases: ['рим', 'римлянам', 'rom', 'romans'], nameEn: 'Romans', shortEn: 'Rom', chapters: 16, testament: 'NT', categoryRu: 'Послания Павла' },
  { id: 46, slug: '1co', nameRu: '1 Коринфянам', shortRu: '1Кор', aliases: ['1кор', '1 коринфянам', '1 кор', '1co', '1 corinthians'], nameEn: '1 Corinthians', shortEn: '1Co', chapters: 16, testament: 'NT', categoryRu: 'Послания Павла' },
  { id: 47, slug: '2co', nameRu: '2 Коринфянам', shortRu: '2Кор', aliases: ['2кор', '2 коринфянам', '2 кор', '2co', '2 corinthians'], nameEn: '2 Corinthians', shortEn: '2Co', chapters: 13, testament: 'NT', categoryRu: 'Послания Павла' },
  { id: 48, slug: 'gal', nameRu: 'Галатам', shortRu: 'Гал', aliases: ['гал', 'галатам', 'gal', 'galatians'], nameEn: 'Galatians', shortEn: 'Gal', chapters: 6, testament: 'NT', categoryRu: 'Послания Павла' },
  { id: 49, slug: 'eph', nameRu: 'Ефесянам', shortRu: 'Еф', aliases: ['еф', 'ефесянам', 'eph', 'ephesians'], nameEn: 'Ephesians', shortEn: 'Eph', chapters: 6, testament: 'NT', categoryRu: 'Послания Павла' },
  { id: 50, slug: 'php', nameRu: 'Филиппийцам', shortRu: 'Флп', aliases: ['флп', 'филиппийцам', 'php', 'philippians'], nameEn: 'Philippians', shortEn: 'Php', chapters: 4, testament: 'NT', categoryRu: 'Послания Павла' },
  { id: 51, slug: 'col', nameRu: 'Колоссянам', shortRu: 'Кол', aliases: ['кол', 'колоссянам', 'col', 'colossians'], nameEn: 'Colossians', shortEn: 'Col', chapters: 4, testament: 'NT', categoryRu: 'Послания Павла' },
  { id: 52, slug: '1th', nameRu: '1 Фессалоникийцам', shortRu: '1Фес', aliases: ['1фес', '1 фессалоникийцам', '1 фес', '1th', '1 thessalonians'], nameEn: '1 Thessalonians', shortEn: '1Th', chapters: 5, testament: 'NT', categoryRu: 'Послания Павла' },
  { id: 53, slug: '2th', nameRu: '2 Фессалоникийцам', shortRu: '2Фес', aliases: ['2фес', '2 фессалоникийцам', '2 фес', '2th', '2 thessalonians'], nameEn: '2 Thessalonians', shortEn: '2Th', chapters: 3, testament: 'NT', categoryRu: 'Послания Павла' },
  { id: 54, slug: '1ti', nameRu: '1 Тимофею', shortRu: '1Тим', aliases: ['1тим', '1 тимофею', '1 тим', '1ti', '1 timothy'], nameEn: '1 Timothy', shortEn: '1Ti', chapters: 6, testament: 'NT', categoryRu: 'Послания Павла' },
  { id: 55, slug: '2ti', nameRu: '2 Тимофею', shortRu: '2Тим', aliases: ['2тим', '2 тимофею', '2 тим', '2ti', '2 timothy'], nameEn: '2 Timothy', shortEn: '2Ti', chapters: 4, testament: 'NT', categoryRu: 'Послания Павла' },
  { id: 56, slug: 'tit', nameRu: 'Титу', shortRu: 'Тит', aliases: ['тит', 'титу', 'tit', 'titus'], nameEn: 'Titus', shortEn: 'Tit', chapters: 3, testament: 'NT', categoryRu: 'Послания Павла' },
  { id: 57, slug: 'phm', nameRu: 'Филимону', shortRu: 'Флм', aliases: ['флм', 'филимону', 'phm', 'philemon'], nameEn: 'Philemon', shortEn: 'Phm', chapters: 1, testament: 'NT', categoryRu: 'Послания Павла' },
  { id: 58, slug: 'heb', nameRu: 'Евреям', shortRu: 'Евр', aliases: ['евр', 'евреям', 'heb', 'hebrews'], nameEn: 'Hebrews', shortEn: 'Heb', chapters: 13, testament: 'NT', categoryRu: 'Соборные послания' },
  { id: 59, slug: 'jas', nameRu: 'Иакова', shortRu: 'Иак', aliases: ['иак', 'иакова', 'jas', 'james'], nameEn: 'James', shortEn: 'Jas', chapters: 5, testament: 'NT', categoryRu: 'Соборные послания' },
  { id: 60, slug: '1pe', nameRu: '1 Петра', shortRu: '1Пет', aliases: ['1пет', '1 петра', '1 пет', '1pe', '1 peter'], nameEn: '1 Peter', shortEn: '1Pe', chapters: 5, testament: 'NT', categoryRu: 'Соборные послания' },
  { id: 61, slug: '2pe', nameRu: '2 Петра', shortRu: '2Пет', aliases: ['2пет', '2 петра', '2 пет', '2pe', '2 peter'], nameEn: '2 Peter', shortEn: '2Pe', chapters: 3, testament: 'NT', categoryRu: 'Соборные послания' },
  { id: 62, slug: '1jn', nameRu: '1 Иоанна', shortRu: '1Ин', aliases: ['1ин', '1 иоанна', '1 ин', '1jn', '1 john'], nameEn: '1 John', shortEn: '1Jn', chapters: 5, testament: 'NT', categoryRu: 'Соборные послания' },
  { id: 63, slug: '2jn', nameRu: '2 Иоанна', shortRu: '2Ин', aliases: ['2ин', '2 иоанна', '2 ин', '2jn', '2 john'], nameEn: '2 John', shortEn: '2Jn', chapters: 1, testament: 'NT', categoryRu: 'Соборные послания' },
  { id: 64, slug: '3jn', nameRu: '3 Иоанна', shortRu: '3Ин', aliases: ['3ин', '3 иоанна', '3 ин', '3jn', '3 john'], nameEn: '3 John', shortEn: '3Jn', chapters: 1, testament: 'NT', categoryRu: 'Соборные послания' },
  { id: 65, slug: 'jud', nameRu: 'Иуды', shortRu: 'Иуд', aliases: ['иуд', 'иуды', 'jud', 'jude'], nameEn: 'Jude', shortEn: 'Jud', chapters: 1, testament: 'NT', categoryRu: 'Соборные послания' },
  { id: 66, slug: 'rev', nameRu: 'Откровение', shortRu: 'Откр', aliases: ['откр', 'откровение', 'rev', 'revelation'], nameEn: 'Revelation', shortEn: 'Rev', chapters: 22, testament: 'NT', categoryRu: 'Пророчество' },
];

export function getBookById(id: number): BibleBook | undefined {
  return BIBLE_BOOKS.find((b) => b.id === id);
}

export function formatVerseRef(bookId: number, chapter: number, verse?: number): string {
  const b = getBookById(bookId);
  const name = b ? b.shortRu : `Кн.${bookId}`;
  return verse ? `${name}. ${chapter}:${verse}` : `${name}. ${chapter}`;
}

/**
 * Parses human verse queries like:
 * "Ин 3:16", "Иоанна 3:16-18", "Пс 22", "1 Кор 13:4", "John 3:16", "Быт 1:1"
 */
export function parseVerseReference(raw: string): ParsedReference | null {
  const cleaned = raw.trim().replace(/[.,]+/g, ' ').replace(/\s+/g, ' ');
  if (!cleaned) return null;

  const match = cleaned.match(/^([1-4]?\s*[а-яА-ЯёЁa-zA-Z]+(?:\s+[а-яА-ЯёЁa-zA-Z]+)?)\s+(\d+)(?::(\d+)(?:-(\d+))?)?$/i);
  if (!match) return null;

  const bookQuery = match[1].toLowerCase().replace(/\s+/g, '');
  const chapter = parseInt(match[2], 10);
  const verseStart = match[3] ? parseInt(match[3], 10) : undefined;
  const verseEnd = match[4] ? parseInt(match[4], 10) : undefined;

  if (!chapter || chapter < 1) return null;

  // Match exact alias first, then prefix match
  const found =
    BIBLE_BOOKS.find((b) => b.aliases.some((a) => a.replace(/\s+/g, '') === bookQuery)) ||
    BIBLE_BOOKS.find((b) =>
      b.aliases.some((a) => a.replace(/\s+/g, '').startsWith(bookQuery) && bookQuery.length >= 2)
    );

  if (!found || chapter > found.chapters) return null;

  return {
    book: found.id,
    chapter,
    verseStart,
    verseEnd,
  };
}
