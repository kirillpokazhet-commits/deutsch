import { isCorrect, restoreSelection, selectionSize, solution, type GuidedTask, type PracticeSet } from './guided';
import { createEmptyProgress, dueReviewIds, loadProgress, saveProgress, studyWork, updateGuidedReview, type GuidedResponse, type Progress } from './progress';
import { lessonUrl } from './paths';

export function startGuidedPractice(root: HTMLElement) {
  const preview = root.hasAttribute('data-guided-preview') ? createEmptyProgress() : undefined;
  const load = () => preview ?? loadProgress();
  const persist = (state: Progress) => preview ? true : saveProgress(state);
  const get = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>('[data-' + name + ']')!;
  const button = (name: string) => get<HTMLButtonElement>('guided-' + name);
  const sets: PracticeSet[] = JSON.parse(get('sets').textContent ?? '[]');
  const lesson = root.dataset.lesson;
  const review = !lesson;
  const base = root.dataset.base!;
  const select = get<HTMLSelectElement>('set');
  const prompt = get('guided-prompt');
  const context = get('guided-context');
  const picker = get('guided-options');
  const selected = get('guided-selection');
  const feedback = get('guided-feedback');
  const result = get('guided-result');
  const audioContainer = get('guided-audio');
  const summary = get('guided-summary');
  const summaryTitle = get('guided-summary-title');
  const activeSet = 'guided-' + lesson;
  const aliases = new Map<string, string[]>();
  const reviewed = new Map<string, GuidedResponse>();
  const reviewKey = 'deutschkurs.review-session.v1';
  let reviewIndex = 0;
  let selection: number[] = [];
  let checked = false;
  let currentAudio: string | undefined;

  if (review) {
    const progress = load();
    const all = sets.flatMap(set => set.tasks);
    let saved: { ids: string[]; index: number; answers: Record<string, GuidedResponse> } | undefined;
    try {
      const raw = JSON.parse(preview ? 'null' : sessionStorage.getItem(reviewKey) ?? 'null');
      if (raw && Array.isArray(raw.ids) && raw.ids.length > 0 && raw.ids.length <= 5 &&
        Number.isInteger(raw.index) && raw.index >= 0 && raw.index < raw.ids.length) saved = raw;
    } catch {
      // A review can also run without session storage.
    }
    const byId = new Map(all.map(task => [task.id, task]));
    const bySource = new Map(all.flatMap(task => (task.sourceIds ?? []).map(id => [id, task] as const)));
    const unique: GuidedTask[] = [];
    const time = (id: string) => progress.study?.schedule?.[id]?.value.due ?? progress.review[id]?.at ?? 0;
    const overdue = dueReviewIds(progress).sort((a, b) => time(a) - time(b));
    for (const id of overdue) {
      const task = byId.get(id) ?? bySource.get(id);
      if (!task) continue;
      if (!aliases.has(task.id)) unique.push(task);
      aliases.set(task.id, [...(aliases.get(task.id) ?? []), id]);
    }
    const savedTasks = saved?.ids.map(id => byId.get(id));
    const tasks = savedTasks?.every(task => task !== undefined) ? savedTasks : unique.slice(0, 5);
    if (saved && savedTasks === tasks) {
      reviewIndex = saved.index;
      for (const task of tasks) {
        const answer = saved.answers?.[task.id];
        if (answer && Array.isArray(answer.selection)) {
          const selection = restoreSelection(task, answer.selection);
          reviewed.set(task.id, { selection, checked: answer.checked === true && selection.length === selectionSize(task) });
        }
      }
    }
    sets.splice(0, sets.length, { id: 'review', title: 'Повторение', tasks });
  }

  if (!sets[0]?.tasks.length) {
    const next = Math.min(...Object.values(load().study?.schedule ?? {}).map(({ value }) => value.due)
      .filter(due => due > Date.now()));
    if (review && Number.isFinite(next)) {
      const date = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long' }).format(next);
      get('guided-empty').querySelector('p')!.textContent = 'На сегодня заданий нет. Следующее повторение — ' + date + '.';
    }
    get('guided-empty').hidden = false;
    return;
  }

  const cursor = load().cursors;
  let setIndex = Math.max(0, sets.findIndex(set => set.id === cursor[activeSet]?.value));
  let index = 0;
  const currentSet = () => sets[setIndex];
  const current = () => currentSet().tasks[index];
  const setCursor = () => activeSet + '-' + currentSet().id;

  if (select) select.replaceChildren(...sets.map(set => new Option(set.title + ' · ' + set.tasks.length, set.id)));

  function save(storeAnswer = false) {
    const task = current();
    const state = load();
    const at = Date.now();
    if (!review) {
      state.cursors[activeSet] = { at, value: currentSet().id };
      state.cursors[setCursor()] = { at, value: task?.id ?? 'summary' };
      state.lastLocation = { route: lesson!, task: task?.id ?? 'guided-summary' };
    }
    if (task && storeAnswer) {
      const response = { selection: [...selection], checked };
      if (review) reviewed.set(task.id, response);
      else studyWork(state).responses[task.id] = { at, value: response };
      if (checked) {
        const correct = isCorrect(task, selection);
        updateGuidedReview(state, task.id, correct, at, review);
        if (review && correct) {
          for (const alias of aliases.get(task.id) ?? []) {
            if (alias !== task.id) state.review[alias] = { at, value: false };
          }
        }
      }
    }
    const saved = persist(state);
    let reviewSaved = true;
    if (review && !preview) {
      try {
        if (task) sessionStorage.setItem(reviewKey, JSON.stringify({
          ids: currentSet().tasks.map(entry => entry.id), index, answers: Object.fromEntries(reviewed),
        }));
        else sessionStorage.removeItem(reviewKey);
      } catch {
        reviewSaved = false;
      }
    }
    get('guided-storage').hidden = saved && reviewSaved;
  }

  function restore() {
    const task = current();
    const previous = task ? (review ? reviewed.get(task.id) : load().study?.responses[task.id]?.value) : undefined;
    selection = previous ? restoreSelection(task, previous.selection) : [];
    checked = Boolean(previous?.checked && task && selection.length === selectionSize(task));
  }

  function restoreCursor() {
    if (review) {
      index = reviewIndex;
      restore();
      return;
    }
    const saved = load().cursors[setCursor()]?.value;
    index = saved === 'summary' ? currentSet().tasks.length :
      Math.max(0, currentSet().tasks.findIndex(task => task.id === saved));
    restore();
  }

  function renderAudio(path?: string) {
    if (currentAudio === path) return;
    currentAudio = path;
    audioContainer.replaceChildren();
    if (!path) return;
    const player = document.createElement('audio');
    player.controls = true;
    player.preload = 'none';
    player.src = base + path;
    player.setAttribute('aria-label', 'Запись из урока');
    const status = document.createElement('p');
    status.className = 'muted';
    status.setAttribute('role', 'status');
    player.addEventListener('error', () => { status.textContent = 'Запись не загрузилась. Задание доступно без неё.'; });
    audioContainer.append(player, status);
  }

  function optionLanguage(text: string) {
    return /[А-Яа-яЁё]/.test(text) ? 'ru' : /[A-Za-zÄÖÜäöüß]/.test(text) ? 'de' : '';
  }

  function renderOptions(task: GuidedTask) {
    selected.replaceChildren();
    if (task.kind === 'order') {
      selected.textContent = selection.map(i => task.options[i]).join(' ') || 'Здесь появится ваша фраза.';
      selected.lang = selection.length ? 'de' : 'ru';
    } else if (task.kind === 'pairs') {
      selected.lang = 'ru';
      const list = document.createElement('ol');
      task.pairs.forEach(([left], position) => {
        const row = document.createElement('li');
        row.textContent = left + ' → ' + (task.options[selection[position]] ?? '…');
        if (position === selection.length) row.setAttribute('aria-current', 'step');
        list.append(row);
      });
      selected.append(list);
    }
    selected.hidden = task.kind === 'choice';

    const full = selection.length >= selectionSize(task);
    picker.replaceChildren(...task.options.map((value, index) => {
      const choice = document.createElement('button');
      choice.type = 'button';
      choice.className = 'button button-outline guided-option';
      choice.textContent = value;
      choice.lang = optionLanguage(value);
      choice.dataset.pick = String(index);
      const chosen = selection.includes(index);
      choice.setAttribute('aria-pressed', String(chosen));
      choice.disabled = checked || (task.kind !== 'choice' && (chosen || full));
      return choice;
    }));
    button('check').disabled = !full;
    button('check').hidden = checked;
    button('undo').hidden = checked || task.kind === 'choice' || !selection.length;
    button('skip').hidden = checked;
  }

  function render(focus = false) {
    if (select) select.value = currentSet().id;
    const task = current();
    get('guided-question').hidden = !task;
    summary.hidden = Boolean(task);
    if (!task) {
      renderAudio();
      const state = load();
      const answers = currentSet().tasks.map(entry => review ? reviewed.get(entry.id) : state.study?.responses[entry.id]?.value);
      const answered = answers.filter(answer => answer?.checked).length;
      const correct = currentSet().tasks.filter((entry, i) => answers[i]?.checked && isCorrect(entry, answers[i]!.selection)).length;
      summaryTitle.textContent = review ? 'Подборка завершена' : 'Набор завершён';
      get('guided-summary-count').textContent = 'Проверено ' + answered + ' из ' + answers.length + ' · верно ' + correct;
      if (!review) {
        button('more').hidden = sets.length < 2 || setIndex === sets.length - 1;
        button('finish').disabled = state.completedLessons.includes(Number(lesson));
        button('finish').textContent = button('finish').disabled ? 'Урок пройден' : 'Отметить урок пройденным';
      }
      if (focus) summaryTitle.focus();
      return;
    }

    get('guided-position').textContent = 'Задание ' + (index + 1) + ' из ' + currentSet().tasks.length;
    prompt.textContent = task.prompt;
    context.textContent = task.context ?? '';
    context.lang = task.contextLang ?? 'ru';
    context.hidden = !task.context;
    renderAudio(task.audio);
    renderOptions(task);
    button('before').disabled = index === 0 || review;
    button('before').hidden = review;
    feedback.hidden = !checked;
    if (checked) {
      const correct = isCorrect(task, selection);
      feedback.dataset.feedbackState = correct ? 'success' : task.kind === 'order' ? 'warning' : 'error';
      result.textContent = correct ? 'Верно' : task.kind === 'order' ? 'Сравните с образцом' : 'Проверьте ответ';
      get('guided-solution').textContent = solution(task);
      get('guided-explanation').textContent = task.explanation;
      get<HTMLAnchorElement>('guided-rule').href = review ? lessonUrl(task.lesson) + '#theory' : '#theory';
      button('retry').hidden = correct;
      button('mark').hidden = review || !correct;
      button('mark').disabled = load().review[task.id]?.value === true;
      button('mark').textContent = button('mark').disabled ? 'Добавлено в повторение' : 'Добавить в повторение';
    }
    if (focus) prompt.focus();
  }

  function move(nextIndex: number) {
    index = nextIndex;
    restore();
    save();
    render(true);
  }

  function choose(index: number) {
    if (checked) return;
    const task = current()!;
    if (task.kind === 'choice') selection = [index];
    else selection.push(index);
    save(true);
    renderOptions(task);
    const focus = task.kind === 'choice' ? picker.querySelector<HTMLButtonElement>('[data-pick="' + index + '"]') :
      picker.querySelector<HTMLButtonElement>('button:not(:disabled)') ?? button('check');
    focus?.focus({ preventScroll: true });
  }

  function switchSet(nextIndex: number) {
    setIndex = nextIndex;
    restoreCursor();
    save();
    render(true);
  }

  picker.addEventListener('click', event => {
    const option = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-pick]');
    if (option && !option.disabled) choose(Number(option.dataset.pick));
  });
  select?.addEventListener('change', () => switchSet(select.selectedIndex));
  button('undo').addEventListener('click', () => {
    selection.pop();
    save(true);
    renderOptions(current()!);
    (button('undo').hidden ? picker.querySelector<HTMLButtonElement>('button:not(:disabled)') : button('undo'))?.focus();
  });
  button('check').addEventListener('click', () => {
    checked = true;
    save(true);
    render();
    result.focus();
  });
  button('mark').addEventListener('click', () => {
    const state = load();
    const task = current()!;
    state.review[task.id] = { at: Date.now(), value: true };
    get('guided-storage').hidden = persist(state);
    render();
    button('next').focus();
  });
  button('retry').addEventListener('click', () => {
    selection = [];
    checked = false;
    save(true);
    render(true);
  });
  button('before').addEventListener('click', () => move(index - 1));
  button('skip').addEventListener('click', () => move(index + 1));
  button('next').addEventListener('click', () => move(index + 1));
  if (lesson) {
    document.querySelector('[data-start-guided]')?.addEventListener('click', () => {
      save();
      (current() ? prompt : summaryTitle).focus({ preventScroll: true });
    });
    button('more').addEventListener('click', () => switchSet(setIndex + 1));
    button('back').addEventListener('click', () => {
      const responses = load().study?.responses;
      move(Math.max(0, currentSet().tasks.findIndex(task => !responses?.[task.id]?.value.checked)));
    });
    button('finish').addEventListener('click', () => {
      if (preview) preview.completedLessons.push(Number(lesson));
      else document.querySelector<HTMLButtonElement>('#finish-lesson')?.click();
      render();
    });
    // Returning from the explanation keeps the feedback on screen.
    get('guided-rule').addEventListener('click', () => {
      document.querySelector<HTMLElement>('#theory')?.focus({ preventScroll: true });
    });
  }
  restoreCursor();
  render();
  get('guided-body').hidden = false;
}
