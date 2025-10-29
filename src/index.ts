import dotenv from 'dotenv'
import TelegramBot from 'node-telegram-bot-api'
import express from 'express';

// Загружаем переменные окружения
dotenv.config();

// Проверяем наличие токена
const token = process.env.BOT_TOKEN;
if (!token) {
    console.error('Ошибка: BOT_TOKEN не найден в .env файле');
    process.exit(1);
}

// Создаем экземпляр Express приложения
const app = express();
const PORT = process.env.PORT || 3000;

// Создаем экземпляр бота БЕЗ polling
const bot = new TelegramBot(token);

// Middleware для парсинга JSON
app.use(express.json());

// Функция для настройки вебхука
const setupWebhook = async () => {
    try {
        const webhookUrl = `${process.env.WEBHOOK_URL}/bot${token}`;

        // Удаляем старый вебхук
        await bot.deleteWebHook();

        // Устанавливаем новый вебхук
        await bot.setWebHook(webhookUrl);

        console.log('Webhook установлен:', webhookUrl);

        // Проверяем информацию о вебхуке
        const webhookInfo = await bot.getWebHookInfo();
        console.log('Информация о вебхуке:', webhookInfo);

    } catch (error) {
        console.error('Ошибка настройки вебхука:', error);
    }
};

// Маршрут для вебхука Telegram
app.post(`/bot${token}`, (req, res) => {
    try {
        // Передаем обновление боту
        bot.processUpdate(req.body);
        res.sendStatus(200);
    } catch (error) {
        console.error('Ошибка обработки обновления:', error);
        res.sendStatus(500);
    }
});

// Health check endpoint
app.get('/', (req, res) => {
    res.json({
        status: 'Bot is running',
        timestamp: new Date().toISOString(),
        method: 'webhook'
    });
});

// Обработчик команды /start
bot.onText(/\/start/, (msg: TelegramBot.Message) => {
    const chatId = msg.chat.id;

    bot.sendMessage(chatId, 'Привет! Я твой первый бот на TypeScript!')
        .then(() => {
            console.log(`Ответ отправлен пользователю ${msg.chat.username || msg.chat.first_name}`);
        })
        .catch((error: Error) => {
            console.error('Ошибка отправки сообщения:', error);
        });
});

bot.onText(/\/help/, (msg: TelegramBot.Message) => {
    const chatId = msg.chat.id;
    const helpText = `
Доступные команды:
/start - начать работу
/help - показать справку
/info - информация о боте
  `;

    bot.sendMessage(chatId, helpText);
});

// Обработчик команды /info
bot.onText(/\/info/, (msg: TelegramBot.Message) => {
    const chatId = msg.chat.id;
    const userInfo = `
Информация о вас:
ID: ${msg.from?.id}
Имя: ${msg.from?.first_name}
Username: ${msg.from?.username || 'не указан'}
Язык: ${msg.from?.language_code || 'не указан'}
  `;

    bot.sendMessage(chatId, userInfo);
});

// Обработчик обычных сообщений
bot.on('message', (msg: TelegramBot.Message) => {
    const chatId = msg.chat.id;

    // Игнорируем команды
    if (msg.text && !msg.text.startsWith('/')) {
        const response = `Вы сказали: "${msg.text}"`;

        bot.sendMessage(chatId, response)
            .then(() => {
                console.log(`Эхо-сообщение отправлено для ${msg.chat.id}`);
            })
            .catch((error: Error) => {
                console.error('Ошибка отправки эхо-сообщения:', error);
            });
    }
});

// Обработчик ошибок
bot.on('error', (error: Error) => {
    console.error('Ошибка бота:', error);
});

// Обработчик события polling_error
bot.on('polling_error', (error: Error) => {
    console.error('Ошибка polling:', error);
});

app.listen(PORT, async () => {
    console.log(`🚀 Сервер запущен на порту ${PORT}`);
    console.log(`📞 Webhook endpoint: https://your-domain.com/bot${token}`);

    // Настраиваем вебхук только если указан URL
    if (process.env.WEBHOOK_URL) {
        await setupWebhook();
    } else {
        console.log('⚠️  WEBHOOK_URL не указан, вебхук не настроен');
    }
});