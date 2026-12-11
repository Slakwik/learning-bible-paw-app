import rawLessonsIndex from './lessonsIndex.json';

export interface CourseMeta {
  id: string;
  title: string;
  booksRange: string;
  description: string;
  category: 'Новый Завет' | 'Ветхий Завет' | 'Тематические';
  lessonCount: number;
}

export interface LessonIndexItem {
  slug: string;
  file: string;
  course: string;
  order: number;
  title: string;
  reference: string;
}

export const COURSES_CATALOG: CourseMeta[] = [
  { id: 'james', title: 'Послание Иакова', booksRange: 'Иакова 1–5', description: 'Вера и дела в повседневной жизни', category: 'Новый Завет', lessonCount: 6 },
  { id: 'ephesians', title: 'Послание к Ефесянам', booksRange: 'Ефесянам 1–6', description: 'Богатство нашей позиции во Христе', category: 'Новый Завет', lessonCount: 6 },
  { id: 'galatians', title: 'Послание к Галатам', booksRange: 'Галатам 1–6', description: 'Свобода во Христе и жизнь по Духу', category: 'Новый Завет', lessonCount: 6 },
  { id: 'philippians', title: 'Послание к Филиппийцам', booksRange: 'Филиппийцам 1–4', description: 'Радость в любых обстоятельствах', category: 'Новый Завет', lessonCount: 6 },
  { id: 'first-john', title: 'Послание 1 Иоанна', booksRange: '1 Иоанна 1–5', description: 'Истина, свет и любовь Божья', category: 'Новый Завет', lessonCount: 6 },
  { id: 'thessalonians', title: '1–2 Фессалоникийцам', booksRange: '1–2 Фессалоникийцам', description: 'Твёрдость в вере и ожидание Христа', category: 'Новый Завет', lessonCount: 6 },
  { id: 'mark', title: 'Евангелие от Марка', booksRange: 'Марк 1–16', description: 'Сын Божий в действии, путь ученичества', category: 'Новый Завет', lessonCount: 18 },
  { id: 'acts1', title: 'Деяния (часть 1)', booksRange: 'Деяния 1–15', description: 'Рождение Церкви и сила Духа Святого', category: 'Новый Завет', lessonCount: 15 },
  { id: 'acts2', title: 'Деяния (часть 2)', booksRange: 'Деяния 15–28', description: 'Миссия к язычникам и путь Павла', category: 'Новый Завет', lessonCount: 15 },
  { id: 'corinthians1', title: '1 Коринфянам', booksRange: '1 Коринфянам 1–16', description: 'Церковь, единство и дары в конфликтах', category: 'Новый Завет', lessonCount: 17 },
  { id: 'corinthians2', title: '2 Коринфянам', booksRange: '2 Коринфянам 1–13', description: 'Служение, утешение и сила в немощи', category: 'Новый Завет', lessonCount: 12 },
  { id: 'christian-life', title: 'Жизнь христианина', booksRange: 'Флм, 1–3 Ин, Иуд', description: 'Истина и любовь в повседневной жизни', category: 'Новый Завет', lessonCount: 12 },
  { id: 'genesis1', title: 'Бытие (часть 1)', booksRange: 'Бытие 1–25', description: 'От сотворения мира до Авраама', category: 'Ветхий Завет', lessonCount: 15 },
  { id: 'genesis2', title: 'Бытие (часть 2)', booksRange: 'Бытие 25–50', description: 'Патриархи: Исаак, Иаков, Иосиф', category: 'Ветхий Завет', lessonCount: 15 },
  { id: 'deuteronomy', title: 'Второзаконие', booksRange: 'Второзаконие 1–34', description: 'Повторение Учения, заповеди и любовь Бога', category: 'Ветхий Завет', lessonCount: 12 },
  { id: 'joshua', title: 'Иисус Навин', booksRange: 'Иисус Навин 1–24', description: 'Вхождение в обетованную землю и верность', category: 'Ветхий Завет', lessonCount: 6 },
  { id: 'proverbs', title: 'Мудрость Соломона', booksRange: 'Притчи, Еккл, Песнь', description: 'Практическая мудрость для жизни', category: 'Ветхий Завет', lessonCount: 12 },
  { id: 'amos-isaiah', title: 'Амос и Исаия', booksRange: 'Амос, Исаия', description: 'Пророки: глас Божий к народу', category: 'Ветхий Завет', lessonCount: 15 },
  { id: 'daniel', title: 'Даниил', booksRange: 'Даниил 1–12', description: 'Верность Богу в чуждой среде', category: 'Ветхий Завет', lessonCount: 12 },
  { id: 'prayer', title: 'Если будете молиться', booksRange: '8 уроков', description: 'Практика личного и церковного молитвенного служения', category: 'Тематические', lessonCount: 8 },
  { id: 'bible-book', title: 'Библия: Божья удивительная книга', booksRange: 'Обзор Библии', description: 'Введение в историю, устройство и послание Писания', category: 'Тематические', lessonCount: 7 },
];

export const LESSONS_INDEX: LessonIndexItem[] = rawLessonsIndex as LessonIndexItem[];

export function getLessonsByCourse(courseId: string): LessonIndexItem[] {
  return LESSONS_INDEX.filter((l) => l.course === courseId).sort((a, b) => a.order - b.order);
}

export function getLessonMetaBySlug(slug: string): LessonIndexItem | undefined {
  return LESSONS_INDEX.find((l) => l.slug === slug);
}

export function getCourseMeta(courseId: string): CourseMeta | undefined {
  return COURSES_CATALOG.find((c) => c.id === courseId);
}
