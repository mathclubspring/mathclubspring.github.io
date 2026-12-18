# Math Club — минимальный каркас Eleventy

Независимый прототип будущего сайта математического клуба. Он не использует контент и файлы действующего Hugo-сайта.

## Подготовка Mac

Для работы нужен Node.js, вместе с которым устанавливается команда `npm`. Если Terminal отвечает `command not found: npm`, установите Node.js через Homebrew:

```sh
brew install node
```

Проверить установку:

```sh
node --version
npm --version
```

## Локальный запуск

В каталоге проекта один раз установите зависимость:

```sh
npm install
```

После этого preview запускается одной командой:

```sh
npm run dev
```

После запуска сайт доступен по адресу, который Eleventy покажет в терминале (обычно `http://localhost:8080`).

## Сборка

```sh
npm run build
```

Готовые HTML-файлы появятся в `_site/`.

Единственная зависимость проекта — Eleventy. Markdown, front matter, шаблоны, коллекции и локальный сервер работают его стандартными средствами.

## Турнирные таблицы на Яндексе

Команда `npm run build:tournaments` собирает сайт и готовит самостоятельную версию тренажёра в `_yandex/tournaments/`. Загрузите содержимое этого каталога в `s3://mathclub-games/tournaments/`, начиная с ресурсов и заканчивая `index.html`. Для файлов JS укажите тип `text/javascript`, для CSS — `text/css`, для HTML — `text/html`. При автоматическом определении типов утилита `yc` может назначить им `text/plain`.

После обновления проверьте [тренажёр на Яндексе](https://mathclub-games.website.yandexcloud.net/tournaments/) и переход по [старой ссылке на 2018 год](https://mathclubspring.github.io/games/tournaments/#2018). Публикация через GitHub Pages обновляет только основной сайт.
