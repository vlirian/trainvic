const STORAGE_KEY = 'retoSinAlcoholData';
const HABIT_SYNC_KEY = 'trainvic-sobriety-habit-sync-v1';
const HABIT_SYNC_ID = 'sin_alcohol';

const todayDateEl = document.getElementById('todayDate');
const streakDaysEl = document.getElementById('streakDays');
const moneySavedEl = document.getElementById('moneySaved');
const dryDaysEl = document.getElementById('dryDays');
const weeklyStatsEl = document.getElementById('weeklyStats');
const historyListEl = document.getElementById('historyList');
const statusEl = document.getElementById('status');
const badgesGridEl = document.getElementById('badgesGrid');
const nextBadgeEl = document.getElementById('nextBadge');
const riskAlertEl = document.getElementById('riskAlert');
const riskMessageEl = document.getElementById('riskMessage');
const riskPlanListEl = document.getElementById('riskPlanList');
const petStageHeroEl = document.getElementById('petStageHero');
const petStageLabelEl = document.getElementById('petStageLabel');
const petStageTitleEl = document.getElementById('petStageTitle');
const petStageMetaEl = document.getElementById('petStageMeta');
const petStageNoteEl = document.getElementById('petStageNote');
const petProgressTextEl = document.getElementById('petProgressText');
const petProgressPercentEl = document.getElementById('petProgressPercent');
const petProgressFillEl = document.getElementById('petProgressFill');
const goPlanBtn = document.getElementById('goPlan');
const planSectionEl = document.getElementById('plan');
const medalLevelEl = document.getElementById('medalLevel');
const goalTextEl = document.getElementById('goalText');
const goalFillEl = document.getElementById('goalFill');
const dailySpendEstimateInput = document.getElementById('dailySpendEstimate');
const targetDaysInput = document.getElementById('targetDays');
const saveSettingsBtn = document.getElementById('saveSettings');
const exportPdfReportBtn = document.getElementById('exportPdfReport');
const challengeNameInput = document.getElementById('challengeName');
const challengeStartDateInput = document.getElementById('challengeStartDate');
const currencyCodeInput = document.getElementById('currencyCode');
const reminderHourInput = document.getElementById('reminderHour');
const showMoneyInput = document.getElementById('showMoney');
const weekStartsMondayInput = document.getElementById('weekStartsMonday');
const enableNotificationsInput = document.getElementById('enableNotifications');
const riskNotificationsInput = document.getElementById('riskNotifications');
const notificationLeadMinutesInput = document.getElementById('notificationLeadMinutes');
const ambientVolumeSettingInput = document.getElementById('ambientVolumeSetting');
const requestNotificationsBtn = document.getElementById('requestNotifications');
const notificationStatusEl = document.getElementById('notificationStatus');
const exportDataBtn = document.getElementById('exportData');
const importDataInput = document.getElementById('importData');
const resetDataBtn = document.getElementById('resetData');
const dailyNoteInput = document.getElementById('dailyNote');
const filterBtns = document.querySelectorAll('.filter-btn');
const startBreathBtn = document.getElementById('startBreath');
const stopBreathBtn = document.getElementById('stopBreath');
const breathStepEl = document.getElementById('breathStep');
const breathTimerEl = document.getElementById('breathTimer');
const breathOrbEl = document.getElementById('breathOrb');
const breathPhaseEl = document.getElementById('breathPhase');
const toggleBreathVoiceBtn = document.getElementById('toggleBreathVoice');
const toggleBreathBellBtn = document.getElementById('toggleBreathBell');
const playRainBtn = document.getElementById('playRain');
const playWavesBtn = document.getElementById('playWaves');
const stopAmbientBtn = document.getElementById('stopAmbient');
const ambientVolumeInput = document.getElementById('ambientVolume');
const ambientStatusEl = document.getElementById('ambientStatus');
const markGroundingBtn = document.getElementById('markGrounding');
const startUrgeBtn = document.getElementById('startUrge');
const stopUrgeBtn = document.getElementById('stopUrge');
const urgeTimerEl = document.getElementById('urgeTimer');
const urgeTextEl = document.getElementById('urgeText');
const prevMonthBtn = document.getElementById('prevMonth');
const nextMonthBtn = document.getElementById('nextMonth');
const calendarTitleEl = document.getElementById('calendarTitle');
const calendarGridEl = document.getElementById('calendarGrid');
const calendarMonthStatEl = document.getElementById('calendarMonthStat');
const calendarWeekdaysEl = document.getElementById('calendarWeekdays');
const clockSecondsEl = document.getElementById('clockSeconds');
const clockMinutesEl = document.getElementById('clockMinutes');
const clockHoursEl = document.getElementById('clockHours');
const clockDaysEl = document.getElementById('clockDays');
const clockWeeksEl = document.getElementById('clockWeeks');
const clockYearsEl = document.getElementById('clockYears');
const clockStartHintEl = document.getElementById('clockStartHint');
const sidebarLinks = document.querySelectorAll('.sidebar-link');
const navSections = document.querySelectorAll('.nav-section');
const layoutEl = document.querySelector('.layout');
const appEl = document.querySelector('.app');
const toggleSidebarBtn = document.getElementById('toggleSidebar');
const toggleThemeBtn = document.getElementById('toggleTheme');
const stylePresetEl = document.getElementById('stylePreset');
const dailyQuoteEl = document.getElementById('dailyQuote');
const newQuoteBtn = document.getElementById('newQuote');
const markDryTodayBtn = document.getElementById('markDryToday');
const markDrinkTodayBtn = document.getElementById('markDrinkToday');
const openCalmBtn = document.getElementById('openCalm');
const openRedPlanBtn = document.getElementById('openRedPlan');
const autopilotGaugeEl = document.getElementById('autopilotGauge');
const autopilotScoreEl = document.getElementById('autopilotScore');
const autopilotLabelEl = document.getElementById('autopilotLabel');
const autopilotSummaryEl = document.getElementById('autopilotSummary');
const autopilotTimelineEl = document.getElementById('autopilotTimeline');
const autopilotActionsEl = document.getElementById('autopilotActions');
const autopilotForecastEl = document.getElementById('autopilotForecast');
const autopilotResetBtn = document.getElementById('autopilotReset');
const weeklyChecklistEl = document.getElementById('weeklyChecklist');
const calorieDrinkEl = document.getElementById('calorieDrink');
const calorieCategoryEl = document.getElementById('calorieCategory');
const calorieQtyEl = document.getElementById('calorieQty');
const addCalorieDrinkBtn = document.getElementById('addCalorieDrink');
const clearTodayCaloriesBtn = document.getElementById('clearTodayCalories');
const calTodayEl = document.getElementById('calToday');
const calWeekEl = document.getElementById('calWeek');
const calMonthEl = document.getElementById('calMonth');
const calAvoidedEl = document.getElementById('calAvoided');
const calorieHistoryEl = document.getElementById('calorieHistory');
const calorieChartEl = document.getElementById('calorieChart');
const advancedChartsEl = document.getElementById('advancedCharts');
const motivationFocusEl = document.getElementById('motivationFocus');
const motivationMetricsEl = document.getElementById('motivationMetrics');
const motivationPromptsEl = document.getElementById('motivationPrompts');
const motivationWallEl = document.getElementById('motivationWall');
const visionBoardSummaryEl = document.getElementById('visionBoardSummary');
const visionBoardGridEl = document.getElementById('visionBoardGrid');
const refreshWallBtn = document.getElementById('refreshWall');
const completeMissionBtn = document.getElementById('completeMission');
const riskScoreTodayEl = document.getElementById('riskScoreToday');
const riskForecastTodayEl = document.getElementById('riskForecastToday');
const todayRecommendationEl = document.getElementById('todayRecommendation');
const todayRecommendationNoteEl = document.getElementById('todayRecommendationNote');
const todayRecommendationBtn = document.getElementById('todayRecommendationBtn');
const shieldTitleEl = document.getElementById('shieldTitle');
const shieldWindowEl = document.getElementById('shieldWindow');
const shieldLevelEl = document.getElementById('shieldLevel');
const shieldChecklistEl = document.getElementById('shieldChecklist');
const coachTitleEl = document.getElementById('coachTitle');
const coachToneEl = document.getElementById('coachTone');
const coachMessageEl = document.getElementById('coachMessage');
const coachChecklistEl = document.getElementById('coachChecklist');
const coachReadAloudBtn = document.getElementById('coachReadAloud');
const coachPrimaryBtn = document.getElementById('coachPrimaryBtn');
const topTriggersEl = document.getElementById('topTriggers');
const topHelpersEl = document.getElementById('topHelpers');
const panicBtn = document.getElementById('panicBtn');
const startCrisisBtn = document.getElementById('startCrisis');
const nextCrisisStepBtn = document.getElementById('nextCrisisStep');
const stopCrisisBtn = document.getElementById('stopCrisis');
const crisisStepTextEl = document.getElementById('crisisStepText');
const crisisTimerEl = document.getElementById('crisisTimer');
const sosCallPrimaryEl = document.getElementById('sosCallPrimary');
const sosWhatsappPrimaryEl = document.getElementById('sosWhatsappPrimary');
const sosWhatsappBackupEl = document.getElementById('sosWhatsappBackup');
const crisisChecklistEl = document.getElementById('crisisChecklist');
const completeCrisisBtn = document.getElementById('completeCrisis');
const crisisStatsEl = document.getElementById('crisisStats');
const crisisWeekChartEl = document.getElementById('crisisWeekChart');
const recoveryLightEl = document.getElementById('recoveryLight');
const recoveryTextEl = document.getElementById('recoveryText');

const moodInput = document.getElementById('mood');
const cravingInput = document.getElementById('craving');
const moodValueEl = document.getElementById('moodValue');
const cravingValueEl = document.getElementById('cravingValue');

const checkinForm = document.getElementById('checkinForm');
const savePlanBtn = document.getElementById('savePlan');

const DEFAULT_DATA = {
  settings: {
    dailySpendEstimate: 6,
    targetDays: 90,
    challengeName: 'FreeMind',
    challengeStartDate: '',
    currencyCode: 'EUR',
    reminderHour: '21:00',
    showMoney: true,
    weekStartsMonday: true,
    breathVoice: true,
    breathBell: true,
    coachVoice: false,
    ambientVolume: 45,
    enableNotifications: false,
    riskNotifications: true,
    notificationLeadMinutes: 35,
  },
  plan: {
    action1: '',
    action2: '',
    action3: '',
    why: '',
    warningSigns: '',
    orange1: '',
    orange2: '',
    orange3: '',
    red1: '',
    red2: '',
    red3: '',
    contact1: '',
    contact2: '',
    safePlace: '',
    rescueKit: '',
    recoveryPlan: '',
  },
  badgeHistory: {},
  weeklyGoals: {},
  dailyShield: {},
  motivation: {
    dailyMissionDone: {},
    pinnedRewardId: 'escape',
    claimedRewards: {},
  },
  autopilotDaily: {},
  calorieLogs: [],
  crisisSessions: [],
  logs: [],
};

let historyFilter = 'all';
let breathInterval = null;
let urgeInterval = null;
let calendarCursor = new Date();
calendarCursor = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth(), 1);
let sidebarCollapsed = false;
let sobrietyClockInterval = null;
let crisisInterval = null;
let crisisRemaining = 10 * 60;
let crisisStepIndex = 0;
let crisisChecks = [false, false, false, false, false];
let recommendationTarget = 'checkin';
let motivationShuffle = 0;
let coachPrimaryTarget = 'checkin';
let audioCtx = null;
let ambientAudio = null;
let ambientTrackKey = null;
let scheduledNotificationTimers = [];

const CRISIS_STEPS = [
  'Paso 1: alejate del alcohol y bebe agua ahora.',
  'Paso 2: respiracion 4-4-6 durante 2 minutos.',
  'Paso 3: sal a caminar 5-10 minutos o cambia de entorno.',
  'Paso 4: escribe como te sientes en una frase corta.',
  'Paso 5: llama o manda SOS a tu contacto de apoyo.',
];

const BADGES = [
  {
    days: 1,
    title: '24 horas',
    icon: '🌅',
    benefit: 'Cero resaca, mejor hidratacion y arranca el primer ahorro.',
  },
  {
    days: 3,
    title: '3 dias',
    icon: '🧠',
    benefit: 'Mas claridad mental y menos hinchazon; fase clave de adaptacion.',
  },
  {
    days: 7,
    title: '1 semana',
    icon: '⚡',
    benefit: 'Mas energia, mejor descanso y menos cansancio por la manana.',
  },
  {
    days: 14,
    title: '2 semanas',
    icon: '🌿',
    benefit: 'Menos inflamacion abdominal, mejor piel y mejor rendimiento.',
  },
  {
    days: 30,
    title: '1 mes',
    icon: '🏔️',
    benefit: 'Mejor sueno, mejor animo y mejoras visibles en tension y habitos.',
  },
  {
    days: 90,
    title: '3 meses',
    icon: '🛠️',
    benefit: 'Habitos mas consolidados, mas autoestima y mayor control personal.',
  },
  {
    days: 180,
    title: '6 meses',
    icon: '🧭',
    benefit: 'Cambio fisico y mental notable con menos ansiedad y mas constancia.',
  },
  {
    days: 365,
    title: '1 ano',
    icon: '👑',
    benefit: 'Gran reduccion de riesgos y sensacion fuerte de dominio personal.',
  },
  {
    days: 730,
    title: '2 anos',
    icon: '💠',
    benefit: 'Beneficios acumulados en salud cardiovascular, energia y calidad de vida.',
  },
  {
    days: 1825,
    title: '5 anos',
    icon: '🏆',
    benefit: 'Base de vida estable sin alcohol y riesgos mucho mas bajos a largo plazo.',
  },
];

const PUPPY_STAGES = [
  { month: 'Mes 1', days: 1, title: 'Arranque valiente', meta: 'El cuerpo empieza a salir de la niebla.', note: 'Primer corte de inercia: menos caos y más dirección.' },
  { month: 'Mes 2', days: 30, title: 'Menos inflamación', meta: 'Sueño más limpio y cara menos cargada.', note: 'Aquí suele empezar a notarse el cambio por fuera y por dentro.' },
  { month: 'Mes 3', days: 60, title: 'Más claridad', meta: 'Más foco mental y menos arrastre físico.', note: 'Tu energía empieza a ser más estable y predecible.' },
  { month: 'Mes 4', days: 90, title: 'Estabilidad real', meta: 'Tu sistema nervioso empieza a confiar más en la rutina.', note: 'Ya no es solo aguantar: es construir una base seria.' },
  { month: 'Mes 5', days: 120, title: 'Energía más limpia', meta: 'Más presencia, menos impulsividad y mejor tono general.', note: 'La sensación corporal suele ser mucho más ligera.' },
  { month: 'Mes 6', days: 150, title: 'Cambio visible', meta: 'Se nota en la cara, el ánimo y la forma de estar.', note: 'Tu día a día empieza a parecerse más a quien quieres ser.' },
  { month: 'Mes 7', days: 180, title: 'Base sólida', meta: 'Los hábitos empiezan a sostener más que la fuerza de voluntad.', note: 'Llegar aquí ya habla de una nueva estructura interna.' },
  { month: 'Mes 8', days: 210, title: 'Más ligereza', meta: 'Menos ruido interno, más consistencia.', note: 'Las decisiones cuestan menos cuando la rutina ya empuja a favor.' },
  { month: 'Mes 9', days: 240, title: 'Brillo propio', meta: 'Más autoestima, más presencia y menos automático.', note: 'Cada día limpio refuerza mucho la confianza personal.' },
  { month: 'Mes 10', days: 270, title: 'Control real', meta: 'Respondes mejor incluso en días complicados.', note: 'Ya hay dominio, no solo resistencia.' },
  { month: 'Mes 11', days: 300, title: 'Dominio sereno', meta: 'La calma aparece antes y dura más.', note: 'Tu cuerpo y tu cabeza reconocen la seguridad del proceso.' },
  { month: 'Mes 12', days: 365, title: 'Nueva versión', meta: 'Un año cambiando cuerpo, mente y vida.', note: 'Esta etapa ya no es una racha: es una identidad consolidada.' },
];

const QUOTES = [
  'Hoy no necesito hacerlo perfecto, solo mantenerme presente.',
  'Un impulso dura minutos; tu progreso puede durar años.',
  'Respira, espera, decide con calma. Esa es tu fuerza.',
  'Cada no al alcohol es un si a tu version mas libre.',
  'La disciplina de hoy es la paz de manana.',
  'Tu identidad se construye en decisiones pequeñas repetidas con cariño.',
  'Nadie te quita el mérito de elegirte a ti hoy.',
  'No estás perdiendo alcohol; estás recuperando claridad.',
  'A veces avanzar es solo no ceder durante diez minutos más.',
  'Lo que hoy parece esfuerzo, mañana se sentirá como libertad.',
  'Tu sistema nervioso también merece aprender a vivir en paz.',
  'Cada noche cerrada sin beber refuerza una nueva versión de ti.',
  'No todo impulso merece obediencia.',
  'Tu futuro yo te está mirando con orgullo desde delante.',
  'Hoy puedes elegir alivio real, no alivio rápido.',
  'Lo difícil de esta hora puede ser la victoria de esta semana.',
  'La calma también se entrena.',
  'Sostenerte hoy vale más que impresionarte hoy.',
  'Tu cuerpo recuerda cada día que lo tratas mejor.',
  'No necesitas demostrar nada bebiendo; ya estás haciendo algo enorme.',
  'Un día limpio puede cambiar el tono entero de la semana.',
  'Cuando te proteges, también proteges todo lo que quieres construir.',
  'La noche pasa. Lo que ganas por no beber se queda.',
  'Ser constante también es una forma de quererte.',
  'No estás empezando de cero: estás empezando con experiencia.',
];

const MANTRAS = {
  alto: [
    'No necesito decidir para siempre; solo necesito no beber ahora.',
    'Primero me pongo a salvo, luego ya pienso.',
    'Este impulso sube y baja; yo no tengo que subir con él.',
    'Apoyo primero, soledad después si todavía hace falta.',
  ],
  medio: [
    'Si me adelanto al impulso, gano mucha fuerza.',
    'Cinco minutos de calma ahora valen mucho más que improvisar luego.',
    'Planear la tarde me protege más que confiar en la voluntad.',
    'No estoy en crisis; estoy a tiempo.',
  ],
  bajo: [
    'Hoy consolidamos, no negociamos.',
    'La mejor motivación es cerrar bien un día normal.',
    'Mi nueva normalidad también merece celebrarse.',
    'La constancia silenciosa también transforma la vida.',
  ],
};

const DAILY_MISSIONS = [
  { key: 'checkin', level: 'all', title: 'Cierra el día con verdad', text: 'Haz tu check-in antes de la noche y escribe una nota honesta de una línea.' },
  { key: 'walk', level: 'all', title: 'Mueve el cuerpo 10 minutos', text: 'Camina 10 minutos sin móvil y deja que el cuerpo baje revoluciones.' },
  { key: 'water', level: 'all', title: 'Hidratación inteligente', text: 'Bebe dos vasos de agua antes del tramo más delicado del día.' },
  { key: 'call', level: 'alto', title: 'Apoyo preventivo', text: 'Manda un mensaje o llama a alguien antes de que el impulso suba.' },
  { key: 'safe', level: 'alto', title: 'Cambia de entorno', text: 'Aléjate del lugar o rutina donde más fácil sería beber.' },
  { key: 'breath', level: 'medio', title: 'Respiración protectora', text: 'Haz una ronda completa de 4-4-6 aunque todavía te notes bien.' },
  { key: 'prep', level: 'medio', title: 'Prepara tu noche', text: 'Deja lista una bebida alternativa y una salida de emergencia social.' },
  { key: 'reward', level: 'bajo', title: 'Recompensa limpia', text: 'Regálate algo pequeño hoy por sostener la racha con elegancia.' },
  { key: 'focus', level: 'bajo', title: 'Blindaje de rutina', text: 'Planifica tu próxima comida o tu mañana para no improvisar cansado.' },
];

const JOURNAL_PROMPTS = [
  '¿Qué estoy intentando sentir o evitar cuando pienso en beber?',
  '¿Qué parte del día me cuesta más sostener y qué necesito ahí?',
  '¿Qué prueba tengo de que hoy ya he sido más fuerte que ayer?',
  'Si esta noche acaba bien, ¿qué habré hecho en la hora clave?',
  '¿Qué me diría alguien que me quiere si me viera justo ahora?',
  '¿Qué pequeño gesto me haría sentir orgulloso antes de dormir?',
  '¿Qué patrón quiero romper hoy con una decisión distinta?',
  '¿Qué estaba buscando en el alcohol que hoy puedo darme mejor de otra forma?',
];

const RESET_CARDS = [
  'Pon el cuerpo en movimiento: agua fría en manos, cara y paseo corto.',
  'Hazte una promesa de 15 minutos, no de toda la noche.',
  'Si aparece el “da igual”, responde con una acción física inmediata.',
  'Reduce la decisión: sal del sitio, cambia de habitación o llama ya.',
  'No discutas con el impulso cansado. Muévete antes de razonar.',
  'Prepara una alternativa visible: vaso, hielo, bebida fría y manos ocupadas.',
  'Recuerda: el pico del impulso baja más rápido de lo que parece.',
  'Si te notas vulnerable, adelanta el apoyo. No esperes a estar peor.',
];

const VISION_REWARDS = [
  { id: 'ritual', icon: '☕', title: 'Ritual premium', amount: 45, streakDays: 7, note: 'Un desayuno especial, un libro o una tarde solo para ti.' },
  { id: 'escape', icon: '🌄', title: 'Mini escapada', amount: 180, streakDays: 21, note: 'Una noche fuera o un plan distinto para celebrar claridad.' },
  { id: 'body', icon: '🏃', title: 'Equipo para cuidarte', amount: 320, streakDays: 45, note: 'Zapatillas, material deportivo o algo que refuerce tu nueva rutina.' },
  { id: 'growth', icon: '🧠', title: 'Inversión en crecimiento', amount: 650, streakDays: 90, note: 'Terapia, formación o una experiencia que sostenga tu cambio.' },
  { id: 'travel', icon: '✈️', title: 'Viaje libertad', amount: 1200, streakDays: 180, note: 'Un viaje o fondo importante construido con decisiones limpias.' },
];

const AMBIENT_TRACKS = {
  rain: { key: 'rain', label: 'Lluvia', src: 'assets/audio/rain.mp3' },
  waves: { key: 'waves', label: 'Olas', src: 'assets/audio/waves.mp3' },
};

const WEEKLY_GOALS = [
  'Hacer 5 check-ins esta semana',
  'Usar una tecnica de calma al menos 2 veces',
  'Dormir 7h o mas en 4 noches',
  'Completar 3 dias seguidos sin beber',
];
const AUTOPILOT_ACTIONS = [
  { key: 'agua', icon: '💧', title: 'Hidratación doble', note: 'Toma 2 vasos de agua antes del tramo sensible.' },
  { key: 'comida', icon: '🍽️', title: 'Comida de protección', note: 'Evita llegar con hambre alta a la tarde/noche.' },
  { key: 'movimiento', icon: '🚶', title: 'Movimiento 10 min', note: 'Paseo o activación corta para bajar tensión.' },
  { key: 'apoyo', icon: '📲', title: 'Contacto preventivo', note: 'Envía un mensaje breve a tu red de apoyo.' },
];
const AVOIDED_KCAL_PER_DRY_DAY = 650;
const KCAL_PER_KG_FAT = 8000;

function getAvoidedCaloriesFromDryDays(dryDays) {
  return Math.round(Number(dryDays || 0) * AVOIDED_KCAL_PER_DRY_DAY);
}

function getEstimatedFatLossKg(avoidedCalories) {
  return Number(avoidedCalories || 0) / KCAL_PER_KG_FAT;
}
let calorieChartRoot = null;
let advancedChartsRoot = null;
let motivationWallRoot = null;

const DRINK_CALORIES = [
  { key: 'caña cerveza 200ml', serving: '200 ml', min: 80, max: 100 },
  { key: 'tercio/lata cerveza 330ml', serving: '330 ml', min: 130, max: 170 },
  { key: 'pinta cerveza 500ml', serving: '500 ml', min: 200, max: 260 },
  { key: 'cerveza 0,0 330ml', serving: '330 ml', min: 60, max: 90 },
  { key: 'cerveza sin alcohol 330ml', serving: '330 ml', min: 70, max: 110 },
  { key: 'cerveza IPA 330ml', serving: '330 ml', min: 180, max: 260 },
  { key: 'vino tinto copa', serving: '150 ml', min: 120, max: 130 },
  { key: 'vino blanco copa', serving: '150 ml', min: 115, max: 130 },
  { key: 'vino rosado copa', serving: '150 ml', min: 110, max: 125 },
  { key: 'vino dulce copa', serving: '100 ml', min: 140, max: 180 },
  { key: 'cava/brut copa', serving: '150 ml', min: 100, max: 120 },
  { key: 'vermut', serving: '100 ml', min: 130, max: 170 },
  { key: 'sangria', serving: '250 ml', min: 180, max: 280 },
  { key: 'tinto de verano', serving: '250 ml', min: 120, max: 200 },
  { key: 'whisky solo', serving: '50 ml', min: 110, max: 125 },
  { key: 'ron solo', serving: '50 ml', min: 110, max: 125 },
  { key: 'ginebra sola', serving: '50 ml', min: 110, max: 125 },
  { key: 'vodka solo', serving: '50 ml', min: 110, max: 125 },
  { key: 'tequila', serving: '50 ml', min: 110, max: 125 },
  { key: 'brandy/coñac', serving: '50 ml', min: 110, max: 130 },
  { key: 'anis dulce', serving: '50 ml', min: 150, max: 190 },
  { key: 'licor de hierbas', serving: '50 ml', min: 150, max: 200 },
  { key: 'pacharan', serving: '50 ml', min: 140, max: 180 },
  { key: 'crema de whisky', serving: '50 ml', min: 160, max: 190 },
  { key: 'gin-tonic normal', serving: '1 copa', min: 180, max: 250 },
  { key: 'gin-tonic zero', serving: '1 copa', min: 110, max: 140 },
  { key: 'ron-cola normal', serving: '1 copa', min: 220, max: 300 },
  { key: 'ron-cola zero', serving: '1 copa', min: 110, max: 140 },
  { key: 'whisky-cola normal', serving: '1 copa', min: 220, max: 300 },
  { key: 'whisky-cola zero', serving: '1 copa', min: 110, max: 140 },
  { key: 'vodka-limon normal', serving: '1 copa', min: 220, max: 320 },
  { key: 'vodka-limon zero', serving: '1 copa', min: 110, max: 150 },
  { key: 'mojito', serving: '1 vaso', min: 180, max: 260 },
  { key: 'piña colada', serving: '1 vaso', min: 300, max: 500 },
  { key: 'margarita', serving: '1 copa', min: 200, max: 300 },
  { key: 'aperol spritz', serving: '1 copa', min: 180, max: 250 },
  { key: 'espresso martini', serving: '1 copa', min: 220, max: 320 },
  { key: 'long island iced tea', serving: '1 vaso', min: 350, max: 500 },
  { key: 'chupito tequila', serving: '30 ml', min: 65, max: 75 },
  { key: 'chupito licor dulce', serving: '30 ml', min: 90, max: 130 },
];

const MOTIVATION_IMAGES = [
  'https://images.unsplash.com/photo-1470167290877-7d5d3446de4c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1434596922112-19c563067271?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1490730141103-6cac27aaab94?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1519834785169-98be25ec3f84?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1528715471579-d1bcf0ba5e83?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1493246507139-91e8fad9978e?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1200&q=80',
];

let badgesReactRoot = null;

function renderBadgesReact(streak, badgeHistory) {
  if (!window.React || !window.ReactDOM || !badgesGridEl) return;
  if (!badgesReactRoot) badgesReactRoot = ReactDOM.createRoot(badgesGridEl);

  function BadgeCard({ badge }) {
    const unlocked = streak >= badge.days;
    const unlockedDate = badgeHistory[String(badge.days)];
    const unlockedDateText = unlockedDate
      ? new Date(unlockedDate).toLocaleDateString('es-ES')
      : '';
    const stateText = unlocked ? 'Desbloqueada' : 'Bloqueada';

    return React.createElement(
      'article',
      { className: `badge ${unlocked ? 'unlocked' : 'locked'}` },
      React.createElement(
        'div',
        { className: 'badge-top' },
        React.createElement(
          'div',
          { className: 'badge-title-wrap' },
          React.createElement('span', { className: 'badge-icon' }, badge.icon || '🎖️'),
          React.createElement('strong', null, badge.title)
        ),
        React.createElement('span', { className: 'badge-state' }, stateText)
      ),
      React.createElement('p', null, badge.benefit),
      React.createElement(
        'div',
        { className: 'badge-meta' },
        React.createElement('span', { className: 'badge-days' }, `Hito: ${badge.days} dias`),
        unlockedDateText
          ? React.createElement('span', { className: 'badge-date' }, `Desde: ${unlockedDateText}`)
          : React.createElement('span', { className: 'badge-date' }, 'Pendiente')
      )
    );
  }

  function BadgeList() {
    return React.createElement(
      React.Fragment,
      null,
      BADGES.map((badge) => React.createElement(BadgeCard, { key: badge.days, badge }))
    );
  }

  badgesReactRoot.render(React.createElement(BadgeList));
}

function formatToday() {
  return new Date().toISOString().slice(0, 10);
}

function toLocalMidnightMs(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
}

function getSobrietyStartDate(logs, settings) {
  const sortedAsc = [...logs].sort((a, b) => (a.date > b.date ? 1 : -1));
  const lastYes = [...sortedAsc].reverse().find((l) => l.drank === 'yes');
  if (lastYes) {
    const base = toLocalMidnightMs(lastYes.date);
    const nextDay = new Date(base);
    nextDay.setDate(nextDay.getDate() + 1);
    return nextDay;
  }

  const firstNo = sortedAsc.find((l) => l.drank === 'no');
  if (firstNo) return new Date(toLocalMidnightMs(firstNo.date));

  if (settings.challengeStartDate) return new Date(toLocalMidnightMs(settings.challengeStartDate));
  return new Date(toLocalMidnightMs(formatToday()));
}

function updateSobrietyClock(data) {
  if (!clockSecondsEl) return;
  const start = getSobrietyStartDate(data.logs, data.settings);
  const now = new Date();
  const elapsedSec = Math.max(0, Math.floor((now.getTime() - start.getTime()) / 1000));

  const minutes = Math.floor(elapsedSec / 60);
  const hours = Math.floor(elapsedSec / 3600);
  const days = Math.floor(elapsedSec / 86400);
  const weeks = Math.floor(days / 7);
  const years = Math.floor(days / 365.25);

  clockSecondsEl.textContent = String(elapsedSec);
  clockMinutesEl.textContent = String(minutes);
  clockHoursEl.textContent = String(hours);
  clockDaysEl.textContent = String(days);
  clockWeeksEl.textContent = String(weeks);
  clockYearsEl.textContent = String(years);

  clockStartHintEl.textContent = `Contando desde: ${start.toLocaleDateString('es-ES')}`;
}

function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return structuredClone(DEFAULT_DATA);

  try {
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_DATA),
      ...parsed,
      settings: { ...DEFAULT_DATA.settings, ...(parsed.settings || {}) },
      plan: { ...DEFAULT_DATA.plan, ...(parsed.plan || {}) },
      badgeHistory: parsed.badgeHistory && typeof parsed.badgeHistory === 'object' ? parsed.badgeHistory : {},
      weeklyGoals: parsed.weeklyGoals && typeof parsed.weeklyGoals === 'object' ? parsed.weeklyGoals : {},
      dailyShield: parsed.dailyShield && typeof parsed.dailyShield === 'object' ? parsed.dailyShield : {},
      motivation: { ...DEFAULT_DATA.motivation, ...(parsed.motivation || {}) },
      autopilotDaily: parsed.autopilotDaily && typeof parsed.autopilotDaily === 'object' ? parsed.autopilotDaily : {},
      calorieLogs: Array.isArray(parsed.calorieLogs) ? parsed.calorieLogs : [],
      crisisSessions: Array.isArray(parsed.crisisSessions) ? parsed.crisisSessions : [],
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
    };
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

function readHabitSyncMarker() {
  try {
    const raw = localStorage.getItem(HABIT_SYNC_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeHabitSyncMarker(marker) {
  try {
    localStorage.setItem(HABIT_SYNC_KEY, JSON.stringify(marker || {}));
  } catch {}
}

async function syncSinAlcoholHabit(logs = []) {
  const currentMarker = readHabitSyncMarker();
  const currentState = new Map();

  (logs || []).forEach((log) => {
    if (!log?.date || (log.drank !== 'yes' && log.drank !== 'no')) return;
    currentState.set(log.date, log.drank);
  });

  const updates = [];

  currentState.forEach((drank, date) => {
    if (currentMarker[date] !== drank) {
      updates.push({
        habitId: HABIT_SYNC_ID,
        date,
        completed: drank === 'no',
      });
    }
  });

  Object.keys(currentMarker).forEach((date) => {
    if (!currentState.has(date)) {
      updates.push({
        habitId: HABIT_SYNC_ID,
        date,
        completed: false,
      });
    }
  });

  if (!updates.length) return;

  try {
    const response = await fetch('/api/habits', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ updates }),
    });

    if (!response.ok) return;

    const nextMarker = {};
    currentState.forEach((drank, date) => {
      nextMarker[date] = drank;
    });
    writeHabitSyncMarker(nextMarker);
    try {
      window.parent?.postMessage({ type: 'trainvic-sobriety-updated' }, window.location.origin);
    } catch {}
  } catch {}
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  void syncSinAlcoholHabit(data.logs || []);
}

function updateSettingsPatch(patch) {
  const live = loadData();
  live.settings = { ...live.settings, ...patch };
  saveData(live);
  return live;
}

function stopSpeech() {
  try {
    window.speechSynthesis?.cancel();
  } catch {}
}

function speakText(text, rate = 0.95) {
  if (!text || !window.speechSynthesis) return;
  stopSpeech();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'es-ES';
  utterance.rate = rate;
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
}

function ensureAudioContext() {
  if (audioCtx) return audioCtx;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  audioCtx = new Ctx();
  return audioCtx;
}

function playBellTone(type = 'soft') {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type === 'hold' ? 'triangle' : 'sine';
  osc.frequency.value = type === 'inhale' ? 432 : type === 'exhale' ? 396 : 520;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.05, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.48);
}

function syncAudioToggleButtons(data) {
  const breathVoiceOn = data.settings.breathVoice !== false;
  const breathBellOn = data.settings.breathBell !== false;
  if (toggleBreathVoiceBtn) {
    toggleBreathVoiceBtn.textContent = `Voz ${breathVoiceOn ? 'ON' : 'OFF'}`;
    toggleBreathVoiceBtn.classList.toggle('is-complete', breathVoiceOn);
  }
  if (toggleBreathBellBtn) {
    toggleBreathBellBtn.textContent = `Campana ${breathBellOn ? 'ON' : 'OFF'}`;
    toggleBreathBellBtn.classList.toggle('is-complete', breathBellOn);
  }
  if (coachReadAloudBtn) {
    coachReadAloudBtn.textContent = 'Escuchar coach';
    coachReadAloudBtn.classList.remove('is-complete');
  }
}

function ensureAmbientAudio() {
  if (ambientAudio) return ambientAudio;
  ambientAudio = new Audio();
  ambientAudio.loop = true;
  ambientAudio.preload = 'auto';
  return ambientAudio;
}

function syncAmbientUi(data) {
  const volume = Math.max(0, Math.min(100, Number(data.settings.ambientVolume || 45)));
  if (ambientVolumeInput) ambientVolumeInput.value = String(volume);
  if (ambientVolumeSettingInput) ambientVolumeSettingInput.value = String(volume);
  if (ambientAudio) ambientAudio.volume = volume / 100;
  const label = ambientTrackKey && AMBIENT_TRACKS[ambientTrackKey] ? AMBIENT_TRACKS[ambientTrackKey].label : null;
  if (ambientStatusEl) ambientStatusEl.textContent = label ? `${label} · ${volume}%` : 'Sin reproducción';
  playRainBtn?.classList.toggle('is-complete', ambientTrackKey === 'rain');
  playWavesBtn?.classList.toggle('is-complete', ambientTrackKey === 'waves');
}

function playAmbientTrack(key) {
  const track = AMBIENT_TRACKS[key];
  if (!track) return;
  const live = loadData();
  const audio = ensureAmbientAudio();
  const nextSrc = new URL(track.src, window.location.href).toString();
  if (audio.src !== nextSrc) audio.src = nextSrc;
  audio.volume = Math.max(0, Math.min(100, Number(live.settings.ambientVolume || 45))) / 100;
  audio
    .play()
    .then(() => {
      ambientTrackKey = key;
      syncAmbientUi(live);
      statusEl.textContent = `${track.label} activadas.`;
    })
    .catch(() => {
      statusEl.textContent = 'No se ha podido iniciar el sonido ambiental.';
    });
}

function stopAmbientTrack() {
  if (!ambientAudio) {
    ambientTrackKey = null;
    syncAmbientUi(loadData());
    return;
  }
  ambientAudio.pause();
  ambientAudio.currentTime = 0;
  ambientTrackKey = null;
  syncAmbientUi(loadData());
}

function getNotificationPermissionState() {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

function parseClockTime(value = '21:00') {
  const [h, m] = String(value).split(':').map(Number);
  return {
    hour: Number.isFinite(h) ? h : 21,
    minute: Number.isFinite(m) ? m : 0,
  };
}

function atTodayTime(value) {
  const { hour, minute } = parseClockTime(value);
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date;
}

function clearScheduledNotifications() {
  scheduledNotificationTimers.forEach((timer) => clearTimeout(timer));
  scheduledNotificationTimers = [];
}

function fireLocalNotification(title, body, options = {}) {
  if (getNotificationPermissionState() !== 'granted') return;
  const notification = new Notification(title, {
    body,
    tag: options.tag || 'freemind',
    requireInteraction: Boolean(options.requireInteraction),
    renotify: Boolean(options.requireInteraction),
  });
  notification.onclick = () => {
    window.focus();
    notification.close();
  };
}

function getNotificationPlan(data, riskIntel) {
  const plan = [];
  const now = new Date();
  const reminderAt = atTodayTime(data.settings.reminderHour || '21:00');
  if (data.settings.enableNotifications && reminderAt.getTime() > now.getTime() + 5000) {
    plan.push({
      when: reminderAt,
      title: 'FreeMind · Check-in',
      body: 'Haz tu check-in y cierra el día con claridad.',
      tag: 'freemind-checkin',
    });
  }

  if (data.settings.enableNotifications && data.settings.riskNotifications !== false && riskIntel.score >= 45) {
    const criticalStart = riskIntel.score >= 70 ? '19:00' : '18:30';
    const lead = Math.max(5, Number(data.settings.notificationLeadMinutes || 35));
    const riskAt = new Date(atTodayTime(criticalStart).getTime() - lead * 60000);
    if (riskAt.getTime() > now.getTime() + 5000) {
      plan.push({
        when: riskAt,
        title: riskIntel.score >= 70 ? 'FreeMind · Riesgo alto' : 'FreeMind · Prevención',
        body:
          riskIntel.score >= 70
            ? 'Activa calma o crisis antes del pico. Adelantarte hoy te protege mucho.'
            : 'Se acerca una franja sensible. Prepara bebida alternativa y una acción de calma.',
        tag: 'freemind-risk',
        requireInteraction: riskIntel.score >= 70,
      });
    }
  }

  return plan.sort((a, b) => a.when.getTime() - b.when.getTime());
}

function renderNotificationStatus(data, riskIntel, existingPlan = null) {
  if (!notificationStatusEl) return;
  const permission = getNotificationPermissionState();
  if (permission === 'unsupported') {
    notificationStatusEl.textContent = 'Este navegador no soporta notificaciones locales.';
    return;
  }
  if (!data.settings.enableNotifications) {
    notificationStatusEl.textContent = 'Notificaciones desactivadas.';
    return;
  }
  if (permission === 'denied') {
    notificationStatusEl.textContent = 'Permiso bloqueado. Actívalo desde el navegador.';
    return;
  }
  if (permission !== 'granted') {
    notificationStatusEl.textContent = 'Permiso pendiente. Pulsa “Permitir notificaciones”.';
    return;
  }
  const plan = existingPlan || getNotificationPlan(data, riskIntel);
  if (!plan.length) {
    notificationStatusEl.textContent = 'No quedan alertas previstas para hoy.';
    return;
  }
  const next = plan[0];
  notificationStatusEl.textContent = `Siguiente alerta: ${next.when.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })} · ${next.title}`;
}

function scheduleNotifications(data, riskIntel) {
  clearScheduledNotifications();
  const permission = getNotificationPermissionState();
  const plan = getNotificationPlan(data, riskIntel);
  renderNotificationStatus(data, riskIntel, plan);
  if (!data.settings.enableNotifications || permission !== 'granted') return;
  const now = Date.now();
  plan.forEach((item) => {
    const delay = item.when.getTime() - now;
    if (delay <= 0) return;
    const timer = setTimeout(() => {
      fireLocalNotification(item.title, item.body, item);
    }, delay);
    scheduledNotificationTimers.push(timer);
  });
}

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function openPremiumPdfReport(data, riskIntel, streak, dryDays) {
  const weeklyStats = getWeeklyStats(data.logs || []);
  const latestLogs = [...(data.logs || [])].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6);
  const unlockedBadges = BADGES.filter((badge) => streak >= badge.days);
  const nextBadge = BADGES.find((badge) => streak < badge.days);
  const topTriggers = [];
  const topHelpers = [];
  (topTriggersEl?.querySelectorAll('li') || []).forEach((li) => topTriggers.push(li.textContent || ''));
  (topHelpersEl?.querySelectorAll('li') || []).forEach((li) => topHelpers.push(li.textContent || ''));
  const currentReward = VISION_REWARDS.find((item) => item.id === (data.motivation?.pinnedRewardId || 'escape')) || VISION_REWARDS[1];
  const moneySaved = getMoneySavedEstimate(data);
  const reportTitle = `${data.settings.challengeName || 'FreeMind'} · Informe de progreso`;

  const html = `<!doctype html>
  <html lang="es">
    <head>
      <meta charset="utf-8" />
      <title>${escapeHtml(reportTitle)}</title>
      <style>
        :root {
          --bg:#081018;
          --surface:#111d26;
          --surface-2:#152431;
          --line:rgba(82,112,121,.28);
          --text:#edf5f7;
          --muted:#93acb3;
          --accent:#74d4c2;
          --gold:#efc487;
          --danger:#d98c79;
        }
        * { box-sizing:border-box; }
        body { margin:0; font-family:Arial, sans-serif; background:var(--bg); color:var(--text); }
        .page { padding:40px; }
        .hero, .card { border:1px solid var(--line); border-radius:24px; background:linear-gradient(180deg,var(--surface),var(--surface-2)); }
        .hero { padding:28px 30px; margin-bottom:22px; }
        .eyebrow { text-transform:uppercase; letter-spacing:.18em; color:var(--accent); font-size:11px; font-weight:700; }
        h1,h2,h3 { margin:0; font-family:Georgia, serif; }
        h1 { font-size:42px; margin-top:8px; }
        h2 { font-size:22px; margin-bottom:12px; }
        p, li { line-height:1.5; }
        .muted { color:var(--muted); }
        .grid-3, .grid-2, .grid-4 { display:grid; gap:18px; margin-bottom:18px; }
        .grid-2 { grid-template-columns:repeat(2,minmax(0,1fr)); }
        .grid-3 { grid-template-columns:repeat(3,minmax(0,1fr)); }
        .grid-4 { grid-template-columns:repeat(4,minmax(0,1fr)); }
        .card { padding:20px; }
        .kpi strong { display:block; font-size:30px; color:var(--gold); margin:8px 0 6px; }
        .label { text-transform:uppercase; font-size:11px; letter-spacing:.14em; color:var(--muted); font-weight:700; }
        .bars { height:10px; border-radius:999px; background:rgba(255,255,255,.08); overflow:hidden; margin-top:8px; }
        .fill { height:100%; background:linear-gradient(90deg,var(--accent),var(--gold)); }
        .list, .notes { padding-left:18px; margin:0; }
        .chip { display:inline-block; padding:6px 10px; border-radius:999px; border:1px solid var(--line); margin:4px 6px 0 0; font-size:12px; color:var(--text); }
        .danger { color:var(--danger); }
        .footer { margin-top:24px; color:var(--muted); font-size:12px; }
        @media print {
          body { background:white; color:#111; }
          .hero, .card { background:white; border-color:#d7dde0; }
          .label, .muted, .footer { color:#4d5b61; }
        }
      </style>
    </head>
    <body>
      <div class="page">
        <section class="hero">
          <div class="eyebrow">Informe premium de progreso</div>
          <h1>${escapeHtml(data.settings.challengeName || 'FreeMind')}</h1>
          <p class="muted">${escapeHtml(new Date().toLocaleDateString('es-ES', { weekday:'long', year:'numeric', month:'long', day:'numeric' }))}</p>
          <p>${escapeHtml(buildCoachPack(data, [...(data.logs || [])].sort((a, b) => (a.date < b.date ? 1 : -1)), streak, riskIntel).message)}</p>
        </section>
        <section class="grid-4">
          <article class="card kpi"><span class="label">Racha</span><strong>${streak} días</strong><p class="muted">Constancia actual</p></article>
          <article class="card kpi"><span class="label">Días sin beber</span><strong>${dryDays}</strong><p class="muted">Acumulado total</p></article>
          <article class="card kpi"><span class="label">Ahorro</span><strong>${escapeHtml(getCurrencyLabel(data, moneySaved))}</strong><p class="muted">Estimado</p></article>
          <article class="card kpi"><span class="label">Riesgo hoy</span><strong>${riskIntel.score}/100</strong><p class="muted">${escapeHtml(riskIntel.text)}</p></article>
        </section>
        <section class="grid-2">
          <article class="card">
            <h2>Resumen semanal</h2>
            <ul class="list">${weeklyStats.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
          </article>
          <article class="card">
            <h2>Plan y próxima meta</h2>
            <p><strong>Motivo principal:</strong> ${escapeHtml(data.plan.why || 'Aún sin definir')}</p>
            <p><strong>Próximo hito:</strong> ${escapeHtml(nextBadge ? `${nextBadge.title} · faltan ${nextBadge.days - streak} días` : 'Todos desbloqueados')}</p>
            <p><strong>Reward activo:</strong> ${escapeHtml(currentReward.title)} · ${escapeHtml(getCurrencyLabel(data, currentReward.amount))}</p>
            <div class="bars"><div class="fill" style="width:${Math.min(100, Math.round((moneySaved / currentReward.amount) * 100))}%"></div></div>
          </article>
        </section>
        <section class="grid-2">
          <article class="card">
            <h2>Lo que dispara</h2>
            ${topTriggers.length ? topTriggers.map((item) => `<span class="chip">${escapeHtml(item)}</span>`).join('') : '<p class="muted">Sin datos suficientes.</p>'}
          </article>
          <article class="card">
            <h2>Lo que ayuda</h2>
            ${topHelpers.length ? topHelpers.map((item) => `<span class="chip">${escapeHtml(item)}</span>`).join('') : '<p class="muted">Sin datos suficientes.</p>'}
          </article>
        </section>
        <section class="grid-2">
          <article class="card">
            <h2>Insignias desbloqueadas</h2>
            ${unlockedBadges.length ? unlockedBadges.map((badge) => `<span class="chip">${escapeHtml(badge.icon)} ${escapeHtml(badge.title)}</span>`).join('') : '<p class="muted">Todavía sin insignias desbloqueadas.</p>'}
          </article>
          <article class="card">
            <h2>Últimos registros</h2>
            <ul class="notes">${latestLogs.map((log) => `<li>${escapeHtml(log.date)} · ${escapeHtml(log.drank === 'no' ? 'Sin beber' : 'Con consumo')} · ánimo ${escapeHtml(log.mood)}/5 · ganas ${escapeHtml(log.craving)}/5${log.note ? ` · ${escapeHtml(log.note)}` : ''}</li>`).join('') || '<li class="muted">Sin registros recientes.</li>'}</ul>
          </article>
        </section>
        <p class="footer">Usa “Guardar como PDF” en el diálogo de impresión para exportar este informe.</p>
      </div>
    </body>
  </html>`;

  const popup = window.open('', '_blank', 'width=1180,height=900');
  if (!popup) {
    statusEl.textContent = 'El navegador bloqueó la ventana del informe PDF.';
    return;
  }
  popup.document.open();
  popup.document.write(html);
  popup.document.close();
  popup.focus();
  setTimeout(() => {
    popup.print();
  }, 450);
}

function computeStreak(logs) {
  const sorted = [...logs].sort((a, b) => (a.date < b.date ? 1 : -1));
  let streak = 0;

  for (const entry of sorted) {
    if (entry.drank === 'yes') break;
    streak += 1;
  }

  return streak;
}

function getWeeklyStats(logs) {
  const now = new Date();
  const weekAgo = new Date(now);
  weekAgo.setDate(now.getDate() - 6);
  const limit = weekAgo.toISOString().slice(0, 10);

  const weekLogs = logs.filter((l) => l.date >= limit);
  if (!weekLogs.length) {
    return [
      'Aun no hay registros de esta semana.',
      'Haz tu primer check-in para arrancar la estadistica.',
    ];
  }

  const dry = weekLogs.filter((l) => l.drank === 'no').length;
  const drank = weekLogs.filter((l) => l.drank === 'yes').length;

  const avgMood = (
    weekLogs.reduce((acc, l) => acc + Number(l.mood || 0), 0) / weekLogs.length
  ).toFixed(1);
  const avgCraving = (
    weekLogs.reduce((acc, l) => acc + Number(l.craving || 0), 0) / weekLogs.length
  ).toFixed(1);

  const topTriggers = Object.entries(
    weekLogs.reduce((acc, l) => {
      const t = (l.trigger || '').trim().toLowerCase();
      if (t) acc[t] = (acc[t] || 0) + 1;
      return acc;
    }, {})
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([name]) => name);

  return [
    `Dias sin beber esta semana: ${dry}`,
    `Dias con consumo: ${drank}`,
    `Estado de animo promedio: ${avgMood}/5`,
    `Ganas promedio: ${avgCraving}/5`,
    topTriggers.length
      ? `Desencadenantes frecuentes: ${topTriggers.join(', ')}`
      : 'Aun no registraste desencadenantes.',
  ];
}

function getRecentEntry(logs) {
  if (!logs.length) return null;
  return [...logs].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
}

function getUnlockedBadgeDays(streak) {
  return BADGES.filter((badge) => streak >= badge.days).map((badge) => String(badge.days));
}

function getMedalByStreak(streak) {
  if (streak >= 365) return '💎 Platino: consistencia extraordinaria';
  if (streak >= 90) return '🥇 Oro: habito muy consolidado';
  if (streak >= 30) return '🥈 Plata: progreso solido';
  if (streak >= 7) return '🥉 Bronce: base muy buena';
  return '🧭 Inicial: estamos construyendo la racha';
}

function getPuppyStageIndex(streak) {
  let index = 0;
  PUPPY_STAGES.forEach((stage, i) => {
    if (streak >= stage.days) index = i;
  });
  return index;
}

function setPuppySpritePosition(el, index) {
  if (!el) return;
  const col = index % 6;
  const row = Math.floor(index / 6);
  el.style.setProperty('--pet-x', `${(col / 5) * 100}%`);
  el.style.setProperty('--pet-y', `${row * 100}%`);
}

function getScaleText(value, mode) {
  const num = Number(value);
  if (mode === 'mood') {
    if (num <= 2) return `${num} · Bajo`;
    if (num === 3) return `${num} · Medio`;
    return `${num} · Alto`;
  }
  if (num <= 2) return `${num} · Controlado`;
  if (num === 3) return `${num} · Moderado`;
  return `${num} · Intenso`;
}

function getPlanActionsByRisk(plan, craving) {
  if (craving >= 5) return [plan.red1, plan.red2, plan.red3];
  if (craving >= 4) return [plan.orange1, plan.orange2, plan.orange3];
  return [plan.action1, plan.action2, plan.action3];
}

function getWeekKey(date = new Date()) {
  const d = new Date(date);
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  return d.toISOString().slice(0, 10);
}

function renderWeeklyChecklist(data) {
  if (!weeklyChecklistEl) return;
  const weekKey = getWeekKey();
  const done = data.weeklyGoals[weekKey] || {};
  weeklyChecklistEl.innerHTML = '';

  WEEKLY_GOALS.forEach((goal, index) => {
    const id = `goal-${index}`;
    const row = document.createElement('div');
    row.className = `weekly-item ${done[index] ? 'done' : ''}`;
    row.innerHTML = `<input id="${id}" type="checkbox" ${done[index] ? 'checked' : ''} /><label for="${id}">${goal}</label>`;
    row.querySelector('input').addEventListener('change', (e) => {
      const live = loadData();
      const wk = getWeekKey();
      const current = live.weeklyGoals[wk] || {};
      current[index] = e.target.checked;
      live.weeklyGoals[wk] = current;
      saveData(live);
      render(live);
    });
    weeklyChecklistEl.appendChild(row);
  });
}

function showQuote(seed = null) {
  if (!dailyQuoteEl) return;
  const i = seed == null ? Math.floor(Math.random() * QUOTES.length) : seed % QUOTES.length;
  dailyQuoteEl.textContent = `“${QUOTES[i]}”`;
}

function initDrinkOptions() {
  if (!calorieDrinkEl) return;
  const categoryMap = new Map();
  DRINK_CALORIES.forEach((d) => {
    const c = getDrinkCategory(d.key);
    if (!categoryMap.has(c)) categoryMap.set(c, []);
    categoryMap.get(c).push(d);
  });

  if (calorieCategoryEl) {
    calorieCategoryEl.innerHTML = '<option value="all">Todas</option>';
    [...categoryMap.keys()].forEach((c) => {
      const op = document.createElement('option');
      op.value = c;
      op.textContent = c;
      calorieCategoryEl.appendChild(op);
    });
    calorieCategoryEl.addEventListener('change', () => {
      renderDrinkSelect(calorieCategoryEl.value, categoryMap);
    });
  }

  renderDrinkSelect('all', categoryMap);
}

function getDrinkCategory(key) {
  const k = key.toLowerCase();
  if (k.includes('cerveza') || k.includes('ipa') || k.includes('stout')) return 'Cervezas';
  if (k.includes('vino') || k.includes('cava') || k.includes('vermut') || k.includes('sangria') || k.includes('tinto')) return 'Vinos y espumosos';
  if (k.includes('chupito')) return 'Chupitos';
  if (k.includes('mojito') || k.includes('colada') || k.includes('margarita') || k.includes('spritz') || k.includes('martini') || k.includes('long island')) return 'Cocteles';
  if (k.includes('cola') || k.includes('tonic') || k.includes('limon')) return 'Copas y combinados';
  return 'Destilados y licores';
}

function renderDrinkSelect(category = 'all', categoryMap = null) {
  const map = categoryMap || new Map();
  if (!categoryMap) {
    DRINK_CALORIES.forEach((d) => {
      const c = getDrinkCategory(d.key);
      if (!map.has(c)) map.set(c, []);
      map.get(c).push(d);
    });
  }
  calorieDrinkEl.innerHTML = '';
  const list = category === 'all' ? DRINK_CALORIES : map.get(category) || [];
  list.forEach((d) => {
    const option = document.createElement('option');
    option.value = d.key;
    option.textContent = `${d.key} (${d.serving} · ${d.min}-${d.max} kcal)`;
    calorieDrinkEl.appendChild(option);
  });
}

function renderCalorieChart(logs) {
  if (!window.React || !window.ReactDOM || !calorieChartEl) return;
  if (!calorieChartRoot) calorieChartRoot = ReactDOM.createRoot(calorieChartEl);
  const labels = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const today = new Date();
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  const avg = (entry) => ((entry.kcalMin + entry.kcalMax) / 2) * entry.qty;
  const vals = days.map((d) => Math.round(logs.filter((x) => x.date === d).reduce((acc, x) => acc + avg(x), 0)));
  const max = Math.max(1, ...vals);

  function Chart() {
    return React.createElement(
      'div',
      { className: 'chart-wrap' },
      vals.map((v, i) => {
        const dayIdx = new Date(days[i]).getDay();
        const label = labels[dayIdx === 0 ? 6 : dayIdx - 1];
        return React.createElement(
          'div',
          { className: 'chart-col', key: `${days[i]}-${v}` },
          React.createElement('span', { className: 'chart-val' }, v),
          React.createElement('div', { className: 'chart-bar', style: { height: `${Math.max(4, (v / max) * 72)}px` } }),
          React.createElement('span', { className: 'chart-day' }, label)
        );
      })
    );
  }

  calorieChartRoot.render(React.createElement(Chart));
}

function getLastNDays(n) {
  const days = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

function renderAdvancedCharts(logs) {
  if (!window.React || !window.ReactDOM || !advancedChartsEl) return;
  if (!advancedChartsRoot) advancedChartsRoot = ReactDOM.createRoot(advancedChartsEl);
  const days = getLastNDays(14);
  const byDate = Object.fromEntries((logs || []).map((l) => [l.date, l]));
  const streakSeries = [];
  let rolling = 0;
  for (const d of days) {
    const e = byDate[d];
    if (e && e.drank === 'yes') rolling = 0;
    else if (e && e.drank === 'no') rolling += 1;
    streakSeries.push(rolling);
  }
  const moodSeries = days.map((d) => Number(byDate[d]?.mood || 0));
  const riskSeries = days.map((d) => Number(byDate[d]?.craving || 0));

  function MiniBars({ title, values, max = 5, colorClass = '' }) {
    return React.createElement(
      'article',
      { className: `insight-box ${colorClass}` },
      React.createElement('h3', null, title),
      React.createElement(
        'div',
        { className: 'insight-bars' },
        values.map((v, i) =>
          React.createElement('span', {
            key: `${title}-${i}`,
            className: 'insight-bar',
            style: { height: `${Math.max(8, (v / Math.max(1, max)) * 86)}px` },
            title: String(v),
          })
        )
      )
    );
  }

  advancedChartsRoot.render(
    React.createElement(
      'div',
      { className: 'insight-grid' },
      React.createElement(MiniBars, {
        title: 'Racha diaria (14d)',
        values: streakSeries,
        max: Math.max(1, ...streakSeries),
        colorClass: 'is-green',
      }),
      React.createElement(MiniBars, {
        title: 'Estado de ánimo (14d)',
        values: moodSeries,
        max: 5,
        colorClass: 'is-blue',
      }),
      React.createElement(MiniBars, {
        title: 'Riesgo/craving (14d)',
        values: riskSeries,
        max: 5,
        colorClass: 'is-orange',
      })
    )
  );
}

function pickRotating(list, seed, count = 1) {
  if (!Array.isArray(list) || !list.length) return [];
  const offset = Math.abs(Number(seed) || 0) % list.length;
  const out = [];
  for (let i = 0; i < Math.min(count, list.length); i += 1) {
    out.push(list[(offset + i) % list.length]);
  }
  return out;
}

function getTodaySeed(extra = 0) {
  return Number(formatToday().replaceAll('-', '')) + extra;
}

function getMotivationLevel(riskIntel) {
  if (riskIntel.score >= 70) return 'alto';
  if (riskIntel.score >= 45) return 'medio';
  return 'bajo';
}

function getDryCount(data) {
  return (data.logs || []).filter((log) => log.drank === 'no').length;
}

function getMoneySavedEstimate(data) {
  return getDryCount(data) * Number(data.settings.dailySpendEstimate || 0);
}

function getCurrencyLabel(data, amount) {
  return `${amount.toFixed(0)} ${data.settings.currencyCode || 'EUR'}`;
}

function buildCoachPack(data, sortedLogs, streak, riskIntel) {
  const today = formatToday();
  const todayEntry = sortedLogs.find((entry) => entry.date === today);
  const latest = sortedLogs[0];
  const hour = new Date().getHours();
  const evening = hour >= 18;
  const tone = riskIntel.score >= 70 ? 'alto' : riskIntel.score >= 45 ? 'medio' : 'bajo';
  const noteHint = latest?.note ? `Tu nota reciente dice: "${latest.note}".` : '';
  const helpHint = latest?.helped ? `Lo que más te ayudó fue: ${latest.helped}.` : '';
  let title = 'Vamos a sostener el día con calma';
  let message = 'Hoy el foco es simple: anticiparte un poco y cerrar el día sin dejarlo a la improvisación.';
  let steps = [
    'Haz una acción pequeña antes de la hora sensible.',
    'Ten una alternativa visible a mano.',
    'Cierra el día con una nota breve y honesta.',
  ];
  let primaryTarget = 'checkin';
  let primaryLabel = 'Abrir check-in';

  if (!todayEntry) {
    title = 'Primero dame contexto de hoy';
    message = 'Sin check-in todavía, la mejor jugada es registrar cómo vas antes de que avance la tarde.';
    steps = [
      'Marca si hoy bebiste o no.',
      'Anota tu nivel de ánimo y ganas.',
      'Deja escrita una frase sobre lo que necesitas hoy.',
    ];
    primaryTarget = 'checkin';
    primaryLabel = 'Hacer check-in';
  } else if (todayEntry.drank === 'yes') {
    title = 'Hoy toca proteger la recuperación, no castigarte';
    message = 'Un desliz no invalida nada. Lo importante ahora es cortar la inercia, volver al plan y proteger la siguiente decisión.';
    steps = [
      'Quita el alcohol de tu entorno inmediato.',
      'Usa tu plan rojo o naranja sin esperar más.',
      'Deja una nota sobre qué ha disparado el consumo.',
    ];
    primaryTarget = riskIntel.score >= 70 ? 'crisisMode' : 'plan';
    primaryLabel = riskIntel.score >= 70 ? 'Abrir crisis 10 min' : 'Abrir plan';
  } else if (tone === 'alto') {
    title = 'No pelees solo esta franja';
    message = 'Tus señales de hoy dicen que conviene bajar activación, reducir exposición y pedir apoyo antes de que el impulso suba.';
    steps = [
      'Activa el protocolo de crisis o una llamada corta.',
      'Muévete de sitio si ahora mismo tienes acceso fácil al alcohol.',
      'Comprométete solo con los próximos 15 minutos.',
    ];
    primaryTarget = 'crisisMode';
    primaryLabel = 'Abrir crisis 10 min';
  } else if (tone === 'medio' && evening) {
    title = 'Esta tarde se gana con prevención';
    message = 'No hace falta drama para protegerte: basta con preparar bien la siguiente franja del día.';
    steps = [
      'Haz una ronda de respiración 4-4-6.',
      'Prepara bebida alternativa y salida rápida.',
      'Revisa una acción naranja antes de la noche.',
    ];
    primaryTarget = 'calma';
    primaryLabel = 'Abrir calma';
  } else if (streak >= 30) {
    title = 'Tu sistema ya está cambiando de verdad';
    message = 'No estás sobreviviendo al reto: ya estás construyendo una forma nueva de vivirlo con más control.';
    steps = [
      'Consolida un hábito pequeño hoy.',
      'Protege tu noche como parte de tu identidad nueva.',
      'Mira tu próximo hito para reforzar dirección.',
    ];
    primaryTarget = 'insignias';
    primaryLabel = 'Ver progreso';
  } else if (streak >= 7) {
    title = 'Ya hay base, ahora toca continuidad';
    message = 'La primera semana cambia mucho. Lo importante ahora es repetir lo que te está funcionando sin relajarte demasiado.';
    steps = [
      'Repite hoy lo que mejor te ayudó esta semana.',
      'Asegura descanso y rutina de cierre.',
      'Marca una misión pequeña y ciérrala.',
    ];
    primaryTarget = 'motivacion';
    primaryLabel = 'Abrir motivación';
  }

  if (noteHint && tone !== 'alto') message = `${message} ${noteHint}`;
  else if (helpHint) message = `${message} ${helpHint}`;

  return {
    tone,
    title,
    message,
    steps,
    primaryTarget,
    primaryLabel,
    voiceScript: `${title}. ${message}. Siguiente paso. ${steps.join('. ')}.`,
  };
}

function renderCoachCard(data, sortedLogs, streak, riskIntel) {
  if (!coachTitleEl || !coachToneEl || !coachMessageEl || !coachChecklistEl || !coachPrimaryBtn) return;
  const pack = buildCoachPack(data, sortedLogs, streak, riskIntel);
  coachPrimaryTarget = pack.primaryTarget;
  coachTitleEl.textContent = pack.title;
  coachMessageEl.textContent = pack.message;
  coachToneEl.textContent = pack.tone === 'alto' ? 'Alto' : pack.tone === 'medio' ? 'Medio' : 'Bajo';
  coachToneEl.className = `shield-level is-${pack.tone}`;
  coachChecklistEl.innerHTML = '';
  pack.steps.forEach((step) => {
    const li = document.createElement('li');
    li.textContent = step;
    coachChecklistEl.appendChild(li);
  });
  coachPrimaryBtn.textContent = pack.primaryLabel;
  coachReadAloudBtn?.setAttribute('data-script', pack.voiceScript);
}

function renderVisionBoard(data, streak) {
  if (!visionBoardGridEl || !visionBoardSummaryEl) return;
  const moneySaved = getMoneySavedEstimate(data);
  const motivation = data.motivation || {};
  const pinnedId = motivation.pinnedRewardId || VISION_REWARDS[0].id;
  const claimedRewards = motivation.claimedRewards || {};
  const pinnedReward = VISION_REWARDS.find((reward) => reward.id === pinnedId) || VISION_REWARDS[0];
  const unlockedCount = VISION_REWARDS.filter((reward) => moneySaved >= reward.amount && streak >= reward.streakDays).length;
  const pinnedMoneyPct = Math.min(100, Math.round((moneySaved / pinnedReward.amount) * 100));
  const pinnedStreakPct = Math.min(100, Math.round((streak / pinnedReward.streakDays) * 100));

  visionBoardSummaryEl.textContent = `${pinnedReward.title} · ${pinnedMoneyPct}% ahorro · ${pinnedStreakPct}% racha · ${unlockedCount}/${VISION_REWARDS.length} desbloqueadas`;

  visionBoardGridEl.innerHTML = VISION_REWARDS.map((reward) => {
    const moneyPct = Math.min(100, Math.round((moneySaved / reward.amount) * 100));
    const streakPct = Math.min(100, Math.round((streak / reward.streakDays) * 100));
    const unlocked = moneySaved >= reward.amount && streak >= reward.streakDays;
    const claimed = Boolean(claimedRewards[reward.id]);
    const active = reward.id === pinnedId;
    return `
      <article class="vision-card ${active ? 'active' : ''} ${unlocked ? 'unlocked' : ''} ${claimed ? 'claimed' : ''}">
        <div class="vision-card-top">
          <div class="vision-card-title">
            <span class="vision-icon">${reward.icon}</span>
            <div>
              <h4>${reward.title}</h4>
              <p>${reward.note}</p>
            </div>
          </div>
          <span class="vision-state">${claimed ? 'Reclamada' : unlocked ? 'Desbloqueada' : 'En progreso'}</span>
        </div>
        <div class="vision-metrics">
          <div>
            <span>Ahorro</span>
            <strong>${getCurrencyLabel(data, moneySaved)} / ${getCurrencyLabel(data, reward.amount)}</strong>
            <div class="vision-track"><div class="vision-fill" style="width:${moneyPct}%"></div></div>
          </div>
          <div>
            <span>Racha</span>
            <strong>${streak} / ${reward.streakDays} días</strong>
            <div class="vision-track"><div class="vision-fill alt" style="width:${streakPct}%"></div></div>
          </div>
        </div>
        <div class="vision-actions">
          <button class="btn ghost-light vision-btn" type="button" data-action="pin" data-id="${reward.id}">${active ? 'Objetivo activo' : 'Fijar objetivo'}</button>
          <button class="btn btn-secondary vision-btn" type="button" data-action="claim" data-id="${reward.id}" ${!unlocked || claimed ? 'disabled' : ''}>${claimed ? 'Ya reclamada' : 'Reclamar'}</button>
        </div>
      </article>
    `;
  }).join('');
}

function buildMotivationPack(data, sortedLogs, streak, riskIntel) {
  const today = formatToday();
  const todayEntry = sortedLogs.find((entry) => entry.date === today);
  const nextBadge = BADGES.find((badge) => streak < badge.days);
  const baseSeed = getTodaySeed();
  const shuffleSeed = getTodaySeed(motivationShuffle * 17);
  const level = getMotivationLevel(riskIntel);
  const levelLabel = level === 'alto' ? 'protección alta' : level === 'medio' ? 'prevención activa' : 'consolidación';
  const missionPool = DAILY_MISSIONS.filter((mission) => mission.level === 'all' || mission.level === level);
  const mission = pickRotating(missionPool, baseSeed, 1)[0];
  const savedMission = data.motivation?.dailyMissionDone?.[today];
  const missionDone = Boolean(savedMission && savedMission.key === mission.key && savedMission.done);
  const moneySaved = getMoneySavedEstimate(data);
  const caloriesAvoided = getAvoidedCaloriesFromDryDays(getDryCount(data));
  const fatLossKg = getEstimatedFatLossKg(caloriesAvoided);
  const rewardText = nextBadge
    ? `Te faltan ${Math.max(0, nextBadge.days - streak)} días para ${nextBadge.title}.`
    : 'Ya desbloqueaste todos los hitos disponibles.';

  let title = 'Refuerzo para mantener el rumbo';
  let body = 'Hoy no buscamos épica; buscamos consistencia, claridad y una noche bien cerrada.';

  if (!todayEntry) {
    title = 'Primero cierra el día con contexto';
    body = 'Cuando haces el check-in, la app puede ajustar mejor el riesgo, las sugerencias y tu red de apoyo.';
  } else if (level === 'alto') {
    title = 'Hoy toca protegerte con intención';
    body = 'La motivación útil ahora no es subirte: es bajarte la activación, pedir apoyo temprano y reducir exposición.';
  } else if (level === 'medio') {
    title = 'Estás a tiempo de girar el día a tu favor';
    body = 'Un poco de prevención ahora puede ahorrarte mucha fricción después. Adelántate al tramo más sensible.';
  } else if (streak < 7) {
    title = 'Estamos construyendo identidad, no solo días';
    body = 'Estos primeros pasos pesan mucho. Cada día bien cerrado enseña al cuerpo y a la cabeza una nueva normalidad.';
  } else if (nextBadge && nextBadge.days - streak <= 3) {
    title = `Estás muy cerca de ${nextBadge.title}`;
    body = 'Este es uno de esos momentos en los que un día limpio tiene un efecto emocional enorme. Merece la pena afinarlo.';
  } else if (streak >= 30) {
    title = 'La racha ya está diciendo algo serio sobre ti';
    body = 'No estás improvisando: estás consolidando un estilo de vida con más claridad, energía y control.';
  }

  const mantras = pickRotating(MANTRAS[level], shuffleSeed + 9, 2);
  const quotes = pickRotating(QUOTES, shuffleSeed + 3, 6);
  const images = pickRotating(MOTIVATION_IMAGES, shuffleSeed + 5, 6);
  const resetTips = pickRotating(RESET_CARDS, shuffleSeed + 11, 2);
  const prompts = [
    {
      label: 'Pregunta de escritura',
      title: 'Escribe 3 líneas',
      text: pickRotating(JOURNAL_PROMPTS, shuffleSeed + 7, 1)[0],
    },
    {
      label: 'Reencuadre',
      title: 'Cuando aparezca el impulso',
      text: resetTips[0],
    },
    {
      label: 'Acción de protección',
      title: 'Haz esto antes de la hora crítica',
      text: resetTips[1],
    },
  ];

  const metrics = [
    {
      label: 'Racha',
      value: `${streak} días`,
      note: streak >= 7 ? 'Ya hay estructura' : 'Estamos creando base',
    },
    {
      label: 'Ahorro estimado',
      value: `${moneySaved.toFixed(0)} ${data.settings.currencyCode || 'EUR'}`,
      note: `Si sumas 30 días más: ${(moneySaved + Number(data.settings.dailySpendEstimate || 0) * 30).toFixed(0)} ${data.settings.currencyCode || 'EUR'}`,
    },
    {
      label: 'Calorías evitadas',
      value: `${caloriesAvoided} kcal`,
      note: `≈ ${fatLossKg.toFixed(2)} kg de grasa estimados`,
    },
    {
      label: 'Próximo hito',
      value: nextBadge ? nextBadge.title : 'Todos',
      note: rewardText,
    },
  ];

  return {
    level,
    levelLabel,
    title,
    body,
    mission,
    missionDone,
    rewardText,
    mantras,
    prompts,
    metrics,
    images,
    quotes,
  };
}

function renderMotivationStudio(data, sortedLogs, streak, riskIntel) {
  const pack = buildMotivationPack(data, sortedLogs, streak, riskIntel);

  if (motivationFocusEl) {
    motivationFocusEl.innerHTML = `
      <article class="motivation-panel motivation-story">
        <p class="recommendation-label">Modo ${pack.levelLabel}</p>
        <h3>${pack.title}</h3>
        <p class="motivation-copy">${pack.body}</p>
        <div class="motivation-mantras">
          ${pack.mantras.map((mantra) => `<span class="motivation-mantra">${mantra}</span>`).join('')}
        </div>
      </article>
      <article class="motivation-panel motivation-mission ${pack.missionDone ? 'done' : ''}">
        <p class="recommendation-label">Misión del día</p>
        <h3>${pack.mission.title}</h3>
        <p class="motivation-copy">${pack.mission.text}</p>
        <div class="motivation-mission-meta">
          <span class="motivation-chip">${pack.missionDone ? 'Completada' : 'Pendiente'}</span>
          <strong>${pack.rewardText}</strong>
        </div>
      </article>
    `;
  }

  if (motivationMetricsEl) {
    motivationMetricsEl.innerHTML = pack.metrics
      .map(
        (item) => `
          <article class="motivation-stat">
            <p class="recommendation-label">${item.label}</p>
            <strong>${item.value}</strong>
            <span>${item.note}</span>
          </article>
        `
      )
      .join('');
  }

  if (motivationPromptsEl) {
    motivationPromptsEl.innerHTML = pack.prompts
      .map(
        (prompt) => `
          <article class="motivation-prompt">
            <p class="recommendation-label">${prompt.label}</p>
            <h3>${prompt.title}</h3>
            <p class="motivation-copy">${prompt.text}</p>
          </article>
        `
      )
      .join('');
  }

  if (completeMissionBtn) {
    completeMissionBtn.textContent = pack.missionDone ? 'Misión completada' : 'Completar misión';
    completeMissionBtn.classList.toggle('is-complete', pack.missionDone);
    completeMissionBtn.disabled = pack.missionDone;
  }

  renderMotivationWall(pack);
}

function renderMotivationWall(pack = null) {
  if (!window.React || !window.ReactDOM || !motivationWallEl) return;
  if (!motivationWallRoot) motivationWallRoot = ReactDOM.createRoot(motivationWallEl);
  const shift = getTodaySeed(motivationShuffle);
  const images = pack?.images || pickRotating(MOTIVATION_IMAGES, shift, 6);
  const lines = pack?.quotes || pickRotating(QUOTES, shift + 1, 6);
  const chip = pack?.levelLabel || 'refuerzo';

  function Wall() {
    return React.createElement(
      React.Fragment,
      null,
      images.slice(0, 6).map((src, i) =>
        React.createElement(
          'article',
          { key: src, className: 'motivation-item' },
          React.createElement('img', { src, alt: 'Imagen motivacional de bienestar', loading: 'lazy' }),
          React.createElement('span', { className: 'motivation-item-chip' }, chip),
          React.createElement('p', null, `“${lines[i % lines.length]}”`)
        )
      )
    );
  }

  motivationWallRoot.render(React.createElement(Wall));
}

function renderCalories(data) {
  if (!calorieHistoryEl) return;
  const today = formatToday();
  const weekKey = getWeekKey();
  const monthKey = today.slice(0, 7);

  const logs = data.calorieLogs || [];
  const avg = (entry) => ((entry.kcalMin + entry.kcalMax) / 2) * entry.qty;
  const byToday = logs.filter((x) => x.date === today);
  const byWeek = logs.filter((x) => x.date >= weekKey);
  const byMonth = logs.filter((x) => x.date.startsWith(monthKey));

  const sum = (arr) => Math.round(arr.reduce((acc, x) => acc + avg(x), 0));
  calTodayEl.textContent = String(sum(byToday));
  calWeekEl.textContent = String(sum(byWeek));
  calMonthEl.textContent = String(sum(byMonth));
  if (calAvoidedEl) {
    const dryCount = (data.logs || []).filter((l) => l.drank === 'no').length;
    const avoidedCalories = getAvoidedCaloriesFromDryDays(dryCount);
    const fatLossKg = getEstimatedFatLossKg(avoidedCalories);
    calAvoidedEl.textContent = `${avoidedCalories} · ${fatLossKg.toFixed(2)} kg`;
  }
  renderCalorieChart(logs);

  calorieHistoryEl.innerHTML = '';
  byToday.slice().reverse().forEach((entry, idx) => {
    const li = document.createElement('li');
    const approx = Math.round(avg(entry));
    li.textContent = `${entry.key} x${entry.qty} (${entry.kcalMin}-${entry.kcalMax} kcal) ≈ ${approx} kcal`;
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.textContent = ' eliminar';
    removeBtn.className = 'link-btn';
    removeBtn.addEventListener('click', () => {
      const live = loadData();
      const indexes = live.calorieLogs
        .map((e, i) => ({ e, i }))
        .filter(({ e }) => e.date === today)
        .map(({ i }) => i);
      const targetIndex = indexes[indexes.length - 1 - idx];
      if (targetIndex >= 0) {
        live.calorieLogs.splice(targetIndex, 1);
        saveData(live);
        render(live);
      }
    });
    li.appendChild(removeBtn);
    calorieHistoryEl.appendChild(li);
  });

  if (!byToday.length) {
    const li = document.createElement('li');
    li.textContent = 'Sin consumos registrados hoy.';
    calorieHistoryEl.appendChild(li);
  }
}

function padDateParts(year, monthIndex, day) {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function upsertDayLog(date, drankValue) {
  const data = loadData();
  const i = data.logs.findIndex((l) => l.date === date);
  if (i >= 0) {
    data.logs[i] = {
      ...data.logs[i],
      drank: drankValue,
      mood: Number(data.logs[i].mood || 3),
      craving: Number(data.logs[i].craving || 3),
    };
  } else {
    data.logs.push({
      date,
      drank: drankValue,
      mood: 3,
      craving: 3,
      trigger: '',
      helped: '',
      note: '',
    });
  }
  saveData(data);
  render(data);
}

function toggleDryDay(date) {
  const data = loadData();
  const i = data.logs.findIndex((l) => l.date === date);
  const existing = i >= 0 ? data.logs[i] : null;

  if (!existing) {
    upsertDayLog(date, 'no');
    statusEl.textContent = `Dia ${date} marcado como sin beber.`;
    return;
  }

  if (existing.drank === 'no') {
    upsertDayLog(date, 'yes');
    statusEl.textContent = `Dia ${date} marcado como con consumo.`;
    return;
  }

  data.logs.splice(i, 1);
  saveData(data);
  render(data);
  statusEl.textContent = `Dia ${date} desmarcado.`;
}

function renderCalendar(logs, settings) {
  if (!calendarGridEl) return;
  const monthNames = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
  ];
  const year = calendarCursor.getFullYear();
  const month = calendarCursor.getMonth();
  calendarTitleEl.textContent = `${monthNames[month]} ${year}`;

  const weekStartsMonday = settings.weekStartsMonday !== false;
  const weekdayLabels = weekStartsMonday ? ['L', 'M', 'X', 'J', 'V', 'S', 'D'] : ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
  calendarWeekdaysEl.innerHTML = weekdayLabels.map((d) => `<span>${d}</span>`).join('');

  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startOffset = weekStartsMonday ? (firstDay.getDay() + 6) % 7 : firstDay.getDay();
  const sortedLogs = [...logs];
  const dryThisMonth = sortedLogs.filter((l) => l.date.startsWith(`${year}-${String(month + 1).padStart(2, '0')}-`) && l.drank === 'no').length;
  calendarMonthStatEl.textContent = `Dias sin beber este mes: ${dryThisMonth}`;

  const byDate = Object.fromEntries(sortedLogs.map((l) => [l.date, l]));
  const today = formatToday();

  calendarGridEl.innerHTML = '';
  for (let i = 0; i < startOffset; i += 1) {
    const empty = document.createElement('button');
    empty.type = 'button';
    empty.className = 'calendar-day off';
    empty.disabled = true;
    calendarGridEl.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = padDateParts(year, month, day);
    const entry = byDate[date];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'calendar-day';
    if (entry?.drank === 'no') btn.classList.add('dry');
    if (entry?.drank === 'yes') btn.classList.add('drank');
    if (date === today) btn.classList.add('today');
    if (date > today) btn.classList.add('future');

    const mark = entry?.drank === 'no' ? 'Sin beber' : entry?.drank === 'yes' ? 'Consumo' : 'Sin registro';
    btn.innerHTML = `<span class="calendar-day-num">${day}</span><span class="calendar-day-mark">${mark}</span>`;
    btn.addEventListener('click', () => toggleDryDay(date));
    calendarGridEl.appendChild(btn);
  }
}

function formatClock(totalSeconds) {
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const secs = String(totalSeconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function getPhoneFromText(value = '') {
  const cleaned = String(value).replace(/[^\d+]/g, '');
  return cleaned || '';
}

function toWhatsAppLink(phone, message) {
  const base = phone ? `https://wa.me/${phone.replace('+', '')}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(message)}`;
}

function renderSOSLinks(plan) {
  const phone1 = getPhoneFromText(plan.contact1);
  const phone2 = getPhoneFromText(plan.contact2);
  const best = phone1 || phone2;
  const msg = 'Estoy en un momento de riesgo, ¿puedes acompañarme 15 minutos?';
  if (sosCallPrimaryEl) {
    sosCallPrimaryEl.href = best ? `tel:${best}` : '#';
    sosCallPrimaryEl.style.pointerEvents = best ? '' : 'none';
    sosCallPrimaryEl.style.opacity = best ? '' : '0.5';
  }
  if (sosWhatsappPrimaryEl) sosWhatsappPrimaryEl.href = toWhatsAppLink(best, msg);
  if (sosWhatsappBackupEl) sosWhatsappBackupEl.href = toWhatsAppLink(phone2 || best, msg);
}

function markSOSUsed() {
  const live = loadData();
  const sessions = live.crisisSessions || [];
  const idx = sessions.length - 1;
  if (idx < 0) return;
  const s = sessions[idx];
  if (!s) return;
  if (!s.sosAt) {
    s.sosAt = new Date().toISOString();
    if (s.startedAt) {
      const ms = new Date(s.sosAt).getTime() - new Date(s.startedAt).getTime();
      s.sosDelayMin = Math.max(0, Math.round(ms / 60000));
    }
    saveData(live);
    render(live);
  }
}

function computeRiskScore(logs) {
  const recent = [...logs].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 7);
  if (!recent.length) return { score: 20, level: 'bajo', text: 'Sin datos: mantén rutina y check-in diario.' };
  const avgCraving = recent.reduce((a, l) => a + Number(l.craving || 3), 0) / recent.length;
  const avgMood = recent.reduce((a, l) => a + Number(l.mood || 3), 0) / recent.length;
  const slips = recent.filter((l) => l.drank === 'yes').length;
  const weekend = [0, 5, 6].includes(new Date().getDay()) ? 8 : 0;
  let score = Math.round(avgCraving * 12 + (5 - avgMood) * 8 + slips * 18 + weekend);
  score = Math.max(0, Math.min(100, score));
  if (score >= 70) return { score, level: 'alto', text: 'Tramo de mayor riesgo hoy 19:00-23:00. Activa plan rojo preventivo.' };
  if (score >= 45) return { score, level: 'medio', text: 'Riesgo moderado. Usa calma y plan naranja antes de la tarde.' };
  return { score, level: 'bajo', text: 'Riesgo bajo. Mantén hábitos y cierra check-in temprano.' };
}

function clampNumber(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getAutopilotLevel(score) {
  if (score >= 82) return { tone: 'premium', label: 'Blindaje premium' };
  if (score >= 68) return { tone: 'strong', label: 'Control fuerte' };
  if (score >= 52) return { tone: 'stable', label: 'Control estable' };
  if (score >= 36) return { tone: 'watch', label: 'Vigilancia activa' };
  return { tone: 'risk', label: 'Zona vulnerable' };
}

function getAutopilotTimeline(riskIntel, todayEntry) {
  const slots = [
    { label: '08:00-12:00', start: 8, end: 12, bias: -6 },
    { label: '12:00-16:00', start: 12, end: 16, bias: 0 },
    { label: '16:00-20:00', start: 16, end: 20, bias: 8 },
    { label: '20:00-24:00', start: 20, end: 24, bias: 14 },
  ];
  const nowHour = new Date().getHours();
  const weekendBoost = [0, 5, 6].includes(new Date().getDay()) ? 6 : 0;
  const cravingBoost = Math.max(0, Number(todayEntry?.craving || 0) - 3) * 7;
  const drankBoost = todayEntry?.drank === 'yes' ? 12 : 0;
  const uncertaintyBoost = todayEntry ? 0 : 4;

  return slots.map((slot) => {
    let risk = riskIntel.score + slot.bias + weekendBoost + cravingBoost + drankBoost + uncertaintyBoost;
    if (nowHour >= slot.start && nowHour < slot.end) risk += 8;
    risk = clampNumber(Math.round(risk), 0, 100);
    const level = risk >= 70 ? 'alto' : risk >= 45 ? 'medio' : 'bajo';
    const tip =
      level === 'alto'
        ? 'Evita improvisar: activa calma + contacto preventivo.'
        : level === 'medio'
          ? 'Prepárate con una acción corta antes de esta franja.'
          : 'Mantén rutina simple y protege el cierre del día.';
    return { ...slot, risk, level, tip };
  });
}

function computeAnchorStreak(autopilotDaily) {
  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 3650; i += 1) {
    const key = cursor.toISOString().slice(0, 10);
    const state = autopilotDaily[key] || {};
    const done = AUTOPILOT_ACTIONS.filter((item) => state[item.key]).length;
    if (done < 2) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function renderAutopilot(data, sortedLogs, streak, riskIntel) {
  if (!autopilotGaugeEl || !autopilotScoreEl || !autopilotLabelEl || !autopilotSummaryEl || !autopilotTimelineEl || !autopilotActionsEl || !autopilotForecastEl) {
    return;
  }

  const today = formatToday();
  data.autopilotDaily = data.autopilotDaily || {};
  const dayState = data.autopilotDaily[today] || {};
  const completedCount = AUTOPILOT_ACTIONS.filter((item) => dayState[item.key]).length;
  const todayEntry = sortedLogs.find((entry) => entry.date === today) || null;
  const missionDone = Boolean(data.motivation?.dailyMissionDone?.[today]?.done);
  const crisisToday = (data.crisisSessions || []).filter((session) => (session.startedAt || '').slice(0, 10) === today).length;

  let score = 100 - riskIntel.score;
  score += Math.min(28, streak * 0.55);
  score += completedCount * 7;
  score += missionDone ? 6 : 0;
  score -= crisisToday * 6;
  if (todayEntry) {
    score += todayEntry.drank === 'no' ? 10 : -18;
    score += (Number(todayEntry.mood || 3) - 3) * 4;
    score -= Math.max(0, Number(todayEntry.craving || 3) - 2) * 5;
    score += todayEntry.helped ? 4 : 0;
    score -= todayEntry.trigger ? 2 : 0;
  } else {
    score -= 6;
  }
  score = clampNumber(Math.round(score), 0, 100);
  const level = getAutopilotLevel(score);
  const anchorStreak = computeAnchorStreak(data.autopilotDaily);

  autopilotGaugeEl.style.setProperty('--score', String(score));
  autopilotGaugeEl.className = `autopilot-gauge is-${level.tone}`;
  autopilotScoreEl.textContent = String(score);
  autopilotLabelEl.textContent = `${level.label} · Riesgo ${riskIntel.level}`;
  autopilotSummaryEl.textContent = `${completedCount}/4 anclas hechas${missionDone ? ' + misión diaria completada' : ''}. Racha de anclas (2+ al día): ${anchorStreak} días.`;

  const nextBadge = BADGES.find((badge) => streak < badge.days);
  const money30 = Number(data.settings.dailySpendEstimate || 0) * 30;
  const kcal30 = 30 * AVOIDED_KCAL_PER_DRY_DAY;
  const fat30 = getEstimatedFatLossKg(kcal30);
  autopilotForecastEl.innerHTML = `
    <article class="autopilot-chip">
      <span>30 días extra</span>
      <strong>${money30.toFixed(0)} ${data.settings.currencyCode || 'EUR'}</strong>
    </article>
    <article class="autopilot-chip">
      <span>Calorías evitadas</span>
      <strong>${kcal30} kcal · ${fat30.toFixed(2)} kg</strong>
    </article>
    <article class="autopilot-chip">
      <span>Próximo hito</span>
      <strong>${nextBadge ? `${nextBadge.title} en ${Math.max(0, nextBadge.days - streak)} días` : 'Todos los hitos desbloqueados'}</strong>
    </article>
  `;

  const timeline = getAutopilotTimeline(riskIntel, todayEntry);
  autopilotTimelineEl.innerHTML = timeline
    .map((slot) => {
      const levelText = slot.level === 'alto' ? 'alto' : slot.level === 'medio' ? 'medio' : 'bajo';
      return `
        <article class="autopilot-row is-${levelText}">
          <div class="autopilot-row-head">
            <strong>${slot.label}</strong>
            <span>${slot.risk}/100 · ${levelText}</span>
          </div>
          <div class="autopilot-track"><div class="autopilot-fill" style="width:${slot.risk}%"></div></div>
          <p>${slot.tip}</p>
        </article>
      `;
    })
    .join('');

  autopilotActionsEl.innerHTML = AUTOPILOT_ACTIONS.map((action) => {
    const done = Boolean(dayState[action.key]);
    return `
      <button type="button" class="autopilot-action ${done ? 'done' : ''}" data-autopilot-key="${action.key}">
        <div class="autopilot-action-head">
          <strong>${action.icon} ${action.title}</strong>
          <span>${done ? 'Hecho' : 'Pendiente'}</span>
        </div>
        <p>${action.note}</p>
      </button>
    `;
  }).join('');
}

function renderPatternAnalytics(logs) {
  if (!topTriggersEl || !topHelpersEl) return;
  const last30 = [...logs].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 30);
  const rank = (arr, field) =>
    Object.entries(
      arr.reduce((acc, l) => {
        const k = (l[field] || '').trim().toLowerCase();
        if (k) acc[k] = (acc[k] || 0) + 1;
        return acc;
      }, {})
    )
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

  const triggers = rank(last30, 'trigger');
  const helpers = rank(last30, 'helped');
  topTriggersEl.innerHTML = '';
  topHelpersEl.innerHTML = '';
  (triggers.length ? triggers : [['Sin datos aún', 0]]).forEach(([k, c]) => {
    const li = document.createElement('li');
    li.textContent = c ? `${k} (${c})` : String(k);
    topTriggersEl.appendChild(li);
  });
  (helpers.length ? helpers : [['Sin datos aún', 0]]).forEach(([k, c]) => {
    const li = document.createElement('li');
    li.textContent = c ? `${k} (${c})` : String(k);
    topHelpersEl.appendChild(li);
  });
}

function renderCrisisChecklist() {
  if (!crisisChecklistEl) return;
  crisisChecklistEl.innerHTML = '';
  CRISIS_STEPS.forEach((step, idx) => {
    const row = document.createElement('label');
    row.className = `crisis-item ${crisisChecks[idx] ? 'done' : ''}`;
    row.innerHTML = `<input type="checkbox" ${crisisChecks[idx] ? 'checked' : ''} /> <span>${step}</span>`;
    row.querySelector('input').addEventListener('change', (e) => {
      crisisChecks[idx] = Boolean(e.target.checked);
      row.classList.toggle('done', crisisChecks[idx]);
    });
    crisisChecklistEl.appendChild(row);
  });
}

function renderCrisisStats(data) {
  if (!crisisStatsEl) return;
  const sessions = data.crisisSessions || [];
  const now = new Date();
  const last7 = sessions.filter((s) => {
    const t = new Date(s.finishedAt || s.startedAt || 0);
    return (now.getTime() - t.getTime()) / 86400000 <= 7;
  });
  const done = last7.filter((s) => s.completed).length;
  const avgSteps = last7.length
    ? (last7.reduce((a, s) => a + Number(s.stepsDone || 0), 0) / last7.length).toFixed(1)
    : '0';
  const withDuration = last7.filter((s) => s.startedAt && s.finishedAt);
  const avgDurationMin = withDuration.length
    ? Math.round(
      withDuration.reduce((acc, s) => acc + Math.max(0, (new Date(s.finishedAt).getTime() - new Date(s.startedAt).getTime()) / 60000), 0) /
        withDuration.length
    )
    : 0;
  const withSOS = last7.filter((s) => Number.isFinite(Number(s.sosDelayMin)));
  const avgSOSMin = withSOS.length
    ? Math.round(withSOS.reduce((acc, s) => acc + Number(s.sosDelayMin || 0), 0) / withSOS.length)
    : 0;
  crisisStatsEl.innerHTML = '';
  const lines = [
    `Sesiones activadas: ${last7.length}`,
    `Crisis superadas: ${done}`,
    `Pasos completados (media): ${avgSteps}/5`,
    `Duración media de crisis: ${avgDurationMin} min`,
    `Tiempo hasta pedir ayuda: ${avgSOSMin} min`,
  ];
  const lastDone = [...sessions].reverse().find((s) => s.completed && s.finishedAt);
  if (lastDone) {
    const start = new Date(lastDone.startedAt);
    const end = new Date(lastDone.finishedAt);
    lines.push(`Última superada: ${start.toLocaleDateString('es-ES')} ${start.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })} → ${end.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`);
  }
  lines.forEach((t) => {
    const li = document.createElement('li');
    li.textContent = t;
    crisisStatsEl.appendChild(li);
  });
}

function renderCrisisWeekChart(data) {
  if (!crisisWeekChartEl) return;
  const sessions = data.crisisSessions || [];
  const days = getLastNDays(7);
  const counts = days.map((d) => sessions.filter((s) => (s.startedAt || '').slice(0, 10) === d).length);
  const max = Math.max(1, ...counts);
  const labels = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  crisisWeekChartEl.innerHTML = '';
  counts.forEach((v, i) => {
    const col = document.createElement('div');
    col.className = 'mini-col';
    const dayIdx = new Date(days[i]).getDay();
    const label = labels[dayIdx === 0 ? 6 : dayIdx - 1];
    col.innerHTML = `
      <span class="mini-val">${v}</span>
      <div class="mini-bar" style="height:${Math.max(6, (v / max) * 72)}px"></div>
      <span class="mini-day">${label}</span>
    `;
    crisisWeekChartEl.appendChild(col);
  });
}

function renderRecoveryStatus(data) {
  if (!recoveryLightEl || !recoveryTextEl) return;
  const sessions = (data.crisisSessions || []).filter((s) => s.startedAt);
  const now = new Date();
  const last7 = sessions.filter((s) => (now.getTime() - new Date(s.startedAt).getTime()) / 86400000 <= 7);
  const prev7 = sessions.filter((s) => {
    const days = (now.getTime() - new Date(s.startedAt).getTime()) / 86400000;
    return days > 7 && days <= 14;
  });

  const avgDur = (arr) => {
    const items = arr.filter((s) => s.startedAt && s.finishedAt);
    if (!items.length) return null;
    return items.reduce((acc, s) => acc + (new Date(s.finishedAt).getTime() - new Date(s.startedAt).getTime()) / 60000, 0) / items.length;
  };
  const avgSOS = (arr) => {
    const items = arr.filter((s) => Number.isFinite(Number(s.sosDelayMin)));
    if (!items.length) return null;
    return items.reduce((acc, s) => acc + Number(s.sosDelayMin), 0) / items.length;
  };

  const curDur = avgDur(last7);
  const curSOS = avgSOS(last7);
  const oldDur = avgDur(prev7);
  const oldSOS = avgSOS(prev7);

  let level = 'stable';
  let text = 'Estado estable: sigue reforzando tus rutinas y check-ins.';

  if (last7.length < 2) {
    level = 'stable';
    text = 'Aún faltan datos para tendencia; mantén constancia esta semana.';
  } else {
    const durImproved = oldDur != null && curDur != null ? curDur <= oldDur * 0.9 : curDur != null && curDur <= 12;
    const sosImproved = oldSOS != null && curSOS != null ? curSOS <= oldSOS * 0.9 : curSOS != null && curSOS <= 6;
    const durWorse = oldDur != null && curDur != null ? curDur >= oldDur * 1.15 : curDur != null && curDur >= 18;
    const sosWorse = oldSOS != null && curSOS != null ? curSOS >= oldSOS * 1.2 : curSOS != null && curSOS >= 12;

    if (durImproved && sosImproved) {
      level = 'good';
      text = 'Mejorando: estás resolviendo crisis más rápido y pidiendo ayuda antes.';
    } else if (durWorse || sosWorse) {
      level = 'risk';
      text = 'Riesgo: tardas más en estabilizarte o en pedir ayuda. Activa soporte temprano.';
    }
  }

  recoveryLightEl.classList.remove('is-good', 'is-stable', 'is-risk');
  recoveryLightEl.classList.add(level === 'good' ? 'is-good' : level === 'risk' ? 'is-risk' : 'is-stable');
  recoveryTextEl.textContent = text;
}

function renderRecommendation(data, sortedLogs, streak, riskIntel) {
  if (!todayRecommendationEl || !todayRecommendationNoteEl || !todayRecommendationBtn) return;
  const today = formatToday();
  const todayEntry = sortedLogs.find((entry) => entry.date === today);
  const nextBadge = BADGES.find((badge) => streak < badge.days);

  if (!todayEntry) {
    todayRecommendationEl.textContent = 'Haz tu check-in antes de terminar el dia.';
    todayRecommendationNoteEl.textContent = 'Nos da contexto para medir riesgo, ajustar sugerencias y dejar el dia bien cerrado.';
    todayRecommendationBtn.textContent = 'Abrir check-in';
    recommendationTarget = 'checkin';
    return;
  }

  if (riskIntel.score >= 70) {
    todayRecommendationEl.textContent = 'Activa el protocolo de crisis y avisa a tu apoyo.';
    todayRecommendationNoteEl.textContent = 'Tus senales de hoy son altas. Lo mejor ahora es bajar intensidad, cambiar de entorno y pedir acompanamiento.';
    todayRecommendationBtn.textContent = 'Abrir crisis 10 min';
    recommendationTarget = 'crisisMode';
    return;
  }

  if (riskIntel.score >= 45) {
    todayRecommendationEl.textContent = 'Haz 5 minutos de calma preventiva.';
    todayRecommendationNoteEl.textContent = 'Todavia estamos a tiempo de bajar el impulso antes de que llegue el tramo mas delicado del dia.';
    todayRecommendationBtn.textContent = 'Abrir calma';
    recommendationTarget = 'calma';
    return;
  }

  if (nextBadge && nextBadge.days - streak <= 2) {
    todayRecommendationEl.textContent = `Estas muy cerca del hito de ${nextBadge.title}.`;
    todayRecommendationNoteEl.textContent = 'Un dia bien cerrado ahora mismo puede acercarte a una nueva insignia y reforzar la motivacion.';
    todayRecommendationBtn.textContent = 'Ver progreso';
    recommendationTarget = 'insignias';
    return;
  }

  todayRecommendationEl.textContent = 'Refuerza el dia con un habito pequeno.';
  todayRecommendationNoteEl.textContent = 'Dormir mejor, caminar 10 minutos o completar un objetivo semanal suele proteger bastante la racha.';
  todayRecommendationBtn.textContent = 'Abrir objetivos';
  recommendationTarget = 'objetivos';
}

function getDailyShieldDefaults(level, reminderHour) {
  if (level === 'alto') {
    return {
      title: 'Proteccion maxima para hoy',
      window: `Ventana mas sensible hoy: 19:00-23:00. Deja estas acciones hechas antes de las ${reminderHour}.`,
      actions: [
        'Alejate del entorno donde tengas acceso facil al alcohol.',
        'Activa un contacto de apoyo antes de que el impulso suba mas.',
        'Haz el protocolo de crisis de 10 minutos sin negociar contigo mismo.',
      ],
    };
  }

  if (level === 'medio') {
    return {
      title: 'Proteccion preventiva para la tarde',
      window: `Tramo a vigilar hoy: 18:00-22:00. Conviene dejar el terreno preparado antes de las ${reminderHour}.`,
      actions: [
        'Haz 5 minutos de calma o respiracion antes del tramo sensible.',
        'Prepara una bebida alternativa y evita improvisar esta noche.',
        'Revisa tus acciones naranja y elige una para ejecutar hoy.',
      ],
    };
  }

  return {
    title: 'Blindaje suave para sostener la racha',
    window: `Riesgo bajo hoy. Usa este mini escudo antes de las ${reminderHour} para cerrar el dia fuerte.`,
    actions: [
      'Cierra tu check-in con una nota corta y honesta.',
      'Completa un habito pequeno que te haga bien.',
      'Deja planificada tu noche o tu manana para reducir impulsos.',
    ],
  };
}

function renderDailyShield(data, sortedLogs, streak, riskIntel) {
  if (!shieldTitleEl || !shieldWindowEl || !shieldLevelEl || !shieldChecklistEl) return;
  const today = formatToday();
  const todayEntry = sortedLogs.find((entry) => entry.date === today);
  const reminderHour = data.settings.reminderHour || '21:00';
  const level = riskIntel.score >= 70 ? 'alto' : riskIntel.score >= 45 ? 'medio' : 'bajo';
  const defaults = getDailyShieldDefaults(level, reminderHour);
  const riskCraving = level === 'alto' ? 5 : level === 'medio' ? 4 : 2;
  const planActions = getPlanActionsByRisk(data.plan, riskCraving).filter(Boolean);
  const actions = [...planActions];

  defaults.actions.forEach((action) => {
    if (actions.length < 3 && !actions.includes(action)) actions.push(action);
  });

  if (!todayEntry && actions.length) {
    actions[0] = `Haz tu check-in antes de las ${reminderHour} para dejar el dia bien cerrado.`;
  }

  const levelCopy = level === 'alto' ? 'Alto' : level === 'medio' ? 'Medio' : 'Bajo';
  const nearBadge = BADGES.find((badge) => streak < badge.days && badge.days - streak <= 2);
  const title = !todayEntry
    ? 'Primero cierra el dia con contexto'
    : nearBadge && level === 'bajo'
      ? `Dia fino para acercarte a ${nearBadge.title}`
      : defaults.title;

  const shieldState = data.dailyShield[today] || {};
  const completed = actions.slice(0, 3).filter((_, index) => Boolean(shieldState[index])).length;

  shieldTitleEl.textContent = title;
  shieldWindowEl.textContent = `${defaults.window} Completadas: ${completed}/3.`;
  shieldLevelEl.textContent = `${levelCopy} · ${completed}/3`;
  shieldLevelEl.className = `shield-level is-${level}`;

  shieldChecklistEl.innerHTML = '';
  actions.slice(0, 3).forEach((action, index) => {
    const checked = Boolean(shieldState[index]);
    const row = document.createElement('label');
    row.className = `shield-item ${checked ? 'done' : ''}`;
    row.innerHTML = `<input type="checkbox" data-shield-index="${index}" ${checked ? 'checked' : ''} /><span>${action}</span>`;
    row.querySelector('input').addEventListener('change', (e) => {
      const live = loadData();
      const current = { ...(live.dailyShield[today] || {}) };
      current[index] = e.target.checked;
      live.dailyShield[today] = current;
      saveData(live);
      render(live);
    });
    shieldChecklistEl.appendChild(row);
  });
}

function renderPuppyRecovery(streak) {
  if (!petStageHeroEl || !petStageLabelEl || !petStageTitleEl || !petStageMetaEl || !petStageNoteEl) return;
  const currentIndex = getPuppyStageIndex(streak);
  const beforeFirstStage = streak < PUPPY_STAGES[0].days;
  const stage = PUPPY_STAGES[currentIndex];
  const nextUnlocked = beforeFirstStage ? PUPPY_STAGES[0] : PUPPY_STAGES[currentIndex + 1] || null;
  const previousStageDay = beforeFirstStage ? 0 : PUPPY_STAGES[currentIndex].days;
  const nextStageDay = nextUnlocked ? nextUnlocked.days : PUPPY_STAGES[currentIndex].days;
  const progressRaw =
    nextUnlocked && nextStageDay > previousStageDay
      ? ((streak - previousStageDay) / (nextStageDay - previousStageDay)) * 100
      : 100;
  const progressPct = Math.max(0, Math.min(100, Math.round(progressRaw)));

  setPuppySpritePosition(petStageHeroEl, currentIndex);
  petStageLabelEl.textContent = stage.month;
  petStageTitleEl.textContent = stage.title;
  petStageMetaEl.textContent = `Día ${stage.days} · ${stage.meta}`;

  if (beforeFirstStage) {
    petStageNoteEl.textContent = `Todavía no has desbloqueado este perrito. Te falta ${Math.max(0, PUPPY_STAGES[0].days - streak)} día para entrar en el primer estado de mejoría.`;
  } else if (nextUnlocked) {
    petStageNoteEl.textContent = `${stage.note} Te faltan ${Math.max(0, nextUnlocked.days - streak)} días para ver al siguiente perrito.`;
  } else {
    petStageNoteEl.textContent = 'Has llegado al último perrito del tablero. La mejoría ya es una identidad consolidada.';
  }

  petProgressTextEl.textContent = nextUnlocked
    ? `Progreso hacia ${nextUnlocked.month}`
    : 'Progreso completado';
  petProgressPercentEl.textContent = `${progressPct}%`;
  if (petProgressFillEl) petProgressFillEl.style.width = `${progressPct}%`;
}

function resetCrisisUI() {
  crisisStepIndex = 0;
  crisisRemaining = 10 * 60;
  crisisChecks = [false, false, false, false, false];
  crisisSessionIndex = -1;
  if (crisisStepTextEl) crisisStepTextEl.textContent = 'Pulsa iniciar para activar guía paso a paso.';
  if (crisisTimerEl) crisisTimerEl.textContent = '10:00';
  renderCrisisChecklist();
}

function stopCrisisMode(reset = true) {
  if (crisisInterval) clearInterval(crisisInterval);
  crisisInterval = null;
  if (reset) resetCrisisUI();
}

function startCrisisMode() {
  stopCrisisMode(false);
  crisisRemaining = 10 * 60;
  crisisStepIndex = 0;
  crisisChecks = [false, false, false, false, false];
  crisisChecks[0] = true;
  renderCrisisChecklist();
  if (crisisStepTextEl) crisisStepTextEl.textContent = CRISIS_STEPS[0];
  if (crisisTimerEl) crisisTimerEl.textContent = formatClock(crisisRemaining);
  crisisInterval = setInterval(() => {
    crisisRemaining -= 1;
    if (crisisTimerEl) crisisTimerEl.textContent = formatClock(Math.max(0, crisisRemaining));
    if (crisisRemaining <= 0) {
      stopCrisisMode(false);
      if (crisisStepTextEl) crisisStepTextEl.textContent = 'Has superado el pico de 10 minutos. Ahora ejecuta una llamada de apoyo.';
    }
  }, 1000);
}

function stopBreathExercise() {
  if (breathInterval) clearInterval(breathInterval);
  breathInterval = null;
  stopSpeech();
  breathStepEl.textContent = 'Pulsa iniciar y sigue la guía.';
  breathTimerEl.textContent = '00:00';
  if (breathPhaseEl) breathPhaseEl.textContent = 'Preparado';
  if (breathOrbEl) breathOrbEl.className = 'breath-orb';
}

function applyBreathPhase(phase, settings) {
  if (!phase) return;
  if (breathStepEl) breathStepEl.textContent = phase.text;
  if (breathPhaseEl) breathPhaseEl.textContent = phase.key === 'inhale' ? 'Inhala' : phase.key === 'hold' ? 'Sostén' : 'Exhala';
  if (breathOrbEl) breathOrbEl.className = `breath-orb is-${phase.key}`;
  if (settings.breathBell !== false) playBellTone(phase.key);
  if (settings.breathVoice !== false) speakText(phase.key === 'inhale' ? 'Inhala' : phase.key === 'hold' ? 'Sostén' : 'Exhala', 0.92);
}

function startBreathExercise() {
  stopBreathExercise();
  const phases = [
    { key: 'inhale', text: 'Inhala (4s)', seconds: 4 },
    { key: 'hold', text: 'Sostén (4s)', seconds: 4 },
    { key: 'exhale', text: 'Exhala lento (6s)', seconds: 6 },
  ];
  const data = loadData();
  const settings = data.settings || DEFAULT_DATA.settings;
  let phaseIndex = 0;
  let phaseRemaining = phases[0].seconds;
  let elapsed = 0;

  breathTimerEl.textContent = formatClock(elapsed);
  applyBreathPhase(phases[0], settings);

  breathInterval = setInterval(() => {
    elapsed += 1;
    phaseRemaining -= 1;
    breathTimerEl.textContent = formatClock(elapsed);
    if (phaseRemaining <= 0) {
      phaseIndex = (phaseIndex + 1) % phases.length;
      phaseRemaining = phases[phaseIndex].seconds;
      applyBreathPhase(phases[phaseIndex], settings);
    }
  }, 1000);
}

function stopUrgeTimer(reset = true) {
  if (urgeInterval) clearInterval(urgeInterval);
  urgeInterval = null;
  if (reset) {
    urgeTimerEl.textContent = '15:00';
    urgeTextEl.textContent = 'Cuando suba la ansiedad, activa 15 minutos y comprometete a no beber hasta que acabe.';
  }
}

function startUrgeTimer() {
  stopUrgeTimer(true);
  let remaining = 15 * 60;
  urgeTextEl.textContent = 'Respira, camina, hidratate. Solo enfocate en llegar al final del temporizador.';
  urgeTimerEl.textContent = formatClock(remaining);

  urgeInterval = setInterval(() => {
    remaining -= 1;
    urgeTimerEl.textContent = formatClock(Math.max(0, remaining));
    if (remaining <= 0) {
      stopUrgeTimer(false);
      urgeTextEl.textContent = 'Muy bien. Superaste el pico de impulso. Ahora vuelve a tu plan amarillo.';
    }
  }, 1000);
}

function initSidebarNavigation() {
  sidebarLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const href = link.getAttribute('href');
      if (!href) return;
      jumpToHref(href);
    });
  });
}

function jumpToMenuIndex(index) {
  const links = Array.from(sidebarLinks);
  if (index < 0 || index >= links.length) return;
  const href = links[index].getAttribute('href');
  if (!href) return;
  jumpToHref(href);
}

function jumpToHref(href) {
  const target = document.querySelector(href);
  if (!target) return;
  if (target.classList.contains('hidden')) {
    statusEl.textContent = 'Riesgo alto solo aparece cuando el craving de hoy es 4 o 5. Te llevo al plan.';
    activateSection('plan', true);
    return;
  }
  activateSection(target.id, true);
}

function activateSection(sectionId, updateHash = false) {
  const sectionGroups = {
    inicio: new Set(['inicio', 'inicioPerro', 'progreso', 'reloj', 'medalla', 'centro', 'autopiloto']),
    checkin: new Set(['checkin']),
    plan: new Set(['plan', 'calma', 'riskAlert', 'crisisMode']),
    insignias: new Set(['insignias', 'resumen', 'insights', 'calorias', 'objetivos', 'historial', 'motivacion']),
    calendario: new Set(['calendario']),
    ajustes: new Set(['ajustes']),
  };

  let groupKey = null;
  for (const [key, group] of Object.entries(sectionGroups)) {
    if (group.has(sectionId)) {
      groupKey = key;
      break;
    }
  }

  if (groupKey) {
    const compositeIds = sectionGroups[groupKey];
    navSections.forEach((section) => {
      const active = compositeIds.has(section.id);
      section.hidden = !active;
      section.classList.toggle('section-active', active);
    });
    sidebarLinks.forEach((lnk) => {
      lnk.classList.toggle('active', lnk.getAttribute('href') === `#${groupKey}`);
    });
    if (updateHash) history.replaceState(null, '', `#${groupKey}`);
    appEl?.classList.toggle('dashboard-mode', groupKey === 'inicio');
    return;
  }

  let found = false;
  navSections.forEach((section) => {
    const active = section.id === sectionId;
    section.hidden = !active;
    section.classList.toggle('section-active', active);
    if (active) found = true;
  });
  if (!found) {
    const fallback = document.getElementById('inicio');
    if (fallback) {
      fallback.hidden = false;
      fallback.classList.add('section-active');
      sectionId = 'inicio';
    }
  }

  sidebarLinks.forEach((lnk) => {
    lnk.classList.toggle('active', lnk.getAttribute('href') === `#${sectionId}`);
  });
  if (updateHash) history.replaceState(null, '', `#${sectionId}`);
  appEl?.classList.remove('dashboard-mode');
}

function initKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = document.activeElement?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

    if (e.key === '0') {
      jumpToHref('#ajustes');
      return;
    }
    const num = Number(e.key);
    if (Number.isInteger(num) && num >= 1 && num <= 9) {
      jumpToMenuIndex(num - 1);
    }
  });
}

function setSidebarCollapsed(next) {
  sidebarCollapsed = next;
  layoutEl.classList.toggle('sidebar-collapsed', sidebarCollapsed);
  toggleSidebarBtn.textContent = sidebarCollapsed ? 'Mostrar' : 'Ocultar';
  localStorage.setItem('freemindSidebarCollapsed', sidebarCollapsed ? '1' : '0');
}

function initSidebarCollapse() {
  const stored = localStorage.getItem('freemindSidebarCollapsed');
  setSidebarCollapsed(stored === '1');
  toggleSidebarBtn.addEventListener('click', () => {
    setSidebarCollapsed(!sidebarCollapsed);
  });
}

function applyTheme(mode) {
  document.body.classList.toggle('theme-contrast', mode === 'contrast');
  if (toggleThemeBtn) toggleThemeBtn.textContent = mode === 'contrast' ? 'Base' : 'Contraste';
}

function initThemeToggle() {
  const saved = localStorage.getItem('freemindTheme') || 'base';
  applyTheme(saved);
  toggleThemeBtn?.addEventListener('click', () => {
    const next = document.body.classList.contains('theme-contrast') ? 'base' : 'contrast';
    localStorage.setItem('freemindTheme', next);
    applyTheme(next);
  });
}

function applyVisualStyle(style) {
  const styles = ['style-exec', 'style-nordic', 'style-noir'];
  document.body.classList.remove(...styles);
  const chosen =
    style === 'nordic' ? 'style-nordic' : style === 'noir' ? 'style-noir' : 'style-exec';
  document.body.classList.add(chosen);
  if (stylePresetEl) stylePresetEl.value = style === 'nordic' || style === 'noir' ? style : 'exec';
}

function initStylePreset() {
  const saved = localStorage.getItem('freemindStylePreset') || 'exec';
  applyVisualStyle(saved);
  stylePresetEl?.addEventListener('change', () => {
    const next = stylePresetEl.value || 'exec';
    localStorage.setItem('freemindStylePreset', next);
    applyVisualStyle(next);
  });
}

function render(data) {
  const today = new Date();
  todayDateEl.textContent = today.toLocaleDateString('es-ES', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const challengeTitle = document.querySelector('.hero h1');
  challengeTitle.textContent = data.settings.challengeName || 'FreeMind';

  const sortedLogs = [...data.logs].sort((a, b) => (a.date < b.date ? 1 : -1));
  const dryDays = sortedLogs.filter((l) => l.drank === 'no').length;
  const streak = computeStreak(sortedLogs);

  streakDaysEl.textContent = String(streak);
  dryDaysEl.textContent = String(dryDays);
  const currencySymbols = { EUR: 'EUR', USD: 'USD', GBP: 'GBP' };
  const curr = data.settings.currencyCode || 'EUR';
  const moneyText = `${(dryDays * data.settings.dailySpendEstimate).toFixed(2)} ${currencySymbols[curr] || 'EUR'}`;
  moneySavedEl.textContent = data.settings.showMoney ? moneyText : 'Oculto';
  medalLevelEl.textContent = getMedalByStreak(streak);

  const targetDays = Number(data.settings.targetDays) || 90;
  const progress = Math.min(100, (streak / targetDays) * 100);
  goalFillEl.style.width = `${progress}%`;
  goalTextEl.textContent = `${streak}/${targetDays} dias (${Math.round(progress)}%)`;

  weeklyStatsEl.innerHTML = '';
  for (const item of getWeeklyStats(sortedLogs)) {
    const li = document.createElement('li');
    li.textContent = item;
    weeklyStatsEl.appendChild(li);
  }

  const filteredLogs = sortedLogs.filter((log) => {
    if (historyFilter === 'dry') return log.drank === 'no';
    if (historyFilter === 'drink') return log.drank === 'yes';
    return true;
  });

  historyListEl.innerHTML = '';
  for (const log of filteredLogs.slice(0, 8)) {
    const li = document.createElement('li');
    const label = log.drank === 'no' ? 'Sin beber' : 'Hubo consumo';
    const note = log.note ? ` | Nota: ${log.note}` : '';
    li.textContent = `${log.date}: ${label} | Animo ${log.mood}/5 | Ganas ${log.craving}/5${note}`;
    historyListEl.appendChild(li);
  }

  if (!historyListEl.children.length) {
    const li = document.createElement('li');
    li.textContent = 'Aun no hay registros. Tu primer check-in cuenta mucho.';
    historyListEl.appendChild(li);
  }

  renderBadgesReact(streak, data.badgeHistory);
  renderCalendar(sortedLogs, data.settings);

  const next = BADGES.find((badge) => streak < badge.days);
  nextBadgeEl.textContent = next
    ? `Siguiente hito: ${next.title} (te faltan ${next.days - streak} dias de racha).`
    : 'Has desbloqueado todos los hitos. Tu progreso es enorme.';

  const recent = getRecentEntry(sortedLogs);
  const riskHigh = recent && recent.date === formatToday() && Number(recent.craving) >= 4;
  if (riskHigh) {
    riskAlertEl.classList.remove('hidden');
    planSectionEl.classList.add('plan-attention');
    const riskReason =
      recent.drank === 'yes'
        ? 'Hoy hubo consumo y el nivel de ganas es alto. Toca activar plan de apoyo ahora.'
        : 'Hoy el nivel de ganas esta alto. Es buen momento para usar tu plan anti-recaida.';
    riskMessageEl.textContent = riskReason;

    const actions = getPlanActionsByRisk(data.plan, Number(recent.craving)).filter(Boolean);
    riskPlanListEl.innerHTML = '';
    if (actions.length) {
      for (const action of actions) {
        const li = document.createElement('li');
        li.textContent = action;
        riskPlanListEl.appendChild(li);
      }
    } else {
      const li = document.createElement('li');
      li.textContent = 'Completa las acciones del nivel naranja/rojo para respuesta rapida.';
      riskPlanListEl.appendChild(li);
    }

    const contextHints = [data.plan.contact1, data.plan.safePlace].filter(Boolean);
    for (const hint of contextHints) {
      const li = document.createElement('li');
      li.textContent = `Apoyo: ${hint}`;
      riskPlanListEl.appendChild(li);
    }
  } else {
    riskAlertEl.classList.add('hidden');
    planSectionEl.classList.remove('plan-attention');
  }

  document.getElementById('plan1').value = data.plan.action1;
  document.getElementById('plan2').value = data.plan.action2;
  document.getElementById('plan3').value = data.plan.action3;
  document.getElementById('why').value = data.plan.why;
  document.getElementById('warningSigns').value = data.plan.warningSigns || '';
  document.getElementById('orange1').value = data.plan.orange1 || '';
  document.getElementById('orange2').value = data.plan.orange2 || '';
  document.getElementById('orange3').value = data.plan.orange3 || '';
  document.getElementById('red1').value = data.plan.red1 || '';
  document.getElementById('red2').value = data.plan.red2 || '';
  document.getElementById('red3').value = data.plan.red3 || '';
  document.getElementById('contact1').value = data.plan.contact1 || '';
  document.getElementById('contact2').value = data.plan.contact2 || '';
  document.getElementById('safePlace').value = data.plan.safePlace || '';
  document.getElementById('rescueKit').value = data.plan.rescueKit || '';
  document.getElementById('recoveryPlan').value = data.plan.recoveryPlan || '';
  dailySpendEstimateInput.value = String(data.settings.dailySpendEstimate);
  targetDaysInput.value = String(data.settings.targetDays);
  challengeNameInput.value = data.settings.challengeName || 'FreeMind';
  challengeStartDateInput.value = data.settings.challengeStartDate || '';
  currencyCodeInput.value = data.settings.currencyCode || 'EUR';
  reminderHourInput.value = data.settings.reminderHour || '21:00';
  showMoneyInput.checked = data.settings.showMoney !== false;
  weekStartsMondayInput.checked = data.settings.weekStartsMonday !== false;
  enableNotificationsInput.checked = data.settings.enableNotifications === true;
  riskNotificationsInput.checked = data.settings.riskNotifications !== false;
  notificationLeadMinutesInput.value = String(data.settings.notificationLeadMinutes || 35);
  ambientVolumeSettingInput.value = String(data.settings.ambientVolume || 45);
  syncAudioToggleButtons(data);
  syncAmbientUi(data);

  filterBtns.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filter === historyFilter);
  });

  renderPuppyRecovery(streak);
  renderWeeklyChecklist(data);
  renderCalories(data);
  renderAdvancedCharts(sortedLogs);
  renderPatternAnalytics(sortedLogs);
  renderCrisisStats(data);
  renderCrisisWeekChart(data);
  renderRecoveryStatus(data);
  const riskIntel = computeRiskScore(sortedLogs);
  if (riskScoreTodayEl) riskScoreTodayEl.textContent = `${riskIntel.score}/100`;
  if (riskForecastTodayEl) riskForecastTodayEl.textContent = riskIntel.text;
  renderAutopilot(data, sortedLogs, streak, riskIntel);
  renderCoachCard(data, sortedLogs, streak, riskIntel);
  renderRecommendation(data, sortedLogs, streak, riskIntel);
  renderDailyShield(data, sortedLogs, streak, riskIntel);
  renderSOSLinks(data.plan);
  scheduleNotifications(data, riskIntel);
  const daySeed = Number(formatToday().replaceAll('-', ''));
  showQuote(daySeed);
  renderMotivationStudio(data, sortedLogs, streak, riskIntel);
  renderVisionBoard(data, streak);
  updateSobrietyClock(data);
}

function quickSetToday(drank) {
  const date = formatToday();
  upsertDayLog(date, drank);
  statusEl.textContent = drank === 'no' ? 'Hoy marcado como sin beber.' : 'Hoy marcado con consumo.';
}

function initSobrietyClock() {
  if (sobrietyClockInterval) clearInterval(sobrietyClockInterval);
  sobrietyClockInterval = setInterval(() => {
    updateSobrietyClock(loadData());
  }, 1000);
}

moodInput.addEventListener('input', () => {
  moodValueEl.textContent = getScaleText(moodInput.value, 'mood');
});

cravingInput.addEventListener('input', () => {
  cravingValueEl.textContent = getScaleText(cravingInput.value, 'craving');
});

checkinForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = loadData();
  const today = formatToday();

  const entry = {
    date: today,
    drank: document.getElementById('drank').value,
    mood: Number(moodInput.value),
    craving: Number(cravingInput.value),
    trigger: document.getElementById('trigger').value.trim(),
    helped: document.getElementById('helped').value.trim(),
    note: dailyNoteInput.value.trim(),
  };

  if (!entry.drank) {
    statusEl.textContent = 'Elige si hoy bebiste o no.';
    return;
  }

  const existingIndex = data.logs.findIndex((l) => l.date === today);
  if (existingIndex >= 0) data.logs[existingIndex] = entry;
  else data.logs.push(entry);

  const oldStreak = computeStreak(loadData().logs);
  const newStreak = computeStreak(data.logs);
  const previousUnlocked = new Set(getUnlockedBadgeDays(oldStreak));
  const currentUnlocked = getUnlockedBadgeDays(newStreak);
  const justUnlocked = currentUnlocked.filter((day) => !previousUnlocked.has(day));

  for (const day of justUnlocked) {
    if (!data.badgeHistory[day]) data.badgeHistory[day] = new Date().toISOString();
  }

  saveData(data);
  render(data);
  if (justUnlocked.length) {
    const unlockedNames = BADGES.filter((b) => justUnlocked.includes(String(b.days))).map((b) => b.title);
    statusEl.textContent = `Check-in guardado. Nueva insignia: ${unlockedNames.join(', ')}.`;
    badgesGridEl.classList.add('plan-attention');
    setTimeout(() => badgesGridEl.classList.remove('plan-attention'), 1300);
  } else {
    statusEl.textContent = 'Check-in guardado. Manana seguimos sumando.';
  }

  checkinForm.reset();
  moodInput.value = '3';
  cravingInput.value = '3';
  moodValueEl.textContent = getScaleText(3, 'mood');
  cravingValueEl.textContent = getScaleText(3, 'craving');
});

savePlanBtn.addEventListener('click', () => {
  const data = loadData();

  data.plan = {
    action1: document.getElementById('plan1').value.trim(),
    action2: document.getElementById('plan2').value.trim(),
    action3: document.getElementById('plan3').value.trim(),
    why: document.getElementById('why').value.trim(),
    warningSigns: document.getElementById('warningSigns').value.trim(),
    orange1: document.getElementById('orange1').value.trim(),
    orange2: document.getElementById('orange2').value.trim(),
    orange3: document.getElementById('orange3').value.trim(),
    red1: document.getElementById('red1').value.trim(),
    red2: document.getElementById('red2').value.trim(),
    red3: document.getElementById('red3').value.trim(),
    contact1: document.getElementById('contact1').value.trim(),
    contact2: document.getElementById('contact2').value.trim(),
    safePlace: document.getElementById('safePlace').value.trim(),
    rescueKit: document.getElementById('rescueKit').value.trim(),
    recoveryPlan: document.getElementById('recoveryPlan').value.trim(),
  };

  saveData(data);
  render(data);
  statusEl.textContent = 'Plan guardado. Ya tienes red de seguridad personal.';
});

goPlanBtn.addEventListener('click', () => {
  activateSection('plan', true);
  planSectionEl.classList.add('plan-attention');
  setTimeout(() => planSectionEl.classList.remove('plan-attention'), 1500);
});

saveSettingsBtn.addEventListener('click', () => {
  const data = loadData();
  const spend = Number(dailySpendEstimateInput.value);
  const target = Number(targetDaysInput.value);
  const lead = Number(notificationLeadMinutesInput.value);
  const ambientVolume = Number(ambientVolumeSettingInput.value);

  data.settings.dailySpendEstimate = Number.isFinite(spend) && spend >= 0 ? spend : data.settings.dailySpendEstimate;
  data.settings.targetDays = Number.isFinite(target) && target >= 7 ? Math.round(target) : data.settings.targetDays;
  data.settings.challengeName = challengeNameInput.value.trim() || 'FreeMind';
  data.settings.challengeStartDate = challengeStartDateInput.value || '';
  data.settings.currencyCode = currencyCodeInput.value || 'EUR';
  data.settings.reminderHour = reminderHourInput.value || '21:00';
  data.settings.showMoney = showMoneyInput.checked;
  data.settings.weekStartsMonday = weekStartsMondayInput.checked;
  data.settings.enableNotifications = enableNotificationsInput.checked;
  data.settings.riskNotifications = riskNotificationsInput.checked;
  data.settings.notificationLeadMinutes =
    Number.isFinite(lead) && lead >= 5 ? Math.round(lead) : data.settings.notificationLeadMinutes;
  data.settings.ambientVolume =
    Number.isFinite(ambientVolume) ? Math.max(0, Math.min(100, Math.round(ambientVolume))) : data.settings.ambientVolume;

  saveData(data);
  render(data);
  statusEl.textContent = 'Ajustes guardados correctamente.';
});

exportDataBtn.addEventListener('click', () => {
  const data = loadData();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `reto-sin-alcohol-backup-${formatToday()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  statusEl.textContent = 'Backup exportado.';
});

exportPdfReportBtn?.addEventListener('click', () => {
  const data = loadData();
  const sortedLogs = [...(data.logs || [])].sort((a, b) => (a.date < b.date ? 1 : -1));
  const streak = computeStreak(sortedLogs);
  const dryDays = sortedLogs.filter((log) => log.drank === 'no').length;
  const riskIntel = computeRiskScore(sortedLogs);
  openPremiumPdfReport(data, riskIntel, streak, dryDays);
});

importDataInput.addEventListener('change', () => {
  const file = importDataInput.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || '{}'));
      if (!parsed || typeof parsed !== 'object') throw new Error('Formato inválido');
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      render(loadData());
      statusEl.textContent = 'Backup importado correctamente.';
    } catch {
      statusEl.textContent = 'No se pudo importar el archivo.';
    }
  };
  reader.readAsText(file);
});

resetDataBtn.addEventListener('click', () => {
  const ok = window.confirm('Se eliminarán todos los datos del reto. ¿Continuar?');
  if (!ok) return;
  localStorage.removeItem(STORAGE_KEY);
  render(loadData());
  statusEl.textContent = 'Datos reiniciados.';
});

filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    historyFilter = btn.dataset.filter || 'all';
    render(loadData());
  });
});

startBreathBtn.addEventListener('click', startBreathExercise);
stopBreathBtn.addEventListener('click', stopBreathExercise);
playRainBtn?.addEventListener('click', () => playAmbientTrack('rain'));
playWavesBtn?.addEventListener('click', () => playAmbientTrack('waves'));
stopAmbientBtn?.addEventListener('click', () => {
  stopAmbientTrack();
  statusEl.textContent = 'Sonido ambiental detenido.';
});
ambientVolumeInput?.addEventListener('input', () => {
  const value = Math.max(0, Math.min(100, Number(ambientVolumeInput.value || 45)));
  const live = updateSettingsPatch({ ambientVolume: value });
  syncAmbientUi(live);
});
ambientVolumeSettingInput?.addEventListener('input', () => {
  const value = Math.max(0, Math.min(100, Number(ambientVolumeSettingInput.value || 45)));
  if (ambientVolumeInput) ambientVolumeInput.value = String(value);
  const live = updateSettingsPatch({ ambientVolume: value });
  syncAmbientUi(live);
});
toggleBreathVoiceBtn?.addEventListener('click', () => {
  const live = updateSettingsPatch({ breathVoice: !(loadData().settings.breathVoice !== false) });
  render(live);
  statusEl.textContent = `Guía por voz ${live.settings.breathVoice ? 'activada' : 'desactivada'}.`;
});
toggleBreathBellBtn?.addEventListener('click', () => {
  const live = updateSettingsPatch({ breathBell: !(loadData().settings.breathBell !== false) });
  render(live);
  statusEl.textContent = `Campana suave ${live.settings.breathBell ? 'activada' : 'desactivada'}.`;
});
markGroundingBtn.addEventListener('click', () => {
  statusEl.textContent = 'Excelente: tecnica 5-4-3-2-1 completada. Tu impulso pierde fuerza.';
});
startUrgeBtn.addEventListener('click', startUrgeTimer);
stopUrgeBtn.addEventListener('click', () => stopUrgeTimer(true));
prevMonthBtn.addEventListener('click', () => {
  calendarCursor = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() - 1, 1);
  render(loadData());
});
nextMonthBtn.addEventListener('click', () => {
  calendarCursor = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() + 1, 1);
  render(loadData());
});
newQuoteBtn.addEventListener('click', () => showQuote());
markDryTodayBtn.addEventListener('click', () => quickSetToday('no'));
markDrinkTodayBtn.addEventListener('click', () => quickSetToday('yes'));
openCalmBtn.addEventListener('click', () => {
  activateSection('calma', true);
});
openRedPlanBtn.addEventListener('click', () => {
  activateSection('plan', true);
  statusEl.textContent = 'Plan rojo: revisa acciones de emergencia y contacto principal.';
});
coachReadAloudBtn?.addEventListener('click', () => {
  if (window.speechSynthesis?.speaking) {
    stopSpeech();
    return;
  }
  const script = coachReadAloudBtn.getAttribute('data-script') || '';
  speakText(script, 0.96);
});
coachPrimaryBtn?.addEventListener('click', () => {
  activateSection(coachPrimaryTarget, true);
});
requestNotificationsBtn?.addEventListener('click', async () => {
  if (getNotificationPermissionState() === 'unsupported') {
    statusEl.textContent = 'Este navegador no soporta notificaciones.';
    return;
  }
  try {
    const result = await Notification.requestPermission();
    render(loadData());
    statusEl.textContent =
      result === 'granted'
        ? 'Permiso concedido. Ya podemos programar alertas.'
        : 'Permiso no concedido para notificaciones.';
  } catch {
    statusEl.textContent = 'No se pudo solicitar el permiso de notificaciones.';
  }
});
todayRecommendationBtn?.addEventListener('click', () => {
  activateSection(recommendationTarget, true);
});
autopilotActionsEl?.addEventListener('click', (e) => {
  const button = e.target.closest('button[data-autopilot-key]');
  if (!button) return;
  const key = button.dataset.autopilotKey;
  if (!key) return;
  const live = loadData();
  const today = formatToday();
  live.autopilotDaily = live.autopilotDaily || {};
  live.autopilotDaily[today] = live.autopilotDaily[today] || {};
  live.autopilotDaily[today][key] = !live.autopilotDaily[today][key];
  saveData(live);
  render(live);
  statusEl.textContent = live.autopilotDaily[today][key]
    ? 'Ancla de protección marcada. Excelente decisión.'
    : 'Ancla desmarcada. Puedes volver a activarla cuando la hagas.';
});
autopilotResetBtn?.addEventListener('click', () => {
  const live = loadData();
  const today = formatToday();
  live.autopilotDaily = live.autopilotDaily || {};
  live.autopilotDaily[today] = {};
  saveData(live);
  render(live);
  statusEl.textContent = 'Anclas de hoy reiniciadas.';
});
addCalorieDrinkBtn.addEventListener('click', () => {
  const chosen = DRINK_CALORIES.find((d) => d.key === calorieDrinkEl.value);
  const qty = Math.max(1, Math.round(Number(calorieQtyEl.value) || 1));
  if (!chosen) return;
  const data = loadData();
  data.calorieLogs.push({
    date: formatToday(),
    key: chosen.key,
    serving: chosen.serving,
    kcalMin: chosen.min,
    kcalMax: chosen.max,
    qty,
  });
  saveData(data);
  render(data);
  statusEl.textContent = 'Consumo calórico añadido.';
});
clearTodayCaloriesBtn.addEventListener('click', () => {
  const data = loadData();
  const today = formatToday();
  data.calorieLogs = (data.calorieLogs || []).filter((x) => x.date !== today);
  saveData(data);
  render(data);
  statusEl.textContent = 'Consumos de hoy eliminados.';
});
refreshWallBtn?.addEventListener('click', () => {
  motivationShuffle += 1;
  render(loadData());
  statusEl.textContent = 'Nueva dosis de motivación cargada.';
});
completeMissionBtn?.addEventListener('click', () => {
  const data = loadData();
  const sortedLogs = [...data.logs].sort((a, b) => (a.date < b.date ? 1 : -1));
  const streak = computeStreak(sortedLogs);
  const pack = buildMotivationPack(data, sortedLogs, streak, computeRiskScore(sortedLogs));
  const today = formatToday();
  data.motivation = data.motivation || { dailyMissionDone: {} };
  data.motivation.dailyMissionDone = data.motivation.dailyMissionDone || {};
  data.motivation.dailyMissionDone[today] = {
    key: pack.mission.key,
    done: true,
    completedAt: new Date().toISOString(),
  };
  saveData(data);
  render(data);
  statusEl.textContent = `Misión completada: ${pack.mission.title}.`;
});
visionBoardGridEl?.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const { action, id } = btn.dataset;
  if (!action || !id) return;
  const live = loadData();
  const streak = computeStreak([...live.logs].sort((a, b) => (a.date < b.date ? 1 : -1)));
  const moneySaved = getMoneySavedEstimate(live);
  const reward = VISION_REWARDS.find((item) => item.id === id);
  if (!reward) return;
  live.motivation = live.motivation || { dailyMissionDone: {}, claimedRewards: {} };
  live.motivation.claimedRewards = live.motivation.claimedRewards || {};
  if (action === 'pin') {
    live.motivation.pinnedRewardId = id;
    saveData(live);
    render(live);
    statusEl.textContent = 'Objetivo del vision board actualizado.';
    return;
  }
  if (action === 'claim') {
    if (!(moneySaved >= reward.amount && streak >= reward.streakDays)) return;
    live.motivation.claimedRewards[id] = new Date().toISOString();
    saveData(live);
    render(live);
    statusEl.textContent = 'Recompensa reclamada. Celebra este avance.';
  }
});
panicBtn?.addEventListener('click', () => {
  const live = loadData();
  live.crisisSessions = live.crisisSessions || [];
  live.crisisSessions.push({
    startedAt: new Date().toISOString(),
    completed: false,
    stepsDone: 0,
    sosDelayMin: null,
  });
  crisisSessionIndex = live.crisisSessions.length - 1;
  saveData(live);
  activateSection('crisisMode', true);
  startCrisisMode();
  statusEl.textContent = 'Modo crisis activado. Sigue los pasos uno a uno.';
});
startCrisisBtn?.addEventListener('click', startCrisisMode);
nextCrisisStepBtn?.addEventListener('click', () => {
  crisisStepIndex = Math.min(CRISIS_STEPS.length - 1, crisisStepIndex + 1);
  crisisChecks[crisisStepIndex] = true;
  renderCrisisChecklist();
  if (crisisStepTextEl) crisisStepTextEl.textContent = CRISIS_STEPS[crisisStepIndex];
});
stopCrisisBtn?.addEventListener('click', () => stopCrisisMode(true));
completeCrisisBtn?.addEventListener('click', () => {
  const live = loadData();
  live.crisisSessions = live.crisisSessions || [];
  const last = live.crisisSessions[live.crisisSessions.length - 1];
  if (last && !last.completed) {
    last.completed = true;
    last.finishedAt = new Date().toISOString();
    last.stepsDone = crisisChecks.filter(Boolean).length;
  } else {
    live.crisisSessions.push({
      startedAt: new Date().toISOString(),
      finishedAt: new Date().toISOString(),
      completed: true,
      stepsDone: crisisChecks.filter(Boolean).length,
    });
  }
  saveData(live);
  stopCrisisMode(true);
  render(live);
  statusEl.textContent = 'Crisis marcada como superada. Gran trabajo.';
});
sosCallPrimaryEl?.addEventListener('click', () => markSOSUsed());
sosWhatsappPrimaryEl?.addEventListener('click', () => markSOSUsed());
sosWhatsappBackupEl?.addEventListener('click', () => markSOSUsed());

initSidebarNavigation();
initSidebarCollapse();
initThemeToggle();
initStylePreset();
initKeyboardShortcuts();
initSobrietyClock();
initDrinkOptions();
render(loadData());
activateSection(window.location.hash ? window.location.hash.slice(1) : 'inicio', true);
moodValueEl.textContent = getScaleText(moodInput.value, 'mood');
cravingValueEl.textContent = getScaleText(cravingInput.value, 'craving');
