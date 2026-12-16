<div align="center">
    <h1>Weather Panel</h1>
    <p>
        <img src="https://img.shields.io/badge/dynamic/json?logo=obsidian&color=%23483699&label=downloads&query=%24%5B%22weather-panel%22%5D.downloads&url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json" alt="Obsidian Downloads">
        <img src="https://img.shields.io/github/downloads/TracingOrigins/obsidian-weather-panel-plugin/total?logo=github" alt="GitHub Downloads">
    </p>
    <p>[<a href="https://github.com/TracingOrigins/obsidian-weather-panel-plugin/blob/main/README.zh.md">中文</a> | <a href="https://github.com/TracingOrigins/obsidian-weather-panel-plugin/blob/main/README.md">English</a> | Русский]</p>
    <p><a href="https://community.obsidian.md/account/plugins/weather-panel" target="_blank">Weather Panel</a> — плагин для Obsidian, который показывает панель погоды в стиле мобильного приложения в правой боковой панели. Нажмите значок погоды на боковой панели, чтобы увидеть текущую погоду, почасовой прогноз и прогноз на 7 дней, качество воздуха, индексы образа жизни и рекомендации по одежде. Данные погоды предоставляются QWeather.</p>
</div>

## Возможности

- **Правая боковая панель** — текущая погода, почасовой прогноз на 24 часа, прогноз на 7 дней, график восхода и заката и предупреждения о погоде
- **Подробности погоды** — влажность, направление и скорость ветра, давление, видимость, осадки, облачность, точка росы и УФ-индекс
- **Качество воздуха** — уровень AQI, основной загрязнитель и шесть распространённых загрязнителей
- **Рекомендации по одежде** — советы на основе ощущаемой температуры, а также дождь/снег, сильный ветер, УФ-излучение и качество воздуха
- **Индексы образа жизни** — 14 ежедневных индексов от QWeather
- **Адаптация к теме** — следует светлой и тёмной темам Obsidian, а также пользовательским цветам
- **Декларативные настройки** — использует API настроек Obsidian 1.13+ с нативным поиском
- **Нет зависимостей во время выполнения** — только API Obsidian, сторонние библиотеки не включаются

## Требования

- Obsidian 1.13.0 или новее
- Рабочая учётная запись разработчика [QWeather](https://dev.qweather.com/) и соответствующие учётные данные API Key или JWT

## Использование

1. Установите и включите плагин, затем укажите город и учётные данные в разделе **Настройки → Weather Panel**.
2. Панель открывается в правой боковой панели при загрузке плагина; чтобы открыть её снова, нажмите значок погоды на боковой панели.
3. В палитре команд выполните **Open weather panel** или **Refresh weather**.
4. Чтобы обновить данные вручную, нажмите на погодный элемент в строке состояния или кнопку **Refresh** внизу панели.

> Данные погоды предоставляются [QWeather](https://dev.qweather.com/). В коде плагина нет никаких учётных данных.

## Настройки

| Настройка | По умолчанию | Описание |
| --- | --- | --- |
| Название города или его ID | Пекин (北京) | Название города (на китайском или английском), Location ID или координаты `долгота,широта` |
| Способ аутентификации | JWT / Ed25519 | Используется только выбранный способ; автоматического переключения нет |
| API Key / API host | Пусто / devapi.qweather.com | Учётные данные для бесплатного тарифа API Key |
| kid / project ID / API host / private key | Пусто | Учётные данные JWT / Ed25519 |
| Интервал автообновления | 30 минут | 5–180 минут; обновление только при открытой панели |
| Единицы температуры | Цельсий | Цельсий / Фаренгейт |
| Показывать качество воздуха / индексы / предупреждения | Вкл | Переключатели отдельных разделов |
| Показывать верхнюю панель | Вкл | Название плагина, кнопки обновления и настроек вверху панели |

> **Конфиденциальность:** настройки (включая учётные данные) хранятся в открытом виде в файле `data.json` внутри вашего хранилища. Не делитесь хранилищем или этим файлом, если в нём есть учётные данные.

## Установка

### Через официальный магазин плагинов (рекомендуется)

1. Откройте Obsidian и перейдите в **Настройки → Сторонние плагины**.
2. Отключите **Безопасный режим**.
3. Нажмите **Обзор** и найдите «Weather Panel».
4. Нажмите **Установить**, затем **Включить**.

### Ручная установка

1. Скачайте последние версии `main.js`, `manifest.json` и `styles.css` из [Releases](https://github.com/TracingOrigins/obsidian-weather-panel-plugin/releases).
2. Создайте папку `weather-panel` в каталоге плагинов (например, `YourVault/.obsidian/plugins/weather-panel/`) и поместите туда эти три файла.
3. Включите плагин в **Настройки → Сторонние плагины**.

### Установка через BRAT (рекомендуется для тестеров)

1. Установите плагин [BRAT](https://github.com/TfTHacker/obsidian42-brat).
2. В настройках BRAT нажмите **Add Beta plugin**.
3. Введите `TracingOrigins/obsidian-weather-panel-plugin`.
4. Включите плагин.

## Руководство по разработке

1. Клонируйте репозиторий:

    ```bash
    git clone https://github.com/TracingOrigins/obsidian-weather-panel-plugin.git
    cd obsidian-weather-panel-plugin
    ```

2. Скопируйте `.env.example` в `.env` и укажите `VAULT_PATH` — путь к вашему хранилищу Obsidian:

    ```
    VAULT_PATH=C:/Users/YourName/Documents/MyVault
    ```

3. Установите зависимости и начните разработку:

    ```bash
    npm install          # установить зависимости
    npm run dev          # режим наблюдения (авторазвёртывание в хранилище)
    npm run build        # производственная сборка (авторазвёртывание в хранилище)
    npm run lint         # запустить eslint
    ```

## Поддержка и обратная связь

Если плагин вам полезен, пожалуйста:

- ⭐ **Поставьте звезду репозиторию**
- 🐛 Сообщайте об ошибках через [шаблон отчёта об ошибке](https://github.com/TracingOrigins/obsidian-weather-panel-plugin/issues/new?template=bug_report.md)
- 💡 Предлагайте функции через [шаблон запроса функции](https://github.com/TracingOrigins/obsidian-weather-panel-plugin/issues/new?template=feature_request.md)
- ❓ Задавайте вопросы и делитесь идеями в [GitHub Issues](https://github.com/TracingOrigins/obsidian-weather-panel-plugin/issues)
- 📝 Ознакомьтесь с [руководством по участию](https://github.com/TracingOrigins/obsidian-weather-panel-plugin/blob/main/docs/contributing/contributing.md) и внесите вклад в код или документацию
- 💰 Поддержите разработчика на [странице поддержки](https://support.tracingorigins.top/) (если доступно)
