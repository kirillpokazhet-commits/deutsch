import sources from '../data/conversation-sources.json';

const content = [
  [30, 'Предлоги направления', 'nach Wien · in die Schweiz · an den See · zu meiner Freundin', 'Объясните маршрут к морю и скажите, к кому вы зайдёте по дороге.', 'Wir fahren ans Meer und gehen vorher zu einer Freundin.'],
  [18, 'Bei', 'bei meiner Schwester · beim Arzt · bei der Arbeit', 'Скажите, у кого ночуете и где были сегодня утром.', 'Ich übernachte bei meiner Schwester. Heute Morgen war ich beim Arzt.'],
  [30, 'Nach', 'nach Berlin · nach links · nach dem Unterricht', 'Дайте две инструкции по дороге и договоритесь о времени.', 'Nach dem Unterricht treffen wir uns am Bahnhof. Dort gehst du nach links.'],
  [30, 'Von и aus', 'aus der Schweiz · aus Holz · vom Bahnhof · von meiner Kollegin', 'Объясните, откуда вы приехали и от кого получили сообщение.', 'Ich komme aus der Schweiz und habe gerade eine Nachricht von meiner Kollegin bekommen.'],
  [18, 'Für и durch', 'für dich · für eine Woche · durch den Park · durch Zufall', 'Купите подарок и объясните, каким путём пойдёте.', 'Ich kaufe ein Geschenk für dich. Danach gehe ich durch den Park.'],
  [19, 'Alles, alle и ganz', 'alles verstanden · alle Fragen · den ganzen Text', 'Скажите, что сделали со всем текстом, всеми вопросами и всем материалом.', 'Ich habe den ganzen Text gelesen, alle Fragen beantwortet und alles verstanden.'],
  [25, 'Normalerweise, möglicherweise, glücklicherweise', 'normalerweise · möglicherweise · glücklicherweise · teilweise', 'Опишите обычный план и скажите, чем сегодня он может отличаться.', 'Normalerweise fahre ich mit der Bahn. Heute muss ich möglicherweise den Bus nehmen.'],
  [31, 'Fertig и bereit', 'mit der Arbeit fertig · bereit, anzufangen', 'Скажите, что одна работа закончена, а к следующей вы готовы.', 'Ich bin mit dem Bericht fertig und bereit, die Ergebnisse vorzustellen.'],
  [28, 'Anrufen и telefonieren', 'jemanden anrufen · mit jemandem telefonieren', 'Позвоните и объясните, что уже говорили с коллегой.', 'Guten Tag, hier ist Nina. Ich habe schon mit Ihrem Kollegen telefoniert. Kann ich Frau Weber sprechen?'],
  [12, 'Doch', 'Hast du keine Zeit? – Doch! · Komm doch rein!', 'Ответьте утвердительно на отрицательный вопрос и пригласите собеседника.', 'Kommst du heute nicht? – Doch! Komm doch mit!'],
  [22, 'Knapp', 'knapp fünf Minuten · ein knapper Sieg · die Zeit ist knapp', 'Расскажите, сколько времени осталось и почему вы торопитесь.', 'Wir haben noch knapp fünf Minuten. Die Zeit ist knapp.'],
  [49, 'Wohl', 'wohl zu Hause · sich wohlfühlen · zum Wohl', 'Сделайте осторожное предположение, затем опишите своё самочувствие.', 'Sie ist wohl noch im Büro. Ich fühle mich hier sehr wohl.'],
  [34, 'Da', 'Da ich krank bin … · Ich bin gleich da.', 'Одной фразой объясните причину задержки, другой сообщите, когда будете на месте.', 'Da der Zug später kommt, verspäten wir uns. In zwanzig Minuten bin ich da.'],
] as const;

export const conversation = content.map(([lesson, title, examples, prompt, model], index) => ({
  lesson, title, examples, prompt, model, ...{ id: sources[index].id, video: sources[index].video },
}));
