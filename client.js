// USE: запустите node client.js --demo и объясните путь одной записи.
// --demo использует учебные ответы из файла, НЕ обращается к AI.
const fs = require('node:fs');
const path = require('node:path');
const { readRecords, extractLead, saveTable } = require('./support');

// MODIFY: отдел продаж теперь может и звонить, и писать на email.
// Сначала запишите правило словами и предскажите результат для:
// 1) телефон есть; 2) только email; 3) нет обоих; 4) есть оба.
// Затем измените эту функцию И объяснение reason. Остальной код не нужен.
function decideLead(lead) {
  if (lead.phone !== null) {
    return { status: 'ready', reason: 'Есть телефон для звонка' };
  }

  if (lead.email !== null) {
    return { status: 'ready', reason: 'Есть email для письма' };
  }

  return { status: 'review', reason: 'Нет телефона и email: нужна проверка' };
}
function chooseNextAction(status) {
  if (status === 'ready') {
    return 'Связаться';
  }

  if (status === 'review') {
    return 'Проверить вручную';
  }

  return 'Повторить обработку';
}
function chooseContactChannel(lead) {
  if (lead.phone !== null) {
    return 'звонок';
  }

  if (lead.email !== null) {
    return 'письмо';
  }

  return 'ручной поиск';
}
function printReport(table) {
  let ready = 0;
  let review = 0;
  let error = 0;

  for (const lead of table) {
    if (lead.status === 'ready') {
      ready++;
    } else if (lead.status === 'review') {
      review++;
    } else if (lead.status === 'error') {
      error++;
    }
  }

  console.log('\n--- ОТЧЁТ ДЛЯ РУКОВОДИТЕЛЯ ---');
  console.log(`Всего заявок: ${table.length}`);
  console.log(`ready: ${ready}`);
  console.log(`review: ${review}`);
  console.log(`error: ${error}`);
}
async function main() {
  const demo = process.argv.includes('--demo');
  const exercise = process.argv.includes('--exercise');
  const inputName = exercise ? 'practice-leads.csv' : 'messy-leads.csv';
  const inputText = fs.readFileSync(path.join(__dirname, inputName), 'utf8');
  const records = readRecords(inputText);
  const table = [];

  console.log(demo ? 'УЧЕБНЫЙ РЕЖИМ: ответы из файла, без API' : 'LIVE: запросы к AI API');
  // for и push знакомы по cleaner.js. Не нужно учить map/filter одновременно с API.
  for (let i = 0; i < records.length; i++) {
    const rawRecord = records[i];
    console.log(`Обрабатываем ${i + 1} из ${records.length}`);
    try {
      const lead = await extractLead(rawRecord, demo);
      const decision = decideLead(lead);
      // CREATE: добавьте столбец nextAction по своему бизнес-правилу.
      // Например: ready -> 'Связаться', review -> 'Проверить вручную'.
      const row = {
        row: i + 1,
        original: rawRecord,
        fullName: lead.fullName,
        phone: lead.phone,
        email: lead.email,
        source: lead.source,
        status: decision.status,
        reason: decision.reason,
        nextAction: chooseNextAction(decision.status),
        contactChannel: chooseContactChannel(lead)
      };
      table.push(row);
    } catch (error) {
      // Ошибка сервиса не означает, что контакт плохой. Запись не теряем.
      table.push({ row: i + 1, original: rawRecord, fullName: null,
        phone: null, email: null, source: null, status: 'error', reason: error.message, nextAction: chooseNextAction('error'), contactChannel: 'не определён' });
    }
  }

  const outputName = `${demo ? 'demo' : 'live'}-${exercise ? 'practice' : 'leads'}.csv`;
  const outputPath = path.join(__dirname, 'output', outputName);
  saveTable(table, outputPath);
    console.log('\n--- ИТОГОВЫЙ ОТЧЁТ ПО ЛИДАМ ---');
    for (const lead of table) {
      console.log(`\nЛид №${lead.row}`);
      console.log(`Имя: ${lead.fullName ?? 'Не указано'}`);
      console.log(`Телефон: ${lead.phone ?? 'Не указан'}`);
      console.log(`Email: ${lead.email ?? 'Не указан'}`);
      console.log(`Источник: ${lead.source ?? 'Не указан'}`);
      console.log(`Статус: ${lead.status}`);
      console.log(`Причина: ${lead.reason}`);
      console.log(`Следующее действие: ${lead.nextAction}`);
      console.log(`Канал связи: ${lead.contactChannel}`);
      console.log('--------------------------------');
    }
  console.log(`Таблица сохранена: ${outputPath}`);
  printReport(table);
  if (table.some(row => row.status === 'error')) process.exitCode = 1;
}

if (require.main === module) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
module.exports = { decideLead };
