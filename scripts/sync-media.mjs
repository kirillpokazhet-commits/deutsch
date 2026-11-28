import { copyFile, mkdir, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { basename, dirname, join } from 'node:path';

const site = fileURLToPath(new URL('../', import.meta.url));
const root = process.argv[2] ?? join(site, '..', 'Полный курс грамматики');
const media = join(site, 'public', 'media');
const lessonsDir = join(root, 'Уроки 1 - 50');
const testsDir = join(root, 'Тесты');
const audioDir = join(root, 'Аудиокурс к первым 5 урокам-');
const conversationDir = process.argv[3] ?? join(dirname(root), 'Разговорный курс 2018-2019');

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
  const matches = names.filter(name => pattern.test(basename(name)));
  if (matches.length !== 1) throw new Error(title + ': ожидался один файл, найдено ' + matches.length);
  return matches[0];
}

async function listFiles(directory) {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true });
  return entries.filter(entry => entry.isFile()).map(entry => join(entry.parentPath, entry.name)).sort();
}

try {
  const [lessons, tests, tracks, conversations, references] = await Promise.all([
    listFiles(lessonsDir), readdir(testsDir), readdir(audioDir), listFiles(conversationDir), readdir(root),
  ]);
  const audio = join(media, 'audio');
  const pdf = join(media, 'pdf');
  await Promise.all([mkdir(audio, { recursive: true }), mkdir(pdf, { recursive: true })]);

  const copies = Array.from({ length: 50 }, (_, index) => {
    const number = index + 1;
    const name = selectOne(lessons, new RegExp('^Урок ' + number + '\\.? .*\\.pdf$', 'iu'), 'Урок ' + number);
    return [name, join(pdf, 'lesson-' + number + '.pdf')];
  });
  for (const [index, color] of ['white', 'yellow', 'orange', 'green', 'black'].entries()) {
    const prefix = String(index + 1).padStart(2, '0');
    const name = selectOne(tests.filter(file => !/ключ/iu.test(file)), new RegExp('^' + prefix + ' .*\\.pdf$', 'iu'), 'Тест ' + prefix);
    copies.push([join(testsDir, name), join(pdf, color + '-test.pdf')]);
  }
  const conversationPdfs = conversations.filter(file => /\.pdf$/iu.test(file));
  if (conversationPdfs.length !== 13) throw new Error('Разговорный курс должен содержать 13 PDF.');
  conversationPdfs.forEach((file, index) => copies.push([file, join(pdf, 'conversation-' + (index + 1) + '.pdf')]));
  const verbPdfs = references.filter(file => /\.pdf$/iu.test(file)).sort();
  if (verbPdfs.length !== 2) throw new Error('Ожидалось два справочника PDF в папке грамматики.');
  verbPdfs.forEach((file, index) => copies.push([join(root, file), join(pdf, 'verbs-' + (index + 1) + '.pdf')]));
  for (let n = 1; n <= 35; n++) {
    const id = String(n).padStart(2, '0');
    const name = selectOne(tracks, new RegExp('^' + id + '[ .].*\\.mp3$', 'iu'), 'Дорожка ' + id);
    copies.push([join(audioDir, name), join(audio, id + '.mp3')]);
  }
  await Promise.all(copies.map(([source, target]) => sync(source, target)));
  console.log('Исходные медиа готовы: 70 PDF и 35 MP3.');
} catch (error) {
  console.error('Медиа курса: ' + error.message);
  console.error('Расположите папку «Полный курс грамматики» рядом с проектом или передайте путь в npm run sync:media -- "путь".');
  process.exitCode = 1;
}
