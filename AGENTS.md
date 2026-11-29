# Deutschkurs

Astro 5, статическая сборка. Корень проекта содержит package.json. Сборка и тесты используют существующий package-lock.json и Node.js 24. Команды для PowerShell: `npm.cmd ci`, `npm.cmd run dev`, `npm.cmd run check`, `npm.cmd test`, `npm.cmd run build`. После сборки для Playwright в установленном Edge задайте `$env:DEUTSCHKURS_BROWSER = 'msedge'` и запустите `npm.cmd run test:e2e`.

Учебные файлы в `public/media/` уже входят в сборку. `npm.cmd run sync:media` обновляет их из соседних оригиналов. Используйте эту команду только для намеренного обновления материалов. Сохраняйте идентификаторы опубликованных заданий, от которых зависит сохранённый прогресс.

GitHub Pages использует `DEUTSCHKURS_GITHUB_PAGES=true` и префикс `/deutsch/`. Для проверки сборки под отдельный домен или Cloudflare Pages эту переменную убирайте. Push в `main` и ручной запуск существующего workflow могут обновить рабочий сайт.

Сопутствующая локальная папка `deutsch-kurs` хранит готовую сборку и настройки локального хостинга. Дополнительные исходные папки и данные прогресса браузера резервируются отдельно. Повседневные шаги и восстановление описаны в [docs/WORKFLOW.md](docs/WORKFLOW.md) и [docs/RECOVERY.md](docs/RECOVERY.md).
