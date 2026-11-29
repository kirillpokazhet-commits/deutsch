import { screens, themes, widths, type Theme } from './options';
import previewCss from './preview.css?inline';

const previews = document.querySelector<HTMLElement>('#previews')!;
const screenSelect = document.querySelector<HTMLSelectElement>('#screen')!;
const compareSelect = document.querySelector<HTMLSelectElement>('#compare')!;
const syncButton = document.querySelector<HTMLButtonElement>('#sync')!;

function feedbackStyling(doc: Document) {
  for (const result of doc.querySelectorAll<HTMLElement>('[data-guided-result]')) {
    const reflect = () => {
      // Read the player's displayed result without repeating its answer evaluation.
      const text = result.textContent?.trim();
      result.dataset.designResult = text === 'Верно' ? 'correct' :
        text === 'Сравните с образцом' ? 'compare' : text ? 'incorrect' : '';
    };
    new MutationObserver(reflect).observe(result, { childList: true, characterData: true, subtree: true });
    reflect();
  }
}

function createPreview(id: string) {
  const section = document.querySelector<HTMLElement>('[data-preview="' + id + '"]')!;
  const frame = section.querySelector<HTMLIFrameElement>('iframe')!;
  const title = section.querySelector('[data-title]')!;
  const width = section.querySelector('[data-width]')!;
  let theme: Theme = 'modernism';

  function applyTheme() {
    const doc = frame.contentDocument;
    if (!doc?.querySelector('.site-header')) return;
    doc.documentElement.dataset.designTheme = theme;
    if (doc.getElementById('design-lab-style')) return;
    const sheet = doc.createElement('style');
    sheet.id = 'design-lab-style';
    sheet.textContent = previewCss;
    doc.head.append(sheet);
    // Use the visible brand text as the accessible name in the preview.
    doc.querySelector('.site-header .brand')?.removeAttribute('aria-label');
    feedbackStyling(doc);

    const view = doc.defaultView;
    const target = view && doc.getElementById(view.location.hash.slice(1));
    if (target) view.scrollBy(0, target.getBoundingClientRect().top - 18);
  }

  frame.addEventListener('load', applyTheme);
  new ResizeObserver(([entry]) => {
    width.textContent = Math.round(entry.contentRect.width) + ' px';
  }).observe(frame);

  return {
    show(nextTheme: Theme) {
      theme = nextTheme;
      title.textContent = themes[theme];
      frame.title = 'Экран курса · ' + themes[theme];
      section.hidden = false;
      applyTheme();
    },
    hide() {
      section.hidden = true;
      frame.removeAttribute('src');
    },
    open(url: string) {
      if (!frame.hasAttribute('src')) frame.src = url;
      else frame.contentWindow?.location.replace(url);
    },
    currentUrl() {
      return frame.contentDocument?.URL.startsWith(location.origin + '/') ? frame.contentDocument.URL : null;
    },
    reload(url: string) {
      if (this.currentUrl() === new URL(url, location.href).href) frame.contentWindow?.location.reload();
      else this.open(url);
    },
  };
}

function validKey<T extends string>(options: Record<T, unknown>, value: string | null, fallback: T): T {
  return value && Object.hasOwn(options, value) ? value as T : fallback;
}

const primary = createPreview('primary');
const comparison = createPreview('comparison');
const query = new URLSearchParams(location.search);
let theme = validKey(themes, query.get('theme'), 'modernism');
let screen = validKey(screens, query.get('screen'), 'today');
let device = validKey(widths, query.get('device'), 'desktop');
let compare: Theme | '' = Object.hasOwn(themes, query.get('compare') ?? '') ? query.get('compare') as Theme : '';
if (compare === theme) compare = '';

function render() {
  for (const radio of document.querySelectorAll<HTMLInputElement>('input[type="radio"]')) {
    radio.checked = radio.value === (radio.name === 'theme' ? theme : device);
  }
  screenSelect.value = screen;
  for (const option of compareSelect.options) option.disabled = option.value === theme;
  compareSelect.value = compare;
  syncButton.hidden = !compare;
  previews.style.setProperty('--preview-width', widths[device] + 'px');
  primary.show(theme);
  if (compare) comparison.show(compare);
  const params = new URLSearchParams({ theme, screen, device });
  if (compare) params.set('compare', compare);
  history.replaceState(null, '', '?' + params);
}

function openScreen() {
  primary.reload(screens[screen].url);
  if (compare) comparison.reload(screens[screen].url);
}

render();
openScreen();

document.querySelector('.controls')!.addEventListener('change', event => {
  const target = event.target;
  if (target instanceof HTMLInputElement && target.name === 'theme') {
    const next = validKey(themes, target.value, theme);
    if (next === compare) compare = theme;
    theme = next;
    render();
  } else if (target instanceof HTMLInputElement && target.name === 'device') {
    device = validKey(widths, target.value, device);
    render();
  } else if (target === screenSelect) {
    screen = validKey(screens, screenSelect.value, screen);
    render();
    openScreen();
  } else if (target === compareSelect) {
    compare = compareSelect.value as Theme | '';
    render();
    if (compare) comparison.reload(primary.currentUrl() ?? screens[screen].url);
    else comparison.hide();
  }
});

syncButton.addEventListener('click', () => {
  const url = primary.currentUrl() ?? screens[screen].url;
  primary.reload(url);
  if (compare) comparison.reload(url);
});
