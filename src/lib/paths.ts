export const coursePath = (path = '') => import.meta.env.BASE_URL + path;
export const lessonUrl = (number: number) => coursePath('lessons/' + number + '/');
