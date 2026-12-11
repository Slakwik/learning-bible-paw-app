# Техническое задание и инструкция по сборке приложения «Слово» (Изучение Библии)

Документ подготовлен для передачи задачи по дальнейшему развитию и сборке мобильного приложения (APK / PWA) на базе веб-приложения **«Слово»** с подключением к учебной платформе `https://github.com/Slakwik/bible-learning`.

---

## 1. Общие требования

- **Язык интерфейса и контента:** строго русский.
- **Тёмная тема по умолчанию:** глубокий тёмный фон (`#0B0D10`), структурные панели (`#13171D`), золотой акцент (`#D4A553`), светлый читаемый текст (`#F4F1EA`), плюс переключатели в чистом режиме чтения («Тёмная», «Сепия», «Светлая»).
- **Целевая платформа:** адаптивное PWA (Android / iOS / Desktop) с возможностью упаковки в нативный `.apk` (через Capacitor или TWA / Bubblewrap).
- **Офлайн-поддержка:** Service Worker (`vite-plugin-pwa`) + локальная база данных `IndexedDB` для хранения полных переводов Библии, кэшированных уроков, выделений, заметок и неотправленных ответов.

---

## 2. Подключение к сайту и бэкенду (Firebase)

Приложение подключается напрямую к проекту Firebase из репозитория `Slakwik/bible-learning`:

- **Project ID:** `bible-learning-b4b4d`
- **Auth Domain:** `bible-learning-b4b4d.firebaseapp.com`
- **Storage Bucket:** `bible-learning-b4b4d.firebasestorage.app`

### Используемые сервисы и коллекции Firestore

1. **Firebase Authentication (`Email / Password`):**
   - Вход по email и паролю (`signInWithEmailAndPassword`).
   - Сброс пароля на русском языке (`auth.languageCode = 'ru'`, `sendPasswordResetEmail`).
2. **`users/{uid}`:**
   - Профиль пользователя: `name`, `email`, `role` (`'user' | 'leader' | 'admin'`).
3. **`answers/{uid}_{lessonSlug}`:**
   - Личные ответы ученика на вопросы уроков (`q1`, `q2`, ...), поля `_uid`, `_lesson`, `_savedAt`.
4. **`classes/{classId}`:**
   - Учебные классы: `name`, `description`, `dayOfWeek`, `startTime`, `durationMinutes`, `location`, `leaderUid`, `memberUids`, `lessonSlugs`, `archived`.
5. **`classAnswers/{classId}_{uid}_{lessonSlug}`:**
   - Ответы ученика в рамках назначенного класса (поля `_class`, `_uid`, `_lesson`, `_savedAt`).
6. **`announcements/{id}` и `classes/{classId}/announcements/{id}`:**
   - Общие объявления администраторов и объявления ведущих по конкретным классам.

---

## 3. Учебная программа (21 курс, 227 уроков)

- **Источник уроков:** репозиторий `https://github.com/Slakwik/bible-learning`, каталог `_lessons/*.md`.
- **Индекс курсов:** 21 курс (Ветхий Завет, Новый Завет, Тематические курсы), всего 227 уроков.
- **Формат урока:** Markdown-текст с метаданными (`title`, `order`, `reference`, `course`, `slug`) и интерактивными блоками вопросов `<div class="question-block">` с атрибутом `data-question="qN"`.
- **Логика в приложении:**
  - Загрузка текста урока по требованию или пакетная загрузка целого курса в `IndexedDB` для работы без интернета.
  - Безопасный парсинг Markdown и вопросов в нативные React-компоненты (без `dangerouslySetInnerHTML`).
  - Автосохранение ответов локально в `IndexedDB` + синхронизация в Firestore при активной сессии.
  - Кнопка прямого перехода из ссылки урока (`reference`) в соответствующую главу читалки Библии.

---

## 4. Библия, поиск и система заметок (только русский язык)

- **Офлайн-переводы (русский):**
  - `SYNOD` — Синодальный перевод (1876) + встроенные избранные главы в бандле.
  - `NRT` — Новый русский перевод (НРП).
  - `RBS2` — Современный русский перевод (РБО, 2015).
  - `BTI` — Перевод под ред. М. П. Кулакова (ИПБ, 2015).
  - `DESN` — Переводы Андрея Десницкого.
- **Функционал читалки:**
  - Чистый режим чтения (скрытие навигации, настройка шрифта `Lora` / без засечек, размер `15–26 px`, межстрочный интервал, сплошной поток или по стихам).
  - Параллельное чтение двух русских переводов.
  - Система выделения стихов (5 смысловых цветов: Золото, Лазурь, Изумруд, Терракота, Аметист), личные заметки, закладки, копирование цитаты и сравнение стиха по переводам.
  - Быстрый поиск по словам и библейским ссылкам (`Ин 3:16`, `Пс 22`, `Мф 5:3-10`) с фильтрацией по заветам и книгам.

---

## 5. Инструкция по сборке Android APK

### Вариант А: Через Capacitor (полностью автономный APK)
1. Соберите веб-бандл: `npm run build` (результат в папке `dist/`).
2. Инициализируйте Capacitor:
   - `npm install @capacitor/core @capacitor/cli @capacitor/android`
   - `npx cap init "Слово" "ru.biblelearning.slovo" --web-dir=dist`
   - `npx cap add android`
3. Синхронизируйте и откройте проект в Android Studio:
   - `npx cap sync android`
   - `npx cap open android`
4. В Android Studio выберите **Build → Build Bundle(s) / APK(s) → Build APK(s)** (или подпишите релизный `.apk` через **Generate Signed Bundle / APK**).

### Вариант Б: Через TWA / Bubblewrap (обёртка вокруг опубликованного PWA)
1. Опубликуйте собранное PWA на HTTPS-домен (в `vite.config.ts` уже настроены `manifest.webmanifest`, `pwa-192x192.png`, `pwa-512x512.png` и `pwa-maskable-512x512.png`).
2. Запустите `npx @bubblewrap/cli init --manifest=https://<ваш-домен>/manifest.webmanifest`.
3. Соберите APK командой `npx @bubblewrap/cli build`.
4. Для проверки на телефоне включите установку из неизвестных источников и установите `app-release-signed.apk` через `adb install` или файловый менеджер.


---

## 6. Автоматическая публикация через GitHub Actions (без команд на сервере)

В проекте уже настроен готовый workflow `.github/workflows/deploy-pages.yml`.

### Как включить автосборку за 3 шага:
1. Создайте репозиторий на GitHub (например, `slovo-bible-app`) и загрузите туда все файлы этого проекта (включая скрытую папку `.github/workflows/deploy-pages.yml`).
2. Откройте в репозитории **Settings → Pages** и в разделе **Build and deployment → Source** выберите **GitHub Actions**.
3. После любого изменения кода (push в ветку `main` или `master`) GitHub сам установит пакеты, соберёт `dist/` с правильным адресом сайта и опубликует готовое приложение.

Если вы привяжете свой домен в **Settings → Pages → Custom domain**, добавьте его также в **Firebase Console → Authentication → Settings → Authorized domains** для проекта `bible-learning-b4b4d`.
