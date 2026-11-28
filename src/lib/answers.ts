export function normalizeAnswer(answer: string): string {
  return answer.normalize('NFC').trim().replace(/\s+/g, ' ').replace(/\s+([,.?!])/g, '$1').replace(/[.!?]+$/, '');
}

export function matchesAnswer(input: string, answers: string[]): boolean {
  const normalized = normalizeAnswer(input);
  return Boolean(normalized) && answers.some(answer => normalizeAnswer(answer) === normalized);
}
