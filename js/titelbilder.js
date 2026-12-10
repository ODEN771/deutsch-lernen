// Titelbilder: je ein eigenes Bild pro Lektion (bilder/lektionen/) und pro Thema (bilder/themen/).
// Jedes Bild liegt in zwei Größen vor: <name>.webp (960×640) und <name>-k.webp (480×320, für Kacheln).
// Bildbeschreibungen: [Deutsch, Arabisch, Englisch]
import { h } from './ui.js';
import { sprache } from './i18n.js';

export const LEKTION_ALT = {
  'a1-l01': ['Karim und Lena begrüßen sich im Flur der Sprachschule.', 'كريم ولينا يتبادلان التحية في ممر مدرسة اللغة.', 'Karim and Lena greet each other in the language school corridor.'],
  'a1-l02': ['Mia zeigt auf Dinge auf dem Schreibtisch: Buch, Handy, Schlüssel, Tasse, Rucksack.', 'ميا تشير إلى أشياء على المكتب: كتاب وهاتف ومفتاح وكوب وحقيبة ظهر.', 'Mia points at things on the desk: book, phone, key, cup, backpack.'],
  'a1-l03': ['Karim und Mia mit Fahrrädern vor der Universität, Studierende sitzen auf der Wiese.', 'كريم وميا مع دراجتين أمام الجامعة وطلاب يجلسون على العشب.', 'Karim and Mia with bicycles in front of the university, students sit on the grass.'],
  'a1-l04': ['Zwei Kollegen geben sich im Büro die Hand, an der Wand hängen Kalender und Uhr.', 'زميلان يتصافحان في المكتب وعلى الحائط تقويم وساعة.', 'Two colleagues shake hands in an office with a calendar and a clock on the wall.'],
  'a1-l05': ['Karim, Lena und Mia spielen Fußball im Park.', 'كريم ولينا وميا يلعبون كرة القدم في الحديقة.', 'Karim, Lena and Mia play football in the park.'],
  'a1-l06': ['Karim zieht in sein Zimmer ein: Karton im Arm, Schlüssel in der Hand.', 'كريم ينتقل إلى غرفته: صندوق بين ذراعيه ومفتاح في يده.', 'Karim moves into his room with a box in his arms and the key in his hand.'],
  'a1-l07': ['Lena und Mia probieren im Kleidergeschäft Jacken und Schals an.', 'لينا وميا تجرّبان السترات والأوشحة في متجر الملابس.', 'Lena and Mia try on jackets and scarves in a clothes shop.'],
  'a1-l08': ['Karim und Lena wandern in der Schweiz: See, Berge und ein roter Zug.', 'كريم ولينا يتنزهان في سويسرا: بحيرة وجبال وقطار أحمر.', 'Karim and Lena hike in Switzerland: a lake, mountains and a red train.'],
  'a2-l01': ['Geburtstagsfeier: Lena gibt Mia ein Geschenk, auf dem Tisch steht eine Torte.', 'حفلة عيد ميلاد: لينا تعطي ميا هدية وعلى الطاولة كعكة.', 'Birthday party: Lena gives Mia a present, a cake is on the table.'],
  'a2-l02': ['Karim und Lena mit dem Wohnungsplan in der neuen Wohnung, zwei Männer tragen ein Sofa.', 'كريم ولينا مع مخطط الشقة في الشقة الجديدة ورجلان يحملان أريكة.', 'Karim and Lena with the floor plan in the new flat, two men carry a sofa.'],
  'a2-l03': ['Karim steht mit dem Handy auf einem Platz in der Großstadt, hinten fährt eine Straßenbahn.', 'كريم يقف بهاتفه في ساحة المدينة الكبيرة وخلفه ترام.', 'Karim stands with his phone on a big-city square, a tram passes behind him.'],
  'a2-l04': ['Mia am Schalter: links ein Geldautomat, rechts das Regal im Fundbüro.', 'ميا عند الشباك: على اليسار صراف آلي وعلى اليمين رف مكتب المفقودات.', 'Mia at the counter: a cash machine on the left, the lost-property shelf on the right.'],
  'a2-l05': ['Eine Ärztin spricht in der Praxis freundlich mit Karim.', 'طبيبة تتحدث بلطف مع كريم في العيادة.', 'A doctor talks kindly to Karim in her practice.'],
  'a2-l06': ['Lena und Mia mit Einkaufstaschen auf dem Stadtfest, hinten ein Karussell.', 'لينا وميا مع أكياس التسوق في مهرجان المدينة وخلفهما دوّامة خيل.', 'Lena and Mia with shopping bags at the town festival, a carousel behind them.'],
  'a2-l07': ['Karim und Mia planen eine Städtereise: Karte, Laptop, Koffer und Kamera.', 'كريم وميا يخططان لرحلة إلى مدينة: خريطة وحاسوب وحقيبة سفر وكاميرا.', 'Karim and Mia plan a city trip: map, laptop, suitcase and camera.'],
  'a2-l08': ['Unterricht und Werkstatt: ein Lehrer erklärt, ein Azubi arbeitet an der Werkbank.', 'درس وورشة: معلم يشرح ومتدرب يعمل على طاولة الورشة.', 'Class and workshop: a teacher explains, an apprentice works at the bench.'],
  'a2-l09': ['Karim gibt im Vorstellungsgespräch seine Bewerbungsmappe ab.', 'كريم يسلّم ملف طلبه في مقابلة العمل.', 'Karim hands over his application folder at a job interview.'],
  'a2-l10': ['Lena und Mia mit Sonnenhut und Eis am Strand, auf dem Meer ein Segelboot.', 'لينا وميا بقبعتين شمسيتين ومثلجات على الشاطئ وفي البحر قارب شراعي.', 'Lena and Mia with sun hats and ice cream on the beach, a sailing boat at sea.'],
  'b1-l01': ['Karim mit Fahrradhelm an der Ampel, dahinter Straßenbahn, Bus und ein E-Auto.', 'كريم بخوذة الدراجة عند الإشارة وخلفه ترام وحافلة وسيارة كهربائية.', 'Karim with a bike helmet at the lights; a tram, a bus and an electric car behind.'],
  'b1-l02': ['Mia wartet morgens am Bahnsteig, eine Brücke verbindet zwei Länder.', 'ميا تنتظر صباحًا على رصيف القطار وجسر يربط بين بلدين.', 'Mia waits on the platform in the morning; a bridge links two countries.'],
  'b1-l03': ['Lena und Karim mit Karten vor dem Theater, ein Straßenmusiker spielt Gitarre.', 'لينا وكريم مع تذاكر أمام المسرح وعازف شارع يعزف على الغيتار.', 'Lena and Karim with tickets outside the theatre, a busker plays the guitar.'],
  'b1-l04': ['Freunde jeden Alters sitzen im Café zusammen, zwei umarmen sich.', 'أصدقاء من كل الأعمار يجلسون معًا في المقهى واثنتان تتعانقان.', 'Friends of all ages sit together in a café, two of them hug.'],
  'b1-l05': ['Vorlesung im Hörsaal: Mia meldet sich, Lena und Karim schreiben mit.', 'محاضرة في المدرّج: ميا ترفع يدها ولينا وكريم يدوّنان.', 'A lecture hall: Mia raises her hand, Lena and Karim take notes.'],
  'b1-l06': ['Freiwillige pflanzen im Gemeinschaftsgarten einen Baum und verteilen Gemüse.', 'متطوعون يزرعون شجرة في الحديقة المشتركة ويوزّعون الخضار.', 'Volunteers plant a tree in the community garden and hand out vegetables.'],
  'b1-l07': ['Menschen aus vielen Kulturen begrüßen sich an einem Tisch mit Speisen aus aller Welt.', 'أشخاص من ثقافات كثيرة يتبادلون التحية حول مائدة عليها أطباق من العالم.', 'People from many cultures greet each other at a table with dishes from around the world.'],
  'b1-l08': ['Karims erster Arbeitstag: die Kollegen begrüßen ihn im Büro.', 'أول يوم عمل لكريم: الزملاء يرحبون به في المكتب.', 'Karim\'s first day at work: colleagues welcome him in the office.'],
  'b1-l09': ['Lena fotografiert in Berlin: Brandenburger Tor, Fernsehturm und ein Stück Mauer.', 'لينا تلتقط الصور في برلين: بوابة براندنبورغ وبرج التلفزيون وجزء من الجدار.', 'Lena takes photos in Berlin: Brandenburg Gate, TV tower and a piece of the Wall.'],
  'b1-l10': ['Mia winkt am Flughafen ihrer Familie zum Abschied.', 'ميا تلوّح لعائلتها مودّعةً في المطار.', 'Mia waves goodbye to her family at the airport.'],
  'b1-l11': ['Karim, Lena und Mia werfen ihre Stimmzettel in die Wahlurne.', 'كريم ولينا وميا يضعون أوراق الاقتراع في الصندوق.', 'Karim, Lena and Mia put their ballots into the ballot box.'],
  'b1-l12': ['Karim freut sich beim Lernen zwischen Büchern, Notizzetteln und einer Tasse Tee.', 'كريم فرِح وهو يتعلم بين الكتب وأوراق الملاحظات وكوب شاي.', 'Karim cheers while studying among books, sticky notes and a cup of tea.'],
  'b2-l01': ['Mia in einer Videokonferenz, im Hintergrund ein Roboterarm im Coworking-Büro.', 'ميا في اجتماع فيديو وفي الخلفية ذراع آلية في مكتب العمل المشترك.', 'Mia in a video call, a robot arm in the co-working office behind her.'],
  'b2-l02': ['Lena liest Zeitung, Mia schaut aufs Tablet, im Fernsehen laufen Nachrichten.', 'لينا تقرأ الجريدة وميا تنظر إلى اللوح والتلفاز يعرض الأخبار.', 'Lena reads the paper, Mia looks at a tablet, the news is on TV.'],
  'b2-l03': ['Lena joggt, Mia macht Yoga, vorne ein Korb mit Obst und Gemüse.', 'لينا تركض وميا تمارس اليوغا وفي المقدمة سلة فواكه وخضار.', 'Lena jogs, Mia does yoga, a basket of fruit and vegetables in front.'],
  'b2-l04': ['Windräder und Solardächer; Lena und Mia trennen Müll, Karim fährt Lastenrad.', 'توربينات رياح وأسطح شمسية؛ لينا وميا تفرزان النفايات وكريم يقود دراجة شحن.', 'Wind turbines and solar roofs; Lena and Mia sort waste, Karim rides a cargo bike.'],
  'b2-l05': ['Im Labor: Karim schaut ins Mikroskop, daneben ein kleiner Roboter.', 'في المختبر: كريم ينظر في المجهر وبجانبه روبوت صغير.', 'In the lab: Karim looks into a microscope, a small robot beside him.'],
  'b2-l06': ['Alte Häuser neben einem begrünten Neubau, ein Kran und ein Spielplatz.', 'بيوت قديمة بجانب مبنى جديد مكسو بالنباتات ورافعة وملعب أطفال.', 'Old houses next to a new green building, a crane and a playground.'],
  'b2-l07': ['Abendkurs: Menschen jeden Alters lernen zusammen am Tisch.', 'دورة مسائية: أشخاص من كل الأعمار يتعلمون معًا على الطاولة.', 'Evening class: people of all ages learn together at a table.'],
  'b2-l08': ['Lena vergleicht zwei Produkte in der Einkaufsstraße, ein Bote bringt ein Paket.', 'لينا تقارن بين منتجين في شارع التسوق وساعٍ يسلّم طردًا.', 'Lena compares two products in the shopping street, a courier delivers a parcel.'],
  'b2-l09': ['Nachbarn verschiedener Herkunft essen zusammen an einer langen Tafel im Hof.', 'جيران من أصول مختلفة يأكلون معًا على مائدة طويلة في الفناء.', 'Neighbours from different backgrounds eat together at a long table in the courtyard.'],
  'b2-l10': ['Mia steigt mit einer Mappe die Stufen zum Bürogebäude hinauf.', 'ميا تصعد الدرج إلى مبنى المكاتب وهي تحمل ملفًا.', 'Mia climbs the steps to an office building with a portfolio.'],
  'b2-l11': ['Lena liest entspannt auf der Wiese, Freunde picknicken, ein Drachen fliegt.', 'لينا تقرأ مسترخية على العشب وأصدقاء يتنزهون وطائرة ورقية تحلق.', 'Lena reads relaxed in a meadow, friends have a picnic, a kite flies.'],
  'b2-l12': ['Lesung in der Buchhandlung: ein Autor liest dem Publikum vor.', 'أمسية قراءة في المكتبة: كاتب يقرأ للجمهور.', 'A reading in a bookshop: an author reads to the audience.'],
  'c1-l01': ['Karim präsentiert im Besprechungsraum ein Diagramm.', 'كريم يعرض رسمًا بيانيًا في قاعة الاجتماعات.', 'Karim presents a chart in the meeting room.'],
  'c1-l02': ['Forschung: Mikroskop, Fachbücher, Reagenzgläser und ein Teleskop am Fenster.', 'بحث علمي: مجهر وكتب متخصصة وأنابيب اختبار وتلسكوب عند النافذة.', 'Research: a microscope, journals, test tubes and a telescope by the window.'],
  'c1-l03': ['Hafen mit Containerschiff und Kränen, dahinter eine Weltkugel mit Handelswegen.', 'ميناء فيه سفينة حاويات ورافعات وخلفه كرة أرضية عليها طرق التجارة.', 'A harbour with a container ship and cranes, a globe with trade routes behind.'],
  'c1-l04': ['Im Gerichtssaal: eine Anwältin spricht, über der Richterin hängt eine Waage.', 'في قاعة المحكمة: محامية تتكلم وفوق القاضية ميزان العدالة.', 'In court: a lawyer speaks, scales of justice hang above the judge.'],
  'c1-l05': ['Mia steht nachdenklich an einer Weggabelung zwischen Stadt und Bergen.', 'ميا تقف متأملةً عند مفترق طرق بين المدينة والجبال.', 'Mia stands thinking at a fork in the path between city and mountains.'],
  'c1-l06': ['Im Kunstmuseum: Besucher diskutieren über ein abstraktes Gemälde.', 'في متحف الفن: زوار يتناقشون حول لوحة تجريدية.', 'In an art museum: visitors discuss an abstract painting.'],
  'c1-l07': ['Ein Plenarsaal und bunte Fahnen vor einem modernen Parlamentsgebäude.', 'قاعة برلمان وأعلام ملوّنة أمام مبنى برلماني حديث.', 'A parliament chamber and colourful flags outside a modern parliament building.'],
  'c1-l08': ['Im Krankenhaus: Arzt und Pflegerin sprechen mit der Familie einer Patientin.', 'في المستشفى: طبيب وممرضة يتحدثان مع عائلة مريضة.', 'In hospital: a doctor and a nurse talk with a patient\'s family.'],
  'c1-l09': ['Menschen in der Stadt, durch Lichtlinien mit Handy, Laptop und Smart Home vernetzt.', 'أشخاص في المدينة متصلون بخطوط ضوئية مع الهاتف والحاسوب والبيت الذكي.', 'People in a city linked by lines of light to phones, laptops and a smart home.'],
  'c1-l10': ['Lena und Karim betrachten im Museum alte Schwarz-Weiß-Fotos und einen alten Koffer.', 'لينا وكريم يتأملان في المتحف صورًا قديمة بالأبيض والأسود وحقيبة قديمة.', 'Lena and Karim look at old black-and-white photos and an old suitcase in a museum.'],
  'c1-l11': ['Lena vermittelt im Team zwischen Karim und Mia, auf dem Tisch liegt ein Puzzle.', 'لينا تتوسط في الفريق بين كريم وميا وعلى الطاولة أحجية.', 'Lena mediates between Karim and Mia in the team; a jigsaw lies on the table.'],
  'c1-l12': ['Karim und Mia schauen bei Sonnenuntergang über die Stadt, Sprechblasen steigen auf.', 'كريم وميا ينظران إلى المدينة عند الغروب وفقاعات كلام ترتفع.', 'Karim and Mia look over the city at sunset as speech bubbles rise.'],
};

export const THEMA_ALT = {
  'pruefung': ['Prüfungsraum: Teilnehmende schreiben still, an der Wand hängt eine Uhr.', 'قاعة امتحان: المشاركون يكتبون بهدوء وعلى الحائط ساعة.', 'Exam room: candidates write quietly, a clock on the wall.'],
  'einstufung': ['Mia überlegt vor einer Treppe mit fünf farbigen Stufen, oben weht eine Fahne.', 'ميا تفكر أمام درج من خمس درجات ملوّنة وفي أعلاه راية.', 'Mia thinks in front of five coloured steps with a flag at the top.'],
  'gl-alphabet': ['Karim stapelt Bausteine mit den Buchstaben A, B und C.', 'كريم يرصّ مكعبات عليها الحروف A و B و C.', 'Karim stacks blocks with the letters A, B and C.'],
  'gl-zahlen': ['Lena zählt mit den Fingern, daneben ein Rechenrahmen und die Zahlen 1, 2, 3.', 'لينا تعدّ على أصابعها وبجانبها معداد والأرقام 1 و 2 و 3.', 'Lena counts on her fingers next to an abacus and the numbers 1, 2, 3.'],
  'gl-aussprache': ['Mia spricht mit Kopfhörern in ein Mikrofon, bunte Schallwellen fließen.', 'ميا تتكلم في ميكروفون وهي تضع سماعات وموجات صوت ملوّنة تنساب.', 'Mia speaks into a microphone with headphones on, colourful sound waves flow.'],
  'gl-erste-woerter': ['Karim zeigt auf einfache Dinge: Apfel, Tasse, Buch, Schlüssel, Haus, Ball.', 'كريم يشير إلى أشياء بسيطة: تفاحة وكوب وكتاب ومفتاح وبيت وكرة.', 'Karim points at simple things: apple, cup, book, key, house, ball.'],
  'gl-wortschatz': ['Lena hängt Bildkarten an die Wand: Familie, Sonne, Brot, Bus, Hund, Baum.', 'لينا تعلّق بطاقات مصوّرة على الحائط: عائلة وشمس وخبز وحافلة وكلب وشجرة.', 'Lena pins picture cards on the wall: family, sun, bread, bus, dog, tree.'],
  'gl-ausdruecke': ['Mia und Karim grüßen den Bäcker in der Bäckerei.', 'ميا وكريم يحيّيان الخبّاز في المخبز.', 'Mia and Karim greet the baker in the bakery.'],
  'gl-grammatik': ['Mia setzt blaue, rote und grüne Puzzleteile zusammen.', 'ميا تركّب قطع أحجية زرقاء وحمراء وخضراء.', 'Mia joins blue, red and green puzzle pieces.'],
  'grundkurs': ['Karim steigt fröhlich die erste Stufe einer bunten Treppe hinauf.', 'كريم يصعد بفرح أول درجة من درج ملوّن.', 'Karim happily takes the first step of a colourful staircase.'],
  'niveau-a1': ['Karim kommt mit Koffer und Wörterbuch am Bahnhof an und winkt.', 'كريم يصل إلى المحطة بحقيبة وقاموس ويلوّح.', 'Karim arrives at the station with a suitcase and a dictionary and waves.'],
  'niveau-a2': ['Karim kauft auf dem Markt ein und unterhält sich mit der Verkäuferin.', 'كريم يتسوق في السوق ويتحدث مع البائعة.', 'Karim shops at the market and chats with the seller.'],
  'niveau-b1': ['Karim erzählt Freunden im Café eine Geschichte, alle lachen.', 'كريم يروي قصة لأصدقائه في المقهى والجميع يضحك.', 'Karim tells friends a story at a café and everyone laughs.'],
  'niveau-b2': ['Karim argumentiert im Seminar vor einem Diagramm.', 'كريم يعرض رأيه في حلقة دراسية أمام رسم بياني.', 'Karim argues his point in a seminar in front of a chart.'],
  'niveau-c1': ['Karim hält auf einer Konferenzbühne souverän einen Vortrag.', 'كريم يلقي محاضرة بثقة على منصة مؤتمر.', 'Karim gives a confident talk on a conference stage.'],
  'willkommen': ['Karim, Lena und Mia winken vor einer Altstadt mit Uhrturm und Fluss.', 'كريم ولينا وميا يلوّحون أمام بلدة قديمة فيها برج ساعة ونهر.', 'Karim, Lena and Mia wave in front of an old town with a clock tower and a river.'],
  'fehler': ['Mia lacht über einen kleinen Fehler: Radiergummi in der Hand, eine Glühbirne leuchtet.', 'ميا تضحك من خطأ صغير: ممحاة في يدها ومصباح يضيء.', 'Mia laughs about a small mistake: eraser in hand, a light bulb glows.'],
  'spiele': ['Karim, Lena und Mia spielen begeistert ein Brettspiel mit Karten und Würfeln.', 'كريم ولينا وميا يلعبون بحماس لعبة لوحية بالبطاقات والنرد.', 'Karim, Lena and Mia excitedly play a board game with cards and dice.'],
  'grammatik': ['Lena setzt Puzzleteile und Zahnräder zusammen.', 'لينا تركّب قطع أحجية ومسنّنات.', 'Lena fits puzzle pieces and gears together.'],
  'wortschatz': ['Karim sortiert Bildkarten in einen Karteikasten.', 'كريم يرتب بطاقات مصوّرة في صندوق البطاقات.', 'Karim sorts picture cards into a card box.'],
  'sprechen': ['Mia und Karim unterhalten sich auf einer Parkbank.', 'ميا وكريم يتحدثان على مقعد في الحديقة.', 'Mia and Karim chat on a park bench.'],
  'schreiben': ['Lena schreibt am Schreibtisch einen Brief mit dem Füller.', 'لينا تكتب رسالة بقلم الحبر على المكتب.', 'Lena writes a letter with a fountain pen at her desk.'],
  'lesen': ['Mia liest im Sessel ein Buch, neben ihr schläft eine Katze.', 'ميا تقرأ كتابًا في الكرسي وبجانبها قطة نائمة.', 'Mia reads a book in an armchair, a cat sleeps next to her.'],
  'hoeren': ['Karim hört in der Straßenbahn mit Kopfhörern zu und lächelt.', 'كريم يستمع بالسماعات في الترام ويبتسم.', 'Karim listens with headphones on the tram and smiles.'],
  'premium': ['Lena öffnet mit einem Schlüssel eine goldene Tür zu einer Bibliothek.', 'لينا تفتح بمفتاح بابًا ذهبيًا يؤدي إلى مكتبة.', 'Lena opens a golden door to a library with a key.'],
  'feier': ['Karim, Lena und Mia jubeln mit Pokal und Medaille im Konfettiregen.', 'كريم ولينا وميا يهتفون بكأس وميدالية تحت مطر من القصاصات الملوّنة.', 'Karim, Lena and Mia cheer with a trophy and a medal in a shower of confetti.'],
  'gl-01': ['Lena hängt eine Wimpelkette mit den Buchstaben A bis E auf, Karim zeigt darauf.', 'لينا تعلّق زينة عليها الحروف من A إلى E وكريم يشير إليها.', 'Lena hangs up bunting with the letters A to E, Karim points at it.'],
  'gl-02': ['Mia hält Karten mit den Buchstaben Ä und Ü hoch, auf dem Tisch liegt das Ö.', 'ميا ترفع بطاقتين عليهما الحرفان Ä و Ü وعلى الطاولة الحرف Ö.', 'Mia holds up cards with the letters Ä and Ü; the Ö lies on the table.'],
  'gl-03': ['Karim buchstabiert am Empfang seinen Namen: K, A, R, I, M.', 'كريم يتهجّى اسمه عند الاستقبال: K, A, R, I, M.', 'Karim spells his name at reception: K, A, R, I, M.'],
  'gl-04': ['Lena zählt mit einem Kind Luftballons, davor Zahlenwürfel von 1 bis 5.', 'لينا تعدّ البالونات مع طفل وأمامهما مكعبات الأرقام من 1 إلى 5.', 'Lena counts balloons with a child; number blocks from 1 to 5 in front.'],
  'gl-05': ['Mia sucht mit einem Paket die richtige Haustür: 21 oder 22?', 'ميا تبحث ومعها طرد عن الباب الصحيح: 21 أم 22؟', 'Mia looks for the right front door with a parcel: 21 or 22?'],
  'gl-06': ['Zahlen im Alltag: Karim bezahlt am Marktstand, daneben Preisschild, Telefon, Torte und Kalender.', 'الأرقام في الحياة اليومية: كريم يدفع في السوق وبجانبه بطاقة سعر وهاتف وكعكة وتقويم.', 'Numbers in daily life: Karim pays at a market stall; a price tag, phone, cake and calendar nearby.'],
  'gl-07': ['Lena singt einen langen Ton, Karim macht kurze Töne.', 'لينا تغنّي نغمة طويلة وكريم يصدر أصواتًا قصيرة.', 'Lena sings a long note, Karim makes short sounds.'],
  'gl-08': ['Mia übt schwierige Laute vor dem Spiegel, daneben zischt ein Wasserkessel.', 'ميا تتدرب على الأصوات الصعبة أمام المرآة وبجانبها غلاية تصفر.', 'Mia practises difficult sounds in front of a mirror; a kettle hisses beside her.'],
  'gl-25': ['Mia füttert ein Kaninchen auf dem Bauernhof, dabei Hund, Katze, Kuh, Pferd und Huhn.', 'ميا تطعم أرنبًا في المزرعة ومعها كلب وقطة وبقرة وحصان ودجاجة.', 'Mia feeds a rabbit on the farm, with a dog, cat, cow, horse and hen.'],
  'gl-11': ['Lena malt einen Regenbogen an die Wand, davor stehen bunte Farbtöpfe.', 'لينا ترسم قوس قزح على الحائط وأمامها علب ألوان.', 'Lena paints a rainbow on the wall with colourful paint pots in front.'],
  'gl-09': ['Karim gibt einem Nachbarn die Hand, Lena winkt vom Fahrrad.', 'كريم يصافح جارًا ولينا تلوّح من على الدراجة.', 'Karim shakes hands with a neighbour, Lena waves from her bicycle.'],
  'gl-10': ['Ein Baum in vier Jahreszeiten: Frühling, Sommer, Herbst und Winter.', 'شجرة في الفصول الأربعة: الربيع والصيف والخريف والشتاء.', 'One tree in four seasons: spring, summer, autumn and winter.'],
  'gl-12': ['Eine Familie auf dem Sofa: Großeltern, Eltern, Kinder und ein Baby.', 'عائلة على الأريكة: الجدّان والوالدان والأطفال ورضيع.', 'A family on the sofa: grandparents, parents, children and a baby.'],
  'gl-13': ['Mia und Karim an einem großen Globus, Menschen aus vielen Ländern grüßen.', 'ميا وكريم عند كرة أرضية كبيرة وأشخاص من بلدان كثيرة يلقون التحية.', 'Mia and Karim at a big globe; people from many countries say hello.'],
  'gl-14': ['Frühstückstisch mit Brötchen, Käse, Ei, Apfel, Saft und Kaffee; Lena schenkt Kaffee ein.', 'مائدة فطور عليها خبز وجبن وبيضة وتفاحة وعصير وقهوة؛ لينا تصبّ القهوة.', 'A breakfast table with rolls, cheese, an egg, an apple, juice and coffee; Lena pours coffee.'],
  'gl-15': ['Schulsachen auf dem Tisch: Heft, Bleistift, Radiergummi, Lineal, Schere und Tasche.', 'أدوات مدرسية على الطاولة: دفتر وقلم رصاص وممحاة ومسطرة ومقص وحقيبة.', 'School things on the desk: notebook, pencil, eraser, ruler, scissors and bag.'],
  'gl-16': ['Karim stellt sich Mia im Café vor.', 'كريم يعرّف بنفسه لميا في المقهى.', 'Karim introduces himself to Mia in a café.'],
  'gl-17': ['Lena bedankt sich für einen Kaffee, Mia hilft einem Touristen mit dem Stadtplan.', 'لينا تشكر على فنجان قهوة وميا تساعد سائحًا بالخريطة.', 'Lena says thank you for a coffee, Mia helps a tourist with a map.'],
  'gl-18': ['Kurze Gespräche: beim Bäcker, am Fahrkartenschalter und am Telefon.', 'محادثات قصيرة: عند الخبّاز وعند شباك التذاكر وعلى الهاتف.', 'Short conversations: at the bakery, at the ticket counter and on the phone.'],
  'gl-19': ['Karim zeigt auf sich, daneben stehen Lena und Mia – ich, du, sie.', 'كريم يشير إلى نفسه وبجانبه لينا وميا – أنا، أنت، هي.', 'Karim points to himself, Lena and Mia stand beside him – I, you, she.'],
  'gl-20': ['Mia hat eine Katze, ein Buch, ein Fahrrad und einen Rucksack.', 'ميا لديها قطة وكتاب ودراجة وحقيبة ظهر.', 'Mia has a cat, a book, a bicycle and a backpack.'],
  'gl-21': ['Karim legt Bausteine in eine Reihe, der zweite Stein ist orange und größer.', 'كريم يصفّ المكعبات في صف والمكعب الثاني برتقالي وأكبر.', 'Karim lines up blocks in a row; the second block is orange and bigger.'],
  'gl-22': ['Drei Regale in Blau, Rot und Grün: Mia sortiert Dinge nach der, die, das.', 'ثلاثة رفوف بالأزرق والأحمر والأخضر: ميا ترتب الأشياء حسب der و die و das.', 'Three shelves in blue, red and green: Mia sorts things by der, die, das.'],
  'gl-23': ['Links ein Apfel, eine Katze, ein Buch – rechts viele Äpfel, Katzen und Bücher.', 'على اليسار تفاحة وقطة وكتاب – وعلى اليمين تفاح وقطط وكتب كثيرة.', 'One apple, one cat, one book on the left – many apples, cats and books on the right.'],
  'gl-24': ['Alltag zu Hause: Karim lernt, Lena kommt zur Tür herein, Mia kocht.', 'الحياة اليومية في البيت: كريم يتعلم ولينا تدخل من الباب وميا تطبخ.', 'Everyday life at home: Karim studies, Lena comes in, Mia cooks.'],
  'fehlerheft': ['Mia schreibt mit einem roten Stift in ihr Fehlerheft und lächelt.', 'ميا تكتب بقلم أحمر في دفتر أخطائها وتبتسم.', 'Mia writes in her error notebook with a red pencil and smiles.'],
  'karteikasten': ['Karim blättert Bildkarten aus einem Karteikasten durch.', 'كريم يقلّب بطاقات مصوّرة من صندوق البطاقات.', 'Karim flips through picture cards from a card box.'],
  'tagesaufgabe': ['Lena hakt mit einer Stoppuhr in der Hand eine kurze Liste ab.', 'لينا تؤشّر على قائمة قصيرة وفي يدها ساعة توقيت.', 'Lena ticks off a short list with a stopwatch in her hand.'],
};

const altVon = (a) => (a ? a[sprache === 'ar' ? 1 : sprache === 'en' ? 2 : 0] : '');
const hatLektion = (id) => id in LEKTION_ALT;

// art: 'kachel' (klein, lädt verzögert) | 'banner' (groß, lädt sofort) | 'neben' (neben Text, lädt verzögert)
function bild(ordner, id, alt, art, cls) {
  const basis = `bilder/${ordner}/${id}`, sofort = art === 'banner';
  const img = h('img', {
    src: `${basis}${art === 'kachel' ? '-k' : ''}.webp`, srcset: `${basis}-k.webp 480w, ${basis}.webp 960w`,
    sizes: art === 'kachel' ? '(min-width: 700px) 320px, 92vw' : '(min-width: 960px) 480px, 92vw',
    width: 960, height: 640, loading: sofort ? 'eager' : 'lazy', decoding: 'async', alt,
  });
  if (sofort) img.setAttribute('fetchpriority', 'high');
  return h('figure', { class: `bild bild-szene titelbild ${art === 'banner' ? 'bild-banner ' : ''}${cls}` }, img);
}
// Titelbild einer Lektion; null, wenn es (noch) keines gibt – dann nimmt die Seite ein Szenenbild
export const lektionBild = (id, art = 'kachel', cls = '') => (hatLektion(id) ? bild('lektionen', id, altVon(LEKTION_ALT[id]), art, art === 'kachel' ? 'kachel-bild ' + cls : cls) : null);
export const themaBild = (id, art = 'kachel', cls = '') => (id in THEMA_ALT ? bild('themen', id, altVon(THEMA_ALT[id]), art, art === 'kachel' ? 'kachel-bild ' + cls : cls) : null);
export const hatThema = (id) => id in THEMA_ALT;
// Seitenkopf mit Bild: Text links, Titelbild rechts (auf dem Handy: Bild oben)
export const seitenKopf = (thema, ...inhalt) => h('header', { class: 'seiten-kopf' }, h('div', { class: 'sk-text' }, inhalt), themaBild(thema, 'banner', 'sk-bild'));
