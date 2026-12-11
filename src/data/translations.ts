import { TranslationMeta } from '../types/bible';

export const TRANSLATION_CATALOG: TranslationMeta[] = [
  {
    code: 'SYNOD',
    name: 'Синодальный перевод',
    shortLabel: 'СИН',
    languageLabel: 'Русский',
    year: '1876',
    description: 'Классический русский перевод Священного Писания с выразительным литературным слогом.',
    approxSizeMb: 4.8,
    url: 'https://bolls.life/static/translations/SYNOD.json',
    hasStarter: true,
  },
  {
    code: 'NRT',
    name: 'Новый русский перевод (НРП)',
    shortLabel: 'НРП',
    languageLabel: 'Русский',
    year: '2016',
    description: 'Современный ясный перевод с языков оригинала, удобный для ежедневного чтения.',
    approxSizeMb: 4.5,
    url: 'https://bolls.life/static/translations/NRT.json',
    hasStarter: false,
  },
  {
    code: 'RBS2',
    name: 'Современный русский перевод (РБО)',
    shortLabel: 'РБО',
    languageLabel: 'Русский',
    year: '2015',
    description: 'Академический перевод Российского Библейского Общества на современный русский язык.',
    approxSizeMb: 4.6,
    url: 'https://bolls.life/static/translations/RBS2.json',
    hasStarter: false,
  },
  {
    code: 'BTI',
    name: 'Перевод под ред. М. П. Кулакова',
    shortLabel: 'ИПБ',
    languageLabel: 'Русский',
    year: '2015',
    description: 'Точный литературный перевод Института перевода Библии в Заокском.',
    approxSizeMb: 4.7,
    url: 'https://bolls.life/static/translations/BTI.json',
    hasStarter: false,
  },
  {
    code: 'DESN',
    name: 'Переводы Андрея Десницкого',
    shortLabel: 'ДЕСН',
    languageLabel: 'Русский',
    year: '2024',
    description: 'Современный филологический перевод библейских книг (Пятикнижие, Пророки, Писания и Новый Завет).',
    approxSizeMb: 3.9,
    url: 'https://bolls.life/static/translations/DESN.json',
    hasStarter: false,
  },
];

export function getTranslationMeta(code: string): TranslationMeta | undefined {
  return TRANSLATION_CATALOG.find((t) => t.code === code);
}
