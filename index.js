const TelegramBot = require('node-telegram-bot-api');
const fs = require('fs');

const TOKEN = '8678196720:AAEJa6LZGLfXR2n-8-xtwfObWz_jzGMBvdc';
const ADMIN_CHANNEL = '@vivadigram';
const ADMIN_ID = 8690050120; // ТВОЙ ID

const bot = new TelegramBot(TOKEN, { polling: true });

// база в файле
let users = {};
if (fs.existsSync('db.json')) {
  users = JSON.parse(fs.readFileSync('db.json'));
}

function save() {
  fs.writeFileSync('db.json', JSON.stringify(users, null, 2));
}

// старт
bot.onText(/\/start/, (msg) => {
  const id = msg.from.id;

  if (!users[id]) {
    users[id] = { balance: 0 };
    save();
  }

  bot.sendMessage(id, `Добро пожаловать!\nБаланс: ${users[id].balance} PR Gram`, {
    reply_markup: {
      keyboard: [
        ['💰 Баланс'],
        ['📥 Пополнить', '📤 Вывести']
      ],
      resize_keyboard: true
    }
  });
});

// сообщения
bot.on('message', (msg) => {
  const id = msg.from.id;
  const text = msg.text;

  if (!users[id]) {
    users[id] = { balance: 0 };
    save();
  }

  if (text === '💰 Баланс') {
    bot.sendMessage(id, `💰 Баланс: ${users[id].balance} PR Gram`);
  }

  // пополнение (ручное)
  if (text === '📥 Пополнить') {
  bot.sendMessage(id, 'Введи сумму пополнения');
  users[id].state = 'deposit';
}

else if (users[id].state === 'deposit') {
  let amount = parseInt(text);

  if (isNaN(amount) || amount <= 0) {
    bot.sendMessage(id, '❌ Введи нормальную сумму');
    return;
  }

  users[id].state = null;

  bot.sendMessage(ADMIN_CHANNEL,
    `💰 Заявка на пополнение\n\nID: ${id}\nСумма: ${amount}`,
    {
      reply_markup: {
        inline_keyboard: [
          [
            { text: '✅ Одобрить', callback_data: `depok_${id}_${amount}` },
            { text: '❌ Отклонить', callback_data: `depno_${id}_${amount}` }
          ]
        ]
      }
    }
  );

  bot.sendMessage(id, '⏳ Заявка на пополнение отправлена');
}

  // вывод
  if (text === '📤 Вывести') {
    bot.sendMessage(id, 'Введи сумму вывода');
    users[id].state = 'withdraw';
  }

  else if (users[id].state === 'withdraw') {
    let amount = parseInt(text);

    if (isNaN(amount) || amount <= 0) {
      bot.sendMessage(id, '❌ Неверная сумма');
      return;
    }

    if (amount > users[id].balance) {
      bot.sendMessage(id, '❌ Недостаточно средств');
      users[id].state = null;
      return;
    }

    users[id].state = null;

    bot.sendMessage(ADMIN_CHANNEL,
      `💸 Заявка\n\nID: ${id}\nСумма: ${amount}`,
      {
        reply_markup: {
          inline_keyboard: [
            [
              { text: '✅ Одобрить', callback_data: `ok_${id}_${amount}` },
              { text: '❌ Отклонить', callback_data: `no_${id}_${amount}` }
            ]
          ]
        }
      }
    );

    bot.sendMessage(id, '⏳ Заявка отправлена');
  }
});

// кнопки админа
bot.on('callback_query', (query) => {
  const data = query.data.split('_');

  const action = data[0];
  const userId = data[1];
  const amount = parseInt(data[2]);

  console.log('Нажата кнопка:', action, userId, amount);

  // проверка админа
  if (query.from.id != ADMIN_ID) {
    return bot.answerCallbackQuery(query.id, { text: '❌ Ты не админ' });
  }

  // === ВЫВОД ===
  if (action === 'ok') {
    users[userId].balance -= amount;
    save();
    bot.sendMessage(userId, `✅ Выплата одобрена: ${amount}`);
  }

  if (action === 'no') {
    bot.sendMessage(userId, '❌ Выплата отклонена');
  }

  // === ПОПОЛНЕНИЕ ===
  if (action === 'depok') {
    users[userId].balance += amount;
    save();
    bot.sendMessage(userId, `✅ Пополнение одобрено: ${amount}`);
  }

  if (action === 'depno') {
    bot.sendMessage(userId, '❌ Пополнение отклонено');
  }

  bot.answerCallbackQuery(query.id);
});
  if (query.from.id !== ADMIN_ID) {
    return bot.answerCallbackQuery(query.id, { text: '❌ Не админ' });
  }

  const data = query.data.split('_');
  const action = data[0];
  const userId = data[1];
  const amount = parseInt(data[2]);

  if (!users[userId]) return;

  if (action === 'depok') {
  users[userId].balance += amount;
  save();

  bot.sendMessage(userId, `✅ Пополнение одобрено: ${amount}`);
}

if (action === 'depno') {
  bot.sendMessage(userId, '❌ Пополнение отклонено');
}

  bot.answerCallbackQuery(query.id);
});

// админ команда
bot.onText(/\/add (\d+) (\d+)/, (msg, match) => {
  if (msg.from.id !== ADMIN_ID) return;

  const userId = match[1];
  const amount = parseInt(match[2]);

  if (!users[userId]) users[userId] = { balance: 0 };

  users[userId].balance += amount;
  save();

  bot.sendMessage(userId, `💰 Админ начислил: ${amount}`);
});