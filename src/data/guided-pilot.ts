import type { GuidedTask, Pair, PracticeSet } from '../lib/guided';

const numbers = [
  'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn',
  'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn', 'zwanzig',
];
const written = (number: number) => numbers[number - 1];
const numberId = (number: number) => '1-1-' + String(number).padStart(2, '0');

function choice(lesson: number, id: string, context: string, options: string[], correct: number, explanation: string, prompt: string, contextLang: 'ru' | 'de' = 'de'): GuidedTask {
  return { kind: 'choice', id: 'guided-' + lesson + '-' + id, lesson, context, options, correct, explanation, prompt, contextLang };
}

function order(lesson: number, id: string, context: string, answer: string[], options: string[], explanation: string, prompt = 'Соберите фразу из слов.'): GuidedTask {
  return { kind: 'order', id: 'guided-' + lesson + '-' + id, lesson, context, contextLang: 'ru', options, answers: [answer], explanation, prompt };
}

function pairs(lesson: number, id: string, entries: Pair[], options: string[], explanation: string, prompt: string): GuidedTask {
  return { kind: 'pairs', id: 'guided-' + lesson + '-' + id, lesson, pairs: entries, options, explanation, prompt };
}

function numberChoice(value: number, choices: number[], reverse = false): GuidedTask {
  return {
    ...choice(1, (reverse ? 'read-' : 'write-') + value, reverse ? written(value) : String(value),
      choices.map(reverse ? String : written), choices.indexOf(value),
      value === 16 ? 'В sechzehn от sechs остаётся sech-.' : value === 17 ? 'В siebzehn от sieben остаётся sieb-.' :
        value === 11 || value === 12 ? 'Эту форму нужно запомнить отдельно.' :
        value >= 13 && value <= 19 ? 'В конце слова слышно zehn.' : 'Сравните пару и произнесите её про себя.',
      reverse ? 'Какое это число?' : 'Как пишется число по-немецки?'),
    sourceIds: [numberId(value)],
  };
}

function numberPairs(id: string, values: number[]) {
  return {
    ...pairs(1, id, values.map(value => [String(value), written(value)]),
      [written(values[1]), written(values[2]), written(values[0])],
      'Сверьте каждую цифру с её немецким названием.', 'Найдите немецкое слово для каждой цифры.'),
    sourceIds: values.map(numberId),
  };
}

function numberSequence(id: string, sequence: number[], options: number[]) {
  return order(1, 'sequence-' + id, sequence.join(' · '), sequence.map(written), options.map(written),
    'Собранные слова должны идти в том же порядке, что и цифры.', 'Соберите код из немецких слов.');
}

function article(
  id: string, context: string, correct: number, options: string[], explanation: string,
  prompt = 'Выберите артикль для пропуска.',
) {
  return choice(9, id, context, options, correct, explanation, prompt);
}

const masculine = 'После kaufen прямое дополнение стоит в Akkusativ. У мужского рода ein меняется на einen.';
const feminine = 'У женского рода eine в Akkusativ остаётся eine.';
const neuter = 'У среднего рода ein в Akkusativ остаётся ein.';
const definite = 'У мужского рода der меняется на den, когда предмет становится прямым дополнением.';

export const pilotSets: Record<number, PracticeSet[]> = {
  1: [
    { id: 'main', title: 'Основная практика', tasks: [
      numberChoice(1, [3, 1, 2]), numberChoice(4, [5, 2, 4]), numberChoice(6, [6, 7, 10], true),
      numberPairs('pairs-first', [2, 7, 9]), numberChoice(11, [12, 11, 10]), numberChoice(12, [12, 2, 20], true),
      numberChoice(16, [6, 17, 16]), numberChoice(17, [17, 7, 16], true),
      numberSequence('first', [2, 9, 11], [11, 2, 9, 10]),
      numberSequence('second', [12, 16, 20], [20, 12, 15, 16]),
    ] },
    { id: 'words', title: 'Числа по-немецки', tasks: [
      numberPairs('pairs-middle', [3, 5, 8]), numberPairs('pairs-teens', [13, 14, 15]),
      numberChoice(18, [8, 18, 19]), numberChoice(19, [9, 10, 19], true),
      numberChoice(20, [12, 20, 2]), numberPairs('pairs-last', [10, 18, 19]),
      numberSequence('third', [13, 15, 14], [14, 5, 13, 15]),
    ] },
    { id: 'sound', title: 'Произношение и коды', tasks: [
      { ...numberChoice(5, [15, 5, 4]), audio: 'media/audio/02.mp3' },
      choice(1, 'sound-ei', 'eins', ['примерно «ай»', 'примерно «ой»', 'долгое «и»'], 0,
        'В eins сочетание ei звучит примерно как «ай».', 'Как звучит ei?'),
      choice(1, 'sound-ie', 'vier', ['примерно «ой»', 'долгое «и»', 'примерно «ай»'], 1,
        'В vier сочетание ie передаёт долгое «и».', 'Как звучит ie?'),
      choice(1, 'sound-eu', 'neun', ['долгое «и»', 'примерно «ай»', 'примерно «ой»'], 2,
        'В neun сочетание eu звучит примерно как «ой».', 'Как звучит eu?'),
      numberSequence('fourth', [5, 19, 8], [19, 8, 5, 15]),
      numberSequence('fifth', [7, 4, 14], [7, 14, 4, 17]),
      numberSequence('sixth', [18, 3, 10], [10, 3, 18, 8]),
    ] },
  ],
  9: [
    { id: 'main', title: 'Основная практика', tasks: [
      { ...article('buy-table', 'Ich kaufe ___ Tisch.', 2, ['ein', 'eine', 'einen'], masculine), sourceIds: ['9-book-1-01'] },
      article('buy-lamp', 'Ich möchte ___ Lampe kaufen.', 1, ['einen', 'eine', 'ein'], feminine),
      article('buy-shelf', 'Ich kaufe ___ Regal.', 0, ['ein', 'einen', 'eine'], neuter),
      pairs(9, 'forms', [['der →', 'den'], ['die →', 'die'], ['das →', 'das']], ['das', 'den', 'die'],
        'У определённого артикля в Akkusativ меняется форма мужского рода.', 'Соедините артикли с их формой в Akkusativ.'),
      { ...article('have-chair', 'Ich habe ___ Stuhl.', 1, ['ein', 'einen', 'eine'],
        'Stuhl — мужского рода. После habe здесь нужен Akkusativ, поэтому einen.'), sourceIds: ['9-book-1-02'] },
      article('see-dog', 'Ich sehe ___ Hund.', 0, ['den', 'der', 'dem'], definite),
      order(9, 'phrase-table', 'Я покупаю стол.', ['Ich', 'kaufe', 'einen', 'Tisch.'],
        ['Tisch.', 'ein', 'kaufe', 'Ich', 'einen'], masculine),
      article('repair-car', 'Ich kaufe einen Auto.', 1, ['einen', 'ein', 'eine'], neuter, 'Исправьте артикль перед Auto.'),
      { ...article('have-bag', 'Er hat ___ Tasche.', 2, ['einen', 'ein', 'eine'], feminine), sourceIds: ['9-book-1-07'] },
      order(9, 'phrase-shelf', 'Я хочу купить полку.', ['Ich', 'möchte', 'ein', 'Regal', 'kaufen.'],
        ['Regal', 'möchte', 'einen', 'kaufen.', 'ein', 'Ich'],
        'После möchte смысловой глагол kaufen стоит в конце. Regal среднего рода, поэтому ein.'),
    ] },
    { id: 'forms', title: 'Артикли в новых примерах', tasks: [
      article('jacket', 'Sie kauft ___ Jacke.', 2, ['der', 'den', 'die'], 'Jacke — женского рода. Определённый артикль die сохраняется.'),
      { ...article('cupboard', 'Ich habe ___ Schrank.', 0, ['einen', 'eine', 'ein'],
        'Schrank — мужского рода. После habe здесь ein меняется на einen.'), sourceIds: ['9-book-1-03'] },
      article('see-car', 'Ich sehe ___ Auto.', 1, ['den', 'das', 'die'], 'Auto — среднего рода. Форма das сохраняется.'),
      { ...article('bed', 'Du hast ___ Bett.', 2, ['eine', 'einen', 'ein'], neuter), sourceIds: ['9-book-1-04'] },
      pairs(9, 'examples', [['мужской род', 'Tisch'], ['средний род', 'Regal'], ['женский род', 'Lampe']],
        ['Lampe', 'Tisch', 'Regal'], 'В уроке эти слова встречаются как der Tisch, das Regal и die Lampe.', 'Сопоставьте род и слово.'),
      article('repair-dog', 'Ich sehe der Hund.', 0, ['den', 'die', 'der'], definite, 'Исправьте артикль перед Hund.'),
      { ...article('ruler', 'Er hat ___ Lineal.', 1, ['einen', 'ein', 'eine'], neuter), sourceIds: ['9-book-1-06'] },
    ] },
    { id: 'shop', title: 'Реплики в магазине', tasks: [
      choice(9, 'shop-buy-chair', 'Скажите продавцу, что хотите купить стул.',
        ['Ich möchte ein Regal kaufen.', 'Ich möchte einen Stuhl kaufen.', 'Ich möchte eine Lampe kaufen.'], 1,
        'Стул — Stuhl, слово мужского рода. Перед ним нужен einen.', 'Выберите реплику.', 'ru'),
      order(9, 'shop-jacket', 'Она покупает куртку.', ['Sie', 'kauft', 'eine', 'Jacke.'],
        ['Jacke.', 'einen', 'kauft', 'eine', 'Sie'], feminine),
      { ...article('pen', 'Du hast ___ Füller.', 2, ['ein', 'eine', 'einen'],
        'Füller — мужского рода. После hast здесь нужен einen.'), sourceIds: ['9-book-1-05'] },
      choice(9, 'shop-recognize', 'Ich kaufe einen Schrank.', ['Я покупаю машину.', 'Я покупаю стул.', 'Я покупаю шкаф.'], 2,
        'Schrank означает «шкаф». Форма einen указывает на прямое дополнение.', 'Что покупает человек?'),
      order(9, 'shop-lamp', 'Я хочу купить лампу.', ['Ich', 'möchte', 'eine', 'Lampe', 'kaufen.'],
        ['kaufen.', 'Lampe', 'ein', 'Ich', 'eine', 'möchte'], feminine),
      article('repair-chair', 'Ich kaufe ein Stuhl.', 0, ['einen', 'eine', 'ein'], masculine, 'Исправьте артикль перед Stuhl.'),
      order(9, 'shop-car', 'Она покупает машину.', ['Sie', 'kauft', 'ein', 'Auto.'],
        ['kauft', 'Auto.', 'einen', 'ein', 'Sie'], neuter),
    ] },
  ],
};

export const focusedTasks: Record<number, GuidedTask[]> = {
  2: [
    order(2, 'number-code', '34 · 21 · 50', ['vierunddreißig', 'einundzwanzig', 'fünfzig'],
      ['einundzwanzig', 'fünfzehn', 'fünfzig', 'vierunddreißig'],
      'В двузначных числах единицы идут перед десятками. Между ними ставится und.', 'Соберите код из немецких слов.'),
    order(2, 'number-code-large', '27 · 82 · 90', ['siebenundzwanzig', 'zweiundachtzig', 'neunzig'],
      ['neunzig', 'zweiundachtzig', 'siebenundzwanzig', 'neunzehn'],
      'В siebenundzwanzig сначала названы семь, затем двадцать.', 'Соберите код из немецких слов.'),
  ],
  40: [
    choice(40, 'although', '___ es regnet, geht sie spazieren.', ['Ohne', 'Obwohl', 'Statt'], 1,
      'Obwohl вводит уступку: она идёт гулять, хотя идёт дождь. В придаточном regnet стоит в конце.', 'Выберите слово для пропуска.'),
    choice(40, 'rather', 'Er liest ein Buch, ___ fernzusehen.', ['statt', 'obwohl', 'damit'], 0,
      'Statt … zu обозначает замену действия: он читает книгу вместо того, чтобы смотреть телевизор.', 'Выберите слово для пропуска.'),
    order(40, 'without', 'Она ушла, не попрощавшись.', ['Sie', 'ging,', 'ohne', 'sich', 'zu', 'verabschieden.'],
      ['verabschieden.', 'ohne', 'Sie', 'zu', 'sich', 'ging.', 'ging,'],
      'Ohne … zu обозначает действие, которого она не сделала.'),
  ],
  45: [
    order(45, 'unreal-past', 'Вчера я бы пришёл.', ['Ich', 'wäre', 'gestern', 'gekommen.'],
      ['gestern', 'hätte', 'gekommen.', 'Ich', 'wäre'],
      'Kommen образует Perfekt с sein. В нереальном прошлом нужна форма wäre.'),
    pairs(45, 'meaning', [
      ['Впечатление', 'Er tut so, als ob er alles wüsste.'],
      ['Несостоявшееся действие', 'Ich wäre gestern gekommen.'],
      ['Нереальная возможность в прошлом', 'Sie hätte anrufen können.'],
    ], ['Sie hätte anrufen können.', 'Er tut so, als ob er alles wüsste.', 'Ich wäre gestern gekommen.'],
    'Als ob помогает описать то, каким что-то кажется. Для несостоявшегося действия в прошлом используются hätte или wäre.',
    'Найдите по одному примеру для каждой ситуации.'),
    pairs(45, 'repair-forms', [
      ['Ich ___ anrufen können.', 'hätte'],
      ['Ich ___ früher gekommen.', 'wäre'],
      ['Er tut so, als ob er nichts ___ würde.', 'verstehen'],
    ], ['verstehen', 'wäre', 'hätte'],
    'В нереальном прошлом с können употребляется hätte. Для kommen нужна форма wäre. После würde употребляется инфинитив.',
    'Выберите пропущенную форму в каждой фразе.'),
  ],
  47: [
    order(47, 'previous-action', 'Он уже купил билет до этого.', ['Er', 'hatte', 'das', 'Ticket', 'schon', 'gekauft.'],
      ['gekauft.', 'hatte', 'schon', 'das', 'Er', 'Ticket'],
      'Hatte и Partizip II показывают, что покупка произошла раньше другого события в прошлом.'),
    pairs(47, 'time-order', [
      ['Vorher las sie den Text.', 'Sie hatte den Text gelesen.'],
      ['Vorher kaufte er das Ticket.', 'Er hatte das Ticket gekauft.'],
      ['Vorher fuhr der Zug ab.', 'Der Zug war abgefahren.'],
    ], ['Der Zug war abgefahren.', 'Sie hatte den Text gelesen.', 'Er hatte das Ticket gekauft.'],
    'Plusquamperfekt обозначает событие, которое произошло раньше другого события в прошлом. В примерах используются hatte или war и Partizip II.',
    'Для каждого события найдите его форму в Plusquamperfekt.'),
    choice(47, 'ticket', 'Als er am Bahnhof ankam, ___ er das Ticket schon gekauft.', ['war', 'hat', 'hatte'], 2,
      'Билет был куплен до того, как он приехал на вокзал. Для kaufen используется hatte + gekauft.', 'Выберите форму прошлого времени.'),
  ],
  48: [
    choice(48, 'method', 'Man spart Geld, ___ man günstige Lebensmittel kauft.', ['sodass', 'indem', 'bevor'], 1,
      'Indem объясняет способ. Здесь покупка недорогих продуктов помогает сэкономить.',
      'Как сказать, каким способом можно сэкономить?'),
    choice(48, 'effect', 'Er trainierte viel, ___ er ein guter Sportler wurde.', ['indem', 'ohne', 'sodass'], 2,
      'Sodass вводит результат: он много тренировался и в результате стал хорошим спортсменом.', 'Выберите союз для результата.'),
    order(48, 'method-phrase', 'Он сэкономил, покупая недорогие продукты.',
      ['Er', 'sparte', 'Geld,', 'indem', 'er', 'günstige', 'Lebensmittel', 'kaufte.'],
      ['kaufte.', 'indem', 'Geld,', 'Lebensmittel', 'Er', 'sparte', 'er', 'günstige'],
      'Indem указывает на способ, а глагол kaufte стоит в конце придаточного.'),
  ],
};
