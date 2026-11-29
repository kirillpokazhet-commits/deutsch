export function prepareReadingTables(article: HTMLElement) {
  let title = 'Теория';
  let index = 0;
  for (const element of article.querySelectorAll('h2, h3, h4, table')) {
    if (!(element instanceof HTMLTableElement)) {
      title = element.textContent?.trim() || title;
      continue;
    }
    const caption = element.caption ?? element.createCaption();
    if (!caption.textContent?.trim()) {
      caption.textContent = `Таблица ${++index} · ${title}`;
      caption.classList.add('sr-only');
    }
    for (const cell of element.tHead?.querySelectorAll('th:not([scope])') ?? []) {
      cell.setAttribute('scope', 'col');
    }
    const region = document.createElement('div');
    region.className = 'reading-table';
    element.before(region);
    region.append(element);

    new ResizeObserver(() => {
      if (region.scrollWidth > region.clientWidth + 1) {
        region.tabIndex = 0;
        region.setAttribute('role', 'region');
        region.setAttribute('aria-label', caption.textContent!);
      } else {
        region.removeAttribute('tabindex');
        region.removeAttribute('role');
        region.removeAttribute('aria-label');
      }
    }).observe(region);
  }
}
