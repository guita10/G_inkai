/* dados.js — o CONTRATO do site novo. Tudo o que o site diz e mostra vive aqui:
   textos (EN e PT), a lista de obras, os projetos, o percurso, os formatos de
   comissao e o merch. As tres paginas leem este ficheiro; ja nao ha copias
   para manter iguais.

   Copiado a 15 Nov 2026 do CONFIG do index.html e do loja.html do site atual,
   por script, sem tocar numa palavra. O que e novo esta marcado com "NOVO".

   As regras do CLAUDE.md, seccao 9, valem aqui tal e qual: fan art nunca se
   vende, nenhuma localizacao, nenhum preco de comissao, nada inventado, EN e
   PT sempre a par, nenhum travessao longo no texto. */
window.CONFIG = {
  artistName: "Guita_Ink",
  realName: "Frederico Guita",
  email: "frederico@guitaink.com",
  instagram: "https://www.instagram.com/guita_ink",
  /* os links do fundo da pagina, alem do Instagram */
  otherLinks: [
    { label: "Webtoon", url: "https://www.webtoons.com/en/canvas/survival-of-kings/list?title_no=1055635" },
    { label: "PAMP", url: "https://www.instagram.com/premiosanimemangaportugal/" }
  ],

  /* ---------- COMISSOES ---------- sem precos, nunca (CLAUDE.md 9.4) */
  commissionsOpen: true,
  tiers: [
    { key: "headshot", handle: "commission-headshot-bust" },
    { key: "half", handle: "commission-half-body" },
    { key: "full", handle: "commission-full-body" },
    { key: "sheet", handle: "commission-character-sheet" }
  ],
  /* so no site novo: as pecas que mostram o que e cada formato (so originais) */
  exemplos: {
    headshot: [{ src: "images/geisha.jpg", label: "Geisha" }],
    half: [{ src: "images/the-witch.jpg", label: "The Witch" }],
    full: [{ src: "images/angela.jpg", label: "Angela" }],
    sheet: [{ src: "images/sheet-arti.jpg", label: "Arti, Survival of Kings" }]
  },

  /* ---------- A LOJA ----------
     shopOpen:false = "Abre em breve": os produtos veem-se, mas sem preco, sem
     tamanho, sem botao de compra e sem cesto. Abre-se com true no index.html e
     no loja.html da raiz, e a seguir node novo/tools/copia-dados.cjs. */
  shopOpen: false,
  shop: "https://xqms3c-zk.myshopify.com",
  shopDrop: "Drop 01",
  merchCollection: "merch-guita_ink",
  livroReclamacoes: "https://www.livroreclamacoes.pt/Inicio/",
  /* hold:true = existe no Shopify mas nao esta publicado: nao aparece.
     variants = os IDs do Shopify por ordem cartesiana das opts (a ultima opcao
     muda mais depressa). Sao copias: se a Printful voltar a sincronizar um
     produto, e preciso ir busca-los outra vez. */
  merch: [
    { key: "tee", price: "30", unit: "€", from: false, handle: "t-shirt-drop-01", plate: "衣", src: "images/merch/tshirt.jpg", w: 800, h: 800, foto: "tshirt-{design}-{colour}", opts: [{ k: "design", v: ["Queen", "Monk", "Sumo"] }, { k: "colour", v: ["Black", "White"] }, { k: "size", v: ["S", "M", "L", "XL"], pick: true }],
      variants: ["60968526479694", "60968526512462", "60968526545230", "60968526577998", "60968526610766", "60968526643534",
        "60968526676302", "60968526709070", "60968526741838", "60968526774606", "60968526807374", "60968526840142",
        "60968526872910", "60968526905678", "60968526938446", "60968526971214", "60968527003982", "60968527036750",
        "60968527069518", "60968527102286", "60968527135054", "60968527167822", "60968527200590", "60968527233358"] },
    { key: "hoodie", price: "45", unit: "€", from: false, handle: "hoodie-drop-01", plate: "帽", src: "images/merch/hoodie.jpg", w: 800, h: 800, foto: "hoodie-{design}-{colour}", opts: [{ k: "design", v: ["Queen", "Monk", "Sumo"] }, { k: "colour", v: ["Black", "White"] }, { k: "size", v: ["S", "M", "L", "XL"], pick: true }],
      variants: ["60968527331662", "60968527364430", "60968527397198", "60968527429966", "60968527462734", "60968527495502",
        "60968527528270", "60968527561038", "60968527593806", "60968527626574", "60968527659342", "60968527692110",
        "60968527724878", "60968527757646", "60968527790414", "60968527823182", "60968527855950", "60968527888718",
        "60968527921486", "60968527954254", "60968527987022", "60968528019790", "60968528052558", "60968528085326"] },
    { key: "print", price: "18", unit: "€", from: false, handle: "art-print-drop-01", plate: "版", src: "images/merch/print.jpg", w: 800, h: 800, foto: "print-{design}", opts: [{ k: "design", v: ["OC 01", "OC 02", "OC 03"] }, { k: "size", v: ["A4"] }],
      variants: ["60968458518862", "60968458551630", "60968458584398"] },
    { key: "limited", price: "45", unit: "€", from: false, handle: "limited-edition-a3-drop-01", plate: "限", hold: true },
    { key: "sticker", price: "4", unit: "€", from: false, handle: "stickers-drop-01", plate: "貼", src: "images/merch/stickers.jpg", w: 800, h: 800, foto: "sticker-{design}", opts: [{ k: "design", v: ["Queen", "Monk", "Sumo"] }, { k: "finish", v: ["Matte"] }],
      variants: ["60968458649934", "60968458682702", "60968458715470"] },
    { key: "acrylic", price: "12", unit: "€", from: false, handle: "acrylic-keychain-drop-01-pre-order", plate: "鍵", preorder: true, hold: true }
  ],

  /* ---------- AS ESTATISTICAS (Google Analytics 4) ---------- NOVO, 14 Dez 2026
     id = o "ID de medicao" do Google (G-XXXXXXXXXX), que se copia de Admin >
     Fluxos de dados > Web. VAZIO = desligado: nao aparece aviso nenhum e o
     site nao fala com o Google (e como o site sempre foi). Com ID, o Google so
     e chamado DEPOIS de o visitante aceitar, e nunca se o browser disser que
     nao quer ser seguido (Global Privacy Control, Do Not Track). */
  analytics: { id: "" },

  /* ---------- AS OBRAS ---------- a ordem e a da parede, escolhida pelo Frede.
     cat: character | fanart | sketches. collab:true soma-se a categoria. */
  wallPreview: 12,
  heroArt: [
    "images/oc-2.jpg",
    "images/the-witch.jpg",
    "images/geisha.jpg",
    "images/oc.jpg",
    "images/angela.jpg",
    "images/ilustracao-sem-titulo-1.jpg"
  ],
  artworks: [
    { src: "images/oc-1.jpg", label: "OC 02", ratio: "11", cat: "character" },
    { src: "images/mira-starborn.jpg", label: "Mira Starborn", ratio: "11", cat: "character" },
    { src: "images/collab-mira-final.jpg", label: "Mira, collab", ratio: "34", cat: "character", collab: true },
    { src: "images/collab.jpg", label: "Duelo, Dragon Ball collab", ratio: "43", cat: "fanart", collab: true },
    { src: "images/arkevil-final.jpg", label: "ArkEvil", ratio: "34", cat: "fanart" },
    { src: "images/kon.jpg", label: "Kon, Chainsaw Man", ratio: "11", cat: "fanart" },
    { src: "images/italy.jpg", label: "Italy, @a2t.will.draw", ratio: "34", cat: "fanart" },
    { src: "images/silen.jpg", label: "Silen, @shinbross", ratio: "34", cat: "fanart" },
    { src: "images/spain.jpg", label: "Spain, @a2t.will.draw", ratio: "34", cat: "fanart" },
    { src: "images/estudo-luz.jpg", label: "Estudo de luz", ratio: "34", cat: "sketches" },
    { src: "images/shocked.jpg", label: "Shocked", ratio: "34", cat: "sketches" },
    { src: "images/surpresa.jpg", label: "Surpresa", ratio: "11", cat: "sketches" },
    { src: "images/oc.jpg", label: "OC 01", ratio: "34", cat: "character" },
    { src: "images/oc-2.jpg", label: "OC 03", ratio: "34", cat: "character" },
    { src: "images/angela.jpg", label: "Angela", ratio: "34", cat: "character" },
    { src: "images/the-witch.jpg", label: "The Witch", ratio: "34", cat: "character" },
    { src: "images/geisha.jpg", label: "Geisha", ratio: "34", cat: "character" },
    { src: "images/ilustracao-sem-titulo-1.jpg", label: "Espírito", ratio: "11", cat: "character" },
    { src: "images/clair.jpg", label: "Clair", ratio: "11", cat: "fanart" },
    { src: "images/arti.jpg", label: "Arti, Survival of Kings", ratio: "34", cat: "character" },
    { src: "images/kei.jpg", label: "Kei, Survival of Kings", ratio: "34", cat: "character" },
    { src: "images/edan.jpg", label: "Edan, Survival of Kings", ratio: "34", cat: "character" },
    { src: "images/lumi.jpg", label: "Lumi, Survival of Kings", ratio: "34", cat: "character" },
    { src: "images/masami.jpg", label: "Masami, Survival of Kings", ratio: "34", cat: "character" },
    { src: "images/yakura.jpg", label: "Yakura, Survival of Kings", ratio: "34", cat: "character" },
    { src: "images/kindo.jpg", label: "Kindo, Survival of Kings", ratio: "34", cat: "character" },
    { src: "images/aki.jpg", label: "Aki, Chainsaw Man", ratio: "34", cat: "fanart" },
    { src: "images/makima.jpg", label: "Makima, Chainsaw Man", ratio: "34", cat: "fanart" },
    { src: "images/pochita.jpg", label: "Pochita, Chainsaw Man", ratio: "11", cat: "fanart" },
    { src: "images/even-yeager.jpg", label: "Eren Yeager, AoT", ratio: "34", cat: "fanart" },
    { src: "images/final-aot-season-4.jpg", label: "Attack on Titan S4", ratio: "34", cat: "fanart" },
    { src: "images/yuta-fanart.jpg", label: "Yuta, Jujutsu Kaisen", ratio: "34", cat: "fanart" },
    { src: "images/nami-30x40.jpg", label: "Nami, One Piece", ratio: "34", cat: "fanart" },
    { src: "images/ilustracao-sem-titulo.jpg", label: "Tony Tony Chopper, card", ratio: "43", cat: "fanart" },
    { src: "images/op-deck-ace-hearts.jpg", label: "Ace of Hearts, One Piece Deck", ratio: "34", cat: "fanart" },
    { src: "images/dante.jpg", label: "Dante", ratio: "11", cat: "fanart" },
    { src: "images/lucy.jpg", label: "Lucy", ratio: "11", cat: "fanart" }
  ],

  /* ---------- OS PROJETOS ---------- src = a capa; gallery = o resto da serie.
     NOVO: rows (so no baralho) diz como a serie se arruma em filas: o verso,
     os quatro naipes (As, 2, Valete, Dama, Rei) e os dois Jokers. */
  featured: "sok",
  projects: [
    { src: "images/proj-sok.jpg", label: "Survival of Kings", ratio: "34", key: "sok", plate: "SOK", link: "https://www.webtoons.com/en/canvas/survival-of-kings/list?title_no=1055635",
      gallery: [
        "images/arti.jpg",
        "images/kei.jpg",
        "images/edan.jpg",
        "images/lumi.jpg",
        "images/masami.jpg",
        "images/yakura.jpg",
        "images/kindo.jpg"
      ] },
    { src: "images/proj-tr.jpg", label: "Tokyo Revengers", ratio: "34", key: "tr", plate: "TR",
      gallery: ["images/proj-tr-2.jpg", "images/proj-tr-3.jpg", "images/proj-tr-4.jpg"] },
    { src: "images/proj-pamp.jpg", label: "PAMP", ratio: "34", key: "pamp", plate: "P", link: "https://www.instagram.com/premiosanimemangaportugal/",
      gallery: [
        "images/proj-pamp-2.jpg",
        "images/proj-pamp-3.jpg",
        "images/proj-pamp-4.jpg",
        "images/proj-pamp-5.jpg",
        "images/proj-pamp-6.jpg"
      ] },
    { src: "images/op-deck-ace-hearts.jpg", label: "One Piece Deck", ratio: "34", key: "deck", plate: "Q",
      gallery: [
        "images/op-deck-back.jpg",
        "images/op-deck-ace-spades.jpg",
        "images/op-deck-2-spades.jpg",
        "images/op-deck-katakuri.jpg",
        "images/op-deck-yamato.jpg",
        "images/op-deck-shanks.jpg",
        "images/op-deck-ace-hearts.jpg",
        "images/op-deck-2-hearts.jpg",
        "images/op-deck-doflamingo.jpg",
        "images/op-deck-hancock.jpg",
        "images/op-deck-luffy.jpg",
        "images/op-deck-ace-diamonds.jpg",
        "images/op-deck-2-diamonds.jpg",
        "images/op-deck-crocodile.jpg",
        "images/op-deck-nami.jpg",
        "images/op-deck-roger.jpg",
        "images/op-deck-ace-clubs.jpg",
        "images/op-deck-2-clubs.jpg",
        "images/op-deck-kaido.jpg",
        "images/op-deck-robin.jpg",
        "images/op-deck-blackbeard.jpg",
        "images/op-deck-zoro.jpg",
        "images/op-deck-buggy.jpg"
      ],
      rows: [["back", 1], ["spades", 5], ["hearts", 5], ["diamonds", 5], ["clubs", 5], ["jokers", 2]] }
  ],

  /* ---------- O PERCURSO ---------- */
  timeline: [
    { key: "iberanime", year: 2023, month: null, status: "past" },
    { key: "sok", year: 2025, month: null, status: "past" },
    { key: "comicon", year: 2026, month: 4, status: "past" },
    { key: "coimbrabd", year: 2026, month: 4, status: "past" },
    { key: "workshop", year: 2026, month: 7, status: "past" }
  ],

  /* ---------- OS TEXTOS ---------- cada chave existe nas duas linguas */
  i18n: {
    en: {
      heroRole: "Illustration and character design",
      heroPick: "Choose a piece",
      heroShow: "Show",
      a11ySkip: "Skip to work",
      a11yNav: "Main",
      a11yLang: "Switch language",
      a11yTheme: "Switch theme",
      a11yFilters: "Filter gallery",
      a11yViewer: "Artwork viewer",
      a11yClose: "Close",
      a11yPrev: "Previous",
      a11yNext: "Next",
      ctaWork: "View work",
      ctaComm: "Commissions",
      navWork: "Work",
      navProjects: "Projects",
      navAbout: "About",
      navComm: "Commissions",
      navContact: "Contact",
      navMenu: "Menu",
      galleryTitle: "Selected work",
      filters: {
        all: "All",
        webtoon: "Webtoon",
        covers: "Covers",
        character: "Character design",
        fanart: "Fan art",
        sketches: "Sketches",
        collab: "Collabs"
      },
      projectsTitle: "Featured projects",
      openProject: "Open project",
      projects: {
        sok: {
          kicker: "Webtoon series",
          title: "Survival of Kings",
          desc: "Ongoing webtoon / graphic novel, co-created with writer Reeeborn. Ink-style panels and vertical-scroll storytelling.",
          link: "Read on Webtoon"
        },
        tr: {
          kicker: "Monthly, with Distrito Manga",
          title: "Tokyo Revengers, covers reimagined",
          desc: "Each volume cover redrawn in the original format, with faces from the anime and manga community standing in for the characters. A new one goes out every month, alongside the publisher's releases."
        },
        pamp: {
          kicker: "Visual identity",
          title: "PAMP: Prémios Anime Manga Portugal",
          desc: "Full visual identity: key art, logo lock-ups and event graphics.",
          link: "PAMP on Instagram"
        },
        deck: {
          kicker: "Fan art, playing cards",
          title: "One Piece Deck",
          desc: "One Piece characters drawn as playing cards. Queens: Nami, Robin, Yamato and Boa Hancock. Kings: Gol D. Roger, Luffy, Blackbeard and Shanks. Jacks: Crocodile, Katakuri, Doflamingo and Kaido. Jokers: Zoro and Buggy. Each ace carries the flag of its king's crew."
        }
      },
      tlTitle: "Along the way",
      tlUpcoming: "Upcoming",
      tlNext: "Next up",
      months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      timeline: {
        iberanime: {
          title: "Iberanime manga contest, 1st place",
          where: "Iberanime · Lisbon",
          desc: "Won the manga contest. The push that turned a handle into a body of work."
        },
        sok: {
          title: "Survival of Kings, Chapter 01",
          where: "Webtoon · with Reeeborn",
          desc: "First chapter published. Written by Reeeborn, drawn by me."
        },
        comicon: {
          title: "Panel talk",
          where: "COMICON · Portugal",
          desc: "On building comic worlds: perspective, space and structure."
        },
        coimbrabd: {
          title: "Artist Alley",
          where: "Coimbra BD",
          desc: "A table of prints, originals and live commissions. Readers met face to face."
        },
        workshop: {
          title: "Character design & creative writing workshop",
          where: "Termas Romanas das Taipas",
          desc: "Co-facilitated with Reeeborn. Twelve people, ninety minutes, one character each."
        }
      },
      aboutTitle: "About",
      aboutBody: [
        "I'm an illustrator, and I sign my work Guita_Ink. I draw characters and the worlds they live in, with anime and manga never far away.",
        "Winning the Iberanime manga contest in 2023 was the push that turned a name into a body of work. I have not stopped since: a cover a month with Distrito Manga, Survival of Kings growing with Reeeborn, and commissions in between.",
        "I studied architecture, and what stayed with me is the habit of treating the space around a figure as part of the drawing, not as backdrop. I always start with the line, and it is the most important part of my process: that is where the drawing is decided, long before any colour goes in.",
        "If you made it this far, thank you. It matters more than you would think."
      ],
      aboutMeta: "Frederico Guita · Guita_Ink",
      commTitle: "Commissions",
      commOpen: "Open",
      commClosed: "Closed",
      commIntro: "Four formats, from a bust to a full character sheet. Tell me what you have in mind and I reply with the format, the price and the timeline.",
      commSee: "Formats and how to ask",
      tiers: {
        headshot: { name: "Headshot / Bust", desc: "Head and shoulders, fully rendered." },
        half: { name: "Half body", desc: "Waist-up illustration, fully rendered." },
        full: { name: "Full body", desc: "Complete character, fully rendered." },
        sheet: {
          name: "Character sheet",
          desc: "Full character, expressions and details. Extra views are quoted separately."
        }
      },
      navShop: "Shop",
      contactTitle: "Say hi",
      contactBody: "For commissions, use the button on the commissions page: the email starts with the brief already in it. For collabs or publishing, email is fastest; for everything else, Instagram.",
      footerNote: "Drawn & built by hand.",
      lightboxHint: "Esc to close · ← → to browse",
      lightboxHintTouch: "Swipe to browse",
      lbOf: "of",
      placeholderNote: "placeholder, swap in /images",
      wallEmpty: "Nothing in this category yet.",
      wallMore: "See all {n} pieces",
      copyEmail: "Copy address",
      copied: "Copied",
      backHome: "Portfolio",
      a11yJump: "On this page",
      commJump: "Commissions",
      commNote: "Prices and the full process go by email, with a short guide of how we work together.",
      commCta: "Ask about a commission",
      shopTitle: "Shop",
      merchTitle: "Merch",
      shopIntro: "Clothing, prints, stickers and small things made from original Guita_Ink art. Released in drops.",
      shopAll: "See the whole shop",
      shopPreorder: "Pre-order",
      fromPrefix: "From",
      merchItems: {
        tee: { name: "T-shirt", desc: "Unisex, printed on the front. Black or white, S to XL." },
        hoodie: { name: "Hoodie", desc: "Unisex, printed on the front. Black or white, S to XL." },
        print: { name: "Art print", desc: "A4, heavyweight matte paper. Three original portraits." },
        limited: { name: "Limited edition", desc: "A3, signed and numbered. 50 copies of each design, never reprinted." },
        sticker: { name: "Stickers", desc: "Vinyl, cut around the character." },
        acrylic: { name: "Acrylic keychain", desc: "Double-sided clear acrylic. Made once the batch fills." }
      },
      optNames: { design: "Design", colour: "Colour", size: "Size", finish: "Finish" },
      optValues: {},
      pickOne: "Choose",
      pickMissing: "Choose a size.",
      addToBag: "Add to bag",
      added: "Added",
      addedLive: "in your bag",
      bagShort: "Bag",
      bagTitle: "Your bag",
      bagEmpty: "Nothing here yet. Choose a size and add something above.",
      bagTotal: "Total",
      bagShipping: "Shipping is calculated at checkout.",
      checkout: "Checkout",
      checkoutNote: "Payment happens on Shopify's secure checkout, with this bag already in it.",
      qtyLess: "One less",
      qtyMore: "One more",
      remove: "Remove",
      mailSubject: "Commission request",
      mailBody: "Hi Frede,\n\nFormat (bust / half body / full body / character sheet): \nCharacter: \nReference links: \nPose or framing you have in mind: \nColours or mood: \nAny date you need it by: \nCommercial use (yes / no): \n\nThanks,\n",
      questions: "Questions first? Write to",
      footComplaints: "Complaints book",
      stageLabel: "Selected piece",
      stageOpen: "View larger",
      projNotFound: "Project not found",
      otherProjects: "Other projects",
      seriesOf: "Pieces in this project",
      a11ySkipContent: "Skip to content",
      shopSoon: "Opening soon",
      shopFollow: "I will say on Instagram when it opens.",
      shopFollowBtn: "Follow on Instagram",
      contactForm: "For commissions, use the form on the commissions page: it asks what I need to know to reply. For collabs or publishing, email is fastest; for everything else, Instagram.",
      pedido: {
        intro: "Tell me what you have in mind. I reply by email with the price and the timeline.",
        optional: "(optional)",
        format: "Which format would you like?",
        name: "Your name",
        email: "Your email",
        character: "The character: who they are and what they look like",
        refs: "Reference links",
        refsHint: "Have images instead? Send them when I reply by email.",
        pose: "Pose or framing",
        colours: "Colours or mood",
        date: "Any date you need it by",
        commercial: "Is it for commercial use?",
        yes: "Yes",
        no: "No",
        send: "Send request",
        sending: "Sending...",
        pickFormat: "Choose a format.",
        missing: "Fill in this field.",
        badEmail: "Check the email address.",
        failed: "The request could not be sent. Try again, or send it by email: what you wrote goes with it.",
        byEmail: "Send it by email",
        privacy: "I use what you write here only to reply and to work on your commission. The form is delivered by Netlify, which hosts this site.",
        okTitle: "Request sent",
        okText: "Thank you. I will reply by email with the price and the timeline.",
        okTo: "My reply goes to {email}. If that address is not right, write to me at {meu}."
      },
      deckRows: {
        back: "Card back",
        spades: "Spades",
        hearts: "Hearts",
        diamonds: "Diamonds",
        clubs: "Clubs",
        jokers: "Jokers"
      },
      consentLabel: "Cookies and visit statistics",
      consentText: "May I count visits with Google Analytics? It uses cookies and tells me which pages and pieces get looked at. I don't use it for ads. If you say no, nothing is sent to Google.",
      consentYes: "Allow",
      consentNo: "No thanks",
      consentManage: "Cookies and statistics",
      privTitle: "Privacy",
      privMore: "Read the privacy page",
      priv: {
        intro: "What this site collects, what it is for, and what you can ask me to do with it.",
        updated: "Last updated: 1 January 2027.",
        parts: [
          {
            h: "Who is responsible",
            p: ["I am: Frederico Guita, working as Guita_Ink. For anything about your data, write to {email}."]
          },
          {
            h: "When you ask about a commission",
            p: [
              "I receive what you write in the form or by email: your name, your email address and what you tell me about the work. I use it only to reply to you and, if we go ahead, to do the commission. I keep it because you asked me for a reply.",
              "An automated tool reads the requests, puts them in my list and sends some of the emails, such as the one that confirms an accepted commission. Whether I take a commission is always my decision.",
              "I do not sell your data and I do not send advertising."
            ]
          },
          {
            h: "Who else handles it",
            p: [
              "Netlify hosts this site and delivers the form. I also use email, organisation and automated assistance tools. Each one receives only what it needs for that job.",
              "Some of these companies are outside the European Union, or can process data there. In that case the transfer has to follow the safeguards European law requires."
            ]
          },
          {
            h: "How long I keep it",
            p: [
              "If a request does not go ahead, I delete your data within 2 years.",
              "If it does, I keep what the work needs and what the law makes me keep, such as invoices, for as long as the law says."
            ]
          },
          {
            h: "When you visit the site",
            p: [
              "Like any website, the server receives the IP address of your device. It is needed to deliver the pages and to protect the service.",
              "Your browser keeps a few things so the site works: which piece opened the home page last, and a draft of your request until you send it or close the tab. They stay on your device and are not cookies."
            ]
          },
          {
            h: "Visit statistics",
            so: "ga",
            p: [
              "If you allow it, Google Analytics tells me which pages and pieces are looked at, where visitors came from, and the type of device and approximate region. I do not use it for ads.",
              "Nothing goes to Google before you say yes. The cookies last up to 180 days, and your choice is remembered for the same time. You can change your mind at any time with the \"Cookies and statistics\" link at the bottom of every page."
            ]
          },
          {
            h: "When you buy from the shop",
            so: "loja",
            p: [
              "You pay on Shopify, and Printful makes and sends the order. They receive what that takes, such as your name, address and contact details. I see the order, never your full card number.",
              "Your bag stays in your browser for two days."
            ]
          },
          {
            h: "What you can ask",
            p: [
              "You can ask to see your data, correct it, delete it, limit how it is used, receive a copy, or object to its use. Write to {email} and I reply within one month.",
              "You can also complain to the data protection authority of your country."
            ]
          }
        ]
      }
    },
    pt: {
      heroRole: "Ilustração e design de personagens",
      heroPick: "Escolhe uma peça",
      heroShow: "Mostrar",
      a11ySkip: "Saltar para o trabalho",
      a11yNav: "Principal",
      a11yLang: "Mudar de língua",
      a11yTheme: "Mudar de tema",
      a11yFilters: "Filtrar a galeria",
      a11yViewer: "Visualizador de obras",
      a11yClose: "Fechar",
      a11yPrev: "Anterior",
      a11yNext: "Seguinte",
      ctaWork: "Ver trabalho",
      ctaComm: "Comissões",
      navWork: "Trabalho",
      navProjects: "Projetos",
      navAbout: "Sobre",
      navComm: "Comissões",
      navContact: "Contacto",
      navMenu: "Menu",
      galleryTitle: "Trabalho selecionado",
      filters: {
        all: "Tudo",
        webtoon: "Webtoon",
        covers: "Capas",
        character: "Design de personagens",
        fanart: "Fan art",
        sketches: "Esboços",
        collab: "Colaborações"
      },
      projectsTitle: "Projetos em destaque",
      openProject: "Abrir projeto",
      projects: {
        sok: {
          kicker: "Série webtoon",
          title: "Survival of Kings",
          desc: "Webtoon / graphic novel em curso, co-criado com o escritor Reeeborn. Painéis a tinta e narrativa em scroll vertical.",
          link: "Ler no Webtoon"
        },
        tr: {
          kicker: "Mensal, com a Distrito Manga",
          title: "Tokyo Revengers, capas reinterpretadas",
          desc: "Cada capa de volume refeita no formato original, com figuras da comunidade anime e manga no lugar das personagens. Sai uma por mês, a acompanhar os lançamentos da editora."
        },
        pamp: {
          kicker: "Identidade visual",
          title: "PAMP: Prémios Anime Manga Portugal",
          desc: "Identidade visual completa: key art, logótipos e grafismo de evento.",
          link: "O PAMP no Instagram"
        },
        deck: {
          kicker: "Fan art, cartas de jogar",
          title: "One Piece Deck",
          desc: "Personagens de One Piece desenhadas como cartas de jogar. Damas: Nami, Robin, Yamato e Boa Hancock. Reis: Gol D. Roger, Luffy, Barba Negra e Shanks. Valetes: Crocodile, Katakuri, Doflamingo e Kaido. Jokers: Zoro e Buggy. Cada ás leva a bandeira da tripulação do seu rei."
        }
      },
      tlTitle: "Percurso",
      tlUpcoming: "Em breve",
      tlNext: "A seguir",
      months: ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"],
      timeline: {
        iberanime: {
          title: "Concurso de manga Iberanime, 1.º lugar",
          where: "Iberanime · Lisboa",
          desc: "Vitória no concurso de manga. O empurrão que transformou um nome num corpo de trabalho."
        },
        sok: {
          title: "Survival of Kings, Capítulo 01",
          where: "Webtoon · com Reeeborn",
          desc: "Primeiro capítulo publicado. Escrito pelo Reeeborn, desenhado por mim."
        },
        comicon: {
          title: "Painel / conversa",
          where: "COMICON · Portugal",
          desc: "Sobre construir mundos de banda desenhada: perspetiva, espaço e estrutura."
        },
        coimbrabd: {
          title: "Artist Alley",
          where: "Coimbra BD",
          desc: "Mesa com prints, originais e comissões ao vivo. Leitores conhecidos em pessoa."
        },
        workshop: {
          title: "Workshop de character design & escrita criativa",
          where: "Termas Romanas das Taipas",
          desc: "Co-facilitado com o Reeeborn. Doze pessoas, noventa minutos, uma personagem cada."
        }
      },
      aboutTitle: "Sobre",
      aboutBody: [
        "Sou ilustrador e assino Guita_Ink. Desenho personagens e os mundos onde elas vivem, com o anime e a manga sempre por perto.",
        "Ganhar o concurso de manga da Iberanime, em 2023, foi o empurrão que transformou um nome num corpo de trabalho. Desde aí não voltei a parar: uma capa por mês com a Distrito Manga, o Survival of Kings a crescer com o Reeeborn, e comissões pelo meio.",
        "Estudei arquitetura e ficou-me o hábito de olhar para o espaço à volta de uma figura como parte do desenho, não como fundo. Começo sempre pela linha, e é a parte mais importante do meu processo: é aí que o desenho se decide, muito antes de entrar a cor.",
        "Se chegaste até aqui, obrigado. Faz mais diferença do que parece."
      ],
      aboutMeta: "Frederico Guita · Guita_Ink",
      commTitle: "Comissões",
      commOpen: "Abertas",
      commClosed: "Fechadas",
      commIntro: "Quatro formatos, do busto à character sheet completa. Diz-me o que tens em mente e respondo com o formato, o valor e o prazo.",
      commSee: "Formatos e como pedir",
      tiers: {
        headshot: { name: "Headshot / Busto", desc: "Cabeça e ombros, totalmente renderizado." },
        half: { name: "Meio corpo", desc: "Ilustração da cintura para cima, totalmente renderizada." },
        full: { name: "Corpo inteiro", desc: "Personagem completa, totalmente renderizada." },
        sheet: {
          name: "Character sheet",
          desc: "Personagem completa, expressões e detalhes. Vistas adicionais por orçamento."
        }
      },
      navShop: "Loja",
      contactTitle: "Diz olá",
      contactBody: "Para comissões, usa o botão da página das comissões: o email já começa com o pedido escrito. Para colaborações ou publicação, o email é o mais rápido; para tudo o resto, Instagram.",
      footerNote: "Desenhado & construído à mão.",
      lightboxHint: "Esc para fechar · ← → para navegar",
      lightboxHintTouch: "Desliza para navegar",
      lbOf: "de",
      placeholderNote: "placeholder, substituir em /images",
      wallEmpty: "Ainda não há nada nesta categoria.",
      wallMore: "Ver as {n} peças",
      copyEmail: "Copiar endereço",
      copied: "Copiado",
      backHome: "Portefólio",
      a11yJump: "Nesta página",
      commJump: "Comissões",
      commNote: "Os valores e o processo completo seguem por email, com um guia curto de como vamos trabalhar.",
      commCta: "Pedir uma comissão",
      shopTitle: "Loja",
      merchTitle: "Merch",
      shopIntro: "Roupa, prints, autocolantes e pequenas coisas feitas a partir da arte original Guita_Ink. Sai em drops.",
      shopAll: "Ver a loja toda",
      shopPreorder: "Pré-venda",
      fromPrefix: "Desde",
      merchItems: {
        tee: { name: "T-shirt", desc: "Unissexo, estampada à frente. Preta ou branca, do S ao XL." },
        hoodie: { name: "Sweat com capuz", desc: "Unissexo, estampada à frente. Preta ou branca, do S ao XL." },
        print: { name: "Print", desc: "A4, papel mate de gramagem alta. Três retratos originais." },
        limited: { name: "Edição limitada", desc: "A3, assinada e numerada. 50 exemplares de cada desenho, sem reimpressão." },
        sticker: { name: "Autocolantes", desc: "Vinil, recortado à volta da personagem." },
        acrylic: { name: "Porta-chaves acrílico", desc: "Acrílico transparente, dupla face. Produzido quando o lote fecha." }
      },
      optNames: { design: "Desenho", colour: "Cor", size: "Tamanho", finish: "Acabamento" },
      optValues: { Black: "Preto", White: "Branco", Matte: "Mate" },
      pickOne: "Escolhe",
      pickMissing: "Escolhe o tamanho.",
      addToBag: "Adicionar ao cesto",
      added: "Adicionado",
      addedLive: "já no cesto",
      bagShort: "Cesto",
      bagTitle: "O teu cesto",
      bagEmpty: "Ainda está vazio. Escolhe o tamanho e junta alguma coisa acima.",
      bagTotal: "Total",
      bagShipping: "Os portes são calculados no pagamento.",
      checkout: "Finalizar compra",
      checkoutNote: "O pagamento é feito na página segura do Shopify, já com este cesto.",
      qtyLess: "Menos um",
      qtyMore: "Mais um",
      remove: "Remover",
      mailSubject: "Pedido de comissão",
      mailBody: "Olá Frede,\n\nFormato (busto / meio corpo / corpo inteiro / character sheet): \nPersonagem: \nLinks de referência: \nPose ou enquadramento que imaginas: \nCores ou ambiente: \nAlguma data a cumprir: \nUso comercial (sim / não): \n\nObrigado,\n",
      questions: "Dúvidas antes? Escreve para",
      footComplaints: "Livro de Reclamações",
      stageLabel: "Peça escolhida",
      stageOpen: "Ver maior",
      projNotFound: "Projeto não encontrado",
      otherProjects: "Outros projetos",
      seriesOf: "Peças deste projeto",
      a11ySkipContent: "Saltar para o conteúdo",
      shopSoon: "Abre em breve",
      shopFollow: "Aviso no Instagram quando abrir.",
      shopFollowBtn: "Seguir no Instagram",
      contactForm: "Para comissões, usa o formulário da página das comissões: pergunta o que preciso de saber para te responder. Para colaborações ou publicação, o email é o mais rápido; para tudo o resto, Instagram.",
      pedido: {
        intro: "Conta-me o que tens em mente. Respondo por email com o valor e o prazo.",
        optional: "(opcional)",
        format: "Que formato queres?",
        name: "O teu nome",
        email: "O teu email",
        character: "A personagem: quem é e como é",
        refs: "Links de referência",
        refsHint: "Tens imagens em vez de links? Envia-as quando eu te responder por email.",
        pose: "Pose ou enquadramento",
        colours: "Cores ou ambiente",
        date: "Alguma data a cumprir",
        commercial: "É para uso comercial?",
        yes: "Sim",
        no: "Não",
        send: "Enviar pedido",
        sending: "A enviar...",
        pickFormat: "Escolhe um formato.",
        missing: "Preenche este campo.",
        badEmail: "Confirma o endereço de email.",
        failed: "Não foi possível enviar o pedido. Tenta outra vez, ou envia-o por email: o que escreveste vai junto.",
        byEmail: "Enviar por email",
        privacy: "Uso o que escreveres aqui só para te responder e trabalhar na tua comissão. O formulário é entregue pelo Netlify, que aloja este site.",
        okTitle: "Pedido enviado",
        okText: "Obrigado. Respondo por email com o valor e o prazo.",
        okTo: "A resposta vai para {email}. Se o endereço não estiver certo, escreve-me para {meu}."
      },
      deckRows: { back: "Verso", spades: "Espadas", hearts: "Copas", diamonds: "Ouros", clubs: "Paus", jokers: "Jokers" },
      consentLabel: "Cookies e estatísticas de visitas",
      consentText: "Posso contar as visitas com o Google Analytics? Usa cookies e diz-me que páginas e peças são vistas. Não o uso para anúncios. Se disseres que não, não é enviado nada ao Google.",
      consentYes: "Aceitar",
      consentNo: "Não, obrigado",
      consentManage: "Cookies e estatísticas",
      privTitle: "Privacidade",
      privMore: "Ler a página de privacidade",
      priv: {
        intro: "O que este site recolhe, para que serve, e o que me podes pedir que faça com isso.",
        updated: "Atualizada a 1 de janeiro de 2027.",
        parts: [
          {
            h: "Quem é responsável",
            p: [
              "Sou eu: Frederico Guita, que assina Guita_Ink. Para qualquer assunto sobre os teus dados, escreve para {email}."
            ]
          },
          {
            h: "Quando pedes uma comissão",
            p: [
              "Recebo o que escreves no formulário ou por email: o teu nome, o teu email e o que me contas sobre o trabalho. Uso-o só para te responder e, se avançarmos, para fazer a comissão. Guardo-o porque me pediste uma resposta.",
              "Uma ferramenta automática lê os pedidos, regista-os na minha lista e envia alguns dos emails, como o que confirma uma comissão aceite. Quem decide se aceito uma comissão sou sempre eu.",
              "Não vendo os teus dados nem envio publicidade."
            ]
          },
          {
            h: "Quem mais os trata",
            p: [
              "O Netlify aloja este site e entrega o formulário. Uso também ferramentas de email, de organização e de assistência automática. Cada uma recebe só o que precisa para esse trabalho.",
              "Algumas destas empresas ficam fora da União Europeia, ou podem tratar dados fora dela. Nesse caso, a transferência tem de seguir as garantias que a lei europeia exige."
            ]
          },
          {
            h: "Quanto tempo os guardo",
            p: [
              "Se um pedido não avançar, apago os teus dados no prazo de 2 anos.",
              "Se avançar, guardo o que o trabalho precisa e o que a lei me obriga a guardar, como as faturas, pelo tempo que a lei definir."
            ]
          },
          {
            h: "Quando visitas o site",
            p: [
              "Como em qualquer site, o servidor recebe o endereço IP do teu aparelho. É preciso para entregar as páginas e proteger o serviço.",
              "O teu browser guarda algumas coisas para o site funcionar: que peça abriu a página inicial da última vez, e um rascunho do teu pedido até o enviares ou fechares o separador. Ficam no teu aparelho e não são cookies."
            ]
          },
          {
            h: "Estatísticas de visitas",
            so: "ga",
            p: [
              "Se aceitares, o Google Analytics diz-me que páginas e peças são vistas, de onde vieram os visitantes, e o tipo de aparelho e a região aproximada. Não o uso para anúncios.",
              "Nada vai para o Google antes de dizeres que sim. Os cookies duram até 180 dias, e a tua escolha fica guardada o mesmo tempo. Podes mudar de ideias quando quiseres, no link \"Cookies e estatísticas\" ao fundo de cada página."
            ]
          },
          {
            h: "Quando compras na loja",
            so: "loja",
            p: [
              "Pagas no Shopify, e a Printful produz e envia a encomenda. Recebem o que isso exige, como o teu nome, a morada e os contactos. Eu vejo a encomenda, nunca o número completo do teu cartão.",
              "O teu cesto fica no teu browser durante dois dias."
            ]
          },
          {
            h: "O que me podes pedir",
            p: [
              "Podes pedir para ver os teus dados, corrigi-los, apagá-los, limitar o seu uso, receber uma cópia ou opor-te a que sejam usados. Escreve para {email} e respondo no prazo de um mês.",
              "Também podes apresentar queixa à autoridade de proteção de dados do teu país."
            ]
          }
        ]
      }
    }
  }
};
