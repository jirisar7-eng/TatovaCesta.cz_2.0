// Jazyky pro národnosti žijící v ČR (Jiří 19. 12. 2026).
// Portál je primárně český; tato stránka dává základní informace
// (krize, dítě, první kroky, kontakt) v jazycích největších komunit
// v ČR. Překlady jsou orientační, právně závazné je české znění.

export interface LanguageInfo {
  code: string;
  nativeName: string;
  czechName: string;
  title: string;
  intro: string;
  crisisTitle: string;
  crisisText: string;
  childTitle: string;
  childText: string;
  stepsTitle: string;
  steps: string[];
  disclaimer: string;
  contactText: string;
  czechPortalNote: string;
}

export const LANGUAGES: LanguageInfo[] = [
  {
    code: 'cs', nativeName: 'Čeština', czechName: 'čeština',
    title: 'Pomoc pro rodiče v České republice',
    intro: 'Táta má právo je český portál pro rodiče po rozchodu. Pomáhá otcům i matkám najít informace, aby dítě mohlo mít bezpečný vztah k oběma rodičům.',
    crisisTitle: 'Jste v ohrožení?',
    crisisText: 'Pokud je někdo v bezprostředním ohrožení života nebo zdraví, volejte 112. Policie 158, záchranná služba 155, hasiči 150.',
    childTitle: 'Dítě potřebuje oba rodiče',
    childText: 'Rozchod je situace dospělých. Pro dítě je zásadní bezpečný vztah k oběma rodičům, pokud o něj oba dokážou řádně pečovat.',
    stepsTitle: 'První kroky',
    steps: ['Zajistěte bezpečí dítěte i sebe.', 'Zapisujte si důležité události a termíny.', 'Domlouvejte se písemně a klidně.', 'Vyhledejte právní nebo psychologickou pomoc včas.'],
    disclaimer: 'Informace na portálu nejsou právní poradenství a nenahrazují advokáta ani psychologa.',
    contactText: 'Napsat nám můžete přes stránku Kontakt. Odpovídáme česky; zprávu můžete napsat i ve svém jazyce, pokusíme se jí porozumět.',
    czechPortalNote: 'Celý portál je v češtině. Tato stránka shrnuje to nejdůležitější ve vašem jazyce.',
  },
  {
    code: 'uk', nativeName: 'Українська', czechName: 'ukrajinština',
    title: 'Допомога батькам у Чеській Республіці',
    intro: '«Тато має право» — чеський портал для батьків після розлучення. Він допомагає батькам і матерям знайти інформацію, щоб дитина могла мати безпечні стосунки з обома батьками.',
    crisisTitle: 'Ви в небезпеці?',
    crisisText: 'Якщо життю або здоров’ю когось загрожує безпосередня небезпека, телефонуйте 112. Поліція 158, швидка допомога 155, пожежники 150.',
    childTitle: 'Дитині потрібні обоє батьків',
    childText: 'Розлучення — це справа дорослих. Для дитини важливо мати безпечні стосунки з обома батьками, якщо обоє можуть належно про неї дбати.',
    stepsTitle: 'Перші кроки',
    steps: ['Подбайте про безпеку дитини і власну безпеку.', 'Записуйте важливі події та дати.', 'Домовляйтеся письмово і спокійно.', 'Вчасно зверніться по юридичну або психологічну допомогу.'],
    disclaimer: 'Інформація на порталі не є юридичною консультацією і не замінює адвоката чи психолога.',
    contactText: 'Написати нам можна через сторінку «Контакт». Ми відповідаємо чеською; повідомлення можна написати і вашою мовою — ми спробуємо його зрозуміти.',
    czechPortalNote: 'Весь портал — чеською мовою. Ця сторінка підсумовує найважливіше вашою мовою.',
  },
  {
    code: 'sk', nativeName: 'Slovenčina', czechName: 'slovenština',
    title: 'Pomoc pre rodičov v Českej republike',
    intro: 'Táta má právo je český portál pre rodičov po rozchode. Pomáha otcom aj matkám nájsť informácie, aby dieťa mohlo mať bezpečný vzťah k obom rodičom.',
    crisisTitle: 'Ste v ohrození?',
    crisisText: 'Ak je niekto v bezprostrednom ohrození života alebo zdravia, volajte 112. Polícia 158, záchranná služba 155, hasiči 150.',
    childTitle: 'Dieťa potrebuje oboch rodičov',
    childText: 'Rozchod je situácia dospelých. Pre dieťa je zásadné mať bezpečný vzťah k obom rodičom, ak sa oň obaja dokážu riadne starať.',
    stepsTitle: 'Prvé kroky',
    steps: ['Zaistite bezpečie dieťaťa aj seba.', 'Zapisujte si dôležité udalosti a termíny.', 'Dohodnite sa písomne a pokojne.', 'Včas vyhľadajte právnu alebo psychologickú pomoc.'],
    disclaimer: 'Informácie na portáli nie sú právnym poradenstvom a nenahrádzajú advokáta ani psychológa.',
    contactText: 'Napísať nám môžete cez stránku Kontakt. Odpovedáme po česky; správu môžete napísať aj vo svojom jazyku.',
    czechPortalNote: 'Celý portál je v češtine. Táto stránka zhrňuje to najdôležitejšie vo vašom jazyku.',
  },
  {
    code: 'vi', nativeName: 'Tiếng Việt', czechName: 'vietnamština',
    title: 'Hỗ trợ cha mẹ tại Cộng hòa Séc',
    intro: 'Táta má právo là cổng thông tin của Séc dành cho cha mẹ sau khi chia tay. Cổng giúp các ông bố và bà mẹ tìm thông tin để trẻ có mối quan hệ an toàn với cả cha và mẹ.',
    crisisTitle: 'Bạn đang gặp nguy hiểm?',
    crisisText: 'Nếu tính mạng hoặc sức khỏe của ai đó bị đe dọa trực tiếp, hãy gọi 112. Cảnh sát 158, cấp cứu 155, cứu hỏa 150.',
    childTitle: 'Trẻ cần cả cha và mẹ',
    childText: 'Chia tay là chuyện của người lớn. Điều quan trọng đối với trẻ là có mối quan hệ an toàn với cả cha và mẹ, nếu cả hai đều có thể chăm sóc trẻ chu đáo.',
    stepsTitle: 'Những bước đầu tiên',
    steps: ['Đảm bảo an toàn cho trẻ và cho chính bạn.', 'Ghi lại các sự kiện và thời hạn quan trọng.', 'Thỏa thuận bằng văn bản và bình tĩnh.', 'Tìm sự giúp đỡ pháp lý hoặc tâm lý kịp thời.'],
    disclaimer: 'Thông tin trên cổng không phải là tư vấn pháp lý và không thay thế luật sư hay nhà tâm lý.',
    contactText: 'Bạn có thể viết cho chúng tôi qua trang Liên hệ. Chúng tôi trả lời bằng tiếng Séc; bạn có thể viết bằng ngôn ngữ của mình, chúng tôi sẽ cố gắng hiểu.',
    czechPortalNote: 'Toàn bộ cổng thông tin bằng tiếng Séc. Trang này tóm tắt những điều quan trọng nhất bằng ngôn ngữ của bạn.',
  },
  {
    code: 'ru', nativeName: 'Русский', czechName: 'ruština',
    title: 'Помощь родителям в Чешской Республике',
    intro: '«Папа имеет право» — чешский портал для родителей после расставания. Он помогает отцам и матерям найти информацию, чтобы у ребёнка были безопасные отношения с обоими родителями.',
    crisisTitle: 'Вы в опасности?',
    crisisText: 'Если жизни или здоровью кого-либо угрожает непосредственная опасность, звоните 112. Полиция 158, скорая помощь 155, пожарные 150.',
    childTitle: 'Ребёнку нужны оба родителя',
    childText: 'Расставание — это ситуация взрослых. Для ребёнка важно иметь безопасные отношения с обоими родителями, если оба могут надлежащим образом о нём заботиться.',
    stepsTitle: 'Первые шаги',
    steps: ['Обеспечьте безопасность ребёнка и свою.', 'Записывайте важные события и сроки.', 'Договаривайтесь письменно и спокойно.', 'Вовремя обратитесь за юридической или психологической помощью.'],
    disclaimer: 'Информация на портале не является юридической консультацией и не заменяет адвоката или психолога.',
    contactText: 'Написать нам можно через страницу «Контакт». Мы отвечаем по-чешски; сообщение можно написать и на вашем языке — мы постараемся его понять.',
    czechPortalNote: 'Весь портал — на чешском языке. Эта страница кратко излагает самое важное на вашем языке.',
  },
  {
    code: 'pl', nativeName: 'Polski', czechName: 'polština',
    title: 'Pomoc dla rodziców w Republice Czeskiej',
    intro: 'Táta má právo to czeski portal dla rodziców po rozstaniu. Pomaga ojcom i matkom znaleźć informacje, aby dziecko mogło mieć bezpieczną relację z obojgiem rodziców.',
    crisisTitle: 'Jesteś w niebezpieczeństwie?',
    crisisText: 'Jeśli czyjeś życie lub zdrowie jest bezpośrednio zagrożone, zadzwoń pod 112. Policja 158, pogotowie 155, straż pożarna 150.',
    childTitle: 'Dziecko potrzebuje obojga rodziców',
    childText: 'Rozstanie to sprawa dorosłych. Dla dziecka ważne jest, aby miało bezpieczną relację z obojgiem rodziców, jeśli oboje potrafią się nim należycie opiekować.',
    stepsTitle: 'Pierwsze kroki',
    steps: ['Zadbaj o bezpieczeństwo dziecka i swoje.', 'Zapisuj ważne wydarzenia i terminy.', 'Ustalajcie wszystko na piśmie i spokojnie.', 'W porę poszukaj pomocy prawnej lub psychologicznej.'],
    disclaimer: 'Informacje na portalu nie są poradą prawną i nie zastępują adwokata ani psychologa.',
    contactText: 'Możesz napisać do nas przez stronę Kontakt. Odpowiadamy po czesku; wiadomość możesz napisać też w swoim języku.',
    czechPortalNote: 'Cały portal jest w języku czeskim. Ta strona podsumowuje najważniejsze informacje w Twoim języku.',
  },
  {
    code: 'de', nativeName: 'Deutsch', czechName: 'němčina',
    title: 'Hilfe für Eltern in der Tschechischen Republik',
    intro: 'Táta má právo ist ein tschechisches Portal für Eltern nach einer Trennung. Es hilft Vätern und Müttern, Informationen zu finden, damit das Kind eine sichere Beziehung zu beiden Eltern haben kann.',
    crisisTitle: 'Sind Sie in Gefahr?',
    crisisText: 'Wenn Leben oder Gesundheit einer Person unmittelbar bedroht sind, rufen Sie 112 an. Polizei 158, Rettungsdienst 155, Feuerwehr 150.',
    childTitle: 'Ein Kind braucht beide Eltern',
    childText: 'Eine Trennung ist eine Angelegenheit der Erwachsenen. Für das Kind ist eine sichere Beziehung zu beiden Eltern wichtig, wenn beide gut für es sorgen können.',
    stepsTitle: 'Erste Schritte',
    steps: ['Sorgen Sie für die Sicherheit des Kindes und Ihre eigene.', 'Notieren Sie wichtige Ereignisse und Termine.', 'Treffen Sie Absprachen schriftlich und ruhig.', 'Suchen Sie rechtzeitig rechtliche oder psychologische Hilfe.'],
    disclaimer: 'Die Informationen auf dem Portal sind keine Rechtsberatung und ersetzen keinen Anwalt oder Psychologen.',
    contactText: 'Sie können uns über die Seite Kontakt schreiben. Wir antworten auf Tschechisch; Sie können auch in Ihrer Sprache schreiben.',
    czechPortalNote: 'Das ganze Portal ist auf Tschechisch. Diese Seite fasst das Wichtigste in Ihrer Sprache zusammen.',
  },
  {
    code: 'en', nativeName: 'English', czechName: 'angličtina',
    title: 'Help for parents in the Czech Republic',
    intro: 'Táta má právo (Dad Has Rights) is a Czech portal for parents after a separation. It helps fathers and mothers find information so that a child can have a safe relationship with both parents.',
    crisisTitle: 'Are you in danger?',
    crisisText: 'If someone’s life or health is in immediate danger, call 112. Police 158, ambulance 155, fire brigade 150.',
    childTitle: 'A child needs both parents',
    childText: 'Separation is an adult situation. What matters for the child is a safe relationship with both parents, if both can care for the child properly.',
    stepsTitle: 'First steps',
    steps: ['Keep your child and yourself safe.', 'Write down important events and deadlines.', 'Agree things in writing and calmly.', 'Seek legal or psychological help in good time.'],
    disclaimer: 'Information on this portal is not legal advice and does not replace a lawyer or a psychologist.',
    contactText: 'You can write to us via the Contact page. We reply in Czech; you may write in your own language and we will try to understand.',
    czechPortalNote: 'The whole portal is in Czech. This page summarises the essentials in your language.',
  },
  {
    code: 'ro', nativeName: 'Română', czechName: 'rumunština',
    title: 'Ajutor pentru părinți în Republica Cehă',
    intro: 'Táta má právo este un portal ceh pentru părinți după despărțire. Ajută tații și mamele să găsească informații, pentru ca copilul să aibă o relație sigură cu ambii părinți.',
    crisisTitle: 'Sunteți în pericol?',
    crisisText: 'Dacă viața sau sănătatea cuiva este în pericol imediat, sunați la 112. Poliția 158, ambulanța 155, pompierii 150.',
    childTitle: 'Copilul are nevoie de ambii părinți',
    childText: 'Despărțirea este o situație a adulților. Pentru copil este important să aibă o relație sigură cu ambii părinți, dacă amândoi pot avea grijă de el în mod corespunzător.',
    stepsTitle: 'Primii pași',
    steps: ['Asigurați siguranța copilului și a dumneavoastră.', 'Notați evenimentele și termenele importante.', 'Stabiliți lucrurile în scris și cu calm.', 'Căutați la timp ajutor juridic sau psihologic.'],
    disclaimer: 'Informațiile de pe portal nu reprezintă consultanță juridică și nu înlocuiesc un avocat sau un psiholog.',
    contactText: 'Ne puteți scrie prin pagina Contact. Răspundem în cehă; puteți scrie și în limba dumneavoastră.',
    czechPortalNote: 'Întregul portal este în limba cehă. Această pagină rezumă esențialul în limba dumneavoastră.',
  },
  {
    code: 'bg', nativeName: 'Български', czechName: 'bulharština',
    title: 'Помощ за родители в Чешката република',
    intro: 'Táta má právo е чешки портал за родители след раздяла. Помага на бащи и майки да намерят информация, за да може детето да има сигурна връзка с двамата родители.',
    crisisTitle: 'В опасност ли сте?',
    crisisText: 'Ако животът или здравето на някого е в непосредствена опасност, обадете се на 112. Полиция 158, бърза помощ 155, пожарна 150.',
    childTitle: 'Детето се нуждае и от двамата родители',
    childText: 'Раздялата е ситуация на възрастните. За детето е важно да има сигурна връзка с двамата родители, ако и двамата могат да се грижат добре за него.',
    stepsTitle: 'Първи стъпки',
    steps: ['Осигурете безопасността на детето и своята.', 'Записвайте важните събития и срокове.', 'Договаряйте се писмено и спокойно.', 'Потърсете навреме правна или психологическа помощ.'],
    disclaimer: 'Информацията в портала не е правна консултация и не замества адвокат или психолог.',
    contactText: 'Можете да ни пишете през страницата Контакт. Отговаряме на чешки; можете да пишете и на вашия език.',
    czechPortalNote: 'Целият портал е на чешки език. Тази страница обобщава най-важното на вашия език.',
  },
  {
    code: 'hu', nativeName: 'Magyar', czechName: 'maďarština',
    title: 'Segítség szülőknek a Cseh Köztársaságban',
    intro: 'A Táta má právo cseh portál a különválás utáni szülők számára. Segít az apáknak és anyáknak információt találni, hogy a gyermeknek biztonságos kapcsolata lehessen mindkét szülővel.',
    crisisTitle: 'Veszélyben van?',
    crisisText: 'Ha valakinek az élete vagy egészsége közvetlen veszélyben van, hívja a 112-t. Rendőrség 158, mentők 155, tűzoltók 150.',
    childTitle: 'A gyermeknek mindkét szülőre szüksége van',
    childText: 'A különválás a felnőttek helyzete. A gyermek számára fontos a biztonságos kapcsolat mindkét szülővel, ha mindketten megfelelően tudnak gondoskodni róla.',
    stepsTitle: 'Első lépések',
    steps: ['Gondoskodjon a gyermek és a saját biztonságáról.', 'Jegyezze fel a fontos eseményeket és határidőket.', 'Írásban és nyugodtan állapodjanak meg.', 'Időben kérjen jogi vagy pszichológiai segítséget.'],
    disclaimer: 'A portálon található információ nem jogi tanácsadás, és nem helyettesíti az ügyvédet vagy a pszichológust.',
    contactText: 'A Kapcsolat oldalon írhat nekünk. Csehül válaszolunk; a saját nyelvén is írhat.',
    czechPortalNote: 'Az egész portál cseh nyelvű. Ez az oldal az Ön nyelvén foglalja össze a legfontosabbakat.',
  },
  {
    code: 'mn', nativeName: 'Монгол', czechName: 'mongolština',
    title: 'Чех улсад эцэг эхчүүдэд зориулсан тусламж',
    intro: 'Táta má právo бол салсны дараах эцэг эхчүүдэд зориулсан чех портал юм. Хүүхэд эцэг, эх хоёртойгоо аюулгүй харилцаатай байхад нь туслах мэдээллийг аав, ээжүүдэд олоход тусалдаг.',
    crisisTitle: 'Та аюулд байна уу?',
    crisisText: 'Хэн нэгний амь нас, эрүүл мэнд шууд аюулд орсон бол 112 руу залгана уу. Цагдаа 158, түргэн тусламж 155, гал түймрийн алба 150.',
    childTitle: 'Хүүхдэд эцэг эх хоёулаа хэрэгтэй',
    childText: 'Салалт бол насанд хүрэгчдийн асуудал. Хоёулаа хүүхдээ сайн асрах боломжтой бол хүүхдэд эцэг эх хоёртойгоо аюулгүй харилцаатай байх нь чухал.',
    stepsTitle: 'Эхний алхмууд',
    steps: ['Хүүхдийн болон өөрийнхөө аюулгүй байдлыг хангана уу.', 'Чухал үйл явдал, хугацааг тэмдэглэнэ үү.', 'Бичгээр, тайвнаар тохиролцоорой.', 'Хууль эрх зүйн болон сэтгэл зүйн тусламжийг цаг тухайд нь аваарай.'],
    disclaimer: 'Портал дахь мэдээлэл нь хууль зүйн зөвлөгөө биш бөгөөд өмгөөлөгч, сэтгэл зүйчийг орлохгүй.',
    contactText: 'Холбоо барих хуудсаар бидэнд бичиж болно. Бид чех хэлээр хариулдаг; та өөрийн хэлээр бичиж болно.',
    czechPortalNote: 'Портал бүхэлдээ чех хэл дээр. Энэ хуудас хамгийн чухал зүйлийг таны хэлээр товчлон харуулна.',
  },
];

export const LANGUAGE_STORAGE_KEY = 'tata-language';

export function getLanguage(code: string | null | undefined): LanguageInfo {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}
