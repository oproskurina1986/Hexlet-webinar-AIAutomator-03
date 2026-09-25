// Подключаем встроенный модуль Node.js для работы с файлами
const fs = require('fs');

// 1. Читаем файл с диска как обычный текст
const fileContent = fs.readFileSync('leads.csv', 'utf-8');

// 2. Вспомогательная функция: очистка имени
function cleanName(rawName) {
  const trimmed = rawName.trim();
  if (trimmed.length === 0) {
    return 'Не указано';
  }
  // Делаем первую букву заглавной, остальные строчными
  return trimmed[0].toUpperCase() + trimmed.slice(1).toLowerCase();
}

// 3. Вспомогательная функция: нормализация телефона к формату +7XXXXXXXXXX
function normalizePhone(rawPhone) {
  // Оставляем только цифры
  const digits = rawPhone.replace(/\D/g, '');

  // Проверяем: длина 11 цифр и начинается с 7 или 8
  if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) {
    return '+7' + digits.slice(1);
  }

  // Если номер не подходит под формат — возвращаем null (пустоту)
  return null;
}

// 4. Главная логика разбора и обработки CSV
function processLeadsFile(csvText) {
  // Разбиваем весь текст на массив строк по переводу строки
  const lines = csvText.trim().split('\n');

  // Первая строка — это заголовки (name, phone, email, source)
  const headers = lines[0].split(',');
  console.log('Заголовки таблицы:', headers);

  const cleanLeads = [];
  let invalidCount = 0;

  // Начинаем с i = 1, чтобы пропустить строку заголовков
  for (let i = 1; i < lines.length; i++) {
    const currentLine = lines[i].trim();

    // Пропускаем пустые строки, если они случайно есть в файле
    if (currentLine.length === 0) {
      continue;
    }

    // Разбиваем строку на отдельные ячейки по запятой
    const columns = currentLine.split(',');

    const rawName = columns[0];
    const rawPhone = columns[1];
    const rawEmail = columns[2];
    const source = columns[3];

    // Проверяем и нормализуем телефон
    const validPhone = normalizePhone(rawPhone);

    if (validPhone === null) {
      invalidCount = invalidCount + 1;
      console.log(`[ПРОПУСК] Лид "${rawName}" отброшен: некорректный телефон (${rawPhone})`);
      continue;
    }

    // Собираем чистый объект для AI-ассистента
    const leadObject = {
      fullName: cleanName(rawName),
      phone: validPhone,
      email: rawEmail.toLowerCase().trim(),
      source: source,
      isReadyForAI: true
    };

    cleanLeads.push(leadObject);
  }

  return {
    totalRows: lines.length - 1,
    validLeads: cleanLeads,
    invalidCount: invalidCount
  };
}

// Запуск программы
console.log('--- СТАРТ ОБРАБОТКИ ФАЙЛА ---');
const report = processLeadsFile(fileContent);

console.log('\n--- ИТОГОВЫЙ ОТЧЕТ ДЛЯ БИЗНЕСА ---');
console.log(report);
