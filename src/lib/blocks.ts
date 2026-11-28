export const blocks = [
  { first: 1, last: 8, title: 'Первые фразы', description: 'Произношение, настоящее время и вопросы', test: 'white', testTitle: 'Белый тест', skill: 'meeting' },
  { first: 9, last: 18, title: 'Бытовые ситуации', description: 'Падежи, время, даты и направления', test: 'yellow', testTitle: 'Жёлтый тест', skill: 'appointment' },
  { first: 19, last: 25, title: 'Повседневные дела', description: 'Распорядок, сравнение и правила', test: 'orange', testTitle: 'Оранжевый тест', skill: 'routine' },
  { first: 26, last: 35, title: 'Связный рассказ', description: 'Прошедшее время, путешествия, причины и цели', test: 'green', testTitle: 'Зелёный тест', skill: 'journey' },
  { first: 36, last: 50, title: 'Сложные высказывания', description: 'Пассив, условия, связки и косвенная речь', test: 'black', testTitle: 'Чёрный тест', skill: 'proposal' },
] as const;

export const lessonCount = blocks[blocks.length - 1].last;
export function blockForLesson(number: number) {
  return blocks.find(block => number >= block.first && number <= block.last)!;
}
