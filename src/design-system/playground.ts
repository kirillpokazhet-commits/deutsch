const width = document.querySelector<HTMLSelectElement>('#system-width')!;
const screenSelect = document.querySelector<HTMLSelectElement>('#system-screen')!;
const frame = document.querySelector<HTMLIFrameElement>('.system-preview')!;
const viewport = document.querySelector('#system-viewport')!;
const grid = document.querySelector<HTMLElement>('.system-grid')!;
const outputs = document.querySelectorAll<HTMLElement>('[data-token-value]');
const copyStatus = document.querySelector('#token-copy-status')!;

function showTokens() {
  const style = getComputedStyle(document.documentElement);
  for (const output of outputs) output.textContent = style.getPropertyValue(output.dataset.tokenValue!).trim();
}

function showViewport() {
  const document = frame.contentDocument;
  if (!document?.defaultView) return;
  const { defaultView } = document;
  const style = defaultView.getComputedStyle(document.documentElement);
  const columns = Number(style.getPropertyValue('--ds-s-layout-columns').trim());
  const gutter = style.getPropertyValue('--ds-s-layout-gutter').trim();
  const gutterPixels = gutter.endsWith('rem') ? parseFloat(gutter) * parseFloat(style.fontSize) : parseFloat(gutter);
  if (!columns) return;
  grid.style.setProperty('--sample-columns', String(columns));
  grid.style.setProperty('--sample-gutter', gutter);
  if (grid.children.length !== columns) {
    grid.replaceChildren(...Array.from({ length: columns }, () => {
      const column = document.createElement('span');
      column.setAttribute('aria-hidden', 'true');
      return column;
    }));
  }
  viewport.textContent = `${defaultView.innerWidth} px · ${columns} колонок · зазор ${gutterPixels} px`;
}

width.addEventListener('change', () => {
  frame.style.setProperty('--preview-width', width.value + 'px');
});
screenSelect.addEventListener('change', () => { frame.src = screenSelect.value; });
frame.addEventListener('load', showViewport);
new ResizeObserver(showViewport).observe(frame);
new ResizeObserver(showTokens).observe(document.documentElement);
showTokens();

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy]')) {
  button.addEventListener('click', async () => {
    const name = button.dataset.copy!;
    const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    try {
      await navigator.clipboard.writeText(`${name}: ${value}`);
      copyStatus.textContent = `Скопировано ${name}: ${value}`;
    } catch {
      copyStatus.textContent = `${name}: ${value}`;
    }
  });
}
