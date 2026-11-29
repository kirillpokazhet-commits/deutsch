export const coursePath = (path = '') => import.meta.env.BASE_URL + path;
export const lessonUrl = (number: number) => coursePath('lessons/' + number + '/');
export const studyUrl = (url: string, fragment = '') => url + '?study=1' + fragment;
export const studyLessonUrl = (number: number, fragment = '') => studyUrl(lessonUrl(number), fragment);
export const testUrl = (id: string) => coursePath(id === 'white' ? 'test/' : 'test/' + id + '/');
export const skillUrl = (id: string) => coursePath('skills/' + id + '/');
