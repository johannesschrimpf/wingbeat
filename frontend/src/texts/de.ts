import type { Texts } from "./en";

/**
 * Every text of the web interface in German. How to correct one is explained at the top of
 * `en.ts`. If a text is missing here or has no counterpart there, `npm run build` says so.
 */
export const de: Texts = {
  nav: {
    live: "Live",
    detections: "Erfasste Insekten",
    analysis: "Auswertung",
    settings: "Einstellungen",
    howItWorks: "So funktioniert’s",
  },

  header: {
    language: "Sprache",
    listening: "Empfängt: {input}",
    starting: "Startet",
    notListening: "Empfängt nichts",
    notConnected: "Nicht verbunden",
    connectionLost: "Die Verbindung zum Programm ist unterbrochen. Neuer Versuch läuft …",
  },

  /** Used on several pages. */
  common: {
    oneInsect: "{n} Insekt",
    insects: "{n} Insekten",
    range: "{from} bis {to}",
    hzRange: "{from} bis {to} Hz",
    perSecond: "pro Sekunde",
    milliseconds: "Millisekunden",
    seconds: "Sekunden",
    percent: "{n} %",
    strength: "{frequency}, Stärke {strength}",
    tryingAgain: "Alle paar Sekunden folgt ein neuer Versuch.",
  },

  /** What can go wrong. The names are the codes that the Python program sends. */
  problems: {
    no_card_chosen: "Es ist keine Soundkarte ausgewählt.",
    card_missing: "Die Soundkarte „{card}“ ist nicht angeschlossen.",
    card_stopped: "Von „{card}“ kommt kein Signal mehr. Ist die Soundkarte noch eingesteckt?",
    card_unsuitable: "„{card}“ kann in keinem Format aufnehmen, das dieses Programm versteht.",
    card_not_opened: "Die Soundkarte ließ sich nicht öffnen: {reason}",
    card_ambiguous:
      "Es sind mehrere Soundkarten mit dem Namen „{card}“ angeschlossen, deshalb lassen sie sich nicht unterscheiden. Stecke alle bis auf eine aus.",
    disk_full:
      "Der Speicher ist voll, deshalb können keine Insekten gespeichert werden. Schaffe Platz, zum Beispiel indem du alte Aufnahmen auf einen anderen Computer verschiebst.",
    interrupted: "Die Aufnahme wurde unterbrochen: {reason}",
    detection_gone: "Dieses Insekt ist nicht mehr gespeichert.",
    no_recording: "Von diesem Insekt wurde keine Aufnahme gespeichert.",
    simulator_off: "Der Simulator läuft nicht. Wähle ihn in den Einstellungen aus.",
    lowest_above_highest: "Der langsamste Flügelschlag muss unter dem schnellsten liegen.",
    too_small: "{setting}: Der kleinste mögliche Wert ist {limit}.",
    too_large: "{setting}: Der größte mögliche Wert ist {limit}.",
    invalid_setting: "{setting}: Dieser Wert ist nicht möglich.",
    unknown_setting: "Unbekannte Einstellung: {setting}",
    unreachable: "Das Programm ist nicht erreichbar. Läuft es noch?",
    unexpected: "Das Programm meldet den Fehler {status}.",
  },

  live: {
    level: "Pegel",
    levelExplained:
      "Der Spitzenwert jeder Hundertstelsekunde, nach Filter und Verstärkung. Kein Effektivwert (RMS).",
    raw: "Rohsignal",
    rawExplained:
      "Das Signal, wie es ankommt, vor Filter und Verstärkung. Die Skala passt sich an.",
    showAs: "Signal anzeigen als",
    lastSeconds: "{view} der letzten {seconds} Sekunden",
    secondsAgo: "vor {seconds} s",
    now: "jetzt",
    restartForRaw: "Starte Wing neu, um das Rohsignal zu sehen.",
    gain: "Verstärkung",
    threshold: "Schwelle",
    thresholdValue: "Schwelle {value}",
    setThreshold: "Schwelle nach Grundrauschen setzen",
    today: "Heute {insects}.",
    todayAndNow: "Heute {insects}, jetzt {temperature}.",
    ignored: "Seit dem Start ignoriert: {n}.",
    whyIgnored: "Warum?",
    lastInsect: "Letztes Insekt",
    noInsect:
      "Noch kein Insekt. Sobald eines am Sensor vorbeifliegt, wird es oben an die Kurve geheftet und gespeichert.",
    recently: "Zuletzt",
    allDetections: "Alle erfassten Insekten",
    chooseInput: "Anderen Eingang wählen",
    silent:
      "Der Eingang ist völlig still. Prüfe das Kabel. Auf einem Mac muss außerdem der Zugriff auf das Mikrofon erlaubt sein: Systemeinstellungen, Datenschutz & Sicherheit, Mikrofon.",
    clipping:
      "Das Signal ist zu stark für die Soundkarte. Verringere es am Sensor oder an der Soundkarte selbst; die Verstärkung auf dieser Seite kann das nicht beheben.",
    constantlyLoud:
      "Das Signal bleibt über der Schwelle, deshalb lassen sich einzelne Insekten nicht unterscheiden.",
  },

  /** Why a peak on the curve was not saved. The labels are written on the curve. */
  ignored: {
    title: "Ignorierte Signale",
    explained:
      "Diese Ausschläge haben die Schwelle erreicht, wurden aber nicht als Insekt gespeichert. Auf der Kurve sind sie mit einem kleinen Ring markiert.",
    restart: "Starte Wing neu, um zu sehen, warum Signale ignoriert wurden.",
    showAll: "Alle {n} anzeigen",

    tooShortLabel: "zu kurz",
    tooShort:
      "Nur {duration} ms über der Schwelle, nötig sind mindestens {needed} ms. Meist nur ein Knackser.",
    tooShortHelp:
      "War es ein Insekt, verringere „{setting}“ in den [Einstellungen](#settings).",

    noWingbeatLabel: "kein Flügelschlag",
    noWingbeat:
      "Kein Flügelschlag zwischen {lowest} und {highest} Hz. Meist etwas Langsameres, wie eine Hand.",
    noWingbeatHelp:
      "Für Insekten mit langsameren Flügeln verringere „{setting}“ in den [Einstellungen](#settings).",

    fewLabel: "zu wenige Schläge",
    few: "Nur {n} ganze Flügelschläge, zu wenige, um sicher zu sein.",
    fewHelp:
      "War es ein Insekt, muss es länger im Strahl bleiben. Oder verringere „{setting}“ in den [Einstellungen](#settings); dann wird aber auch Klopfen leichter gespeichert.",
    fewSlow: "Nur {n} ganze Flügelschläge. Unter {below} Hz sind mindestens {fewest} nötig.",
    fewNotMeasured: "Weniger als zwei Flügelschläge, zu wenige zum Messen.",
    fewStayLonger: "War es ein Insekt, muss es länger im Strahl bleiben.",

    irregularLabel: "unregelmäßig",
    irregular: "Wiederholt sich nicht regelmäßig genug, wie Klopfen.",
    irregularHelp:
      "War es ein Insekt, verringere „{setting}“ in den [Einstellungen](#settings); dann wird aber auch Klopfen leichter gespeichert.",

    duration: "{duration} ms",
    clarity: "{name} {clarity}, nötig {needed}",
    uncertain: "{frequency}, unsicher",
  },

  simulator: {
    title: "Simulator",
    explained:
      "Funktioniert ohne Sensor. Lass ein Insekt vorbeifliegen und vergleiche, was erfasst wurde. Klopfen an den Kasten darf nicht erfasst werden.",
    knock: "An den Kasten klopfen",
    perMinute: "Insekten pro Minute",
    noise: "Grundrauschen",
  },

  /** The names are those in the Python program. */
  species: {
    Moth: "Nachtfalter",
    Housefly: "Stubenfliege",
    Honeybee: "Honigbiene",
    Mosquito: "Stechmücke",
  },

  closeup: {
    wingbeats: "Flügelschläge",
    frequencies: "Frequenzen",
    overTime: "Frequenzen im Verlauf",
    overTimeExplained:
      "Die unterste Linie ist der Flügelschlag, rechts markiert. Die Linien in gleichen Abständen darüber sind seine Obertöne. Wackeln sie, hat sich der Flügelschlag verändert. Ein Streifen ganz unten ist eine langsamere Bewegung, zum Beispiel des Körpers.",
    overTimeRestart: "Starte Wing neu, um zu sehen, wie sich die Frequenzen verändern.",
    frequencyAxis: "Frequenz (Hz)",
    point: "bei {seconds} s, Stärke {strength}",
    below: "unter {strength}",
    orMore: "{strength} oder mehr",
    strength: "Stärke",
    strengthExplained: "0 dB ist die stärkste Stelle. 20 dB weniger ist zehnmal schwächer.",
    shownRange: "Gezeigte Frequenzen",
    noRecording: "Von diesem Insekt wurde keine Aufnahme gespeichert.",
    play: "Ton abspielen",
    download: "Ton herunterladen",
    cannotPlay: "Der Browser konnte diese Aufnahme nicht abspielen.",
  },

  filter: {
    period: "Zeitraum",
    today: "Heute",
    week: "Letzte 7 Tage",
    month: "Letzte 30 Tage",
    all: "Alles",
    custom: "Tage auswählen",
    from: "Von",
    to: "Bis",
    wingbeat: "Flügelschlag (Hz)",
    lowest: "min.",
    highest: "max.",
    lowestWingbeat: "Langsamster Flügelschlag",
    highestWingbeat: "Schnellster Flügelschlag",
    between: "bis",
  },

  detections: {
    title: "Erfasste Insekten",
    simulated:
      "Diese Insekten stammen aus dem Simulator. Sie werden getrennt von den echten gespeichert.",
    downloadExcel: "Für Excel herunterladen",
    downloadCsv: "CSV herunterladen",
    newestFirst: "{insects}, neueste zuerst",
    none: "Keine passenden Insekten. Wähle einen längeren Zeitraum oder einen größeren Bereich beim Flügelschlag.",
    showNew: "{n} neue anzeigen",
    time: "Uhrzeit",
    wingbeat: "Flügelschlag",
    temperature: "Temperatur",
    duration: "Dauer",
    amplitude: "Amplitude",
    showMore: "Mehr anzeigen",
    onlyNewest:
      "Nur die neuesten {n} werden angezeigt. Wähle einen kürzeren Zeitraum, um andere zu sehen.",
    delete: "Löschen",
    reallyDelete: "Dieses Insekt und seine Aufnahme endgültig löschen?",
    keep: "Behalten",
  },

  analysis: {
    title: "Auswertung",
    trySampleData:
      "Zum Ausprobieren der Diagramme kannst du in den Einstellungen [Beispieldaten hinzufügen](#settings).",
    showChart: "Diagramm zeigen",
    showTable: "Tabelle zeigen",
    insects: "Insekten",
    perDay: "Pro Tag",
    median: "Mittlerer Flügelschlag (Median)",
    busiestHour: "Aktivste Stunde",
    hours: "{from} bis {to} Uhr",
    insectsPerHour: "Insekten pro Stunde",
    insectsPerDay: "Insekten pro Tag",
    insectsPerWeek: "Insekten pro Woche",
    weekFrom: "Woche ab {day}",
    from: "Ab",
    time: "Uhrzeit",
    date: "Datum",
    hour: "Stunde",
    timeOfDay: "Uhrzeit",
    whenTitle: "Wann Insekten fliegen",
    whenNote: "Alle Tage des Zeitraums zusammengezählt",
    whichTitle: "Welche Flügelschläge vorkommen",
    whichNote: "Getrennte Hügel sind oft verschiedene Arten von Insekten",
    wingbeat: "Flügelschlag",
    wingbeatHz: "Flügelschlag (Hz)",
    temperatureTitle: "Flügelschlag und Temperatur",
    temperature: "Temperatur (°C)",
    noTemperatures: "In diesem Zeitraum wurden keine Temperaturen gespeichert",
    limitForTrend:
      "Um einen Zusammenhang zu sehen, begrenze oben den Flügelschlag auf eine Art von Insekten",
    noTrend: "Zu wenige verschiedene Temperaturen für einen Zusammenhang",
    trend: "Zusammenhang: {slope} Hz pro Grad, Korrelation {correlation}",
    timeOfDayTitle: "Flügelschlag und Uhrzeit",
    timeOfDayNote: "Zeigt, welche Flügelschläge wann vorkommen",
  },

  settings: {
    title: "Einstellungen",
    saved: "Änderungen werden sofort gespeichert und verwendet.",
    input: "Eingang",
    soundCard: "Soundkarte",
    soundCardExplained: "Empfängt das Signal des Sensors.",
    simulator: "Simulator",
    simulatorExplained: "Erfindet Insekten, um alles ohne Sensor auszuprobieren.",
    whichCard: "Welche Soundkarte",
    chooseCard: "Soundkarte auswählen",
    cardMissing: "{card} (nicht angeschlossen)",
    sampleRate: "Abtastrate",
    sampleRateExplained:
      "Wie oft das Signal gemessen wird. {usual} ist ein guter Standardwert. Kleinere Werte ergeben kleinere Dateien; für Flügelschläge bis {highest} Hz reichen ein paar Tausend pro Sekunde.",
    otherSampleRate: "Diese Soundkarte bietet {chosen} nicht an. Sie verwendet stattdessen {used}.",
    insect: "Was als Insekt zählt",
    insectExplained:
      "Verstärkung und Schwelle findest du auf der Live-Seite, wo du ihre Wirkung siehst.",
    lowest: "Langsamster Flügelschlag",
    lowestExplained: "Langsamere Signale werden herausgefiltert.",
    highest: "Schnellster Flügelschlag",
    highestExplained: "Schnellere Signale werden herausgefiltert.",
    shortest: "Kürzester Durchflug",
    shortestExplained: "Kürzere Signale werden als Knackser ignoriert.",
    clarity: "Regelmäßigkeit",
    clarityExplained:
      "Wie regelmäßig der Flügelschlag sein muss. Erhöhe den Wert, wenn Klopfen als Insekt erfasst wird; verringere ihn, wenn Insekten fehlen.",
    files: "Dateien",
    filesExplained:
      "In diesem Ordner liegen eine Tabelle pro Tag und alle Tondateien. Du kannst sie jederzeit kopieren oder löschen.",
    keepSounds: "Den Ton jedes Insekts speichern",
    size: "Etwa {megabytes} MB pro 1000 Insekten.",
    sampleData: "Beispieldaten",
    sampleDataExplained:
      "Füllt den Ordner des Simulators mit erfundenen Insekten aus zwei Wochen, um die Diagramme auszuprobieren.",
    addSampleData: "Beispieldaten hinzufügen",
    adding: "Wird hinzugefügt …",
    added: "{insects} hinzugefügt.",
    openAnalysis: "Zur Auswertung",
  },

  /** How the settings are called in messages. The names are those in `settings.json`. */
  settingNames: {
    sample_rate: "Abtastrate",
    gain: "Verstärkung",
    threshold: "Schwelle",
    min_frequency: "Langsamster Flügelschlag",
    max_frequency: "Schnellster Flügelschlag",
    min_duration_ms: "Kürzester Durchflug",
    min_clarity: "Regelmäßigkeit",
    simulator_passages_per_minute: "Insekten pro Minute",
    simulator_noise: "Grundrauschen",
  },

  /** The page "How it works". */
  how: {
    title: "So funktioniert’s",
    intro:
      "Was zwischen einem Insekt im Lichtstrahl und einer Zeile in deiner Tabelle passiert, und warum es so gemacht ist. Der Simulator ersetzt nur Licht, Sensor und Soundkarte; alles danach ist gleich.",
    introExample:
      "Die Werte im Text sind die, die du gerade eingestellt hast. Die Bilder zeigen ein erfundenes Beispiel, das sich nie ändert: eine Schwelle von {threshold}, eine Verstärkung von {gain} und Flügelschläge von {lowest} bis {highest} Hz.",
    yourSettings: "Deine Einstellungen jetzt",
    rateValue: "{rate} pro Sekunde",
    clarityValue: "mindestens {clarity}",
    wingbeats: "Flügelschläge",
    soundFiles: "Tondateien",
    kept: "werden gespeichert",
    notKept: "werden nicht gespeichert",
  },

  path: {
    light: "Licht",
    lightText: "Ein Insekt fliegt durch den Strahl. Seine Flügel lassen das Licht flackern.",
    sensor: "Sensor",
    sensorText: "Macht aus Helligkeit eine kleine Spannung.",
    card: "USB-Soundkarte",
    cardText: "Misst die Spannung viele Tausend Mal pro Sekunde.",
    filter: "Filter",
    filterText: "Lässt nur durch, was so schnell flackert wie Flügel.",
    level: "Pegel",
    levelText: "Der größte Ausschlag in jeder 1/100 Sekunde.",
    threshold: "Schwelle",
    thresholdText: "Über dieser Linie fliegt etwas vorbei.",
    wingbeat: "Flügelschlag",
    wingbeatText:
      "Wie oft pro Sekunde wiederholt sich das Signal? Wiederholt es sich nicht, wird es ignoriert.",
    files: "Dateien",
    filesText: "Eine Zeile in der Tabelle des Tages und eine Tondatei.",
  },

  recording: {
    title: "Aufnahme",
    summary: "Vom Lichtstrahl zu Zahlen",

    cardTitle: "Warum eine Soundkarte Licht aufnehmen kann",
    card: "Schlagende Flügel lassen das Licht am Sensor flackern, oft einige Hundert Mal pro Sekunde. Der Sensor macht daraus eine kleine Spannung, die genauso schnell steigt und fällt. Ein Mikrofon liefert eine Spannung derselben Art, und eine Soundkarte ist dafür gebaut, sie zu messen. Sie ist günstig, genau und funktioniert an fast jedem Computer.",
    changesOnly:
      "Eine Soundkarte gibt nur Änderungen weiter (sie hat einen Hochpass). Die gleichbleibende Helligkeit der Lampe ist gar nicht zu sehen: Wenn sich nichts bewegt, bleibt die Kurve nahe null. Sehr langsame Änderungen des Lichts werden abgeschwächt, deshalb wirken sehr langsame Flügelschläge kleiner, als sie sind.",

    rateTitle: "Wie oft gemessen wird",
    rate: "Die Karte misst die Spannung {rate} Mal pro Sekunde (Abtastrate). Ein Flügelschlag von 200 Hz, also 200 Schläge pro Sekunde, wird dann durch etwa {perBeat} Zahlen beschrieben. In den [Einstellungen](#settings) kannst du eine andere Rate wählen; kleinere ergeben kleinere Tondateien. Wenn die Karte die gewählte Rate nicht anbietet, verwendet Wing die eigene Rate der Karte.",
    limits:
      "Jede Zahl liegt zwischen −1 und 1, den Grenzen dessen, was die Karte messen kann. Bei einer Stereokarte wird nur der linke Kanal verwendet.",

    gainTitle: "Eingangslautstärke und Verstärkung sind nicht dasselbe",
    volume:
      "Die **Eingangslautstärke** gehört zur Soundkarte. Auf einem Mac findest du sie unter Systemeinstellungen, Ton, Eingabe. Bei vielen Karten verstärkt sie die Spannung, bevor gemessen wird; ein schwaches Signal hebt sich dann besser vom Rauschen der Karte selbst ab. Manche Karten haben diese Einstellung nicht.",
    gain: "Die **Verstärkung** gehört zu Wing und beträgt jetzt × {gain}. Sie multipliziert die fertigen Zahlen, das Signal genauso wie das Rauschen. Ein schwaches Signal ist dadurch leichter zu sehen, aber ein Insekt, das im Rauschen verschwindet, bleibt verborgen. Nutze deshalb zuerst die Eingangslautstärke und die Verstärkung für den Rest.",

    overloadTitle: "Wenn der Eingang übersteuert",
    overload:
      "Über −1 und 1 hinaus kann die Karte nicht messen. Ist die Spannung höher, werden die Spitzen der Wellen abgeschnitten (Übersteuerung). Im Rohsignal stößt die Kurve dann bei −1 oder 1 an den Rand. Durch das Abschneiden entstehen Frequenzen, die es im Licht nie gab, und das lässt sich hinterher nicht reparieren. Wing warnt dich auf der [Live](#live)-Seite, sobald der Eingang {percent} % der Grenze erreicht. Verringere dann die Eingangslautstärke oder das Signal am Sensor. Die Verstärkung in Wing kommt erst danach, sie ist also weder die Ursache noch die Lösung.",
    fits: "Beispiel: alles passt",
    overloaded: "Beispiel: übersteuert",

    viewsTitle: "„Rohsignal“ und „Pegel“ auf der Live-Seite",
    raw: "Das **Rohsignal** zeigt den Eingang, wie er ankommt, vor Filter und Verstärkung: für jede 1/{perSecond} Sekunde eine Linie von der kleinsten bis zur größten Zahl. Damit prüfst du Sensor, Kabel und Eingangslautstärke.",
    level:
      "Der **Pegel** zeigt den größten Ausschlag in jeder 1/{perSecond} Sekunde, nach Filter und Verstärkung (Spitzenwert). Ihn vergleicht Wing mit der Schwelle. Er ist kein Durchschnitt und kein Effektivwert (RMS), denn ein Durchschnitt ließe einen sehr kurzen Durchflug kleiner wirken, als er ist.",
    coarse:
      "Beide sind zu grob, um einzelne Flügelschläge zu zeigen. Die siehst du, wenn du auf der Seite [Erfasste Insekten](#detections) ein Insekt öffnest.",

    onlyTitle: "Nur die Karte, die du ausgewählt hast",
    only: "Wing nutzt nur die Soundkarte, die in den [Einstellungen](#settings) ausgewählt ist, und keine andere. Wird sie ausgesteckt, meldet Wing das und versucht es alle {seconds} Sekunden erneut. Es wechselt nie von selbst zu einem anderen Eingang: Das wäre meist das Mikrofon des Computers, und du würdest Stimmen statt Insekten sammeln.",
  },

  triggering: {
    title: "Auslösung",
    summary: "Von Zahlen zu „hier fliegt etwas vorbei“",

    filterTitle: "Der Filter entfernt, was kein Flügelschlag sein kann",
    filter:
      "Das Signal enthält mehr als Flügelschläge: den Schatten des Körpers, eine Hand, langsam wechselndes Tageslicht und feines Rauschen. Ein Filter (Bandpass) schwächt alles ab, was langsamer oder schneller ist als die gesuchten Flügelschläge, jetzt {lowest} bis {highest} Hz. Er beginnt etwas außerhalb dieses Bereichs, unter {below} Hz und über {above} Hz, damit Insekten am Rand nicht mit abgeschwächt werden.",
    rawExample: "Beispiel: Rohsignal",
    rawExampleNote:
      "Der Körper nimmt Licht weg, die Flügel lassen es flackern. Beide Diagramme haben dieselbe Skala.",
    filteredExample: "Beispiel: nach dem Filter",
    filteredExampleNote:
      "Der langsame Schatten des Körpers ist weg, die Flügelschläge bleiben.",

    passageTitle: "Wann ein Durchflug beginnt und endet",
    passage:
      "Das gefilterte Signal wird mit der Verstärkung multipliziert und in Pegel umgerechnet. Ein Durchflug beginnt mit dem ersten Pegel, der die Schwelle erreicht, jetzt {threshold}. Er endet, wenn der Pegel {after} ms lang unter der Schwelle geblieben ist (bei sehr langsamen Flügelschlägen länger, siehe unten). Kürzere Einbrüche gehören zum Durchflug, denn auch das Signal eines einzelnen Insekts schwankt. Das heißt aber auch: Zwei Insekten, die dichter aufeinander folgen, zählen als eines.",
    levelExample: "Beispiel: Pegel und Schwelle",
    levelExampleNote: "Getönt: der Teil, der gespeichert wird",
    start: "Beginn",
    end: "Ende",
    levelValue: "Pegel {value}",
    kept: "Auch die {before} ms vor dem Beginn und die {after} ms nach dem Ende kommen in die Aufnahme, damit du siehst und hörst, wie das Insekt kommt und geht. Direkt nach einem anderen Durchflug kann der Teil vor dem Beginn kürzer sein. Die Dauer in der Tabelle zählt nur von Beginn bis Ende.",
    longest:
      "Ein Signal, das nicht aufhört, wird nach {longest} Sekunden abgeschnitten und zählt einmal. Danach wartet Wing, bis der Pegel {after} ms lang unter der Schwelle war, bevor es das nächste Insekt sucht. Sonst würde ein Insekt, das im Strahl bleibt, oder eine flackernde Lampe die Tabelle füllen.",

    ignoredTitle: "Warum Klopfen und langsame Bewegungen ignoriert werden",
    ignored: "Die Schwelle zu erreichen genügt nicht. Ein Durchflug wird nur gespeichert, wenn",
    ignoredPeak: "eine Frequenz in deinem Bereich aus den benachbarten Frequenzen herausragt,",
    ignoredClarity:
      "das Signal sich regelmäßig wiederholt (Regelmäßigkeit jetzt mindestens {clarity}, 1 ist perfekt) und",
    ignoredDuration: "es mindestens {duration} ms über der Schwelle war.",
    ignoredWhy:
      "Es gibt also drei Gründe, ein Signal zu ignorieren. Es war **zu kurz**, wie ein Knackser. Es hat **keinen Flügelschlag** in deinem Bereich, wie eine Hand: Sie ist so stark, dass ein Teil davon durch den Filter kommt, aber sie bewegt sich langsamer als die gesuchten Flügel. Oder es ist **unregelmäßig**, wie Klopfen, das laut ist, sich aber nicht wiederholt. Die [Live](#live)-Seite markiert jedes ignorierte Signal mit einem Ring auf der Kurve und erklärt bei den letzten {last}, was gefehlt hat und was hilft. Wird Klopfen trotzdem gespeichert, erhöhe die Regelmäßigkeit in den [Einstellungen](#settings).",

    thresholdTitle: "Wie du die Schwelle wählst",
    threshold:
      "Lass den Kasten ohne Insekten laufen und drücke auf der [Live](#live)-Seite **{button}**. Wing nimmt den mittleren Wert (Median) der Pegel der letzten {seconds} Sekunden und setzt die Schwelle {times}-mal so hoch. Der mittlere Wert ändert sich kaum, wenn in dieser Zeit zufällig ein Insekt vorbeifliegt.",
    thresholdLower:
      "Eine niedrigere Schwelle findet schwächere Insekten, aber auch Rauschen erreicht sie öfter. Setze sie neu, nachdem du die Verstärkung geändert hast, denn die Verstärkung hebt Grundrauschen und Insekten um denselben Faktor an. Insekten heben sich dadurch nicht besser vom Grundrauschen ab.",
  },

  measuring: {
    title: "Auswertung",
    summary: "Vom Durchflug zur Zeile in der Tabelle",

    howTitle: "Wie der Flügelschlag gemessen wird",
    loudest:
      "Wing nimmt den stärksten Teil des Durchflugs, höchstens {seconds} Sekunden. Dort hebt sich das Insekt am besten vom Rauschen ab.",
    peak: "Es zerlegt diesen Teil in seine Frequenzen (Fourier-Transformation) und nimmt die stärkste Spitze in deinem Bereich.",
    overtones:
      "Flügel erzeugen auch Frequenzen beim Zwei-, Drei- oder Vierfachen ihres Schlags (Obertöne). Einer davon kann stärker sein als der Flügelschlag selbst. Deshalb probiert Wing auch die Hälfte, ein Drittel und ein Viertel der stärksten Frequenz und nimmt eine davon nur, wenn sich das Signal damit deutlich besser wiederholt.",
    clarity:
      "Es vergleicht das Signal mit sich selbst, einen Flügelschlag später. Wie ähnlich sich die beiden sind, ist die **Regelmäßigkeit**: 1 heißt immer wieder gleich, 0 heißt keine Wiederholung. Das macht Wing einmal mit dem Signal, wie es ist, und einmal ohne langsame Bewegungen, und behält den kleineren Wert. Eine langsame Bewegung ändert sich innerhalb eines Flügelschlags kaum und sähe sonst ebenfalls regelmäßig aus.",
    spectrumExample: "Beispiel: Frequenzen des Durchflugs",
    spectrumExampleNote:
      "Der Flügelschlag bei {wingbeat} Hz und seine Obertöne beim Doppelten und Dreifachen",
    changes:
      "Der Flügelschlag kann sich während des Durchflugs verändern. Um das zu sehen, öffne ein Insekt auf der Seite [Erfasste Insekten](#detections): „{title}“ zeigt, wie stark jede Frequenz in jedem Moment der Aufnahme ist. Der Flügelschlag und seine Obertöne sind dort Linien, und sie steigen, wenn die Flügel schneller schlagen.",
    insectExample: "Beispiel: Insekt",
    insectExampleNote: "Jeder Flügelschlag sieht aus wie der vorige. Regelmäßigkeit {clarity}",
    knockExample: "Beispiel: Klopfen",
    knockExampleNote: "Laut, aber nichts wiederholt sich. Regelmäßigkeit {clarity}",

    shortTitle: "Wie kurz ein Durchflug sein darf",
    short:
      "Um zu merken, dass sich etwas wiederholt, braucht Wing etwa {beats} Flügelschläge, unter {below} Hz etwa {slowBeats}. Langsame Flügel brauchen dafür länger, also müssen langsame Insekten länger im Strahl bleiben. Bei schnellen Insekten entscheidet dein kürzester Durchflug, jetzt {duration} ms. Weil alle {step} ms ein Pegel kommt, wird die Dauer nur in Schritten von {step} ms gemessen.",
    shortClarity:
      "Bei nur etwa drei Flügelschlägen bleibt die Regelmäßigkeit niedrig, auch wenn sie vollkommen gleichmäßig sind, denn das Signal schwillt in dieser Zeit an und wieder ab. Fehlen dir deshalb Insekten, verringere die Regelmäßigkeit in den [Einstellungen](#settings); dann wird aber auch Klopfen leichter gespeichert.",
    wingbeat: "Flügelschlag",
    beatsTake: "Genug Flügelschläge dauern",
    needed: "Nötiger Durchflug, etwa",

    slowTitle: "Sehr langsame Flügelschläge",
    slow: "Unter {below} Hz, zum Beispiel bei großen Schmetterlingen, kann zwischen zwei Schlägen eine lange Pause liegen. Liegt dein langsamster Flügelschlag darunter, läuft dafür eine zweite Suche mit eigenem Filter. Sie geht dieselben Schritte, hat aber mehr Geduld: Ein Durchflug endet erst nach einer längeren Stille (so lang wie {pause} der langsamsten gesuchten Flügelschläge, mindestens {after} ms), die mit aufgenommen wird. Langsame Insekten, die dichter aufeinander folgen, zählen als eines. Gemessen wird der ganze Durchflug, nicht nur sein stärkster Teil.",
    slowHand:
      "In die Zeit über der Schwelle müssen mindestens {fewest} Flügelschläge passen. Weniger könnten genauso gut eine Hand sein, die sich zweimal bewegt. Winkt eine Hand {fewest}-mal oder öfter gleichmäßig, hält Wing sie für ein langsames Insekt.",
    slowSecond:
      "Finden beide Suchen im selben Moment etwas, ist es dasselbe Insekt. Wing glaubt dann der ersten, weil auch der Körper eines schnellen Insekts einen langsamen Schatten wirft. Die einzige Ausnahme ist ein langsamer Flügelschlag mit einem starken Oberton, den die erste Suche für einen schnellen hält. Um das zu entscheiden, wartet Wing, bis beide fertig sind; Insekten erscheinen deshalb einen Moment später. Der Pegel auf der Live-Seite ist immer der höhere der beiden Suchen.",
    slowOn:
      "Diese zweite Suche ist jetzt an, weil dein langsamster Flügelschlag {lowest} Hz ist. Sie wartet etwa {wait} ms Stille ab.",
    slowOff:
      "Diese zweite Suche ist jetzt aus, weil dein langsamster Flügelschlag {lowest} Hz ist. Das kannst du in den [Einstellungen](#settings) ändern.",
    slowOnly:
      "Jetzt läuft nur diese geduldige Suche, weil dein schnellster Flügelschlag {highest} Hz ist. Sie wartet etwa {wait} ms Stille ab.",

    savedTitle: "Was gespeichert wird",
    saved:
      "Jedes Insekt wird zu einer Zeile in der Tabelle seines Tages (eine CSV-Datei, die sich mit Excel öffnen lässt) und, wenn Tondateien gespeichert werden, zu einer Tondatei (WAV). Es gibt keine Datenbank: Du kannst die Dateien jederzeit mit gewohnten Programmen kopieren, ändern oder löschen. Simulierte Insekten haben einen eigenen Ordner und vermischen sich nie mit echten.",
    folder: "Die Dateien liegen in diesem Ordner:",
    time: "Uhrzeit",
    timeText: "auf die Millisekunde genau; sie ist auch der Name der Tondatei",
    wingbeatText: "in Schlägen pro Sekunde (Hz)",
    amplitude: "Amplitude",
    amplitudeText: "der höchste Pegel des Durchflugs, mit Verstärkung",
    clarityName: "Regelmäßigkeit",
    clarityText: "wie regelmäßig der Flügelschlag war, 0 bis 1",
    duration: "Dauer",
    durationText: "von Beginn bis Ende, in Millisekunden",
    temperature: "Temperatur",
    temperatureText: "bisher nur aus dem Simulator; leer, bis ein Thermometer angeschlossen ist",
    gain: "Verstärkung",
    gainText: "wie sie in diesem Moment war",
    sound: "Ton",
    soundText:
      "das Rohsignal, ohne Filter und Verstärkung, damit es sich immer wieder neu untersuchen lässt",

    plotsTitle: "Wie die Diagramme berechnet werden",
    plots:
      "Die Seite [Auswertung](#analysis) berechnet jedes Mal alles neu aus den Tabellen, für den Zeitraum und die Flügelschläge, die du dort wählst. Wenn du eine Zeile löschst, verschwindet sie auch aus den Diagrammen.",
    overTime: "Insekten pro Stunde, Tag oder Woche",
    overTimeText:
      "bei bis zu {byHour} Tagen pro Stunde gezählt, bei bis zu {byDay} Tagen pro Tag, sonst pro Woche",
    perDayText: "alle Insekten geteilt durch alle Tage, auch die ohne Insekten",
    medianText:
      "die Hälfte der Insekten schlägt schneller, die Hälfte langsamer; einzelne Ausreißer ändern ihn kaum",
    whenText: "alle Tage nach Stunden zusammengezählt, in der Ortszeit am Kasten",
    whichText:
      "wie viele Insekten in jeden Schritt von {narrow} Hz fallen, oder bis zu {wide} Hz, wenn die Flügelschläge weit auseinanderliegen",
    temperaturePlotText:
      "ein Punkt pro Insekt. Die Gerade, die am besten passt, erscheint nur, wenn du den Flügelschlag begrenzt und mindestens {fewest} Insekten eine Temperatur haben. Über verschiedene Arten hinweg würde sie vor allem zeigen, welche Art bei Wärme fliegt.",
    timeOfDayText:
      "ein Punkt pro Insekt. Bei mehr als {most} Insekten zeigen beide Punktdiagramme eine gleichmäßige Auswahl; die Gerade und alle Zahlen berücksichtigen jedes Insekt.",
  },

  limits: {
    title: "Grenzen",
    summary: "Was Wing nicht kann",

    oneTitle: "Es gibt einen Flügelschlag pro Durchflug an",
    one: "Der Flügelschlag wird nur in den stärksten {seconds} Sekunden gemessen, ein sehr langsamer im ganzen Durchflug. Wird ein Insekt unterwegs schneller oder langsamer, zeigt die Tabelle das nicht; du findest es nur in der Tondatei. Zwei Insekten, die gleichzeitig im Strahl sind, zählen als eines.",

    mainsTitle: "Netzstrom kann schwache Signale stören",
    mains:
      "Lampen und Netzteile fügen oft ein Brummen bei 50 oder 100 Hz hinzu (in Amerika 60 oder 120 Hz). Insekten können genauso schnell mit den Flügeln schlagen, also muss der Filter es durchlassen, wenn dein Bereich es einschließt. Ein schwaches Insekt kann dann falsch gemessen werden, und viele Insekten bei genau 100 Hz sind wahrscheinlich eine Lampe. Schirme den Kasten gegen anderes Licht ab.",

    speciesTitle: "Es erkennt keine Arten",
    species:
      "Wing misst, wie schnell die Flügel schlagen, mehr nicht. Verschiedene Arten können denselben Flügelschlag haben, und dasselbe Insekt schlägt schneller, wenn es warm ist. Getrennte Hügel in den Diagrammen sind ein Hinweis, kein Beweis.",

    flickerTitle: "Alles, was regelmäßig flackert, sieht aus wie ein Insekt",
    flicker:
      "Auch ein Ventilator, ein kleiner Motor oder eine Lampe im Strahl ist regelmäßig, und Wing speichert ihn, wenn er in deinem Bereich flackert. Zum Testen ist das praktisch, aber halte solche Dinge vom Kasten fern, wenn du zählst.",
  },
};
