import { copyFile, mkdir, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const site = fileURLToPath(new URL('../', import.meta.url));
const root = process.argv[2] ?? join(site, '..', 'Полный курс грамматики');
const media = join(site, 'public', 'media');
const lessonsDir = join(root, 'Уроки 1 - 50', 'Уроки 1-10');
const testsDir = join(root, 'Тесты');
const audioDir = join(root, 'Аудиокурс к первым 5 урокам-');

async function sync(source, target) {
  const sourceInfo = await stat(source);
  const targetInfo = await stat(target).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (!targetInfo || sourceInfo.size !== targetInfo.size || sourceInfo.mtimeMs > targetInfo.mtimeMs) {
    await copyFile(source, target);
  }
}

function selectOne(names, pattern, title) {
  const matches = names.filter(name => pattern.test(name));
  if (matches.length !== 1) throw new Error(title + ': ожидался один файл, найдено ' + matches.length);
  return matches[0];
}

try {
  const [lessons, tests, tracks] = await Promise.all([readdir(lessonsDir), readdir(testsDir), readdir(audioDir)]);
  const audio = join(media, 'audio');
  const pdf = join(media, 'pdf');
  await Promise.all([mkdir(audio, { recursive: true }), mkdir(pdf, { recursive: true })]);

  const copies = Array.from({ length: 8 }, (_, index) => {
    const number = index + 1;
    const name = selectOne(lessons, new RegExp('^Урок ' + number + '\\. .*\\.pdf$', 'iu'), 'Урок ' + number);
    return [join(lessonsDir, name), join(pdf, 'lesson-' + number + '.pdf')];
  });
  copies.push([join(testsDir, selectOne(tests, /^01 Белый тест \(после 8 урока\)\.pdf$/iu, 'Белый тест')), join(pdf, 'white-test.pdf')]);
  for (let n = 1; n <= 35; n++) {
    const id = String(n).padStart(2, '0');
    const name = selectOne(tracks, new RegExp('^' + id + '[ .].*\\.mp3$', 'iu'), 'Дорожка ' + id);
    copies.push([join(audioDir, name), join(audio, id + '.mp3')]);
  }
  await Promise.all(copies.map(([source, target]) => sync(source, target)));
  console.log('Медиа готовы: 9 PDF и 35 MP3.');
} catch (error) {
  console.error('Медиа курса: ' + error.message);
  console.error('Расположите папку «Полный курс грамматики» рядом с проектом или передайте путь в npm run sync:media -- "путь".');
  process.exitCode = 1;
}
