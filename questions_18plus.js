(function () {
  "use strict";
  if (!Array.isArray(window.TOP5_QUESTIONS)) {
    window.TOP5_QUESTIONS = [];
  }

  const QUESTIONS_18PLUS = [
    // ===== 18+ ITAL & STAT (25) — objektív, forrásolt rangsorok =====
    { id: 106, cat: "plus18", nsfw: true, q: "A világ 5 legértékesebb nemzetközi sörmárkája", note: "Brand Finance 2026 (kínai márkák nélkül)", items: [
      { a: "Corona Extra", d: "13,9 Mrd $" }, { a: "Heineken", d: "13,8 Mrd $" }, { a: "Modelo Especial", d: "8,0 Mrd $" }, { a: "Budweiser", d: "7,7 Mrd $" }, { a: "Asahi", d: "7. összesített" }
    ]},
    { id: 107, cat: "plus18", nsfw: true, q: "A világ 5 legnagyobb sörgyártó konszernje", note: "BarthHaas (kínai konszern nélkül)", items: [
      { a: "AB InBev", d: "~480–495M hl" }, { a: "Heineken N.V.", d: "~235–240M hl" }, { a: "Carlsberg Group", d: "~100M hl" }, { a: "Molson Coors", d: "~75–80M hl" }, { a: "Asahi Group", d: "~63–65M hl" }
    ]},
    { id: 108, cat: "plus18", nsfw: true, q: "A világ 5 legtöbb sört ivó országa egy főre vetítve", note: "Kirin Holdings jelentés", items: [
      { a: "Csehország", d: "~148,8 l/év" }, { a: "Litvánia", d: "~110,6 l/év" }, { a: "Ausztria", d: "~104,6 l/év" }, { a: "Írország", d: "~99,0 l/év" }, { a: "Horvátország", d: "~95,1 l/év" }
    ]},
    { id: 109, cat: "plus18", nsfw: true, q: "A világ 5 legnagyobb sörtermelő országa", note: "BarthHaas, 2025/26", items: [
      { a: "Kína", d: "~353M hl" }, { a: "Egyesült Államok", d: "~175M hl" }, { a: "Brazília", d: "~149M hl" }, { a: "Mexikó", d: "~142M hl" }, { a: "Németország", d: "~79M hl" }
    ]},
    { id: 110, cat: "plus18", nsfw: true, q: "5 európai ország a legmagasabb alkoholfogyasztással", note: "WHO, tiszta alkohol / fő / év (15+)", items: [
      { a: "Románia", d: "~17,1 l/év" }, { a: "Grúzia", d: "~14,4 l/év" }, { a: "Lettország", d: "~14,2 l/év" }, { a: "Csehország", d: "~13,5 l/év" }, { a: "Moldova", d: "~13,0 l/év" }
    ]},
    { id: 111, cat: "plus18", nsfw: true, q: "A világ 5 legnagyobb bortermelő országa", note: "OIV becslés, 2026", items: [
      { a: "Olaszország", d: "~41,0M hl" }, { a: "Franciaország", d: "~36,5M hl" }, { a: "Spanyolország", d: "~32,6M hl" }, { a: "Egyesült Államok", d: "~19,0M hl" }, { a: "Dél-Afrika", d: "~11,3M hl" }
    ]},
    { id: 112, cat: "plus18", nsfw: true, q: "A világ 5 legtöbb bort ivó országa egy főre vetítve", note: "OIV, 15+ éves lakosság", items: [
      { a: "Portugália", d: "~62,0 l/év" }, { a: "Franciaország", d: "~39,7 l/év" }, { a: "Olaszország", d: "~38,6 l/év" }, { a: "Svájc", d: "~30,7 l/év" }, { a: "Ausztria", d: "~30,4 l/év" }
    ]},
    { id: 113, cat: "plus18", nsfw: true, q: "Magyarország 5 legnagyobb borvidéke termőterület szerint", note: "HNT / HEGYIR", items: [
      { a: "Kunsági borvidék", d: "~21–22e ha" }, { a: "Mátrai borvidék", d: "~5,5–6e+ ha" }, { a: "Egri borvidék", d: "~5,0–5,5e ha" }, { a: "Tokaji borvidék", d: "~5,1–5,2e ha" }, { a: "Balatonboglári borvidék", d: "5. hely" }
    ]},
    { id: 114, cat: "plus18", nsfw: true, q: "Az EU 5 legnagyobb sörtermelő országa", note: "Eurostat, 2025-ös adatok (2026)", items: [
      { a: "Németország", d: "7,4 Mrd l (21,6%)" }, { a: "Spanyolország", d: "5,3 Mrd l (15,5%)" }, { a: "Lengyelország", d: "3,5 Mrd l (10,2%)" }, { a: "Hollandia", d: "2,4 Mrd l (6,9%)" }, { a: "Franciaország", d: "2,1 Mrd l (6,0%)" }
    ]},
    { id: 115, cat: "plus18", nsfw: true, q: "A világ 5 legértékesebb nyugati szeszesital-márkája", note: "Brand Finance, 2026 (ázsiai italok nélkül)", items: [
      { a: "Jack Daniel's", d: "4,1 Mrd $" }, { a: "Hennessy", d: "3,8 Mrd $" }, { a: "Bacardi", d: "3,4 Mrd $" }, { a: "Johnnie Walker", d: "2,8 Mrd $" }, { a: "Crown Royal", d: "2,7 Mrd $" }
    ]},
    { id: 116, cat: "plus18", nsfw: true, q: "Az 5 legtöbbet eladott nemzetközi szeszesital-márka", note: "Drinks International (helyi ázsiaiak nélkül)", items: [
      { a: "Smirnoff (vodka)", d: "~23–26M láda" }, { a: "Johnnie Walker (whisky)", d: "~18–21M láda" }, { a: "Bacardi (rum)", d: "~17–19M láda" }, { a: "Jack Daniel's (whisky)", d: "~13–15M láda" }, { a: "Absolut (vodka)", d: "~11–13M láda" }
    ]},
    { id: 117, cat: "plus18", nsfw: true, q: "Az 5 legnépszerűbb klasszikus koktél a világ bárjaiban", note: "Drinks International, 2026", items: [
      { a: "Negroni", d: "1. hely" }, { a: "Margarita", d: "2. hely" }, { a: "Old Fashioned", d: "3. hely" }, { a: "Dry Martini", d: "4. hely" }, { a: "Espresso Martini", d: "5. hely" }
    ]},
    { id: 118, cat: "plus18", nsfw: true, q: "5 ismert ital alkoholtartalom szerint csökkenő sorrendben", note: "Tipikus ABV-értékek", items: [
      { a: "Abszint", d: "~70% ABV" }, { a: "Házi pálinka", d: "~50% ABV" }, { a: "Vodka / Whisky / Gin", d: "~40% ABV" }, { a: "Bor", d: "~12–14% ABV" }, { a: "Sör", d: "~4,5–5% ABV" }
    ]},
    { id: 119, cat: "plus18", nsfw: true, q: "Az 5 klasszikus magyar fröccs bortartalom szerint (csökkenő)", note: "Arányok szerint", items: [
      { a: "Nagyfröccs", d: "2:1 (66,7% bor)" }, { a: "Házmester", d: "3:2 (60% bor)" }, { a: "Kisfröccs", d: "1:1 (50% bor)" }, { a: "Viceházmester", d: "2:3 (40% bor)" }, { a: "Hosszúlépés", d: "1:2 (33,3% bor)" }
    ]},
    { id: 120, cat: "plus18", nsfw: true, q: "A világ 5 legnagyobb szeszesital-cége árbevétel szerint", note: "Sörcégek nélkül, 2025/26", items: [
      { a: "Diageo", d: "Johnnie Walker, Smirnoff" }, { a: "Pernod Ricard", d: "Absolut, Jameson" }, { a: "LVMH (Moët Hennessy)", d: "Hennessy, Moët" }, { a: "Brown-Forman", d: "Jack Daniel's" }, { a: "Campari Group", d: "Campari, Aperol" }
    ]},
    { id: 121, cat: "plus18", nsfw: true, q: "Az 5 legnagyobb bevételű 18+ (R-besorolású) film", note: "The Numbers, 2026", items: [
      { a: "The Odyssey (2026)", d: "~1,81 Mrd $" }, { a: "Deadpool & Wolverine (2024)", d: "~1,34 Mrd $" }, { a: "Joker (2019)", d: "~1,08 Mrd $" }, { a: "Oppenheimer (2023)", d: "~976M $" }, { a: "Demon Slayer: Infinity Castle", d: "~793M $" }
    ]},
    { id: 122, cat: "plus18", nsfw: true, q: "Az 5 legnagyobb bevételű 18+ (R-besorolású) horrorfilm", note: "Világszinten, PG-13 nélkül", items: [
      { a: "Az / It (2017)", d: "~720M $" }, { a: "Démonok között: Utolsó rítusok", d: "~499M $" }, { a: "Az – Második fejezet (2019)", d: "~473M $" }, { a: "Az ördögűző (1973)", d: "~431M $" }, { a: "Az apáca (2018)", d: "~366M $" }
    ]},
    { id: 123, cat: "plus18", nsfw: true, q: "Az 5 legnagyobb bevételű 18+ (R-besorolású) vígjáték", note: "Akció-vígjátékok nélkül", items: [
      { a: "Másnaposok 2. (2011)", d: "~587M $" }, { a: "Ted (2012)", d: "~549M $" }, { a: "Másnaposok (2009)", d: "~469M $" }, { a: "Másnaposok 3. (2013)", d: "~362M $" }, { a: "22 Jump Street (2014)", d: "~331M $" }
    ]},
    { id: 124, cat: "plus18", nsfw: true, q: "A világ 5 legtöbbet letöltött társkereső appja", note: "AppTweak, 2025/26", items: [
      { a: "Tinder", d: "1. hely" }, { a: "Bumble", d: "2. hely" }, { a: "Hinge", d: "3. hely" }, { a: "Badoo", d: "4. hely" }, { a: "Boo", d: "5. hely" }
    ]},
    { id: 125, cat: "plus18", nsfw: true, q: "A világ 5 leglátogatottabb felnőtt weboldala", note: "Similarweb, 2025/26", items: [
      { a: "Pornhub", d: "1. hely" }, { a: "XVideos", d: "2. hely" }, { a: "xHamster", d: "3. hely" }, { a: "OnlyFans", d: "4. hely" }, { a: "XNXX", d: "5. hely" }
    ]},
    { id: 126, cat: "plus18", nsfw: true, q: "A világ 5 legnagyobb tőzsdei dohánycége árbevétel szerint", note: "Kínai állami monopólium nélkül", items: [
      { a: "British American Tobacco", d: "~65,8 Mrd $" }, { a: "Philip Morris International", d: "~43,1 Mrd $" }, { a: "Imperial Brands", d: "~42–49 Mrd $" }, { a: "Japan Tobacco", d: "~24 Mrd $" }, { a: "Altria Group", d: "~22 Mrd $" }
    ]},
    { id: 127, cat: "plus18", nsfw: true, q: "Európa 5 legmagasabb dohányzási arányú országa", note: "WHO / Eurostat, felnőttek (15+)", items: [
      { a: "Szerbia", d: "~40%" }, { a: "Bulgária", d: "~37–40%" }, { a: "Bosznia-Hercegovina", d: "~36–37%" }, { a: "Horvátország", d: "~35–37%" }, { a: "Görögország", d: "~33–36%" }
    ]},
    { id: 128, cat: "plus18", nsfw: true, q: "A világ 5 legnagyobb kaszinója játékterület szerint", note: "Játékterem alapterülete", items: [
      { a: "WinStar World Casino (USA)", d: "~600e ft²" }, { a: "The Venetian Macao (Makaó)", d: "~546e ft²" }, { a: "Wynn Palace (Makaó)", d: "~424e ft²" }, { a: "City of Dreams (Makaó)", d: "~420e ft²" }, { a: "Foxwoods Resort Casino (USA)", d: "~344e ft²" }
    ]},
    { id: 129, cat: "plus18", nsfw: true, q: "5 népszerű európai zenei fesztivál összlátogató szerint", note: "Többnapi összesítés", items: [
      { a: "Glastonbury (UK)", d: "~700e összlátogató" }, { a: "Sziget Fesztivál (HU)", d: "~400–430e" }, { a: "Tomorrowland (BE)", d: "~400e" }, { a: "Rock am Ring (DE)", d: "~270e (3 nap)" }, { a: "Exit Fesztivál (RS)", d: "~180–200e" }
    ]},
    { id: 130, cat: "plus18", nsfw: true, q: "5 híres extrém erős szeszesital alkoholfok szerint", note: "Kereskedelmi / ismert ABV", items: [
      { a: "Spirytus Rektyfikowany", d: "~96% ABV" }, { a: "Everclear 190", d: "95% ABV" }, { a: "Balkan 176 Vodka", d: "88% ABV" }, { a: "Stroh 80", d: "80% ABV" }, { a: "Bacardi 151", d: "75,5% ABV" }
    ]}
  ];

  window.TOP5_QUESTIONS.push(...QUESTIONS_18PLUS);
})();
