// Die 100 Fotos (bilder/fotos/<gruppe>/<name>.webp): Lektionen, Niveaus, Fertigkeiten, Kultur, Spiele, Werkzeuge, Seitenköpfe.
// <name>-k.webp ist die kleine Fassung für Kacheln und Handys. Bildbeschreibungen: [Deutsch, Arabisch, Englisch]
import { h } from './ui.js';
import { sprache } from './i18n.js';

const MASSE = { lektion: [720, 480], niveau: [1600, 900], bereich: [720, 480], kultur: [960, 640], spiel: [720, 480], schritt: [800, 600], merkmal: [440, 440], werkzeug: [440, 440], banner: [1600, 686] };
const MIT_KLEIN = { lektion: 480, niveau: 480, bereich: 480, kultur: 480, spiel: 480, banner: 960 };

export const FOTOS = {
  lektion: {
    'a1-l01': ['Zwei Studierende geben sich im Hof der Universität die Hand.', 'طالبان يتصافحان في ساحة الجامعة.', 'Two students shake hands in the university courtyard.'],
    'a1-l02': ['Eine Familie mit Großeltern und Kindern isst zusammen am Tisch.', 'عائلة مع الجدّين والأطفال تأكل معًا على الطاولة.', 'A family with grandparents and children eats together at the table.'],
    'a1-l03': ['Ein Student kauft mit dem Einkaufswagen Obst und Gemüse ein, an der Wand hängt eine Uhr.', 'طالب يشتري الفواكه والخضار بعربة التسوق وعلى الحائط ساعة.', 'A student shops for fruit and vegetables with a trolley, a clock on the wall.'],
    'a1-l04': ['Schreibtisch mit Terminkalender, draußen gehen Leute zur Arbeit.', 'مكتب عليه تقويم مواعيد وفي الخارج ناس يذهبون إلى العمل.', 'A desk with an appointment calendar, people walk to work outside.'],
    'a1-l05': ['Junge Leute spielen im Park Fußball, unter dem Baum spielt jemand Gitarre.', 'شباب يلعبون كرة القدم في الحديقة وتحت الشجرة شخص يعزف على الغيتار.', 'Young people play football in the park, someone plays the guitar under a tree.'],
    'a1-l06': ['Ein neues Zimmer mit Bett, Regal, Gitarre und Umzugskartons.', 'غرفة جديدة فيها سرير ورف وغيتار وصناديق الانتقال.', 'A new room with a bed, a shelf, a guitar and moving boxes.'],
    'a1-l07': ['Eine Frau hält im Kleiderladen vor dem Spiegel einen Pullover an sich.', 'امرأة تجرّب كنزة أمام المرآة في متجر الملابس.', 'A woman holds up a jumper in front of the mirror in a clothes shop.'],
    'a1-l08': ['Zwei Reisende mit Stadtplan in einer Altstadt, einer zeigt den Weg.', 'مسافران مع خريطة في البلدة القديمة وأحدهما يشير إلى الطريق.', 'Two travellers with a map in an old town, one points the way.'],
    'a2-l01': ['Freunde stoßen bei einer Geburtstagsfeier an, auf dem Tisch stehen Torte und Geschenke.', 'أصدقاء يحتفلون بعيد ميلاد وعلى الطاولة كعكة وهدايا.', 'Friends raise their glasses at a birthday party with a cake and presents.'],
    'a2-l02': ['Umzug: Zwei Leute tragen ein rotes Sofa die Treppe hinauf.', 'انتقال إلى شقة: شخصان يحملان أريكة حمراء على الدرج.', 'Moving house: two people carry a red sofa up the stairs.'],
    'a2-l03': ['Jemand mit Rucksack steht abends auf einem Platz in der Großstadt, eine Straßenbahn kommt.', 'شخص يحمل حقيبة ظهر يقف مساءً في ساحة المدينة الكبيرة ويقترب ترام.', 'Someone with a backpack stands on a big-city square in the evening as a tram arrives.'],
    'a2-l04': ['Eine Frau fragt am Schalter im Fundbüro, im Regal liegen Tasche, Schirm und Teddybär.', 'امرأة تسأل عند شباك مكتب المفقودات وعلى الرف حقيبة ومظلة ودمية دب.', 'A woman asks at the lost-property counter; a bag, an umbrella and a teddy are on the shelf.'],
    'a2-l05': ['Ein Arzt spricht in der Praxis mit einer Patientin.', 'طبيب يتحدث مع مريضة في العيادة.', 'A doctor talks to a patient in the practice.'],
    'a2-l06': ['Straßenfest in der Altstadt mit Marktständen, Kleidern und bunten Wimpeln.', 'مهرجان في شوارع البلدة القديمة مع أكشاك وملابس وزينة ملوّنة.', 'A street festival in the old town with stalls, clothes and bunting.'],
    'a2-l07': ['Ein offener Koffer mit Kamera und Tickets, durch das Fenster sieht man den Bahnhof.', 'حقيبة سفر مفتوحة مع كاميرا وتذاكر ومن النافذة تظهر محطة القطار.', 'An open suitcase with a camera and tickets, the station outside the window.'],
    'a2-l08': ['Unterricht: Die Lehrerin steht an der Tafel, ein Schüler meldet sich, vor der Tür geht ein Azubi vorbei.', 'درس: المعلمة عند السبورة وتلميذ يرفع يده ومتدرب يمرّ أمام الباب.', 'A lesson: the teacher at the board, a pupil raises his hand, an apprentice walks past the door.'],
    'a2-l09': ['Vorstellungsgespräch: Ein Bewerber sitzt zwei Personen gegenüber.', 'مقابلة عمل: متقدّم يجلس مقابل شخصين.', 'A job interview: an applicant sits opposite two people.'],
    'a2-l10': ['Camping am See: Zelt, Wohnmobil und Lagerfeuer bei Sonnenuntergang.', 'تخييم عند البحيرة: خيمة وعربة سكن ونار عند الغروب.', 'Camping by the lake: a tent, a camper van and a campfire at sunset.'],
    'b1-l01': ['Kreuzung in der Stadt mit Straßenbahn, Bus, Auto, Fahrrad und Roller.', 'تقاطع في المدينة فيه ترام وحافلة وسيارة ودراجة وسكوتر.', 'A city crossroads with a tram, a bus, a car, a bicycle and a scooter.'],
    'b1-l02': ['Eine Pendlerin schaut im Zug aus dem Fenster auf Fluss und Weinberge.', 'مسافرة يومية تنظر من نافذة القطار إلى النهر وكروم العنب.', 'A commuter looks out of the train window at a river and vineyards.'],
    'b1-l03': ['Viele Leute stehen im Foyer eines Theaters an der Kasse.', 'ناس كثيرون يقفون عند شباك التذاكر في بهو المسرح.', 'Many people queue at the box office in a theatre foyer.'],
    'b1-l04': ['Vier Freunde kochen zusammen und sprechen per Video mit der Familie.', 'أربعة أصدقاء يطبخون معًا ويتحدثون مع العائلة بالفيديو.', 'Four friends cook together and video-call the family.'],
    'b1-l05': ['Vorlesung in einem großen Hörsaal mit vielen Studierenden.', 'محاضرة في مدرّج كبير مع طلاب كثيرين.', 'A lecture in a large hall full of students.'],
    'b1-l06': ['Freiwillige packen Kisten mit Brot, Obst und Gemüse.', 'متطوعون يملؤون صناديق بالخبز والفواكه والخضار.', 'Volunteers pack boxes with bread, fruit and vegetables.'],
    'b1-l07': ['Begrüßung vor dem Essen: Er streckt die Hand aus, sie verbeugt sich leicht.', 'تحية قبل الطعام: هو يمدّ يده وهي تنحني قليلًا.', 'A greeting before dinner: he holds out his hand, she bows slightly.'],
    'b1-l08': ['Eine Kollegin zeigt dem neuen Mitarbeiter das Büro.', 'زميلة تُري الموظف الجديد المكتب.', 'A colleague shows the new employee around the office.'],
    'b1-l09': ['Brandenburger Tor, Fernsehturm und ein bemaltes Stück der Berliner Mauer.', 'بوابة براندنبورغ وبرج التلفزيون وجزء ملوّن من جدار برلين.', 'The Brandenburg Gate, the TV tower and a painted piece of the Berlin Wall.'],
    'b1-l10': ['Abschied am Flughafen: Eine Person mit Koffern, die Familie winkt.', 'وداع في المطار: شخص مع حقائب والعائلة تلوّح.', 'Goodbye at the airport: a person with suitcases, the family waves.'],
    'b1-l11': ['Wahltag: Menschen stehen in der Turnhalle an der Wahlurne an.', 'يوم الانتخابات: ناس ينتظرون أمام صندوق الاقتراع في صالة الرياضة.', 'Election day: people queue at the ballot box in a gym.'],
    'b1-l12': ['Menschen aus vielen Ländern auf dem Markt, über ihnen bunte Sprechblasen.', 'أشخاص من بلدان كثيرة في السوق وفوقهم فقاعات كلام ملوّنة.', 'People from many countries at a market with colourful speech bubbles above them.'],
    'b2-l01': ['Homeoffice: Eine Frau sitzt in der Küche in einer Videokonferenz.', 'عمل من البيت: امرأة في اجتماع فيديو في المطبخ.', 'Working from home: a woman in a video meeting in her kitchen.'],
    'b2-l02': ['Im Nachrichtenstudio: Reporterin mit Mikrofon, Kamera und Zeitungen.', 'في استوديو الأخبار: مراسلة مع ميكروفون وكاميرا وصحف.', 'In a news studio: a reporter with a microphone, a camera and newspapers.'],
    'b2-l03': ['Eine Frau macht bei Sonnenaufgang Yoga auf dem Balkon.', 'امرأة تمارس اليوغا على الشرفة عند شروق الشمس.', 'A woman does yoga on the balcony at sunrise.'],
    'b2-l04': ['Gemüsebeete, Mülltonnen, Solaranlagen und Windräder in grüner Landschaft.', 'أحواض خضار وحاويات نفايات وألواح شمسية وتوربينات رياح في طبيعة خضراء.', 'Vegetable beds, recycling bins, solar panels and wind turbines in a green landscape.'],
    'b2-l05': ['Im Labor: ein Forscher am Mikroskop, ein Roboterarm und eine Kollegin mit Tablet.', 'في المختبر: باحث أمام المجهر وذراع آلية وزميلة مع جهاز لوحي.', 'In the lab: a researcher at the microscope, a robot arm and a colleague with a tablet.'],
    'b2-l06': ['Alte Häuser neben einer Baustelle mit Kran.', 'بيوت قديمة بجانب ورشة بناء فيها رافعة.', 'Old houses next to a building site with a crane.'],
    'b2-l07': ['Abendkurs: Erwachsene jeden Alters lernen zusammen.', 'دورة مسائية: كبار من كل الأعمار يتعلمون معًا.', 'An evening class: adults of all ages learn together.'],
    'b2-l08': ['Reklamation im Laden: Eine Kundin bringt einen Toaster zurück.', 'شكوى في المتجر: زبونة تعيد محمصة خبز.', 'A complaint in a shop: a customer returns a toaster.'],
    'b2-l09': ['Straßenfest: Nachbarn essen zusammen an einer langen Tafel.', 'عيد الحي: الجيران يأكلون معًا على مائدة طويلة.', 'A street party: neighbours eat together at a long table.'],
    'b2-l10': ['Eine Frau mit Aktentasche geht im Bürogebäude die Treppe hinauf.', 'امرأة تحمل حقيبة عمل تصعد الدرج في مبنى المكاتب.', 'A woman with a briefcase walks up the stairs in an office building.'],
    'b2-l11': ['Lesen auf der Wiese, daneben ein Hund, hinten steigt ein Drachen.', 'قراءة على العشب وبجانبها كلب وفي الخلف طائرة ورقية.', 'Reading in a meadow next to a dog, a kite flies in the background.'],
    'b2-l12': ['Jemand liest in einer alten Bibliothek, aus dem Buch steigen Bilder einer Geschichte auf.', 'شخص يقرأ في مكتبة قديمة وتخرج من الكتاب صور قصة.', 'Someone reads in an old library as pictures of a story rise from the book.'],
    'c1-l01': ['Besprechung: Ein Mann präsentiert am Flipchart vor dem Team.', 'اجتماع: رجل يقدّم عرضًا أمام الفريق عند اللوح.', 'A meeting: a man presents at a flip chart to the team.'],
    'c1-l02': ['Schreibtisch mit Fachbüchern, Notizen, Brille und Lampe, draußen die Universität.', 'مكتب عليه كتب علمية وملاحظات ونظارة ومصباح وفي الخارج الجامعة.', 'A desk with academic books, notes, glasses and a lamp, the university outside.'],
    'c1-l03': ['Containerhafen mit Schiff, Kränen und Güterzug.', 'ميناء حاويات فيه سفينة ورافعات وقطار بضائع.', 'A container port with a ship, cranes and a freight train.'],
    'c1-l04': ['Leerer Gerichtssaal mit der Waage der Justiz.', 'قاعة محكمة فارغة فيها ميزان العدالة.', 'An empty courtroom with the scales of justice.'],
    'c1-l05': ['Eine Person steht im Wald an einer Weggabelung.', 'شخص يقف عند مفترق طرق في الغابة.', 'A person stands at a fork in the path in the woods.'],
    'c1-l06': ['Kunstausstellung: Besucher vor abstrakten Bildern und einer Skulptur.', 'معرض فني: زوّار أمام لوحات تجريدية ومنحوتة.', 'An art exhibition: visitors in front of abstract paintings and a sculpture.'],
    'c1-l07': ['Podiumsdiskussion vor vielen Fahnen, das Publikum hört zu.', 'حلقة نقاش أمام أعلام كثيرة والجمهور يستمع.', 'A panel discussion in front of many flags, the audience listens.'],
    'c1-l08': ['Eine Ärztin spricht im Krankenhausflur mit einer älteren Frau.', 'طبيبة تتحدث مع سيدة مسنّة في ممر المستشفى.', 'A doctor talks to an elderly woman in a hospital corridor.'],
    'c1-l09': ['Vortrag über Vernetzung, das Publikum schreibt auf Laptops mit.', 'محاضرة عن الشبكات الرقمية والجمهور يدوّن على الحواسيب.', 'A talk about digital networks, the audience takes notes on laptops.'],
    'c1-l10': ['Museum: Zwei Besucher am Modell einer Kirche, dahinter Kerzen und alte Fotos.', 'متحف: زائران عند مجسّم كنيسة وخلفهما شموع وصور قديمة.', 'A museum: two visitors at a model of a church, candles and old photos behind them.'],
    'c1-l11': ['Ein Gespräch zu dritt: Die Frau in der Mitte vermittelt.', 'حديث بين ثلاثة: المرأة في الوسط تتوسّط بينهم.', 'A conversation between three people: the woman in the middle mediates.'],
    'c1-l12': ['Feier mit Freunden: Ein junger Mann hält eine Rede, an der Wand hängt eine Urkunde.', 'احتفال مع الأصدقاء: شاب يلقي كلمة وعلى الحائط شهادة.', 'A party with friends: a young man gives a speech, a certificate hangs on the wall.'],
  },
  niveau: {
    a1: ['Eine lange Treppe beginnt, davor stehen Schuhe und ein Rucksack.', 'بداية درج طويل وأمامه حذاء وحقيبة ظهر.', 'The start of a long staircase with shoes and a backpack in front.'],
    a2: ['Jemand fährt mit dem Rad an einem Wegweiser vorbei.', 'شخص يقود دراجة ويمرّ بجانب لافتة طريق.', 'Someone cycles past a signpost.'],
    b1: ['Menschen gehen über eine alte Brücke in die Stadt.', 'ناس يعبرون جسرًا قديمًا إلى المدينة.', 'People cross an old bridge into the town.'],
    b2: ['Eine Wanderin ist weit oben am Berg, unten liegt das Tal.', 'متنزّهة وصلت إلى أعلى الجبل والوادي في الأسفل.', 'A hiker high up on the mountain, the valley below.'],
    c1: ['Am Gipfel: Blick über die Wolken neben einer Fahne.', 'على القمة: منظر فوق الغيوم بجانب علم.', 'At the summit: a view above the clouds next to a flag.'],
  },
  bereich: {
    grammatik: ['Hände bauen aus Steinen und Zahnrädern ein Haus.', 'أيدٍ تبني بيتًا من المكعبات والتروس.', 'Hands build a house from blocks and cogs.'],
    wortschatz: ['Ein Karteikasten mit Bildkarten: Apfel, Haus, Fahrrad, Sonne.', 'صندوق بطاقات مصوّرة: تفاحة وبيت ودراجة وشمس.', 'A card box with picture cards: apple, house, bicycle, sun.'],
    lesen: ['Eine Frau liest am Fenster, draußen regnet es.', 'امرأة تقرأ عند النافذة والمطر يهطل في الخارج.', 'A woman reads at the window while it rains outside.'],
    hoeren: ['Eine Frau hört in der Bahn mit Kopfhörern zu.', 'امرأة تستمع بالسماعات في القطار.', 'A woman listens with headphones on the train.'],
    schreiben: ['Eine Hand schreibt mit dem Füller einen Brief.', 'يد تكتب رسالة بقلم حبر.', 'A hand writes a letter with a fountain pen.'],
    sprechen: ['Zwei Menschen unterhalten sich auf einer Parkbank.', 'شخصان يتحدثان على مقعد في الحديقة.', 'Two people chat on a park bench.'],
  },
  kultur: {
    a1: ['In der Bäckerei: Der Bäcker gibt einer Kundin eine Tüte mit Brot.', 'في المخبز: الخبّاز يعطي زبونة كيسًا فيه خبز.', 'In the bakery: the baker hands a customer a bag of bread.'],
    a2: ['Ein Weihnachtsmarkt am Abend mit Buden, Karussell und Lichtern.', 'سوق عيد الميلاد مساءً مع أكشاك ودوّامة خيل وأضواء.', 'A Christmas market in the evening with stalls, a carousel and lights.'],
    b1: ['Im Hof stehen Mülltonnen in verschiedenen Farben, daneben Fahrräder.', 'في الفناء حاويات نفايات بألوان مختلفة وبجانبها دراجات.', 'Bins in different colours in a courtyard, bicycles beside them.'],
    b2: ['Ein Biergarten unter Bäumen: Familien und Freunde sitzen an langen Tischen.', 'حديقة مطعم صيفية تحت الأشجار: عائلات وأصدقاء على طاولات طويلة.', 'A beer garden under trees: families and friends at long tables.'],
    c1: ['Besucher gehen in der gläsernen Kuppel des Reichstagsgebäudes nach oben.', 'زوّار يصعدون داخل القبة الزجاجية لمبنى الرايخستاغ.', 'Visitors walk up inside the glass dome of the Reichstag building.'],
  },
  spiel: {
    hive: ['Honigwaben mit Bienen und einem Honiglöffel.', 'أقراص عسل مع نحل وملعقة عسل.', 'Honeycomb with bees and a honey dipper.'],
    artikel: ['Drei Türen in Blau, Rot und Grün, davor eine Zielscheibe.', 'ثلاثة أبواب زرقاء وحمراء وخضراء وأمامها هدف.', 'Three doors in blue, red and green with a target in front.'],
    falling: ['Zettel fallen vom Himmel, ein Kind fängt sie mit dem Schirm.', 'أوراق تتساقط من السماء وطفل يلتقطها بالمظلة.', 'Slips of paper fall from the sky, a child catches them with an umbrella.'],
    connect: ['Eine Hand verbindet Holzscheiben mit einer leuchtenden Linie.', 'يد تصل أقراصًا خشبية بخط مضيء.', 'A hand connects wooden discs with a glowing line.'],
    stack: ['Eine Hand zieht einen Stein aus einem bunten Turm.', 'يد تسحب قطعة من برج ملوّن.', 'A hand pulls a block from a colourful tower.'],
  },
  werkzeug: {
    detektiv: ['Detektivmütze und Lupe mit blauem, rotem und grünem Etikett.', 'قبعة محقّق وعدسة مكبّرة مع بطاقات زرقاء وحمراء وخضراء.', 'A detective hat and a magnifying glass over blue, red and green tags.'],
    diktat: ['Eine Muschel und eine Feder, die eine Schallwelle aufschreibt.', 'صَدَفة وريشة تكتب موجة صوت.', 'A seashell and a quill writing down a sound wave.'],
    einstufung: ['Kompass auf einer Landkarte mit Stecknadeln.', 'بوصلة على خريطة عليها دبابيس.', 'A compass on a map with pins.'],
    fehlerheft: ['Ein Heft mit roten Korrekturen und einer Lupe.', 'دفتر فيه تصحيحات حمراء وعدسة مكبّرة.', 'A notebook with red corrections and a magnifying glass.'],
    mix: ['Eine Zeituhr neben einer Schale mit bunten Bonbons.', 'مؤقّت بجانب وعاء حلوى ملوّنة.', 'A timer next to a bowl of colourful sweets.'],
    niveautest: ['Klemmbrett mit Checkliste und Sanduhr.', 'لوح عليه قائمة مهام وساعة رملية.', 'A clipboard with a checklist and an hourglass.'],
    stolpersteine: ['Ein Wanderschuh vor einem kleinen Stein mit Fähnchen.', 'حذاء مشي أمام حجر صغير عليه راية.', 'A hiking shoe in front of a small stone with a flag.'],
    wiederholen: ['Ein Kartenstapel, um den zwei Pfeile kreisen.', 'رزمة بطاقات يدور حولها سهمان.', 'A stack of cards circled by two arrows.'],
    zertifikat: ['Eine Urkunde mit grüner Schleife und Medaille.', 'شهادة مع شريط أخضر وميدالية.', 'A certificate with a green ribbon and a medal.'],
  },
};
const alt = (a) => (a ? a[sprache === 'ar' ? 1 : sprache === 'en' ? 2 : 0] : '');

// art: 'kachel' (klein, oben in einer Karte) | 'banner' (Seitenkopf, lädt sofort) | 'neben' (neben Text)
export function foto(gruppe, name, art = 'kachel', cls = '') {
  const [w, hoch] = MASSE[gruppe], basis = `bilder/fotos/${gruppe}/${name}`, k = MIT_KLEIN[gruppe], sofort = art === 'banner';
  const img = h('img', { src: `${basis}${k && art === 'kachel' ? '-k' : ''}.webp`, width: w, height: hoch, loading: sofort ? 'eager' : 'lazy', decoding: 'async', alt: alt(FOTOS[gruppe]?.[name]) });
  if (k) { img.setAttribute('srcset', `${basis}-k.webp ${k}w, ${basis}.webp ${w}w`); img.setAttribute('sizes', gruppe === 'banner' ? '(min-width: 1100px) 1000px, 96vw' : art === 'kachel' ? '(min-width: 700px) 320px, 92vw' : '(min-width: 960px) 520px, 92vw'); }
  if (sofort) img.setAttribute('fetchpriority', 'high');
  return h('figure', { class: `bild bild-szene foto foto-${gruppe} ${art === 'banner' ? 'bild-banner ' : ''}${art === 'kachel' ? 'kachel-bild ' : ''}${cls}` }, img);
}
export const hatFoto = (gruppe, name) => !!FOTOS[gruppe]?.[name];
// Breites Bild als Seitenkopf: Fortschritt, Lernen, Profil, Spiele, Tests
export const bandKopf = (name, ...inhalt) => h('header', { class: 'band-kopf' }, foto('banner', name, 'banner'), h('div', { class: 'bk-text' }, inhalt));
// Seitenkopf mit kleinem Motiv: Lernwerkzeuge
export const werkzeugKopf = (name, ...inhalt) => h('header', { class: 'werkzeug-kopf' }, h('div', { class: 'sk-text' }, inhalt), foto('werkzeug', name, 'neben'));

// Kultur-Karte je Niveau: [Titel, Text]
export const KULTUR = {
  A1: ['Beim Bäcker', 'Brot und Brötchen kaufen viele Menschen in Deutschland frisch beim Bäcker. So bestellst du: „Guten Morgen! Zwei Brötchen, bitte.“'],
  A2: ['Auf dem Weihnachtsmarkt', 'Im Advent gibt es in vielen Städten Weihnachtsmärkte mit Lichtern, Lebkuchen und gebrannten Mandeln. Viele Leute treffen dort Freunde.'],
  B1: ['Müll trennen im Hof', 'In vielen Häusern stehen die Tonnen für Papier, Bioabfall, Verpackungen und Restmüll im Hof. Wer neu einzieht, fragt am besten die Nachbarn, was wohin gehört.'],
  B2: ['Im Biergarten', 'Im Sommer sitzt man unter Bäumen an langen Tischen, oft mit der ganzen Familie. In vielen bayerischen Biergärten darf man das Essen selbst mitbringen und kauft nur die Getränke – auch alkoholfreie.'],
  C1: ['In der Reichstagskuppel', 'Die gläserne Kuppel des Reichstagsgebäudes in Berlin steht Besuchern offen: Nach einer Anmeldung kann man kostenlos hinaufgehen und von oben in den Plenarsaal des Bundestags schauen.'],
};
