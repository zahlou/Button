import type {
  HappinessCategory,
  JournalEntryType,
  PatternFeedback,
  Persona,
  RedReportPayload,
  SharedReportStatus,
  YellowReportPayload,
} from '../lib/types';

export const PERSONA_LABELS: Record<Persona, string> = {
  zahra: 'زهرا',
  reza: 'رضا',
};

export const OTHER_PERSONA = (p: Persona): Persona => (p === 'zahra' ? 'reza' : 'zahra');

export const RED_EMOTIONS = [
  'احساس طردشدگی',
  'احساس بی‌اهمیت بودن',
  'شنیده نشدن',
  'درک نشدن',
  'تحقیر شدن',
  'ناامیدی',
  'ناامنی عاطفی',
  'حسادت',
  'ترس از رها شدن',
  'درماندگی',
  'عصبانیت',
  'غم',
  'کلافگی',
  'احساس گناه',
  'ترس',
  'احساس ناتوانی',
  'سایر موارد',
];

export const RED_URGES = [
  'بلاک کردن یا قطع ارتباط',
  'پس زدن طرف مقابل',
  'سکوت و فاصله گرفتن',
  'بحث و مواجهه‌ی مستقیم',
  'تمام کردن رابطه',
  'درخواست اطمینان خاطر',
  'درخواست عذرخواهی',
  'تعیین یک مرز',
  'درخواست زمان برای خودم',
  'فعلاً نمی‌دونم',
];

export const RED_NEEDS = [
  'الان نمی‌دونم چی می‌خوام.',
  'الان فقط یک آغوش می‌خوام، بعداً صحبت کنیم.',
  'برای چند ساعت به فضای شخصی نیاز دارم.',
  'می‌خوام مدتی من رو با کار و افکارم تنها بذاری.',
  'به اطمینان خاطر نیاز دارم، نه بحث.',
  'می‌خوام بدون اینکه فوراً توضیح بدی یا از خودت دفاع کنی، حرفم رو بشنوی.',
  'وقتی هر دومون آروم‌تریم صحبت کنیم.',
  'به عذرخواهی یا پذیرفته شدن تأثیر رفتارت نیاز دارم.',
  'به تغییر مشخصی در رفتار نیاز دارم.',
  'می‌خوام با هم مسئله رو حل کنیم.',
  'به تنهایی نیاز دارم، اما قصد تموم کردن رابطه رو ندارم.',
  'مورد دیگری.',
];

export const EXAMPLE_DIRECT_QUESTIONS = [
  'واقعاً منظورت از حرفی که زدی چی بود؟',
  'آیا از چیزی که اتفاق افتاد ناراحت شدی؟',
  'آیا برداشت من از رفتار تو درست بود؟',
  'آیا این موضوع از نظر تو هم یک مشکل تکرارشونده است؟',
];

export const YELLOW_EXTERNAL_FACTORS = [
  'خواب و تغذیه',
  'خستگی',
  'فشار کاری یا تحصیلی',
  'تنش خانوادگی یا اجتماعی',
  'تغییر دارو یا برنامه‌ی روزانه',
  'فشار عاطفی دیگری',
  'سایر موارد',
];

export const YELLOW_HELP_OPTIONS = [
  'اطمینان خاطر',
  'توضیح درباره‌ی اتفاق',
  'روشن شدن یک سوءتفاهم',
  'یک گفت‌وگوی کوتاه',
  'یادآوری چیزی که قبلاً درباره‌اش توافق کردیم',
  'کمی زمان برای پردازش',
  'فعلاً فقط می‌خوام این موضوع رو برای خودم بنویسم.',
];

export const RESPONDER_FEELINGS = [
  'ناراحتی',
  'عصبانیت',
  'احساس درک نشدن',
  'احساس گناه',
  'حالت دفاعی',
  'نگرانی',
  'سردرگمی',
  'فشار عاطفی',
  'احساس بی‌عدالتی',
  'سایر موارد',
];

export const ANXIETY_RESPONSE_OPTIONS = [
  'الان می‌تونم اطمینان خاطر بدم.',
  'می‌خوام موضوع رو توضیح بدم.',
  'ترجیح می‌دم بعداً صحبت کنیم.',
  'به کمی زمان نیاز دارم.',
  'اطلاعات کافی برای پاسخ دادن ندارم.',
];

export const STATUS_LABELS: Record<SharedReportStatus, string> = {
  sent: 'ارسال‌شده',
  awaiting_response: 'در انتظار پاسخ',
  responding: 'پاسخ در حال تکمیل',
  answered: 'پاسخ داده‌شده',
  paused: 'متوقف‌شده / نیازمند زمان',
  resolved: 'حل‌شده',
};

export const JOURNAL_TYPE_LABELS: Record<JournalEntryType, string> = {
  free: 'نوشته‌ی آزاد',
  reflection: 'تأمل عاطفی',
  unsent: 'نامه‌ی ارسال‌نشده',
  observation: 'مشاهده‌ی شخصی',
  progress: 'مسیر و تغییر من',
};

export const HAPPINESS_CATEGORIES: { key: HappinessCategory; label: string }[] = [
  { key: 'alone', label: 'وقتی تنها هستم' },
  { key: 'friends_family', label: 'با دوست‌ها یا خانواده' },
  { key: 'partner', label: 'با شریک عاطفی' },
  { key: 'relaxing', label: 'فعالیت‌های آرامش‌بخش' },
  { key: 'creative', label: 'فعالیت‌های خلاقانه' },
  { key: 'physical', label: 'فعالیت‌های جسمی' },
  { key: 'daily_joys', label: 'لذت‌های روزمره' },
];

export const PATTERN_FEEDBACK_LABELS: Record<PatternFeedback, string> = {
  unreviewed: 'هنوز بررسی نشده',
  looks_right: 'درست به نظر می‌رسه.',
  partially_right: 'تا حدی درسته.',
  disagree: 'با این برداشت موافق نیستم.',
  not_enough_info: 'اطلاعات کافی نداریم.',
};

export const DEFAULT_RED_PAYLOAD = (): RedReportPayload => ({
  step1: {
    whatHappened: '',
    whatWasSaid: '',
    whenHappened: '',
    eventScope: '',
    happenedBefore: '',
    isRecurringPattern: '',
  },
  step2: {
    distressLevel: 5,
    angerLevel: 3,
    anxietyLevel: 4,
    emotions: [],
    otherEmotion: '',
  },
  step3: {
    emotionalDump: '',
  },
  step4: {
    whatHurtMost: '',
    interpretation: '',
    thoughtAboutFeelings: '',
    worstFearMeaning: '',
    wantPartnerToUnderstand: '',
    whatNeedNowText: '',
    wantEndOrStopFeeling: '',
    ifNotUpsetDecision: '',
  },
  step5: {
    noSignificantStress: false,
    notSure: false,
    otherNote: '',
    physical: {
      lastMeal: '',
      sleepHours: '',
      sleepQuality: '',
      sleepDeficitDays: '',
      fatigue: false,
      illnessOrPain: false,
      extraCaffeine: false,
      routineChange: false,
      note: '',
    },
    health: {
      startedOrStoppedMed: false,
      doseChange: false,
      missedMed: false,
      significantChange: false,
      note: '',
    },
    work: {
      upsettingIncident: false,
      hardInteraction: false,
      unusualPressure: false,
      outsideCriticismOrConflict: false,
      bigResponsibility: false,
      extraWorkload: false,
      note: '',
    },
    social: {
      familyOrFriendIssue: false,
      loneliness: false,
      pastTriggered: false,
      financialOrPersonalWorry: false,
      recentDisappointment: false,
      other: '',
    },
    privateSummary: '',
  },
  step6: {
    knownForSure: '',
    interpretations: '',
    supportingEvidence: '',
    contradictingEvidence: '',
    alternativeExplanation: '',
    repeatedBefore: '',
    adviceToFriend: '',
  },
  step7: {
    urges: [],
    stillWantToDoIt: '',
    preferToWait: '',
    stableOrIntense: '',
  },
  step8: {
    selectedNeeds: [],
    customDuration: '',
    otherNeed: '',
  },
  step9: {
    sharedSections: ['facts', 'emotions', 'underneath', 'reality_check', 'needs'],
    shareEmotionalDump: false,
    shareStressSummary: false,
    directQuestions: [''],
  },
});

export const DEFAULT_YELLOW_PAYLOAD = (): YellowReportPayload => ({
  step1: {
    trigger: '',
    whatHappened: '',
    whatAfraidOf: '',
    guessPartnerFeeling: '',
    whatUnclear: '',
  },
  step2: {
    anxietyLevel: 5,
  },
  step3: {
    whatKnowForSure: '',
    whatGuessing: '',
    missingInfo: '',
    happenedBefore: '',
    supportingEvidence: '',
    alternativeExplanation: '',
  },
  step4: {
    factors: [],
    otherFactor: '',
    privateSummary: '',
  },
  step5: {
    helpfulOptions: [],
    noteForPartner: '',
    directQuestions: [],
    shareStressSummary: false,
  },
});

export const SHARED_SECTION_LABELS: { key: string; label: string }[] = [
  { key: 'facts', label: 'روایت اتفاق (بخش ۱)' },
  { key: 'emotions', label: 'شدت و نام احساسات (بخش ۲)' },
  { key: 'underneath', label: 'آنچه پشت واکنش بود (بخش ۴)' },
  { key: 'reality_check', label: 'واقعیت در برابر برداشت (بخش ۶)' },
  { key: 'urges', label: 'میل اولیه به واکنش (بخش ۷)' },
  { key: 'needs', label: 'نیازهای فعلی من (بخش ۸)' },
];

export const HAPPINESS_EXAMPLES = [
  'گوش دادن به موسیقی',
  'پیانو زدن',
  'کتاب خواندن',
  'فیلم دیدن',
  'آشپزی',
  'بازی کردن',
  'پیاده‌روی',
  'وقت گذراندن با دوستان',
  'وقت گذراندن با خانواده',
  'تنها بودن',
  'خواب و استراحت',
  'ورزش یا رقص',
];
