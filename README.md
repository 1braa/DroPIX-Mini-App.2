# DroPix Mini App

Telegram Mini App на React, TypeScript, Vite и Tailwind.

## Запуск
    npm install
    cp .env.example .env.local   # VITE_MOCK=1 работает без бэкенда и без Telegram
    npm run dev

Команды: `npm run typecheck`, `npm test`, `npm run build`.

## Что уже есть
- Вход по initData (`features/auth`), JWT только в памяти, перелогин при 401
- API-клиент с таймаутом, zod-валидацией и кодами ошибок из ТЗ бэкенда (`shared/api`)
- Обёртка над Telegram SDK: initData, start_param, haptics, openInvoice (`shared/tg`)
- WebSocket с переподключением (`shared/ws`)
- Экраны: 18+, заглушка вне Telegram, ошибка, Главная, заглушки остальных вкладок
- Форматирование Stars и расчёт шансов с суммой ровно 100% (с тестами)
- Дизайн-токены в `tailwind.config.js`

## Правила
- Деньги и результат дропа берутся только из ответов сервера
- Каждое денежное намерение получает `newRequestId()`, при повторе id тот же
- Кнопка денежного действия использует `busy`, чтобы не было двойного клика
