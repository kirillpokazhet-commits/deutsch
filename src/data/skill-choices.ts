export const skillChoices: Record<string, { reading: string[][]; listening: string[][] }> = {
  meeting: {
    reading: [
      ['Mia wohnt in Bern. Der Treff ist im Café.', 'Mia wohnt in Basel. Der Treff ist im Bahnhof.'],
      ['Er spielt gern Gitarre.', 'Er spielt gern Klavier.'],
    ],
    listening: [['Tim.', 'Paul.'], ['Um sieben Uhr.', 'Um acht Uhr.']],
  },
  appointment: {
    reading: [
      ['Auf Donnerstag, den 12. März, um 16:45 Uhr.', 'Auf Freitag, den 13. März, um 17:15 Uhr.'],
      ['Links neben der Apotheke. Das Buch ist für Jos Schwester.', 'Rechts neben der Apotheke. Das Buch ist für Anna.'],
    ],
    listening: [['Um Viertel nach fünf, also um 17:15 Uhr.', 'Um fünf Uhr.'], ['Vor dem Café.', 'An der Bushaltestelle.']],
  },
  routine: {
    reading: [
      ['Der große Saal, weil er schon um sieben öffnet.', 'Der kleinere Raum, weil man dort einen Drucker reservieren kann.'],
      ['Man muss einen Tisch mitbringen.', 'Man muss erst im kleineren Raum arbeiten.'],
    ],
    listening: [
      ['Er will allein lesen und braucht vor allem Ruhe.', 'Er sucht einen Raum für ein Gespräch ohne Tisch und Drucker.'],
      ['Im großen Saal, weil er dort morgen zwei Kollegen trifft.', 'Im kleineren Raum, weil er morgen dort drucken muss.'],
    ],
  },
  journey: {
    reading: [
      ['Der Zug fuhr, aber der Anschluss war zu früh.', 'Der Ersatzbus fiel aus, und er musste auf den nächsten Zug warten.'],
      ['Er konnte mit seiner Freundin noch ins Café gehen.', 'Er konnte die Fahrt am nächsten Tag ohne Änderungen nachholen.'],
    ],
    listening: [
      ['Sie wartete sofort am Bahnhof und kaufte unterwegs ein.', 'Sie sagte das Treffen ab und blieb zu Hause.'],
      ['Sie wusste nicht, wann der Zug ausfallen würde. Das nächste Mal will sie zu Hause warten.',
        'Sie wusste nicht, ob das Café geöffnet war. Das nächste Mal will sie einen Tisch reservieren.'],
    ],
  },
  proposal: {
    reading: [
      ['An beiden Abenden sollen feste Tandempaare arbeiten.', 'Ein Abend richtet sich an Anfänger, der andere an Fortgeschrittene.'],
      ['Die beiden Gruppen sollen für das ganze Jahr fest eingeteilt werden.',
        'Alle Aufgaben sollen vor dem ersten Abend bereits endgültig verteilt sein.'],
    ],
    listening: [
      ['Er würde die Termine von zwei auf drei pro Woche erhöhen.', 'Er würde bei zwei Terminen bleiben und beide am selben Abend anbieten.'],
      ['Wenn drei Tandempaare regelmäßig teilnehmen.', 'Wenn die Gruppe zwei Räume gleichzeitig nutzen kann.'],
    ],
  },
  mobility: {
    reading: [
      ['Besucherzahlen lassen sich erst nach mehreren Jahren zuverlässig erheben.',
        'Besucherzahlen sind nur dann aussagekräftig, wenn alle Geschäfte befragt werden.'],
      ['Er lehnt den Versuch grundsätzlich ab. Der Hinweis auf die Auswertung ist nur ein Zusatz.',
        'Er befürwortet die sofortige dauerhafte Einführung. Auf Kriterien kommt es für ihn kaum an.'],
    ],
    listening: [
      ['Die Geschäfte können sich eine gemeinsame Lieferzone grundsätzlich nicht leisten.',
        'Es gibt zu viele Lieferzeitfenster, deshalb wissen die Geschäfte nicht, welches sie wählen sollen.'],
      ['Sie will die Lieferungen aus dem Viertel ganz verbannen und lehnt den Versuch ab.',
        'Sie möchte alle Lieferungen auf ein einziges enges Zeitfenster beschränken und hält den Versuch damit für abgeschlossen.'],
    ],
  },
  register: {
    reading: [
      ['Die Projektleitung möchte jede bisherige Entscheidung noch einmal grundsätzlich diskutieren.',
        'Die Projektleitung sagt offen, dass bisher keine Punkte feststehen.'],
      ['Sie vermeidet die Nennung einer Frist und lässt bewusst alle Optionen offen.',
        'Sie erklärt den festen Liefertermin, lässt den Beteiligten aber keine Möglichkeit zur Rückmeldung.'],
    ],
    listening: [
      ['Die Rollen waren verteilt, der Liefertermin war verhandelbar.', 'Sowohl die Rollen als auch der Liefertermin waren offen.'],
      ['Sie soll alle offenen Entscheidungen bereits vor Eingang der Rückmeldungen festschreiben.',
        'Sie soll Rückmeldungen erst nach dem Termin ermöglichen, damit die Diskussion kürzer bleibt.'],
    ],
  },
  evidence: {
    reading: [
      ['Die Zufriedenheit wurde nur unter Personen erhoben, die überhaupt keinen Termin bekamen.',
        'Die Befragung erfasste alle Bewerber, fragte aber ausschließlich nach dem technischen Ablauf.'],
      ['Der digitale Weg verbessert nachweislich den Zugang für alle, der andere Weg kann entfallen.',
        'Die Ergebnisse zeigen, dass keine Gruppe vom digitalen Angebot profitieren kann.'],
    ],
    listening: [
      ['Im Frühjahr wurden weniger Termine gebucht, obwohl gleich viele Personen arbeiteten.',
        'Im Frühjahr wurde das Personal gegenüber dem Vorjahr reduziert.'],
      ['Sie möchte nur die Gesamtzahl der Onlinebuchungen in beiden Jahren vergleichen.',
        'Sie möchte Wartezeiten nach Wochentagen auswerten, ohne den Buchungsweg einzubeziehen.'],
    ],
  },
};
