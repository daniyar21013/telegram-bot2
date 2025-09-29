import TelegramBot from "node-telegram-bot-api";
import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

// Токены из .env
const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const ADMIN_CHAT_ID = process.env.ADMIN_CHAT_ID;

const bot = new TelegramBot(TELEGRAM_TOKEN, { polling: true });
const openai = new OpenAI({ apiKey: OPENAI_API_KEY });

// Триггерные слова для связи с оператором
const operatorTriggers = [
  "оператор", "консультант", "менеджер", "свяжи", "позвоните",
  "живой человек", "реальный человек", "call", "help", "admin"
];

// Проверка, нужно ли подключить оператора
async function checkIfOperatorNeeded(message) {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "Ты помощник. Определи, хочет ли пользователь поговорить с оператором. Отвечай только 'Да' или 'Нет'." },
        { role: "user", content: message }
      ],
      max_tokens: 5
    });

    return response.choices[0].message.content.trim().toLowerCase() === "да";
  } catch (err) {
    console.error("Ошибка GPT фильтра:", err);
    return false;
  }
}

// Главное меню
const mainMenu = {
  reply_markup: {
    keyboard: [
      [{ text: "📋 Меню" }, { text: "📞 Контакты" }],
      [{ text: "🤖 Задать вопрос AI" }]
    ],
    resize_keyboard: true
  }
};

// Старт бота
bot.onText(/\/start/, (msg) => {
  bot.sendMessage(msg.chat.id, "Привет 👋 Я бот! Выбери действие в меню:", mainMenu);
});

// Обработка всех сообщений
bot.on("message", async (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text?.toLowerCase();

  // Проверка на триггерные слова или GPT
  if (operatorTriggers.some(word => text.includes(word)) || await checkIfOperatorNeeded(text)) {
    bot.sendMessage(chatId, "⏳ Передаю вас оператору...");
    bot.sendMessage(
      ADMIN_CHAT_ID,
      `⚠️ Клиент хочет оператора!\n\nСообщение: "${msg.text}"\nID: ${chatId}`
    );
    return;
  }

  // Кнопки
  if (text === "📋 меню") {
    bot.sendMessage(chatId, "Сегодня у нас 🍕 Пицца, 🍔 Бургеры, 🥤 Квас 😋");
    return;
  }
  if (text === "📞 контакты") {
    bot.sendMessage(chatId, "📞 Телефон: +7 777 123 45 67\n📍 Адрес: г. Алматы");
    return;
  }
  if (text === "🤖 задать вопрос ai") {
    bot.sendMessage(chatId, "Напиши свой вопрос 👇");
    return;
  }

  // Ответы GPT
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: text }],
    });
    const reply = response.choices[0].message.content;
    bot.sendMessage(chatId, reply);
  } catch (err) {
    console.error(err);
    bot.sendMessage(chatId, "Ошибка 😔 попробуй позже");
  }
});

console.log("✅ Бот запущен и ждёт сообщений...");
