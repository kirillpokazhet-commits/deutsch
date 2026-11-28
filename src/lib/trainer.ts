import type { Group, Task } from './course';
import { matchesAnswer } from './answers';
import { loadProgress, reviewIds, saveProgress, setTestDraft, testDraft, type Mark, type Progress } from './progress';

type Mode = 'lesson' | 'test' | 'review';

export function startTrainer(root: HTMLElement) {
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>('[data-' + selector + ']')!;
  const listed: Group[] = JSON.parse(get('content').textContent || '[]');
  const route = root.dataset.route!;
  const mode = root.dataset.mode as Mode;
  const test = mode === 'test';
  const review = mode === 'review';
  const items = listed.flatMap(group => group.items);
  const groupByItem = new Map(listed.flatMap(group => group.items.map(task => [task.id, group.id] as const)));
  const groupTitle = new Map(listed.map(group => [group.id, group.title] as const));
  const textarea = get<HTMLTextAreaElement>('answer');
  const selector = get<HTMLSelectElement>('group');
  const button = (name: string) => get<HTMLButtonElement>(name);
  let queue = review ? items.filter(item => reviewIds(loadProgress()).includes(item.id)) : items;
  const initial = loadProgress().cursors[route]?.value;
  let index = Math.max(0, queue.findIndex(item => item.id === initial));
  let feedbackVisible = false;

  function update(change: (state: Progress) => void) {
    const state = loadProgress();
    change(state);
    get('storage-status').hidden = saveProgress(state);
  }

  function remember() {
    if (review || !queue.length) return;
    const task = queue[index].id;
    update(state => {
      state.lastLocation = { route, task };
      state.cursors[route] = { value: task, at: Date.now() };
    });
  }

  function writeMark(task: Task, answer: string, mark: Mark) {
    update(state => {
      const at = Date.now();
      state.attempts[task.id] = { at, value: { answer, mark } };
      if (mark !== 'compare') state.review[task.id] = { at, value: mark === 'review' };
    });
  }

  function showFeedback(task: Task, message: string) {
    feedbackVisible = true;
    get('feedback-label').textContent = message;
    get('solutions').replaceChildren(...task.answers.map(answer => {
      const li = document.createElement('li');
      li.textContent = answer;
      if (task.mode !== 'spoken') li.lang = 'de';
      return li;
    }));
    get('feedback').hidden = false;
  }

  function testSummary(state: Progress) {
    const { answers, submitted } = testDraft(state, route).value;
    const answered = items.filter(task => answers[task.id]?.trim()).length;
    const accepted = items.filter(task => state.attempts[task.id]?.value.mark === 'accepted').length;
    const repeated = items.filter(task => state.attempts[task.id]?.value.mark === 'review').length;
    get('test-status').textContent = submitted
      ? 'Подтверждено ' + accepted + ' из ' + items.length + ' · на повторение ' + repeated + ' · на сверку ' + (items.length - accepted - repeated)
      : 'Заполнено ' + answered + ' из ' + items.length + '. Ответы откроются после завершения.';
    button('submit-test').disabled = answered === 0;
    button('submit-test').hidden = submitted;
    button('restart-test').hidden = !submitted;
  }

  function render() {
    const task = queue[index];
    const state = loadProgress();
    const draft = testDraft(state, route).value;
    const submitted = test && draft.submitted;
    get('empty').hidden = Boolean(task);
    get('trainer-content').hidden = !task;
    get('total').textContent = review ? 'В очереди: ' + queue.length : queue.length + ' заданий';
    if (!task) return;

    feedbackVisible = false;
    get('feedback').hidden = true;
    selector.value = groupByItem.get(task.id)!;
    get('position').textContent = (index + 1) + ' / ' + queue.length;
    button('prev').disabled = index === 0;
    button('next').disabled = index === queue.length - 1;
    button('forward').hidden = index === queue.length - 1 && !review;

    get('instruction').textContent = task.mode === 'spoken' ? 'ПРОИЗНЕСИТЕ ВСЛУХ'
      : task.mode === 'exact' ? 'НАПИШИТЕ ПО-НЕМЕЦКИ'
      : task.mode === 'rewrite' ? 'ПРЕОБРАЗУЙТЕ ПО УСЛОВИЮ' : 'ПЕРЕВЕДИТЕ НА НЕМЕЦКИЙ';
    get('task-context').hidden = !review;
    if (review) get('task-context').textContent = groupTitle.get(groupByItem.get(task.id)!) ?? '';
    get('prompt').textContent = task.prompt;
    textarea.hidden = task.mode === 'spoken';
    textarea.required = task.mode !== 'spoken' && !test;
    textarea.readOnly = submitted;
    textarea.value = test ? draft.answers[task.id] ?? '' : review ? '' : state.attempts[task.id]?.value.answer ?? '';
    get('keys').hidden = textarea.hidden || submitted;
    button('check').hidden = test;
    button('check').textContent = task.mode === 'spoken' ? 'Сверить произношение' : 'Проверить';
    get('test-controls').hidden = !test;
    if (test) testSummary(state);
    if (submitted) {
      const mark = state.attempts[task.id]?.value.mark;
      showFeedback(task, mark === 'accepted' ? 'Ответ засчитан.' : mark === 'review' ? 'Добавлено на повторение.' : 'Сравните свой ответ с образцом.');
    }
  }

  function move(next: number) {
    index = Math.max(0, Math.min(next, queue.length - 1));
    remember();
    render();
  }

  function refreshReview() {
    if (!review) return;
    const active = new Set(reviewIds(loadProgress()));
    queue = queue.filter(item => active.has(item.id));
    index = Math.min(index, Math.max(0, queue.length - 1));
  }

  get('group-label').hidden = review;
  selector.replaceChildren(...listed.map(group => new Option(group.title, group.id)));
  selector.addEventListener('change', () => move(queue.findIndex(item => groupByItem.get(item.id) === selector.value)));
  button('prev').addEventListener('click', () => move(index - 1));
  button('next').addEventListener('click', () => move(index + 1));
  button('forward').addEventListener('click', () => move(review ? (index + 1) % queue.length : index + 1));

  get<HTMLFormElement>('form').addEventListener('submit', event => {
    event.preventDefault();
    if (test || !queue[index]) return;
    const task = queue[index];
    const answer = textarea.value.trim();
    if (!answer && task.mode !== 'spoken') {
      textarea.focus();
      return;
    }
    remember();
    const matched = task.mode !== 'spoken' && matchesAnswer(answer, task.answers);
    const mark = matched ? 'accepted' : task.mode === 'exact' ? 'review' : 'compare';
    writeMark(task, answer, mark);
    showFeedback(task, matched ? 'Совпадает с ответом.' : task.mode === 'exact' ? 'Есть отличие. Задание добавлено на повторение.' : 'Сравните с образцом и отметьте результат.');
    if (matched && review) {
      refreshReview();
      render();
    }
  });

  for (const key of root.querySelectorAll<HTMLButtonElement>('[data-letter]')) {
    key.addEventListener('click', () => {
      textarea.setRangeText(key.dataset.letter!, textarea.selectionStart, textarea.selectionEnd, 'end');
      textarea.focus();
      textarea.dispatchEvent(new Event('input'));
    });
  }

  textarea.addEventListener('input', () => {
    remember();
    if (!test && feedbackVisible) {
      feedbackVisible = false;
      get('feedback').hidden = true;
    }
    if (!test || testDraft(loadProgress(), route).value.submitted) return;
    update(state => {
      const draft = testDraft(state, route).value;
      draft.answers[queue[index].id] = textarea.value;
      setTestDraft(state, route, draft);
    });
    testSummary(loadProgress());
  });

  function assess(mark: Mark) {
    if (!feedbackVisible) return;
    const task = queue[index];
    remember();
    writeMark(task, textarea.value.trim(), mark);
    if (review && mark === 'accepted') {
      refreshReview();
      render();
      return;
    }
    showFeedback(task, mark === 'accepted' ? 'Ответ засчитан.' : 'Задание добавлено на повторение.');
    if (test) testSummary(loadProgress());
  }

  button('accept').addEventListener('click', () => assess('accepted'));
  button('repeat').addEventListener('click', () => assess('review'));

  button('submit-test').addEventListener('click', () => {
    const state = loadProgress();
    const current = testDraft(state, route).value;
    const answered = items.filter(task => current.answers[task.id]?.trim()).length;
    if (!answered || current.submitted) return;
    if (answered < items.length && !window.confirm('Заполнено ' + answered + ' из ' + items.length + '. Завершить попытку?')) return;
    update(progress => {
      const draft = testDraft(progress, route).value;
      for (const task of items) {
        const answer = draft.answers[task.id] ?? '';
        const mark = matchesAnswer(answer, task.answers) ? 'accepted' : answer.trim() ? 'compare' : 'review';
        const at = Date.now();
        progress.attempts[task.id] = { at, value: { answer, mark } };
        if (mark !== 'compare') progress.review[task.id] = { at, value: mark === 'review' };
      }
      setTestDraft(progress, route, { ...draft, submitted: true });
    });
    move(0);
  });

  button('restart-test').addEventListener('click', () => {
    if (!window.confirm('Начать новую попытку? Ответы в бланке будут очищены.')) return;
    update(state => setTestDraft(state, route, { answers: {}, submitted: false }));
    move(0);
  });

  if (test) remember();
  render();
}
