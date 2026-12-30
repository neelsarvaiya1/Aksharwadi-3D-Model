/**
 * Aksharwadi BAPS Mandir (Bhavnagar) v4 — Bilingual EN / GU Dictionary
 *
 * Default language: 'en' (English).
 * Calling setLang('gu') or setLang('en') updates document.documentElement.lang
 * when running in a browser environment.
 */

const SUPPORTED_LANGS = ['en', 'gu'];
let currentLang = 'en';

function resolveLang(lang) {
  if (lang === 'en' || lang === 'gu') return lang;
  return currentLang;
}

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  currentLang = lang === 'gu' ? 'gu' : 'en';
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = currentLang;
  }
  return currentLang;
}

const UI_STRINGS = {
  en: {
    'meta.title': 'Aksharwadi BAPS Mandir — Bhavnagar 3D Replica',
    'viewport.aria': 'Aksharwadi Mandir 3D Interactive Viewport',

    'brand.title': 'Aksharwadi Mandir',
    'brand.subtitle': 'Bhavnagar · 3D Tribute',

    'loader.title': 'Aksharwadi Mandir',
    'loader.subtitle': 'Preparing the 5-shikhar mandir, Akshar Dwar & Nilkanth Varni…',
    'loader.status': 'Detecting GPU acceleration…',
    'loader.initThree': 'Initializing Three.js v4 engine…',
    'loader.errorPrefix': 'Error loading 3D scene:',

    'btn.settings': 'Settings',
    'btn.views': 'Views',
    'btn.langSwitch': 'ગુજરાતી',
    'btn.langSwitchAria': 'Switch language to Gujarati',
    'btn.tour': 'Tour',
    'btn.labels': 'Labels',
    'btn.history': 'History',
    'btn.close': 'Close',
    'btn.zoomHere': 'Zoom Here',
    'btn.auto': 'Auto',

    'btn.orbit': 'Auto Orbit',
    'btn.orbitTitle': 'Toggle slow orbit (O)',
    'btn.audioOff': 'Aarti Sound Off',
    'btn.audioOn': 'Aarti Sound On',
    'btn.audioTitle': 'Toggle ambient temple bells, shankh, manjra & coastal breeze',
    'btn.visitors': 'Visitors',
    'btn.visitorsTitle': 'Toggle ambient visitors',
    'btn.ghost': 'Free-Fly / Ghost',
    'btn.ghostTitle': 'Pass freely through walls and domes (flight mode)',

    'settings.aria': 'Display, lighting and navigation settings',
    'settings.mood': 'Lighting Mood',
    'settings.quality': 'GPU Quality',
    'settings.modes': 'Controls & Modes',
    'settings.wind': 'Coastal Wind',
    'settings.sunAngle': 'Sun Angle',
    'settings.sunAuto': 'Auto',
    'settings.apiInit': 'Initializing hardware pipeline…',
    'settings.hwSoftware': 'Software WebGL2 fallback',
    'settings.hwWebgpu': 'WebGPU adapter ready',
    'settings.hwWebgl2': 'WebGL2 hardware path',
    'settings.threads': 'threads',
    'settings.maxTex': 'Max tex',
    'settings.controlsLabel': 'Navigation Hints',
    'settings.controlsHint':
      'WASD move · Shift sprint · Q/E fly · Double-tap anywhere to focus & zoom (0.15 m – 500 m) · Keys 1–9, 0, - switch views · O auto orbit · Free-Fly passes through walls & domes.',

    'views.aria': 'Camera views',
    'joystick.aria': 'Touch walk pad',
    'hotspot.cardAria': 'Architectural detail card',
    'hotspot.closeAria': 'Close architectural detail card',

    'tour.aria': 'Guided Darshan Tour',
    'tour.prev': 'Prev',
    'tour.next': 'Next',
    'tour.play': 'Play',
    'tour.pause': 'Pause',
    'tour.close': 'Close',
    'tour.complete': 'Tour complete — press Play or Next to begin again.',

    'history.aria': 'History and architecture facts',
    'history.closeAria': 'Close history card',
    'history.milestonesHeading': 'Key Dates',
    'history.specsHeading': 'Official Architecture & Counts',
    'history.deitiesHeading': 'Installed Deities',
    'history.recordHeading': 'Historical Note',

    'disclaimer': 'Unofficial fan tribute · Not affiliated with BAPS',
  },

  gu: {
    'meta.title': 'અક્ષરવાડી BAPS મંદિર — ભાવનગર 3D પ્રતિકૃતિ',
    'viewport.aria': 'અક્ષરવાડી મંદિર 3D ઇન્ટરેક્ટિવ દૃશ્ય',

    'brand.title': 'અક્ષરવાડી મંદિર',
    'brand.subtitle': 'ભાવનગર · 3D શ્રદ્ધાંજલિ',

    'loader.title': 'અક્ષરવાડી મંદિર',
    'loader.subtitle': '5 શિખર મંદિર, અક્ષર દ્વાર અને નીલકંઠ વર્ણી તૈયાર થઈ રહ્યું છે…',
    'loader.status': 'GPU પ્રવેગક તપાસાઈ રહ્યું છે…',
    'loader.initThree': 'Three.js v4 એન્જિન શરૂ થઈ રહ્યું છે…',
    'loader.errorPrefix': '3D દૃશ્ય લોડ કરવામાં ભૂલ:',

    'btn.settings': 'સેટિંગ્સ',
    'btn.views': 'દૃશ્યો',
    'btn.langSwitch': 'EN',
    'btn.langSwitchAria': 'Switch language to English',
    'btn.tour': 'પ્રવાસ',
    'btn.labels': 'નામો',
    'btn.history': 'ઇતિહાસ',
    'btn.close': 'બંધ કરો',
    'btn.zoomHere': 'અહીં ઝૂમ કરો',
    'btn.auto': 'ઓટો',

    'btn.orbit': 'ઓટો પરિક્રમા',
    'btn.orbitTitle': 'ધીમી પરિક્રમા ચાલુ/બંધ કરો (O)',
    'btn.audioOff': 'આરતી ધ્વનિ બંધ',
    'btn.audioOn': 'આરતી ધ્વનિ ચાલુ',
    'btn.audioTitle': 'મંદિરના ઘંટ, શંખ, મંજીરા અને દરિયાઈ પવનનો ધ્વનિ',
    'btn.visitors': 'દર્શનાર્થીઓ',
    'btn.visitorsTitle': 'આસપાસના દર્શનાર્થીઓ બતાવો/છુપાવો',
    'btn.ghost': 'ફ્રી-ફ્લાય / ઘોસ્ટ',
    'btn.ghostTitle': 'દીવાલો અને ઘુમ્મટમાંથી મુક્ત રીતે ઊડીને દર્શન કરો',

    'settings.aria': 'પ્રકાશ, ગુણવત્તા અને હલનચલન સેટિંગ્સ',
    'settings.mood': 'પ્રકાશ વાતાવરણ',
    'settings.quality': 'GPU ગુણવત્તા',
    'settings.modes': 'નિયંત્રણો અને મોડ્સ',
    'settings.wind': 'દરિયાઈ પવન',
    'settings.sunAngle': 'સૂર્યનો ખૂણો',
    'settings.sunAuto': 'ઓટો',
    'settings.apiInit': 'હાર્ડવેર પાઇપલાઇન શરૂ થઈ રહી છે…',
    'settings.hwSoftware': 'સોફ્ટવેર WebGL2 મોડ',
    'settings.hwWebgpu': 'WebGPU એડેપ્ટર તૈયાર',
    'settings.hwWebgl2': 'WebGL2 હાર્ડવેર પાથ',
    'settings.threads': 'થ્રેડ્સ',
    'settings.maxTex': 'મહત્તમ ટેક્સચર',
    'settings.controlsLabel': 'હલનચલન માર્ગદર્શન',
    'settings.controlsHint':
      'WASD હલનચલન · Shift ઝડપી · Q/E ઉપર-નીચે · કોઈપણ જગ્યાએ ડબલ-ટેપ કરી ઝૂમ કરો (0.15 m – 500 m) · 1–9, 0, - દૃશ્યો · O ઓટો પરિક્રમા · ફ્રી-ફ્લાય મોડ દીવાલોમાંથી પસાર થવા દે છે.',

    'views.aria': 'કેમેરા દૃશ્યો',
    'joystick.aria': 'ટચ વોક પેડ',
    'hotspot.cardAria': 'સ્થાપત્ય વિગત કાર્ડ',
    'hotspot.closeAria': 'સ્થાપત્ય વિગત કાર્ડ બંધ કરો',

    'tour.aria': 'માર્ગદર્શિત દર્શન પ્રવાસ',
    'tour.prev': 'પાછલું',
    'tour.next': 'આગલું',
    'tour.play': 'શરૂ',
    'tour.pause': 'વિરામ',
    'tour.close': 'બંધ કરો',
    'tour.complete': 'દર્શન પ્રવાસ પૂર્ણ — ફરી શરૂ કરવા શરૂ અથવા આગલું દબાવો.',

    'history.aria': 'ઇતિહાસ અને સ્થાપત્ય વિગતો',
    'history.closeAria': 'ઇતિહાસ કાર્ડ બંધ કરો',
    'history.milestonesHeading': 'મુખ્ય તિથિઓ',
    'history.specsHeading': 'સત્તાવાર સ્થાપત્ય અને માપ',
    'history.deitiesHeading': 'પ્રતિષ્ઠિત મૂર્તિઓ',
    'history.recordHeading': 'ઐતિહાસિક નોંધ',

    'disclaimer': 'અનધિકૃત ચાહક શ્રદ્ધાંજલિ · BAPS સાથે સંલગ્ન નથી',
  },
};

const PRESET_TEXT = {
  drone: {
    en: { label: 'Drone Overview', hint: 'Full Aksharwadi campus (double-tap anywhere to zoom)' },
    gu: { label: 'ડ્રોન દૃશ્ય', hint: 'સંપૂર્ણ અક્ષરવાડી પરિસર (ઝૂમ કરવા ગમે ત્યાં ડબલ-ટેપ કરો)' },
  },
  'akshar-dwar': {
    en: { label: 'Akshar Dwar', hint: 'Triple-arched entrance & diamond mosaic plaza' },
    gu: { label: 'અક્ષર દ્વાર', hint: 'ત્રિ-કમાન પ્રવેશદ્વાર અને મોઝેક ચોક' },
  },
  nilkanth: {
    en: { label: 'Nilkanth Varni', hint: 'Golden murti & 5 shikhars along axial walkway' },
    gu: { label: 'નીલકંઠ વર્ણી', hint: 'સુવર્ણ મૂર્તિ અને પાંચ શિખરોનું સીધું દર્શન' },
  },
  'nilkanth-closeup': {
    en: { label: 'Nilkanth Close-up', hint: 'Face, gold mala, pleated dhoti & kamandalu' },
    gu: { label: 'નીલકંઠ સમીપ દર્શન', hint: 'મુખારવિંદ, સુવર્ણ માળા, ધોતી અને કમંડળ' },
  },
  'pillar-carving': {
    en: { label: 'Pillar Carving', hint: 'Fluted Solanki column, relief murti & 7-lobed torana' },
    gu: { label: 'સ્તંભ કોતરણી', hint: 'કોતરેલો સ્તંભ, મૂર્તિ શિલ્પ અને સાત-પાંખડી તોરણ' },
  },
  front: {
    en: { label: 'Front Terrace', hint: 'Wide 39 m marble terrace, 8 steps & 7-bay carved arcade' },
    gu: { label: 'અગ્ર ભાગ (જગતી)', hint: '39 મીટર વિશાળ આરસની જગતી, 8 પગથિયાં અને કોતરેલી પરસાળ' },
  },
  'inside-out': {
    en: { label: 'Andar Se Bahar', hint: 'Rangamandap beneath hollow Ghummat looking to Akshar Dwar' },
    gu: { label: 'અંદરથી બહાર', hint: 'રંગમંડપના ઘુમ્મટ નીચેથી અક્ષર દ્વાર તરફનું દૃશ્ય' },
  },
  sanctum: {
    en: { label: 'Darshan', hint: 'Inside facing triple Sinhasan shrines & hanging bells' },
    gu: { label: 'દર્શન', hint: 'ત્રણ સિંહાસન અને લટકતા ઘંટ સાથે ગર્ભગૃહનું દર્શન' },
  },
  back: {
    en: { label: 'Rear Shikhars', hint: '3 Samaran bastions, side colonnade & 24.4 m spires' },
    gu: { label: 'પાછળના શિખરો', hint: '3 સમરણ બુરજો, બાજુની પરસાળ અને 24.4 મી. ઊંચા શિખરો' },
  },
  'back-walkway': {
    en: { label: 'Rear Garden', hint: 'Axial rear walkway, potted palms & twin neem trees' },
    gu: { label: 'પાછળનો બગીચો', hint: 'પાછળનો માર્ગ, તાડના વૃક્ષો અને જોડિયા લીમડા' },
  },
  top: {
    en: { label: 'Top Plan', hint: 'Aerial architectural plan (51.5 m × 39.0 m, 12 domes)' },
    gu: { label: 'ઉપરનો નકશો', hint: 'આકાશી સ્થાપત્ય નકશો (51.5 મી. × 39.0 મી., 12 ઘુમ્મટ)' },
  },
};

const MOOD_TEXT = {
  sunny: {
    en: { label: 'Sunny Day', subtitle: 'Clear Bhavnagar sky & cumulus' },
    gu: { label: 'સૂર્યપ્રકાશ', subtitle: 'ભાવનગરનું સ્વચ્છ આકાશ અને વાદળો' },
  },
  overcast: {
    en: { label: 'Overcast', subtitle: 'Soft diffused monsoon cloud deck' },
    gu: { label: 'વાદળછાયું', subtitle: 'ચોમાસાનું મૃદુ પ્રકાશિત આકાશ' },
  },
  sunset: {
    en: { label: 'Sunset', subtitle: 'Amber glow behind Akshar Dwar' },
    gu: { label: 'સૂર્યાસ્ત', subtitle: 'અક્ષર દ્વાર પાછળ સોનેરી સંધ્યા' },
  },
  twilight: {
    en: { label: 'Twilight', subtitle: 'Dusk indigo & magenta cornice glow' },
    gu: { label: 'સંધ્યાકાળ', subtitle: 'ગુલાબી-નીલું આકાશ અને લાઇટિંગ' },
  },
  night: {
    en: { label: 'Aarti Night', subtitle: 'Starry indigo sky, warm lamps & 152 diyas' },
    gu: { label: 'આરતી રાત્રિ', subtitle: 'તારલાઓ, ઉષ્માભર્યા દીવા અને 152 દીવડાઓ' },
  },
};

const QUALITY_TEXT = {
  auto: {
    en: { label: 'Auto' },
    gu: { label: 'ઓટો' },
  },
  ultra: {
    en: { label: 'Ultra' },
    gu: { label: 'અલ્ટ્રા' },
  },
  high: {
    en: { label: 'High' },
    gu: { label: 'ઉચ્ચ' },
  },
  balanced: {
    en: { label: 'Balanced' },
    gu: { label: 'સંતુલિત' },
  },
  eco: {
    en: { label: 'Power Saver' },
    gu: { label: 'પાવર સેવર' },
  },
};

const HOTSPOT_TEXT = {
  shikhar: {
    en: {
      label: 'Shikhar',
      description:
        'Aksharwadi features 5 curvilinear Nagara-style stone shikhars built of pink stone from Rajasthan. Rising above the sanctum, the central Mula-Shikhar reaches 80 ft (~24.4 m) and symbolizes the soul’s upward journey toward divinity while anchoring the interlocking masonry above the Garbhagruha.',
    },
    gu: {
      label: 'શિખર',
      description:
        'અક્ષરવાડીમાં રાજસ્થાનના ગુલાબી પથ્થરમાંથી નાગર શૈલીના 5 વક્ર શિખરો નિર્મિત છે. ગર્ભગૃહ ઉપર આવેલું મુખ્ય મૂળ શિખર 80 ફૂટ (આશરે 24.4 મી.) ઊંચું છે, જે આત્માની ઊર્ધ્વગતિનું પ્રતીક છે અને મંદિરના સ્થાપત્યની શોભા તથા સંતુલન જાળવે છે.',
    },
  },
  ghummat: {
    en: {
      label: 'Ghummat',
      description:
        'One of the mandir’s 12 carved domes (1 main Ghummat, 6 large, and 5 small). The soaring main Ghummat spans the central Rangamandap assembly hall with concentric corbelled rings and 12 inward-facing murtis carved overhead — part of 24 dome murtis across the 7 hollow domes — inspiring reverence and clear natural acoustics.',
    },
    gu: {
      label: 'ઘુમ્મટ',
      description:
        'મંદિરના 12 કોતરેલા ઘુમ્મટો (1 મુખ્ય, 6 મોટા અને 5 નાના) પૈકીનો આ મુખ્ય ઘુમ્મટ રંગમંડપ ઉપર શોભે છે. તેની અંદરની કોતરણીમાં અને અન્ય 6 મોટા ઘુમ્મટોમાં મળીને કુલ 24 મૂર્તિઓ બિરાજમાન છે, જે ભક્તિમય વાતાવરણ અને સુંદર ધ્વનિ-ગુંજન પ્રદાન કરે છે.',
    },
  },
  kalash: {
    en: {
      label: 'Kalash',
      description:
        'The sacred golden pot finial crowning each shikhar and dome. At the apex of the Mula-Shikhar (~24.4 m), the kalash represents auspiciousness, fullness, and spiritual completion, supporting the vertical brass dhwaja mast above it.',
    },
    gu: {
      label: 'કળશ',
      description:
        'દરેક શિખર અને ઘુમ્મટના ટોચે બિરાજતો આ પવિત્ર સુવર્ણ કળશ શુભત્વ, પૂર્ણતા અને આધ્યાત્મિક સિદ્ધિનું પ્રતીક છે. મૂળ શિખરનો કળશ આશરે 24.4 મી. (80 ફૂટ) ઊંચાઈએ આવેલો છે અને તેની ઉપર ધ્વજદંડ સ્થાપિત છે.',
    },
  },
  amalak: {
    en: {
      label: 'Amalak',
      description:
        'The notched, ribbed stone disc seated directly beneath the kalash. Shaped like the sacred Indian gooseberry (amla), it locks the top courses of the Nagara shikhar into compression while uniting earth and sky symbolically.',
    },
    gu: {
      label: 'આમલક',
      description:
        'કળશની બરાબર નીચે આવેલી ખાંચાવાળી ગોળાકાર પથ્થરની તકતી આમળાં જેવો આકાર ધરાવે છે. નાગર સ્થાપત્યમાં આમલક શિખરના ઉપરના પથ્થરોને મજબૂત જોડાણ આપે છે અને ધરતી તથા આકાશના મિલનનું પ્રતીક છે.',
    },
  },
  'akshar-dwar': {
    en: {
      label: 'Akshar Dwar',
      description:
        'The grand triple-arched sandstone entrance gate welcoming devotees onto the axial plaza. Crowned with scalloped Makara-Torana arches and open mini-chhatris, it frames the sightline toward Nilkanth Varni and the 5 shikhars beyond.',
    },
    gu: {
      label: 'અક્ષર દ્વાર',
      description:
        'મંદિર પરિસરમાં પ્રવેશ કરતાં જ આવતું ભવ્ય ત્રિ-કમાન પ્રવેશદ્વાર. મકર-તોરણની કોતરણી અને નાની છત્રીઓથી શોભતું અક્ષર દ્વાર સીધું નીલકંઠ વર્ણી અને પાંચ શિખરોના દિવ્ય દર્શન કરાવે છે.',
    },
  },
  'nilkanth-varni': {
    en: {
      label: 'Nilkanth Varni',
      description:
        'The gleaming golden murti depicting young Bhagwan Swaminarayan during his seven-year pilgrimage across India. Standing in the serene one-legged tapasya pose holding a kamandalu, he marks the contemplative midpoint between Akshar Dwar and the mandir steps.',
    },
    gu: {
      label: 'નીલકંઠ વર્ણી',
      description:
        'ભગવાન સ્વામિનારાયણની સાત વર્ષની ભારત-યાત્રાની સ્મૃતિ કરાવતી સુવર્ણમય મૂર્તિ. એક પગે તપસ્યાની શાંત મુદ્રા અને હાથમાં કમંડળ ધરાવતા નીલકંઠ વર્ણી અક્ષર દ્વાર અને મંદિરના પગથિયાં વચ્ચે ભક્તોને પ્રેરણા આપે છે.',
    },
  },
  gavaksh: {
    en: {
      label: 'Gavaksh',
      description:
        'Intricately pierced diagonal diamond-lattice stone windows (20 across the mandir). Gavakshs admit soft, glare-free Bhavnagar daylight and cooling cross-breezes into the ambulatory corridors while enriching the outer facade with crisp shadow patterns.',
    },
    gu: {
      label: 'ગવાક્ષ',
      description:
        'મંદિરમાં આવેલી 20 જાળીદાર કોતરેલી પથ્થરની બારીઓ. ગવાક્ષો દ્વારા બહારનો તડકો મૃદુ પ્રકાશ બનીને અંદર પ્રવેશે છે અને ઠંડી હવાની અવરજવર જાળવતાં બાહ્ય દીવાલોને સુંદર કોતરણીની શોભા આપે છે.',
    },
  },
  jharukha: {
    en: {
      label: 'Jharukha',
      description:
        'Projecting carved stone balconies (21 around the mandir), carried on ornate corbels with pierced balustrades, slender colonnettes, and collared eaves. They break up flat masonry planes, cast rhythmic shade, and add depth to the shikhar drums and Samaran bastions.',
    },
    gu: {
      label: 'ઝરૂખો',
      description:
        'મંદિરની ફરતે આવેલા 21 બહાર નીકળતા કોતરેલા પથ્થરના ઝરૂખા. મજબૂત કોર્બેલ, જાળીદાર કઠેડા, નાના સ્તંભો અને છત્રીઓથી સજ્જ ઝરૂખા શિખરના ડ્રમ અને સમરણ બુરજોને ઊંડાણ અને કલાત્મક છાંયો આપે છે.',
    },
  },
  'samaran-bastions': {
    en: {
      label: 'Samaran Bastions',
      description:
        'The three stepped projecting sanctuaries along the rear (-Z) elevation of the mandir. Topped by tiered phamsana roofs, kalashes, and fluttering swallow-tail dhwajas, they anchor the outer pradakshina view and buttress the inner shrines.',
    },
    gu: {
      label: 'સમરણ બુરજો',
      description:
        'મંદિરના પાછળના ભાગમાં આવેલા ત્રણ ભવ્ય પ્રક્ષિપ્ત બુરજો. પગથિયાં જેવા છત-સ્તરો, કળશ અને ફરકતી ધજાઓથી શોભતા આ બુરજો પ્રદક્ષિણા માર્ગને ભવ્યતા આપે છે અને ગર્ભગૃહના ભાગને મજબૂત આધાર પૂરો પાડે છે.',
    },
  },
  garbhagruha: {
    en: {
      label: 'Garbhagruha',
      description:
        'The innermost sanctum housing the carved marble and gold Sinhasan shrines for Akshar Purushottam Maharaj, Ghanshyam Maharaj, Harikrishna Maharaj, Radha Krishna Dev, Ram Panchayatan, Shiv Panchayatan, and Guru Parampara — bathed in warm lamp light for serene darshan.',
    },
    gu: {
      label: 'ગર્ભગૃહ',
      description:
        'મંદિરનું સૌથી પવિત્ર અંતઃસ્થાન, જ્યાં આરસ અને સુવર્ણના સિંહાસનોમાં અક્ષર પુરુષોત્તમ મહારાજ, ઘનશ્યામ મહારાજ, હરિકૃષ્ણ મહારાજ, રાધા કૃષ્ણ દેવ, રામ પંચાયતન, શિવ પંચાયતન અને ગુરુ પરંપરાની મૂર્તિઓ શાંત દીપપ્રકાશમાં બિરાજમાન છે.',
    },
  },
  mandovar: {
    en: {
      label: 'Mandovar',
      description:
        'The richly articulated outer wall enclosing the Garbhagruha. Horizontal ornamental bands wrap continuously around its face alongside 40 carved relief murtis (part of the mandir’s 125 total murtis, with 61 on pillars and 24 inside ghummats), combining narrative devotion with structural masonry courses.',
    },
    gu: {
      label: 'મંડોવર',
      description:
        'ગર્ભગૃહને ફરતી આવેલી કોતરેલી બાહ્ય દીવાલ. આડી શિલ્પ-પટ્ટીઓ સાથે મંડોવરમાં 40 કોતરેલી મૂર્તિઓ બિરાજમાન છે (કુલ 125 મૂર્તિઓમાં 61 સ્તંભો પર, 40 મંડોવરમાં અને 24 ઘુમ્મટોની અંદર), જે ભક્તિ અને સ્થાપત્યનો સુંદર સંગમ છે.',
    },
  },
  jagati: {
    en: {
      label: 'Jagati',
      description:
        'The elevated carved plinth terrace measuring 169 ft long (~51.5 m) by 128 ft wide (~39.0 m). Its seven continuous molded stone tiers raise the entire mandir above the surrounding garden walkways, providing a dry flood-safe foundation and a wide marble platform for clockwise pradakshina.',
    },
    gu: {
      label: 'જગતી',
      description:
        '169 ફૂટ લાંબો (આશરે 51.5 મી.) અને 128 ફૂટ પહોળો (આશરે 39.0 મી.) ઊંચો કોતરેલો ઓટલો. સાત સ્તરોની કોતરણી ધરાવતી આ જગતી મંદિરને પરિસરના બગીચા કરતાં ઊંચે સ્થાપીને મજબૂત પાયો અને પ્રદક્ષિણા માટે વિશાળ આરસનો ચોક પૂરો પાડે છે.',
    },
  },
};

const TOUR_STEP_TEXT = {
  'akshar-dwar': {
    en: {
      title: 'Akshar Dwar',
      caption:
        'Begin outside the triple-arched Akshar Dwar, taking a calm moment as its Makara-Torana crowns frame the axis straight toward the mandir.',
    },
    gu: {
      title: 'અક્ષર દ્વાર',
      caption:
        'ત્રિ-કમાન અક્ષર દ્વારની બહારથી દર્શન પ્રવાસનો પ્રારંભ કરો, જ્યાંથી મકર-તોરણની કમાનો વચ્ચે મંદિરનો સીધો માર્ગ ખુલે છે.',
    },
  },
  'nilkanth-varni': {
    en: {
      title: 'Nilkanth Varni',
      caption:
        'Approach the golden murti of Nilkanth Varni, honoring his austere seven-year spiritual journey before ascending to the mandir terrace.',
    },
    gu: {
      title: 'નીલકંઠ વર્ણી',
      caption:
        'મંદિરના પગથિયાં તરફ આગળ વધતાં પહેલાં સાત વર્ષની કઠોર યાત્રાની સ્મૃતિ કરાવતી નીલકંઠ વર્ણીની સુવર્ણ મૂર્તિને વંદન કરો.',
    },
  },
  steps: {
    en: {
      title: 'Grand Marble Steps',
      caption:
        'Rise up the 8 marble steps onto the 169 ft × 128 ft Jagati plinth, greeted by the carved arcade, fluted pillars, and 7-lobed torana arches.',
    },
    gu: {
      title: 'ભવ્ય આરસનાં પગથિયાં',
      caption:
        '8 આરસનાં પગથિયાં ચઢીને 169 × 128 ફૂટની જગતી પર પધારો, જ્યાં કોતરેલા સ્તંભો અને સાત-પાંખડી તોરણો સ્વાગત કરે છે.',
    },
  },
  darshan: {
    en: {
      title: 'Garbhagruha Darshan',
      caption:
        'Pause beneath the hollow main Ghummat inside the Rangamandap for peaceful darshan of the glowing Sinhasan shrines and sacred deities.',
    },
    gu: {
      title: 'ગર્ભગૃહ દર્શન',
      caption:
        'રંગમંડપના મુખ્ય ઘુમ્મટ નીચે ઊભા રહીને દીપપ્રકાશમાં શોભતા સિંહાસનો અને પ્રતિષ્ઠિત મૂર્તિઓનાં શાંત દર્શન કરો.',
    },
  },
  pradakshina: {
    en: {
      title: 'Clockwise Pradakshina',
      caption:
        'Circle the mandir clockwise — west gallery, rear Samaran bastions, mandovar bands, and east veranda — completing the sacred circumambulation.',
    },
    gu: {
      title: 'જમણે હાથે પ્રદક્ષિણા',
      caption:
        'મંદિરની ફરતે ઘડિયાળના કાંટાની દિશામાં — પશ્ચિમ પરસાળ, પાછળના સમરણ બુરજો, મંડોવર અને પૂર્વ પરસાળ — પવિત્ર પ્રદક્ષિણા પૂર્ણ કરો.',
    },
  },
};

const HISTORY_CONTENT = {
  en: {
    title: 'Aksharwadi Mandir History',
    subtitle: 'BAPS Shri Swaminarayan Mandir · Bhavnagar, Gujarat',
    intro:
      'Constructed in traditional Nagara (Nagradi) architecture using pink stone from Rajasthan, Aksharwadi in Bhavnagar stands as a serene landmark of devotion, craftsmanship, and community service.',
    milestones: [
      {
        label: 'Foundation Stone',
        value: '15 January 2002',
        detail: 'Foundation-stone laying ceremony performed by Pramukh Swami Maharaj.',
      },
      {
        label: 'Murti-Pratishtha',
        value: '19 May 2006 (V.S. 2062, Vaishakh vad 7)',
        detail:
          'Consecration rituals performed by Pramukh Swami Maharaj for Shri Akshar Purushottam Maharaj, and by senior sadhus for the remaining murtis.',
      },
      {
        label: 'Devotees Attending',
        value: '31,000+ devotees',
        detail: 'More than 31,000 devotees gathered to witness the murti-pratishtha celebration.',
      },
    ],
    specsTitle: 'Official Architecture & Counts',
    stats: [
      { label: 'Height', value: '80 ft (~24.4 m)' },
      { label: 'Length', value: '169 ft (~51.5 m)' },
      { label: 'Width', value: '128 ft (~39.0 m)' },
      { label: 'Shikhars', value: '5' },
      { label: 'Domes', value: '12 (1 main + 6 large + 5 small)' },
      { label: 'Carved Pillars', value: '136' },
      { label: 'Ornate Arches (Torans)', value: '136' },
      { label: 'Gavakshs (Windows)', value: '20' },
      { label: 'Jharukhas (Balconies)', value: '21' },
      { label: 'Carved Murtis', value: '125 (61 pillars · 40 mandovar · 24 ghummats)' },
      { label: 'Material & Style', value: 'Pink stone from Rajasthan · Nagara / Nagradi' },
    ],
    deitiesTitle: 'Installed Deities',
    deities: [
      'Akshar Purushottam Maharaj',
      'Ghanshyam Maharaj',
      'Harikrishna Maharaj',
      'Radha Krishna Dev',
      'Ram Panchayatan',
      'Shiv Panchayatan',
      'Guru Parampara',
    ],
    recordNote:
      'Architectural figures and consecration dates reflect the official BAPS 2006 Vicharan record. This interactive 3D scene represents those verified proportions with 14 swallow-tail flags and 152 Aarti Night clay diyas.',
    disclaimer: 'Unofficial fan tribute · Not affiliated with BAPS',
  },

  gu: {
    title: 'અક્ષરવાડી મંદિરનો ઇતિહાસ',
    subtitle: 'BAPS શ્રી સ્વામિનારાયણ મંદિર · ભાવનગર, ગુજરાત',
    intro:
      'રાજસ્થાનના ગુલાબી પથ્થરમાંથી પરંપરાગત નાગર (નાગરી) શૈલીમાં નિર્મિત ભાવનગરનું અક્ષરવાડી મંદિર ભક્તિ, સૂક્ષ્મ શિલ્પકલા અને સમાજસેવાનું શાંત અને ભવ્ય કેન્દ્ર છે.',
    milestones: [
      {
        label: 'ખાતમુહૂર્ત (શિલાન્યાસ)',
        value: '15 જાન્યુઆરી 2002',
        detail: 'પરમ પૂજ્ય પ્રમુખસ્વામી મહારાજના હસ્તે મંદિરનો શિલાન્યાસ વિધિ સંપન્ન થયો.',
      },
      {
        label: 'મૂર્તિ પ્રતિષ્ઠા',
        value: '19 મે 2006 (વિ.સં. 2062, વૈશાખ વદ 7)',
        detail:
          'પ્રમુખસ્વામી મહારાજે શ્રી અક્ષર પુરુષોત્તમ મહારાજની અને વડીલ સંતોએ અન્ય મૂર્તિઓની પ્રાણપ્રતિષ્ઠા કરી.',
      },
      {
        label: 'ઉપસ્થિત હરિભક્તો',
        value: '31,000+ હરિભક્તો',
        detail: 'મૂર્તિ પ્રતિષ્ઠા મહોત્સવમાં 31,000 થી વધુ હરિભક્તોએ લાભ લીધો હતો.',
      },
    ],
    specsTitle: 'સત્તાવાર સ્થાપત્ય અને માપ',
    stats: [
      { label: 'ઊંચાઈ', value: '80 ફૂટ (~24.4 મી.)' },
      { label: 'લંબાઈ', value: '169 ફૂટ (~51.5 મી.)' },
      { label: 'પહોળાઈ', value: '128 ફૂટ (~39.0 મી.)' },
      { label: 'શિખરો', value: '5' },
      { label: 'ઘુમ્મટો', value: '12 (1 મુખ્ય + 6 મોટા + 5 નાના)' },
      { label: 'કોતરેલા સ્તંભો', value: '136' },
      { label: 'કલાત્મક કમાનો (તોરણ)', value: '136' },
      { label: 'ગવાક્ષ (બારીઓ)', value: '20' },
      { label: 'ઝરૂખા', value: '21' },
      { label: 'કોતરેલી મૂર્તિઓ', value: '125 (61 સ્તંભ · 40 મંડોવર · 24 ઘુમ્મટ)' },
      { label: 'પથ્થર અને શૈલી', value: 'રાજસ્થાનનો ગુલાબી પથ્થર · નાગર શૈલી' },
    ],
    deitiesTitle: 'પ્રતિષ્ઠિત મૂર્તિઓ',
    deities: [
      'અક્ષર પુરુષોત્તમ મહારાજ',
      'ઘનશ્યામ મહારાજ',
      'હરિકૃષ્ણ મહારાજ',
      'રાધા કૃષ્ણ દેવ',
      'રામ પંચાયતન',
      'શિવ પંચાયતન',
      'ગુરુ પરંપરા',
    ],
    recordNote:
      'સ્થાપત્યનાં માપ અને પ્રતિષ્ઠા તિથિઓ સત્તાવાર BAPS 2006 વિચરણ નોંધ પર આધારિત છે. આ 3D પ્રતિકૃતિમાં તે પ્રમાણો સાથે 14 ફરકતી ધજાઓ અને આરતી રાત્રિ માટે 152 માટીના દીવડાઓ દર્શાવવામાં આવ્યા છે.',
    disclaimer: 'અનધિકૃત ચાહક શ્રદ્ધાંજલિ · BAPS સાથે સંલગ્ન નથી',
  },
};

export function t(key, lang) {
  const l = resolveLang(lang);
  return UI_STRINGS[l]?.[key] ?? UI_STRINGS.en[key] ?? key;
}

export function getPresetText(id, lang) {
  const l = resolveLang(lang);
  const entry = PRESET_TEXT[id];
  if (!entry) return { label: id, hint: '' };
  return entry[l] ?? entry.en;
}

export function getMoodText(id, lang) {
  const l = resolveLang(lang);
  const entry = MOOD_TEXT[id];
  if (!entry) return { label: id, subtitle: '' };
  return entry[l] ?? entry.en;
}

export function getQualityText(id, lang) {
  const l = resolveLang(lang);
  const entry = QUALITY_TEXT[id];
  if (!entry) return { label: id };
  return entry[l] ?? entry.en;
}

export function getHotspotText(id, lang) {
  const l = resolveLang(lang);
  const entry = HOTSPOT_TEXT[id];
  if (!entry) return { label: id, description: '' };
  return entry[l] ?? entry.en;
}

export function getTourStepText(id, lang) {
  const l = resolveLang(lang);
  const entry = TOUR_STEP_TEXT[id];
  if (!entry) return { title: id, caption: '' };
  return entry[l] ?? entry.en;
}

export function getHistoryContent(lang) {
  const l = resolveLang(lang);
  return HISTORY_CONTENT[l] ?? HISTORY_CONTENT.en;
}

export { SUPPORTED_LANGS };
