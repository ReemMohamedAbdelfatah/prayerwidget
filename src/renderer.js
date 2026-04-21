import { getPrayerTimes, formatTime } from "./prayerTimes.js";
import { getInternetLocation, guessCalculationMethod } from "./location.js";
import {
  getCatalog,
  getShopState,
  setShopState,
  buyItem,
  equipItem,
  awardCoinsForProgress,
  getDailyRewardSummary,
} from "./shop/shopService.js";
import { fetchShopState, upsertShopState } from "./shop/shopSyncService.js";
import { initAuth, handleSignOut, showAuthLogin } from "./auth/authUI.js";
import { syncDailyProgress } from "./progress/progressSyncService.js";
import {
  fetchSubscription,
  clearSubscriptionCache,
  buildCheckoutUrl,
  buildPortalUrl,
} from "./subscription/subscriptionService.js";
import {
  STRIPE_PAYMENT_LINK,
  STRIPE_CUSTOMER_PORTAL,
  SUPPORT_EMAIL,
} from "./config.js";

// Athan audio element
const athanAudio = new Audio(
  new URL("../assets/SalehAlJafarawi.mp3", import.meta.url).href,
);
athanAudio.volume = 1.0;
const salawatAudio = new Audio(
  new URL("../assets/SalehSalatAlaNabie.mp3", import.meta.url).href,
);
salawatAudio.volume = 1.0;
const coinRewardAudio = new Audio(
  new URL("../assets/coins_1.mp3", import.meta.url).href,
);
coinRewardAudio.volume = 0.9;
coinRewardAudio.playbackRate = 1.3;
const jumuahReminderAudio = new Audio(
  new URL("../assets/Jum'a.mp3", import.meta.url).href,
);
jumuahReminderAudio.volume = 1.0;

// Resume azkar when salawat audio finishes
salawatAudio.addEventListener("ended", () => {
  if (isSalawatPlaying) {
    resumeAzkarAfterSalawat();
  }
});

const AUDIO_PREFS_KEY = "audio-preferences";
const THEME_PREFS_KEY = "theme-preferences";
const LANGUAGE_PREFS_KEY = "language-preferences";
const LIGHT_MODE_CLASS = "light-mode";
const LANG_EN = "en";
const LANG_AR = "ar";
const SALAWAT_STATE_KEY = "salawat-reminder-state";
const SALAWAT_NEXT_TIME_KEY = "salawat-next-time";
const SALAWAT_STATE_MAX_AGE_MS = 5 * 60 * 1000;
const SALAWAT_INTERVAL_OPTIONS = [15, 30, 60];
const DEFAULT_SALAWAT_INTERVAL_MINUTES = 30;
const SALAWAT_TEXT = "اللهم صلي وسلم على نبينا محمد";
const AZKAR_QUOTES = [
  "سبحان الله",
  "الحمد لله",
  "لا إله إلا الله",
  "الله أكبر",
  "لا حول ولا قوة إلا بالله",
];
let isAthanMuted = false;
let isSalawatMuted = false;
let salawatIntervalMinutes = DEFAULT_SALAWAT_INTERVAL_MINUTES;
let salawatReminderTimerId = null;
let salawatCountdownTimerId = null;
let salawatProgressTimerId = null;
let nextSalawatTime = null;
let audioPrefsSyncBound = false;
let salawatStateSyncBound = false;
let azkarRotationTimerId = null;
let isSalawatPlaying = false;
let isAthanPlaying = false;
let athanTimeoutIds = [];
let athanDateWatcherId = null;
let shouldPlayJumuahAfterCurrentAthan = false;
let currentPrayerTimes = null;
let currentLocation = null;
let currentCalculationMethod = null;
let nextPrayerTimerId = null;
let miniUpdateTimerId = null;
let miniCountdownIntervalId = null;
let currentAthanPrayerName = null;
let mascotReactionTimeoutId = null;
let lightModeEnabled = false;
let rerenderCarousel = null;
let currentLanguage = LANG_EN;
let languagePrefsSyncBound = false;

const PRAYER_NAME_TRANSLATIONS = {
  [LANG_EN]: {
    Fajr: "Fajr",
    Dhuhr: "Dhuhr",
    Asr: "Asr",
    Maghrib: "Maghrib",
    Isha: "Isha",
  },
  [LANG_AR]: {
    Fajr: "الفجر",
    Dhuhr: "الظهر",
    Asr: "العصر",
    Maghrib: "المغرب",
    Isha: "العشاء",
  },
};

const I18N = {
  [LANG_EN]: {
    greeting: "As-salamu alaykum",
    locationLoading: "Your Location is Loading...",
    locationPrefix: "Your Location is",
    nextPrayerLabel: "Next Prayer",
    nextPrayerConnector: "in",
    todaysPrayers: "Today's Prayers",
    after: "After",
    now: "Now",
    home: "Home",
    progress: "Progress",
    settings: "Settings",
    shop: "Shop",
    settingsAccount: "Account",
    settingsSubscription: "Subscription",
    settingsReminders: "Reminders",
    settingsAppearance: "Appearance",
    settingsHelp: "Help & Support",
    settingsAbout: "About",
    settingsLanguage: "Arabic Language",
    signedInAs: "Signed in as",
    plan: "Plan",
    renews: "Renews",
    salawatReminder: "salah 'ala al-nabi",
    jumuahReminder: "Jumu'ah Reminder",
    lightMode: "Light Mode",
    faqAndSupport: "FAQ & Contact Support",
    version: "Version",
    prayerTimesBy: "Prayer times by",
    everyMinutes: "Every {n} minutes",
    upgradeToPremium: "Upgrade to Premium",
    upgradeDescription:
      "Unlock detailed progress analysis, mascot customization shop & more.",
    upgrade: "Upgrade",
    premiumActive: "⭐ Premium Active",
    manageSubscription: "Manage Subscription",
    streakCount: "Streak count",
    todaysPoints: "Today's points",
    shopTitle: "SHOP",
    shopBalance: "Balance: {value} 🪙",
    shopYourMascot: "Your Mascot",
    shopHowCoinsWork: "How Coins Work",
    shopGuidePrayerLabel: "Prayer:",
    shopGuidePrayerText: "+10 coins per new prayer marked.",
    shopGuideSunnahLabel: "Sunnah:",
    shopGuideSunnahText: "+3 coins per new sunnah marked.",
    shopGuideBonusLabel: "Full Day Bonus:",
    shopGuideBonusText: "+20 coins when all 5 daily prayers are completed.",
    shopGuideAntiFarmLabel: "Anti-Farming:",
    shopGuideAntiFarmText:
      "Coins only increase on new progress deltas. Unmarking and re-marking will not add extra coins.",
    shopGuideRolloverLabel: "Day Rollover:",
    shopGuideRolloverText:
      "Reward tracking resets each day and continues normally.",
    shopOutfits: "Outfits",
    shopBuy: "Buy",
    shopWear: "Wear",
    shopWearDefault: "Wear Default",
    shopEquipped: "Equipped",
    shopUpgrade: "Upgrade",
    shopBuyWithPrice: "Buy ({price})",
    shopItemDefaultOutfit: "Default Outfit",
    shopItemKofieOutfit: "Kofie Outfit",
    shopItemEidThobe: "Eid Thobe",
    shopItemAhlanRamadan: "Ahlan Ramadan",
    shopItemRamadanBlink: "Ramadan Blink",
    shopItemWithoutHeadcover: "Without Headcover",
    shopErrItemNotFound: "Item not found",
    shopErrAlreadyOwned: "Already owned",
    shopErrNotEnoughCoins: "Not enough coins",
    shopErrItemNotOwned: "Item not owned",
    switchToArabic: "Switch to Arabic",
    switchToEnglish: "Switch to English",
    athanMuted: "Athan muted",
    athanUnmuted: "Athan unmuted",
    salawatMuted: "Salawat muted",
    salawatUnmuted: "Salawat unmuted",
    signOut: "Sign Out",
    createAccountOrSignIn: "Create Account or Sign In",
    guest: "Guest",
    free: "Free",
    premium: "Premium",
    progressCompleteToday: "Complete Today",
    progressPageTitle: "Prayer Progress",
    progressLast7Days: "Last 7 days",
    progressWeekly: "Weekly",
    progressMonthly: "Monthly",
    progressYearly: "Yearly",
    progressAverageCompletion: "Average Completion",
    progressCompleteDays: "Complete Days",
    progressCurrentStreak: "Current Streak",
    progressBestStreak: "Best Streak",
    progressLegendMissed: "Missed",
    progressLegendPrayed: "Prayed",
    progressPrayersWord: "prayers",
    progressPreviousMonth: "Previous month",
    progressNextMonth: "Next month",
    progressAccessGuest: "Sign in to access Progress",
    progressLockedUpgrade: "Upgrade to unlock monthly and yearly analytics",
  },
  [LANG_AR]: {
    greeting: "السلام عليكم",
    locationLoading: "جاري تحميل موقعك...",
    locationPrefix: "موقعك",
    nextPrayerLabel: "الصلاة القادمة",
    nextPrayerConnector: "خلال",
    todaysPrayers: "صلوات اليوم",
    after: "بعد",
    now: "الآن",
    home: "الرئيسية",
    progress: "التقدّم",
    settings: "الإعدادات",
    shop: "المتجر",
    settingsAccount: "الحساب",
    settingsSubscription: "الاشتراك",
    settingsReminders: "التذكيرات",
    settingsAppearance: "المظهر",
    settingsHelp: "المساعدة والدعم",
    settingsAbout: "حول التطبيق",
    settingsLanguage: "اللغة العربية",
    signedInAs: "تسجيل الدخول باسم",
    plan: "الخطة",
    renews: "يتجدد",
    salawatReminder: "الصلاة على النبي",
    jumuahReminder: "تذكير الجمعة",
    lightMode: "الوضع المضئ",
    faqAndSupport: "الأسئلة الشائعة والتواصل مع الدعم",
    version: "الإصدار",
    prayerTimesBy: "مواقيت الصلاة بواسطة",
    everyMinutes: "كل {n} دقيقة",
    upgradeToPremium: "الترقية إلى الباقة المميزة",
    upgradeDescription:
      "افتح تحليلات التقدم التفصيلية، وتخصيص الشخصية في المتجر، والمزيد.",
    upgrade: "ترقية",
    premiumActive: "⭐ اشتراك مميز نشط",
    manageSubscription: "إدارة الاشتراك",
    streakCount: "عدد الأيام المتتالية",
    todaysPoints: "نقاط اليوم",
    shopTitle: "المتجر",
    shopBalance: "الرصيد: {value} 🪙",
    shopYourMascot: "شخصيتك",
    shopHowCoinsWork: "كيف تعمل العملات",
    shopGuidePrayerLabel: "الصلاة:",
    shopGuidePrayerText: "+10 عملات لكل صلاة جديدة يتم أدائها.",
    shopGuideSunnahLabel: "السنة:",
    shopGuideSunnahText: "+3 عملات لكل سنة جديدة يتم أدائها.",
    shopGuideBonusLabel: "مكافأة اليوم الكامل:",
    shopGuideBonusText: "+20 عملة عند إكمال الصلوات الخمس اليومية.",
    shopGuideAntiFarmLabel: "منع التحايل:",
    shopGuideAntiFarmText:
      "العملات تزيد فقط مع التقدم الجديد. إلغاء التعليم ثم إعادة التعليم لن يضيف عملات إضافية.",
    shopGuideRolloverLabel: "تجدد اليوم:",
    shopGuideRolloverText: "تتجدد متابعة المكافآت يوميًا وتستمر بشكل طبيعي.",
    shopOutfits: "الأزياء",
    shopBuy: "شراء",
    shopWear: "ارتداء",
    shopWearDefault: "ارتداء الافتراضي",
    shopEquipped: "مرتدى",
    shopUpgrade: "ترقية",
    shopBuyWithPrice: "شراء ({price})",
    shopItemDefaultOutfit: "الزي الافتراضي",
    shopItemKofieOutfit: "زي الكوفية",
    shopItemEidThobe: "ثوب العيد",
    shopItemAhlanRamadan: "أهلاً رمضان",
    shopItemRamadanBlink: "أهلاً رمضان 2",
    shopItemWithoutHeadcover: "بدون غطاء الرأس",
    shopErrItemNotFound: "العنصر غير موجود",
    shopErrAlreadyOwned: "العنصر مملوك بالفعل",
    shopErrNotEnoughCoins: "العملات غير كافية",
    shopErrItemNotOwned: "العنصر غير مملوك",
    switchToArabic: "التبديل إلى العربية",
    switchToEnglish: "Switch to English",
    athanMuted: "الأذان مكتوم",
    athanUnmuted: "الأذان مفعّل",
    salawatMuted: "الصلاة على النبي مكتومة",
    salawatUnmuted: "الصلاة على النبي مفعّلة",
    signOut: "تسجيل الخروج",
    createAccountOrSignIn: "إنشاء حساب أو تسجيل الدخول",
    guest: "ضيف",
    free: "مجاني",
    premium: "مميز",
    progressCompleteToday: "إكمال اليوم",
    progressPageTitle: "تقرير الصلاه",
    progressLast7Days: "آخر 7 أيام",
    progressWeekly: "أسبوعي",
    progressMonthly: "شهري",
    progressYearly: "سنوي",
    progressAverageCompletion: "متوسط الإكمال",
    progressCompleteDays: "الأيام المكتملة",
    progressCurrentStreak: "المداومه الحاليه دون انقطاع",
    progressBestStreak: "افضل مداومه دون انقطاع",
    progressLegendMissed: "غير مؤداة",
    progressLegendPrayed: "مؤداة",
    progressPrayersWord: "صلوات",
    progressPreviousMonth: "الشهر السابق",
    progressNextMonth: "الشهر التالي",
    progressAccessGuest: "سجل الدخول للوصول إلى صفحة التقدّم",
    progressLockedUpgrade: "قم بالترقية لفتح التحليلات الشهرية والسنوية",
  },
};

const ARABIC_CITY_NAME_MAP = {
  tanta: "طنطا",
  cairo: "القاهرة",
  alexandria: "الإسكندرية",
  giza: "الجيزة",
  mansoura: "المنصورة",
  zagazig: "الزقازيق",
  ismailia: "الإسماعيلية",
  "port said": "بورسعيد",
  suez: "السويس",
  luxor: "الأقصر",
  aswan: "أسوان",
  damietta: "دمياط",
  benha: "بنها",
  fayoum: "الفيوم",
  sohag: "سوهاج",
  qena: "قنا",
  minya: "المنيا",
  hurghada: "الغردقة",
  "shibin el kom": "شبين الكوم",
};

const POSITIVE_MASCOT_REACTIONS = [
  "./animateMascot/blink.svg",
  "./animateMascot/Excited.svg",
  "./animateMascot/Smiling.svg",
  "./animateMascot/Welcome.svg",
];
const NEGATIVE_MASCOT_REACTION = "./animateMascot/sad.svg";
const MASCOT_REACTION_DURATION_MS = 3 * 1000;

// Storage key for marked prayers
const STORAGE_KEY = "marked-prayers";
const SUNNAH_STORAGE_KEY = "marked-sunnah";
const HISTORY_KEY = "prayer-history";
const SHOP_MIGRATION_KEY_PREFIX = "shop-state-migrated";
const PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
const ATHAN_STARTUP_GRACE_MS = 2 * 60 * 1000;
let currentProgressView = "monthly";
let yearlyCalendarMonth = new Date().getMonth();
let progressSwipeBound = false;
let currentAuthUser = null;
let currentSubscription = {
  tier: "free",
  status: "none",
  currentPeriodEnd: null,
  stripeCustomerId: null,
};
let progressSyncTimeoutId = null;
let shopSyncTimeoutId = null;
let authFlowInitialized = false;

function isGuestUser() {
  return !currentAuthUser;
}

function syncProgressTabAccessUI() {
  const isGuest = isGuestUser();

  document.querySelectorAll('.nav-btn[data-page="progress"]').forEach((btn) => {
    btn.classList.toggle("locked", isGuest);
    btn.setAttribute(
      "title",
      isGuest ? t("progressAccessGuest") : t("progress"),
    );
    btn.setAttribute("aria-disabled", isGuest ? "true" : "false");
  });

  if (!isGuest) return;

  const homePage = document.querySelector(
    ".app-container:not(.page-progress):not(.page-settings):not(.page-shop)",
  );
  const progressPage = document.querySelector(".page-progress");
  const isProgressVisible =
    progressPage && progressPage.style.display !== "none";

  if (isProgressVisible) {
    if (homePage) homePage.style.display = "";
    if (progressPage) progressPage.style.display = "none";

    document.querySelectorAll(".nav-btn[data-page]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.page === "home");
    });
  }
}

function canAccessAdvancedAnalytics() {
  return currentSubscription.tier === "premium";
}

function openUpgradeModal() {
  const modal = document.getElementById("pricing-modal");
  if (modal) modal.style.display = "flex";
}

function syncProgressViewAccessUI() {
  const canUseAdvancedViews = canAccessAdvancedAnalytics();
  const toggleButtons = document.querySelectorAll(
    ".view-toggle-btn[data-view]",
  );

  toggleButtons.forEach((btn) => {
    const view = btn.dataset.view;
    const isLocked =
      !canUseAdvancedViews && (view === "monthly" || view === "yearly");

    btn.classList.toggle("locked", isLocked);
    btn.setAttribute("aria-disabled", isLocked ? "true" : "false");
    btn.dataset.locked = isLocked ? "1" : "0";
    btn.setAttribute(
      "title",
      isLocked
        ? t("progressLockedUpgrade")
        : view === "weekly"
          ? t("progressWeekly")
          : view === "monthly"
            ? t("progressMonthly")
            : t("progressYearly"),
    );
  });

  if (!canUseAdvancedViews && currentProgressView !== "weekly") {
    currentProgressView = "weekly";
  }

  toggleButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === currentProgressView);
  });
}

function loadThemePreferences() {
  try {
    const raw = localStorage.getItem(THEME_PREFS_KEY);
    if (!raw) {
      lightModeEnabled = false;
      return;
    }

    const prefs = JSON.parse(raw);
    lightModeEnabled = Boolean(prefs.lightModeEnabled);
  } catch {
    lightModeEnabled = false;
  }
}

function saveThemePreferences() {
  localStorage.setItem(
    THEME_PREFS_KEY,
    JSON.stringify({
      lightModeEnabled,
    }),
  );
}

function applyThemeMode() {
  if (isMini) return;
  document.body.classList.toggle(LIGHT_MODE_CLASS, lightModeEnabled);
}

function syncThemeSettingsUI() {
  const lightModeToggle = document.getElementById("light-mode-toggle");
  if (!lightModeToggle) return;
  lightModeToggle.checked = Boolean(lightModeEnabled);
}

function setLightModeEnabled(nextValue) {
  lightModeEnabled = Boolean(nextValue);
  applyThemeMode();
  saveThemePreferences();
  syncThemeSettingsUI();
}

function initThemeSettingsUI() {
  const lightModeToggle = document.getElementById("light-mode-toggle");
  if (!lightModeToggle) return;

  syncThemeSettingsUI();

  if (lightModeToggle.dataset.bound === "1") return;
  lightModeToggle.dataset.bound = "1";
  lightModeToggle.addEventListener("change", () => {
    setLightModeEnabled(lightModeToggle.checked);
  });
}

function t(key) {
  return I18N[currentLanguage]?.[key] || I18N[LANG_EN][key] || key;
}

function getLocalizedPrayerName(prayerName) {
  if (!prayerName) return "--";
  return (
    PRAYER_NAME_TRANSLATIONS[currentLanguage]?.[prayerName] ||
    PRAYER_NAME_TRANSLATIONS[LANG_EN]?.[prayerName] ||
    prayerName
  );
}

function applyLanguageDocumentAttrs() {
  const isArabic = currentLanguage === LANG_AR;
  document.documentElement.lang = isArabic ? "ar" : "en";
  document.documentElement.dir = isArabic ? "rtl" : "ltr";
}

function loadLanguagePreferences() {
  try {
    const raw = localStorage.getItem(LANGUAGE_PREFS_KEY);
    if (!raw) {
      currentLanguage = LANG_EN;
      return;
    }

    const parsed = JSON.parse(raw);
    currentLanguage = parsed?.language === LANG_AR ? LANG_AR : LANG_EN;
  } catch {
    currentLanguage = LANG_EN;
  }
}

function saveLanguagePreferences() {
  localStorage.setItem(
    LANGUAGE_PREFS_KEY,
    JSON.stringify({
      language: currentLanguage,
    }),
  );
}

function syncLanguageToggleUI() {
  const toggle = document.getElementById("language-toggle");
  if (!toggle) return;
  toggle.checked = currentLanguage === LANG_AR;
}

function syncLanguageButtonUI() {
  const btn = document.getElementById("btn-toggle-language");
  if (!btn) return;

  const isArabic = currentLanguage === LANG_AR;
  btn.textContent = isArabic ? "EN" : "AR";
  btn.setAttribute(
    "title",
    isArabic ? t("switchToEnglish") : t("switchToArabic"),
  );
  btn.setAttribute(
    "aria-label",
    isArabic ? t("switchToEnglish") : t("switchToArabic"),
  );
}

function updateNavLabels() {
  document.querySelectorAll(".nav-btn[data-page]").forEach((btn) => {
    const page = btn.dataset.page || "";
    const labelEl = btn.querySelector("span:last-child");
    if (!labelEl) return;

    if (page === "home") labelEl.textContent = t("home");
    if (page === "progress") labelEl.textContent = t("progress");
    if (page === "settings") labelEl.textContent = t("settings");
    if (page === "shop") labelEl.textContent = t("shop");
  });
}

function formatShopBalance(value) {
  return t("shopBalance").replace("{value}", String(value));
}

function getLocalizedShopItemName(item) {
  if (!item?.id) return item?.name || "";

  const map = {
    "outfit-none": t("shopItemDefaultOutfit"),
    "outfit-kofie": t("shopItemKofieOutfit"),
    "outfit-eid-thobe": t("shopItemEidThobe"),
    "outfit-ahlan-ramadan": t("shopItemAhlanRamadan"),
    "outfit-ramadan-blink": t("shopItemRamadanBlink"),
    "outfit-without-headcover": t("shopItemWithoutHeadcover"),
  };

  return map[item.id] || item.name;
}

function getLocalizedOutfitNameById(outfitId) {
  const item = getCatalog().find((entry) => entry.id === outfitId);
  if (!item) return "";
  return getLocalizedShopItemName(item);
}

function localizeShopErrorReason(reason) {
  const map = {
    "Item not found": t("shopErrItemNotFound"),
    "Already owned": t("shopErrAlreadyOwned"),
    "Not enough coins": t("shopErrNotEnoughCoins"),
    "Item not owned": t("shopErrItemNotOwned"),
  };

  return map[reason] || reason;
}

function syncCarouselPrayerNameLabels() {
  document.querySelectorAll(".carousel-card").forEach((card) => {
    const prayerKey = card.getAttribute("data-prayer");
    const nameEl = card.querySelector(".carousel-card-name");
    if (!prayerKey || !nameEl) return;
    nameEl.textContent = getLocalizedPrayerName(prayerKey);
  });
}

function applyLanguageUI() {
  applyLanguageDocumentAttrs();

  const greetingEl = document.querySelector(".greeting-text");
  if (greetingEl) greetingEl.textContent = t("greeting");

  const nextPrayerLabelEl = document.querySelector(".next-prayer-label");
  if (nextPrayerLabelEl) nextPrayerLabelEl.textContent = t("nextPrayerLabel");

  const nextPrayerConnectorEl = document.getElementById(
    "next-prayer-connector",
  );
  if (nextPrayerConnectorEl)
    nextPrayerConnectorEl.textContent = t("nextPrayerConnector");

  const todaysPrayersLabel = document.getElementById("todays-prayers-label");
  if (todaysPrayersLabel) todaysPrayersLabel.textContent = t("todaysPrayers");

  const settingsPageTitle = document.getElementById("settings-page-title");
  if (settingsPageTitle) settingsPageTitle.textContent = t("settings");

  const settingsAccountTitle = document.getElementById(
    "settings-account-title",
  );
  if (settingsAccountTitle)
    settingsAccountTitle.textContent = t("settingsAccount");

  const settingsSubscriptionTitle = document.getElementById(
    "settings-subscription-title",
  );
  if (settingsSubscriptionTitle)
    settingsSubscriptionTitle.textContent = t("settingsSubscription");

  const settingsRemindersTitle = document.getElementById(
    "settings-reminders-title",
  );
  if (settingsRemindersTitle)
    settingsRemindersTitle.textContent = t("settingsReminders");

  const settingsAppearanceTitle = document.getElementById(
    "settings-appearance-title",
  );
  if (settingsAppearanceTitle)
    settingsAppearanceTitle.textContent = t("settingsAppearance");

  const settingsHelpTitle = document.getElementById("settings-help-title");
  if (settingsHelpTitle) settingsHelpTitle.textContent = t("settingsHelp");

  const settingsAboutTitle = document.getElementById("settings-about-title");
  if (settingsAboutTitle) settingsAboutTitle.textContent = t("settingsAbout");

  const settingsLanguageLabel = document.getElementById(
    "settings-language-label",
  );
  if (settingsLanguageLabel)
    settingsLanguageLabel.textContent = t("settingsLanguage");

  const settingsSignedInLabel = document.getElementById(
    "settings-signed-in-label",
  );
  if (settingsSignedInLabel)
    settingsSignedInLabel.textContent = t("signedInAs");

  const settingsPlanLabel = document.getElementById("settings-plan-label");
  if (settingsPlanLabel) settingsPlanLabel.textContent = t("plan");

  const settingsRenewsLabel = document.getElementById("settings-renews-label");
  if (settingsRenewsLabel) settingsRenewsLabel.textContent = t("renews");

  const settingsSalawatLabel = document.getElementById(
    "settings-salawat-label",
  );
  if (settingsSalawatLabel)
    settingsSalawatLabel.textContent = t("salawatReminder");

  const settingsJumuahLabel = document.getElementById("settings-jumuah-label");
  if (settingsJumuahLabel)
    settingsJumuahLabel.textContent = t("jumuahReminder");

  const settingsLightModeLabel = document.getElementById(
    "settings-light-mode-label",
  );
  if (settingsLightModeLabel)
    settingsLightModeLabel.textContent = t("lightMode");

  const settingsFaqBtnText = document.getElementById("settings-faq-btn-text");
  if (settingsFaqBtnText) settingsFaqBtnText.textContent = t("faqAndSupport");

  const settingsVersionLabel = document.getElementById(
    "settings-version-label",
  );
  if (settingsVersionLabel) settingsVersionLabel.textContent = t("version");

  const settingsPrayerTimesByLabel = document.getElementById(
    "settings-prayer-times-by-label",
  );
  if (settingsPrayerTimesByLabel)
    settingsPrayerTimesByLabel.textContent = t("prayerTimesBy");

  const subscriptionUpgradeTitle = document.getElementById(
    "subscription-upgrade-title",
  );
  if (subscriptionUpgradeTitle)
    subscriptionUpgradeTitle.textContent = t("upgradeToPremium");

  const subscriptionUpgradeCopy = document.getElementById(
    "subscription-upgrade-copy",
  );
  if (subscriptionUpgradeCopy)
    subscriptionUpgradeCopy.textContent = t("upgradeDescription");

  const upgradeBtnText = document.getElementById("btn-upgrade-settings-text");
  if (upgradeBtnText) upgradeBtnText.textContent = t("upgrade");

  const subscriptionActiveBadge = document.getElementById(
    "subscription-active-badge",
  );
  if (subscriptionActiveBadge)
    subscriptionActiveBadge.textContent = t("premiumActive");

  const manageSubscriptionText = document.getElementById(
    "btn-manage-subscription-text",
  );
  if (manageSubscriptionText)
    manageSubscriptionText.textContent = t("manageSubscription");

  const streakLabelText = document.getElementById("streak-label-text");
  if (streakLabelText) streakLabelText.textContent = t("streakCount");

  const pointsLabelText = document.getElementById("points-label-text");
  if (pointsLabelText) pointsLabelText.textContent = t("todaysPoints");

  const streakBadge = document.getElementById("streak-badge");
  if (streakBadge) streakBadge.setAttribute("title", t("streakCount"));

  const pointsBadge = document.getElementById("points-badge");
  if (pointsBadge) pointsBadge.setAttribute("title", t("todaysPoints"));

  const progressPageTitle = document.querySelector(".progress-page-title");
  if (progressPageTitle) progressPageTitle.textContent = t("progressPageTitle");

  const weeklyBtn = document.querySelector(
    '.view-toggle-btn[data-view="weekly"]',
  );
  if (weeklyBtn) weeklyBtn.textContent = t("progressWeekly");

  const monthlyBtn = document.querySelector(
    '.view-toggle-btn[data-view="monthly"]',
  );
  if (monthlyBtn) monthlyBtn.textContent = t("progressMonthly");

  const yearlyBtn = document.querySelector(
    '.view-toggle-btn[data-view="yearly"]',
  );
  if (yearlyBtn) yearlyBtn.textContent = t("progressYearly");

  const missedLegend = document.querySelector(
    ".progress-legend .legend-item .legend-none",
  )?.parentElement;
  if (missedLegend) {
    missedLegend.innerHTML = `<span class="legend-square legend-none"></span> ${t("progressLegendMissed")}`;
  }

  const prayedLegend = document.querySelector(
    ".progress-legend .legend-item .legend-full",
  )?.parentElement;
  if (prayedLegend) {
    prayedLegend.innerHTML = `<span class="legend-square legend-full"></span> ${t("progressLegendPrayed")}`;
  }

  const shopTitleText = document.getElementById("shop-title-text");
  if (shopTitleText) shopTitleText.textContent = t("shopTitle");

  const shopPreviewLabel = document.getElementById("shop-preview-label-text");
  if (shopPreviewLabel) shopPreviewLabel.textContent = t("shopYourMascot");

  const shopGuideTitle = document.getElementById("shop-guide-title-text");
  if (shopGuideTitle) shopGuideTitle.textContent = t("shopHowCoinsWork");

  const shopGuidePrayerLabel = document.getElementById(
    "shop-guide-prayer-label",
  );
  if (shopGuidePrayerLabel)
    shopGuidePrayerLabel.textContent = t("shopGuidePrayerLabel");

  const shopGuidePrayerText = document.getElementById("shop-guide-prayer-text");
  if (shopGuidePrayerText)
    shopGuidePrayerText.textContent = t("shopGuidePrayerText");

  const shopGuideSunnahLabel = document.getElementById(
    "shop-guide-sunnah-label",
  );
  if (shopGuideSunnahLabel)
    shopGuideSunnahLabel.textContent = t("shopGuideSunnahLabel");

  const shopGuideSunnahText = document.getElementById("shop-guide-sunnah-text");
  if (shopGuideSunnahText)
    shopGuideSunnahText.textContent = t("shopGuideSunnahText");

  const shopGuideBonusLabel = document.getElementById("shop-guide-bonus-label");
  if (shopGuideBonusLabel)
    shopGuideBonusLabel.textContent = t("shopGuideBonusLabel");

  const shopGuideBonusText = document.getElementById("shop-guide-bonus-text");
  if (shopGuideBonusText)
    shopGuideBonusText.textContent = t("shopGuideBonusText");

  const shopGuideAntiFarmLabel = document.getElementById(
    "shop-guide-antifarm-label",
  );
  if (shopGuideAntiFarmLabel)
    shopGuideAntiFarmLabel.textContent = t("shopGuideAntiFarmLabel");

  const shopGuideAntiFarmText = document.getElementById(
    "shop-guide-antifarm-text",
  );
  if (shopGuideAntiFarmText)
    shopGuideAntiFarmText.textContent = t("shopGuideAntiFarmText");

  const shopGuideRolloverLabel = document.getElementById(
    "shop-guide-rollover-label",
  );
  if (shopGuideRolloverLabel)
    shopGuideRolloverLabel.textContent = t("shopGuideRolloverLabel");

  const shopGuideRolloverText = document.getElementById(
    "shop-guide-rollover-text",
  );
  if (shopGuideRolloverText)
    shopGuideRolloverText.textContent = t("shopGuideRolloverText");

  const shopCategoryOutfitsText = document.getElementById(
    "shop-category-outfits-text",
  );
  if (shopCategoryOutfitsText)
    shopCategoryOutfitsText.textContent = t("shopOutfits");

  document
    .querySelectorAll("#salawat-interval-select option[value]")
    .forEach((option) => {
      const minutes = Number(option.value);
      if (!Number.isFinite(minutes)) return;
      option.textContent = t("everyMinutes").replace("{n}", String(minutes));
    });

  syncCarouselPrayerNameLabels();
  rerenderCarousel?.();

  updateNavLabels();
  syncLanguageToggleUI();
  syncLanguageButtonUI();
  syncAudioToggleUI();

  const userLocationEl = document.getElementById("user-location");
  if (userLocationEl) {
    userLocationEl.textContent = formatLocationLine(currentLocation);
  }

  updateDates();

  if (isMini) {
    updateMiniDisplay();
  } else {
    syncGuestAccountDefaults();
    updateNextPrayer();
    if (currentPrayerTimes) {
      renderPrayerList(currentPrayerTimes);
    }
    updateProgress();
    renderProgressPage(currentProgressView);
  }
}

function setLanguage(nextLanguage, shouldPersist = true) {
  currentLanguage = nextLanguage === LANG_AR ? LANG_AR : LANG_EN;
  applyLanguageUI();
  if (shouldPersist) saveLanguagePreferences();
}

function toggleLanguage() {
  setLanguage(currentLanguage === LANG_AR ? LANG_EN : LANG_AR);
}

function initLanguageSettingsUI() {
  const toggle = document.getElementById("language-toggle");
  if (!toggle) return;

  syncLanguageToggleUI();

  if (toggle.dataset.bound === "1") return;
  toggle.dataset.bound = "1";
  toggle.addEventListener("change", () => {
    setLanguage(toggle.checked ? LANG_AR : LANG_EN);
  });
}

function setupLanguagePreferencesSync() {
  if (languagePrefsSyncBound) return;
  languagePrefsSyncBound = true;

  window.addEventListener("storage", (event) => {
    if (event.key !== LANGUAGE_PREFS_KEY) return;
    loadLanguagePreferences();
    applyLanguageUI();
  });
}

const SUNNAH_DATA = {
  Fajr: [
    {
      id: "fajr-before-2",
      label: "2 Rak'ah before",
      position: "before",
      why: "The Prophet \uFDFA was more keen to observe them than other voluntary prayers, and he said about them: The two rak'ahs before Fajr are better than the world and everything in it.",
      whyAr:
        "قال رسول الله ﷺ: «ركعتا الفجر خير من الدنيا وما فيها». (صحيح مسلم)",
    },
    {
      id: "fajr-sunrise",
      label: "Sunrise (Ishraq)",
      position: "after",
      timeKey: "Sunrise",
      why: "Whoever prays Fajr in congregation, then sits in his place remembering Allah until the sun rises, and then prays two rak'ahs, will have a reward like that of a complete Hajj and a complete 'Umrah.",
      whyAr:
        "قال رسول الله ﷺ: «من صلى الغداة في جماعة ثم قعد يذكر الله حتى تطلع الشمس ثم صلى ركعتين كانت له كأجر حجة وعمرة تامة تامة تامة». (رواه الترمذي)",
    },
  ],
  Dhuhr: [
    {
      id: "dhuhr-before-4",
      label: "4 Rak'ah before",
      position: "before",
      why: "The most beloved prayer to the Prophet \uFDFA — during it the gates of heaven are opened and supplications are answered.",
      whyAr:
        "قال رسول الله ﷺ: «من صلى في يوم وليلة ثنتي عشرة ركعة بُني له بيت في الجنة»، ومنها: أربع ركعات قبل الظهر. (صحيح مسلم)",
    },
    {
      id: "dhuhr-after-2",
      label: "2 Rak'ah after",
      position: "after",
      why: 'Part of the twelve regular Sunnah prayers. The Prophet \uFDFA said: "Whoever prays twelve rak\'ahs during the day and night, a house will be built for him in Paradise." (Muslim)',
      whyAr:
        "قال رسول الله ﷺ: «من صلى في يوم وليلة ثنتي عشرة ركعة بُني له بيت في الجنة»، ومنها: ركعتان بعد الظهر. (صحيح مسلم)",
    },
  ],
  Asr: [],
  Maghrib: [
    {
      id: "maghrib-after-2",
      label: "2 Rak'ah after",
      position: "after",
      why: "Part of the twelve regular Sunnah prayers that the Prophet \uFDFA used to observe consistently. A house is built in Paradise for whoever maintains them. (Muslim)",
      whyAr:
        "قال رسول الله ﷺ: «من صلى في يوم وليلة ثنتي عشرة ركعة بُني له بيت في الجنة»، ومنها: ركعتان بعد المغرب. (صحيح مسلم)",
    },
  ],
  Isha: [
    {
      id: "isha-after-2",
      label: "2 Rak'ah after",
      position: "after",
      why: 'Part of the twelve regular Sunnah prayers. The Prophet \uFDFA said: "Whoever prays twelve rak\'ahs during the day and night, a house will be built for him in Paradise." (Muslim)',
      whyAr:
        "قال رسول الله ﷺ: «من صلى في يوم وليلة ثنتي عشرة ركعة بُني له بيت في الجنة»، ومنها: ركعتان بعد العشاء. (صحيح مسلم)",
    },
  ],
};

const PRAYER_WHY = {
  Fajr: "Whoever prays Fajr in congregation, then sits in his place remembering Allah until the sun rises, and then prays two rak'ahs, will have a reward like that of a complete Hajj and a complete 'Umrah.",
  Dhuhr:
    "The most beloved prayer to the Prophet \uFDFA — during it the gates of heaven are opened and supplications are answered.",
  Asr: "“A prayer during which deeds are raised up to Allah.”",
  Maghrib:
    "“The first prayer of the night. Whoever prays the Sunnah after it is like one who has stood (in prayer) for part of the night.”",
  Isha: 'The Prophet \uFDFA said: "If they knew what was in the Isha and Fajr prayers, they would come to them even if they had to crawl." (Bukhari & Muslim)',
};

const PRAYER_WHY_AR = {
  Fajr: "قال رسول الله ﷺ: «من صلى الغداة في جماعة ثم قعد يذكر الله حتى تطلع الشمس ثم صلى ركعتين كانت له كأجر حجة وعمرة تامة تامة تامة». (رواه الترمذي)",
  Dhuhr:
    "صلاة الظهر من أعظم الصلوات، وفيها السنن الرواتب المؤكدة التي حافظ عليها النبي ﷺ، ومن حافظ على الرواتب بُني له بيت في الجنة. (صحيح مسلم)",
  Asr: "قال رسول الله ﷺ: «من ترك صلاة العصر فقد حبط عمله». (صحيح البخاري)",
  Maghrib:
    "المغرب أول صلاة الليل، وقد حافظ النبي ﷺ على سنة المغرب بعدها، وهي من الرواتب التي ورد فضلها العظيم. (صحيح مسلم)",
  Isha: "قال رسول الله ﷺ: «ولو يعلمون ما في العتمة والصبح لأتوهما ولو حبوًا». (صحيح البخاري وصحيح مسلم)",
};

function getLocalizedPrayerWhy(prayer) {
  if (currentLanguage === LANG_AR) {
    return PRAYER_WHY_AR[prayer] || PRAYER_WHY[prayer] || "";
  }
  return PRAYER_WHY[prayer] || "";
}

function getLocalizedSunnahWhy(sunnah) {
  if (currentLanguage === LANG_AR) {
    return sunnah.whyAr || sunnah.why || "";
  }
  return sunnah.why || "";
}

function mountTemplate(id) {
  const target = document.getElementById("app");
  if (!target) return;
  target.classList.remove("startup-loading");
  target.innerHTML = document.getElementById(id)?.innerHTML || "";
}

const params = new URLSearchParams(location.search);
const isMini = params.get("mini") === "1";

if (isMini) {
  document.body.classList.add("mini-mode");
  mountTemplate("tpl-mini");
  initMini();
} else {
  mountTemplate("tpl-normal");
  initMain();
}

function syncGuestAccountDefaults() {
  const userNameEl = document.getElementById("user-name");
  const userLocationEl = document.getElementById("user-location");
  const settingsUserEl = document.getElementById("settings-user-email");
  const accountActionBtn = document.getElementById("btn-sign-out");
  const planEl = document.getElementById("settings-plan");
  const renewsRowEl = document.getElementById("settings-renews-row");
  const renewsDateEl = document.getElementById("settings-renews-date");

  if (userLocationEl) {
    userLocationEl.textContent = formatLocationLine(currentLocation);
  }

  if (currentAuthUser) {
    const displayName =
      currentAuthUser.user_metadata?.display_name ||
      currentAuthUser.email?.split("@")[0] ||
      "User";
    if (userNameEl) userNameEl.textContent = displayName;
    if (settingsUserEl)
      settingsUserEl.textContent = currentAuthUser.email || displayName;
    if (accountActionBtn) {
      accountActionBtn.textContent = t("signOut");
      accountActionBtn.classList.remove(
        "settings-btn-primary",
        "settings-btn-cta",
      );
    }
    if (planEl) {
      planEl.textContent =
        currentSubscription.tier === "premium" ? t("premium") : t("free");
      planEl.classList.toggle(
        "settings-plan-premium",
        currentSubscription.tier === "premium",
      );
    }

    const hasRenewalDate = Boolean(currentSubscription.currentPeriodEnd);
    if (renewsRowEl) renewsRowEl.style.display = hasRenewalDate ? "" : "none";
    if (renewsDateEl && hasRenewalDate) {
      renewsDateEl.textContent = new Date(
        currentSubscription.currentPeriodEnd,
      ).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    }

    updateSubscriptionUi();
    renderShopPage();
    syncProgressTabAccessUI();
    syncProgressViewAccessUI();
    renderProgressPage(currentProgressView);
    return;
  }

  // No authenticated user: always reset account UI to explicit guest state.
  if (userNameEl) userNameEl.textContent = t("guest");
  if (settingsUserEl) settingsUserEl.textContent = t("guest");
  const isGuest = true;

  if (accountActionBtn) {
    accountActionBtn.textContent = isGuest
      ? t("createAccountOrSignIn")
      : t("signOut");
    accountActionBtn.classList.toggle("settings-btn-primary", isGuest);
    accountActionBtn.classList.toggle("settings-btn-cta", isGuest);
  }

  if (planEl) {
    planEl.textContent = t("free");
    planEl.classList.remove("settings-plan-premium");
  }
  if (renewsRowEl) renewsRowEl.style.display = "none";
  if (renewsDateEl) renewsDateEl.textContent = "—";

  updateSubscriptionUi();
  renderShopPage();
  syncProgressTabAccessUI();
  syncProgressViewAccessUI();
  renderProgressPage(currentProgressView);
}

function formatLocationLine(loc) {
  if (!loc) return t("locationLoading");

  const city = localizeCityName(loc.city);
  const countryCode = String(loc.countryCode || "").trim();
  const countryName = getCountryDisplayName(countryCode);
  const separator = currentLanguage === LANG_AR ? "، " : ", ";
  const locationLabel =
    city && countryName
      ? `${city}${separator}${countryName}`
      : city || countryName || "Unknown";

  return locationLabel;
}

function localizeCityName(rawCity) {
  const city = String(rawCity || "").trim();
  if (!city) return "";

  if (currentLanguage !== LANG_AR) return city;

  // Keep already-Arabic city names unchanged.
  if (/[\u0600-\u06FF]/.test(city)) return city;

  const normalized = city.toLowerCase().replace(/\./g, "").trim();
  return ARABIC_CITY_NAME_MAP[normalized] || city;
}

function getCountryDisplayName(countryCode) {
  if (!countryCode) return "";

  try {
    const locale = currentLanguage === LANG_AR ? "ar" : "en";
    const displayNames = new Intl.DisplayNames([locale], { type: "region" });
    return displayNames.of(countryCode.toUpperCase()) || countryCode;
  } catch {
    return countryCode;
  }
}

function updateSubscriptionUi() {
  const freeCta = document.getElementById("subscription-free-cta");
  const premiumInfo = document.getElementById("subscription-premium-info");
  const isPremiumTier = currentSubscription.tier === "premium";

  if (freeCta) freeCta.style.display = isPremiumTier ? "none" : "";
  if (premiumInfo) premiumInfo.style.display = isPremiumTier ? "" : "none";
}

function setupAccountActions() {
  const btnSignOut = document.getElementById("btn-sign-out");

  if (btnSignOut && btnSignOut.dataset.bound !== "1") {
    btnSignOut.dataset.bound = "1";
    btnSignOut.addEventListener("click", async () => {
      if (currentAuthUser) {
        await handleSignOut();
        currentAuthUser = null;
        currentSubscription = {
          tier: "free",
          status: "none",
          currentPeriodEnd: null,
          stripeCustomerId: null,
        };
        clearSubscriptionCache();
        syncGuestAccountDefaults();
        return;
      }
      showAuthLogin();
    });
  }
}

function setupSubscriptionActions() {
  const upgradeBtn = document.getElementById("btn-upgrade-settings");
  const manageBtn = document.getElementById("btn-manage-subscription");
  const modal = document.getElementById("pricing-modal");
  const closeBtn = document.getElementById("pricing-close-btn");
  const subscribeBtn = document.getElementById("btn-subscribe-premium");

  if (upgradeBtn && upgradeBtn.dataset.bound !== "1") {
    upgradeBtn.dataset.bound = "1";
    upgradeBtn.addEventListener("click", () => {
      if (modal) modal.style.display = "flex";
    });
  }

  if (closeBtn && closeBtn.dataset.bound !== "1") {
    closeBtn.dataset.bound = "1";
    closeBtn.addEventListener("click", () => {
      if (modal) modal.style.display = "none";
    });
  }

  if (subscribeBtn && subscribeBtn.dataset.bound !== "1") {
    subscribeBtn.dataset.bound = "1";
    subscribeBtn.addEventListener("click", async () => {
      if (!currentAuthUser) {
        if (modal) modal.style.display = "none";
        showAuthLogin();
        return;
      }

      if (STRIPE_PAYMENT_LINK.includes("YOUR_PAYMENT_LINK")) {
        window.alert("Stripe payment link is not configured yet.");
        return;
      }

      const checkoutUrl = buildCheckoutUrl(
        STRIPE_PAYMENT_LINK,
        currentAuthUser,
      );
      await window.electronAPI.openExternal(checkoutUrl);
    });
  }

  if (manageBtn && manageBtn.dataset.bound !== "1") {
    manageBtn.dataset.bound = "1";
    manageBtn.addEventListener("click", async () => {
      if (!currentAuthUser?.email) {
        showAuthLogin();
        return;
      }

      if (STRIPE_CUSTOMER_PORTAL.includes("YOUR_PORTAL_LINK")) {
        window.alert("Stripe customer portal is not configured yet.");
        return;
      }

      const portalUrl = buildPortalUrl(
        STRIPE_CUSTOMER_PORTAL,
        currentAuthUser.email,
      );
      await window.electronAPI.openExternal(portalUrl);
    });
  }
}

function setupSupportActions() {
  const authSupportLink = document.getElementById("auth-support-link");
  if (!authSupportLink || authSupportLink.dataset.bound === "1") return;

  authSupportLink.dataset.bound = "1";
  authSupportLink.addEventListener("click", async (event) => {
    event.preventDefault();
    const subject = encodeURIComponent("Prayer Widget support");
    await window.electronAPI.openExternal(
      `mailto:${SUPPORT_EMAIL}?subject=${subject}`,
    );
  });
}

async function refreshSubscriptionState() {
  if (!currentAuthUser?.id) {
    currentSubscription = {
      tier: "free",
      status: "none",
      currentPeriodEnd: null,
      stripeCustomerId: null,
    };
    syncGuestAccountDefaults();
    return;
  }

  currentSubscription = await fetchSubscription(currentAuthUser.id);
  syncGuestAccountDefaults();
}

function queueDailyProgressSync() {
  if (!currentAuthUser?.id) return;

  if (progressSyncTimeoutId) {
    clearTimeout(progressSyncTimeoutId);
  }

  progressSyncTimeoutId = setTimeout(async () => {
    const markedPrayers = getMarkedPrayers();
    const markedSunnah = getMarkedSunnah();
    const dateKey = getDateKey();
    const completionRate = Math.round((markedPrayers.length / 5) * 100);
    const points = getDailyRewardSummary(dateKey).earnedCoins;

    await syncDailyProgress({
      userId: currentAuthUser.id,
      dateKey,
      prayersCompleted: markedPrayers,
      sunnahCompleted: markedSunnah.length,
      points,
      completionRate,
    });
  }, 350);
}

function queueShopStateSync() {
  if (!currentAuthUser?.id) return;

  if (shopSyncTimeoutId) {
    clearTimeout(shopSyncTimeoutId);
  }

  shopSyncTimeoutId = setTimeout(async () => {
    await upsertShopState(currentAuthUser.id, getShopState());
  }, 350);
}

async function hydrateShopStateForCurrentUser() {
  if (!currentAuthUser?.id) return;

  const migrationKey = `${SHOP_MIGRATION_KEY_PREFIX}:${currentAuthUser.id}`;
  const isMigrated = localStorage.getItem(migrationKey) === "1";
  const localState = getShopState();
  const remoteState = await fetchShopState(currentAuthUser.id);

  if (!remoteState) {
    // First cloud record: seed from local state so existing users keep progress.
    await upsertShopState(currentAuthUser.id, localState);
    localStorage.setItem(migrationKey, "1");
    renderShopPage();
    return;
  }

  if (!isMigrated) {
    const localOwned = Array.isArray(localState.owned) ? localState.owned : [];
    const remoteOwned = Array.isArray(remoteState.owned)
      ? remoteState.owned
      : [];
    const mergedOwned = [
      ...new Set(["outfit-none", ...remoteOwned, ...localOwned]),
    ];

    const mergedState = {
      wallet: Math.max(
        Number(localState.wallet) || 0,
        Number(remoteState.wallet) || 0,
      ),
      owned: mergedOwned,
      equippedOutfit: mergedOwned.includes(localState.equippedOutfit)
        ? localState.equippedOutfit
        : remoteState.equippedOutfit,
    };

    setShopState(mergedState);
    await upsertShopState(currentAuthUser.id, mergedState);
    localStorage.setItem(migrationKey, "1");
    renderShopPage();
    return;
  }

  setShopState(remoteState);

  renderShopPage();
}

async function initAuthAndAccountFlow() {
  if (authFlowInitialized) return;
  authFlowInitialized = true;

  setupAccountActions();
  setupSubscriptionActions();
  setupSupportActions();

  await initAuth(async (user) => {
    currentAuthUser = user || null;
    await refreshSubscriptionState();
    queueDailyProgressSync();

    if (!currentAuthUser) {
      if (shopSyncTimeoutId) {
        clearTimeout(shopSyncTimeoutId);
        shopSyncTimeoutId = null;
      }
      return;
    }

    await hydrateShopStateForCurrentUser();
  });
}

async function initMain() {
  window.logger.info("Main window initialized");
  loadLanguagePreferences();
  setupLanguagePreferencesSync();
  loadThemePreferences();
  applyThemeMode();

  // Reset transient cross-window salawat state on app startup.
  persistSalawatState(false);
  syncGuestAccountDefaults();
  loadAudioPreferences();
  setupAudioPreferencesSync();

  const loc = await getInternetLocation();
  window.logger.info(
    `Location detected: ${loc.city}, ${loc.countryCode} (${loc.latitude}, ${loc.longitude}) - Timezone: ${loc.timezone}`,
  );

  const method = guessCalculationMethod(loc.countryCode);
  currentLocation = loc;
  const userLocationEl = document.getElementById("user-location");
  if (userLocationEl) {
    userLocationEl.textContent = formatLocationLine(currentLocation);
  }
  currentCalculationMethod = method;
  const { times, nextPrayer, nextPrayerTime } = getPrayerTimes(
    loc.latitude,
    loc.longitude,
    method,
    loc.timezone,
  );
  currentPrayerTimes = times;

  // Update dates
  updateDates();

  // Update next prayer card
  updateNextPrayer(nextPrayer, nextPrayerTime);

  // Render prayer list (includes sunnah)
  renderPrayerList(times);

  // Populate and init prayer carousel
  populateCarousel(times, nextPrayer);
  initCarousel();

  // Update progress
  updateProgress();
  syncTodayHistory();
  initProgressPage();

  // Schedule athan for all remaining prayers today
  scheduleAthanForAllPrayers(times);
  startAthanDailyRescheduler(loc, method);

  // Setup hidden button handlers
  document
    .getElementById("btn-mini")
    ?.addEventListener("click", () => window.electronAPI.toggleMini());

  document
    .getElementById("btn-toggle-athan")
    ?.addEventListener("click", () => setAthanMuted(!isAthanMuted));

  document
    .getElementById("btn-toggle-salawat")
    ?.addEventListener("click", () => setSalawatMuted(!isSalawatMuted));

  document
    .getElementById("btn-open-mini")
    ?.addEventListener("click", () => window.electronAPI.toggleMini());

  initSalawatSettingsUI();
  initLanguageSettingsUI();
  initThemeSettingsUI();
  startSalawatReminderScheduler();
  startSalawatProgressSyncTimer();
  syncAudioToggleUI();
  applyLanguageUI();

  document
    .getElementById("btn-toggle-language")
    ?.addEventListener("click", () => toggleLanguage());

  // Setup bottom navigation tabs
  setupPageNav();

  // Setup and render shop page
  setupShopPage();
  applyMascotCustomization();

  // Keep mascot in thinking state and enable pupil follow.
  startMascotAnimation();

  await initAuthAndAccountFlow();
}

function setupPageNav() {
  const homePage = document.querySelector(
    ".app-container:not(.page-progress):not(.page-settings):not(.page-shop)",
  );
  const progressPage = document.querySelector(".page-progress");
  const settingsPage = document.querySelector(".page-settings");
  const shopPage = document.querySelector(".page-shop");

  function showPage(page) {
    if (page === "progress" && isGuestUser()) {
      showAuthLogin();
      return;
    }

    if (homePage) homePage.style.display = page === "home" ? "" : "none";
    if (progressPage)
      progressPage.style.display = page === "progress" ? "" : "none";
    if (settingsPage)
      settingsPage.style.display = page === "settings" ? "" : "none";
    if (shopPage) shopPage.style.display = page === "shop" ? "" : "none";

    document.querySelectorAll(".nav-btn[data-page]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.page === page);
    });

    if (page === "progress") {
      renderProgressPage(currentProgressView);
    }
  }

  document.querySelectorAll(".nav-btn[data-page]").forEach((btn) => {
    btn.addEventListener("click", () => {
      showPage(btn.dataset.page || "home");
    });
  });

  // Ensure initial visible page is Home
  showPage("home");
  syncProgressTabAccessUI();
}

function loadAudioPreferences() {
  const raw = localStorage.getItem(AUDIO_PREFS_KEY);
  if (!raw) {
    salawatIntervalMinutes = DEFAULT_SALAWAT_INTERVAL_MINUTES;
    applyAudioMuteState();
    return;
  }

  try {
    const prefs = JSON.parse(raw);
    isAthanMuted = Boolean(prefs.athanMuted);
    isSalawatMuted = Boolean(prefs.salawatMuted);
    salawatIntervalMinutes = normalizeSalawatInterval(
      prefs.salawatIntervalMinutes,
    );
  } catch {
    isAthanMuted = false;
    isSalawatMuted = false;
    salawatIntervalMinutes = DEFAULT_SALAWAT_INTERVAL_MINUTES;
  }

  applyAudioMuteState();
}

function saveAudioPreferences() {
  localStorage.setItem(
    AUDIO_PREFS_KEY,
    JSON.stringify({
      athanMuted: isAthanMuted,
      salawatMuted: isSalawatMuted,
      salawatIntervalMinutes,
    }),
  );
}

function applyAudioMuteState() {
  athanAudio.muted = isAthanMuted;
  salawatAudio.muted = isSalawatMuted;
}

function setAthanMuted(nextMuted) {
  isAthanMuted = Boolean(nextMuted);
  applyAudioMuteState();
  saveAudioPreferences();
  syncAudioToggleUI();
}

function setSalawatMuted(nextMuted) {
  isSalawatMuted = Boolean(nextMuted);
  applyAudioMuteState();

  if (isSalawatMuted) {
    if (salawatCountdownTimerId) {
      clearInterval(salawatCountdownTimerId);
      salawatCountdownTimerId = null;
    }
  } else if (!isMini) {
    startSalawatReminderScheduler();
  }

  saveAudioPreferences();
  syncAudioToggleUI();
  startSalawatProgressSyncTimer();
}

function normalizeSalawatInterval(value) {
  const parsed = Number(value);
  if (SALAWAT_INTERVAL_OPTIONS.includes(parsed)) return parsed;
  return DEFAULT_SALAWAT_INTERVAL_MINUTES;
}

function playSalawatReminder() {
  if (isSalawatMuted) return;
  if (isAthanPlaying || (!athanAudio.paused && !athanAudio.ended)) {
    window.logger.info("Skipping salawat reminder because athan is active");
    return;
  }

  isSalawatPlaying = true;
  salawatAudio.currentTime = 0;

  // Show mini overlay if not already visible
  window.electronAPI.showMini?.().catch(() => {});

  // Stop azkar rotation and display salawat text
  stopAzkarRotation();
  displaySalawatText();
  syncSalawatProgressIndicator(100);
  persistSalawatState(true);

  // Play audio and resume azkar when finished
  salawatAudio.play().catch((err) => {
    window.logger.warn("Unable to play salawat reminder:", err?.message || err);
    isSalawatPlaying = false;
    resumeAzkarAfterSalawat();
  });
}

function startSalawatReminderScheduler() {
  // Clear any existing timers
  if (salawatReminderTimerId) {
    clearInterval(salawatReminderTimerId);
    salawatReminderTimerId = null;
  }
  if (salawatCountdownTimerId) {
    clearInterval(salawatCountdownTimerId);
    salawatCountdownTimerId = null;
  }

  // Set next salawat time (now + interval)
  nextSalawatTime = new Date(Date.now() + salawatIntervalMinutes * 60 * 1000);
  persistNextSalawatTime(nextSalawatTime);

  // Start countdown timer and ring progress updates.
  salawatCountdownTimerId = setInterval(() => {
    if (!nextSalawatTime) return;

    const diff = nextSalawatTime - new Date();
    const total = salawatIntervalMinutes * 60 * 1000;
    const elapsed = Math.min(total, Math.max(0, total - diff));
    const progressPercent = (elapsed / total) * 100;
    syncSalawatProgressIndicator(progressPercent);

    // Trigger once when the target is reached; then schedule the next cycle.
    if (diff <= 0) {
      playSalawatReminder();

      // Reset for next interval
      nextSalawatTime = new Date(
        Date.now() + salawatIntervalMinutes * 60 * 1000,
      );
      persistNextSalawatTime(nextSalawatTime);
    }
  }, 250);
}

function setSalawatIntervalMinutes(nextMinutes) {
  salawatIntervalMinutes = normalizeSalawatInterval(nextMinutes);
  syncSalawatSettingsUI();

  saveAudioPreferences();
  if (!isMini) startSalawatReminderScheduler();
  if (isMini) startSalawatProgressSyncTimer();
}

function playJumuahReminderAfterAthan() {
  if (isMini) return;

  jumuahReminderAudio.currentTime = 0;
  jumuahReminderAudio.play().catch((err) => {
    window.logger.warn(
      "Failed to play Jumu'ah reminder after Athan:",
      err?.message || err,
    );
  });
}

function shouldChainJumuahAfterAthan(prayerName, prayerTime) {
  if (isMini) return false;
  if (!prayerName || !["Asr", "Maghrib", "Isha"].includes(prayerName)) {
    return false;
  }

  const reference = prayerTime instanceof Date ? prayerTime : new Date();
  return reference.getDay() === 4; // Thursday
}

function getSalawatRemainingTime() {
  if (!nextSalawatTime) return null;
  const diff = nextSalawatTime - new Date();
  if (diff <= 0) return 0;

  const minutes = Math.floor(diff / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return { minutes, seconds, total: diff };
}

function initSalawatSettingsUI() {
  const select = document.getElementById("salawat-interval-select");
  if (!select) return;

  syncSalawatSettingsUI();

  if (select.dataset.bound === "1") return;
  select.dataset.bound = "1";
  select.addEventListener("change", () => {
    setSalawatIntervalMinutes(select.value);
  });
}

function getRandomAzkar() {
  return AZKAR_QUOTES[Math.floor(Math.random() * AZKAR_QUOTES.length)];
}

function displayAzkar() {
  if (isSalawatPlaying) return; // Don't change display while salawat is playing
  const azkarElement = document.getElementById("mini-azkar-text");
  if (!azkarElement) return;
  azkarElement.textContent = getRandomAzkar();
}

function displaySalawatText() {
  const azkarElement = document.getElementById("mini-azkar-text");
  if (!azkarElement) return;
  azkarElement.textContent = SALAWAT_TEXT;
}

function resumeAzkarAfterSalawat() {
  isSalawatPlaying = false;
  persistSalawatState(false);
  startAzkarRotation();
}

function startAzkarRotation() {
  if (isSalawatPlaying) return;

  if (azkarRotationTimerId) {
    clearInterval(azkarRotationTimerId);
    azkarRotationTimerId = null;
  }

  // Display initial azkar immediately
  displayAzkar();

  // Rotate every 5 seconds
  azkarRotationTimerId = setInterval(displayAzkar, 5000);
}

function stopAzkarRotation() {
  if (azkarRotationTimerId) {
    clearInterval(azkarRotationTimerId);
    azkarRotationTimerId = null;
  }
}

function persistNextSalawatTime(nextTime) {
  const nextAt =
    nextTime instanceof Date ? nextTime.getTime() : Number(nextTime);
  if (!Number.isFinite(nextAt)) return;

  try {
    localStorage.setItem(
      SALAWAT_NEXT_TIME_KEY,
      JSON.stringify({
        nextAt,
        intervalMinutes: salawatIntervalMinutes,
        updatedAt: Date.now(),
      }),
    );
  } catch {
    // no-op
  }
}

function readNextSalawatTimeState() {
  try {
    const raw = localStorage.getItem(SALAWAT_NEXT_TIME_KEY);
    if (!raw) return { nextAt: null, intervalMinutes: salawatIntervalMinutes };

    const parsed = JSON.parse(raw);
    const nextAt = Number(parsed?.nextAt);
    const intervalMinutes = normalizeSalawatInterval(parsed?.intervalMinutes);

    return {
      nextAt: Number.isFinite(nextAt) ? nextAt : null,
      intervalMinutes,
    };
  } catch {
    return { nextAt: null, intervalMinutes: salawatIntervalMinutes };
  }
}

function syncSalawatProgressIndicator(progressPercent) {
  const safeProgress = Math.max(0, Math.min(100, Number(progressPercent) || 0));

  [
    document.getElementById("btn-toggle-salawat"),
    document.getElementById("btn-mini-toggle-salawat"),
  ].forEach((btn) => {
    if (!btn) return;
    btn.style.setProperty("--salawat-progress", safeProgress.toFixed(2));
  });
}

function startSalawatProgressSyncTimer() {
  if (salawatProgressTimerId) {
    clearInterval(salawatProgressTimerId);
    salawatProgressTimerId = null;
  }

  // Main window computes progress from its own scheduler.
  if (!isMini) return;

  const updateProgress = () => {
    const { nextAt, intervalMinutes } = readNextSalawatTimeState();
    if (!nextAt) {
      syncSalawatProgressIndicator(0);
      return;
    }

    const total = intervalMinutes * 60 * 1000;
    const remaining = nextAt - Date.now();
    const elapsed = Math.min(total, Math.max(0, total - remaining));
    const progressPercent = (elapsed / total) * 100;
    syncSalawatProgressIndicator(progressPercent);
  };

  updateProgress();
  salawatProgressTimerId = setInterval(updateProgress, 300);
}

function persistSalawatState(active) {
  try {
    localStorage.setItem(
      SALAWAT_STATE_KEY,
      JSON.stringify({ active: Boolean(active), updatedAt: Date.now() }),
    );
  } catch {
    // no-op
  }
}

function readSalawatState() {
  try {
    const raw = localStorage.getItem(SALAWAT_STATE_KEY);
    if (!raw) return { active: false };
    const parsed = JSON.parse(raw);
    const active = Boolean(parsed?.active);
    const updatedAt = Number(parsed?.updatedAt);
    const isFresh =
      Number.isFinite(updatedAt) &&
      Date.now() - updatedAt <= SALAWAT_STATE_MAX_AGE_MS;

    if (active && !isFresh) {
      persistSalawatState(false);
      return { active: false };
    }

    return { active };
  } catch {
    return { active: false };
  }
}

function applySalawatState(active) {
  isSalawatPlaying = Boolean(active);
  if (isSalawatPlaying) {
    stopAzkarRotation();
    displaySalawatText();
    return;
  }
  startAzkarRotation();
}

function setupSalawatStateSync() {
  if (salawatStateSyncBound) return;
  salawatStateSyncBound = true;

  window.addEventListener("storage", (event) => {
    if (event.key === SALAWAT_STATE_KEY) {
      const { active } = readSalawatState();
      applySalawatState(active);
      return;
    }

    if (event.key === SALAWAT_NEXT_TIME_KEY && isMini) {
      startSalawatProgressSyncTimer();
    }
  });
}

function syncSalawatSettingsUI() {
  const select = document.getElementById("salawat-interval-select");
  if (!select) return;

  if (select.value !== String(salawatIntervalMinutes)) {
    select.value = String(salawatIntervalMinutes);
  }
}

function setupAudioPreferencesSync() {
  if (audioPrefsSyncBound) return;
  audioPrefsSyncBound = true;

  window.addEventListener("storage", (event) => {
    if (event.key !== AUDIO_PREFS_KEY) return;

    // Store previous interval to detect if it changed
    const previousInterval = salawatIntervalMinutes;

    loadAudioPreferences();
    syncAudioToggleUI();
    syncSalawatSettingsUI();

    // Only restart scheduler if the interval itself changed
    // Don't restart for mute/unmute changes to avoid resetting countdown
    if (previousInterval !== salawatIntervalMinutes && !isMini) {
      startSalawatReminderScheduler();
    }

    if (isMini) {
      startSalawatProgressSyncTimer();
    }
  });
}

function syncAudioToggleUI() {
  const mainAthanBtn = document.getElementById("btn-toggle-athan");
  const mainSalawatBtn = document.getElementById("btn-toggle-salawat");
  const athanBtn = document.getElementById("btn-mini-toggle-athan");
  const salawatBtn = document.getElementById("btn-mini-toggle-salawat");

  if (mainAthanBtn) {
    mainAthanBtn.classList.toggle("muted", isAthanMuted);
    mainAthanBtn.setAttribute(
      "title",
      isAthanMuted ? t("athanMuted") : t("athanUnmuted"),
    );
  }

  if (mainSalawatBtn) {
    mainSalawatBtn.classList.toggle("muted", isSalawatMuted);
    mainSalawatBtn.setAttribute(
      "title",
      isSalawatMuted ? t("salawatMuted") : t("salawatUnmuted"),
    );
  }

  if (athanBtn) {
    athanBtn.classList.toggle("muted", isAthanMuted);
    athanBtn.setAttribute(
      "title",
      isAthanMuted ? t("athanMuted") : t("athanUnmuted"),
    );
  }

  if (salawatBtn) {
    salawatBtn.classList.toggle("muted", isSalawatMuted);
    salawatBtn.setAttribute(
      "title",
      isSalawatMuted ? t("salawatMuted") : t("salawatUnmuted"),
    );
  }
}

function applyOutfitLayer(imgEl, equippedOutfitId) {
  if (!imgEl) return;

  const catalog = getCatalog();
  const item = catalog.find((i) => i.id === equippedOutfitId);
  if (!item || !item.asset) {
    imgEl.style.display = "none";
    imgEl.src = "";
    imgEl.removeAttribute("title");
    imgEl.removeAttribute("aria-label");
    return;
  }

  const localizedOutfitName = getLocalizedOutfitNameById(equippedOutfitId);
  imgEl.style.display = "block";
  imgEl.src = item.asset;
  if (localizedOutfitName) {
    imgEl.setAttribute("title", localizedOutfitName);
    imgEl.setAttribute("aria-label", localizedOutfitName);
    imgEl.setAttribute("alt", localizedOutfitName);
  }
}

function clearMascotReaction() {
  if (mascotReactionTimeoutId) {
    clearTimeout(mascotReactionTimeoutId);
    mascotReactionTimeoutId = null;
  }

  const mascotCircle = document.querySelector(".character-circle.mascot-main");
  const reactionImg = document.getElementById("mascot-reaction");

  if (reactionImg) {
    reactionImg.style.display = "none";
    reactionImg.src = "";
  }

  if (mascotCircle) {
    mascotCircle.classList.remove("mascot-reaction-active");
  }

  // Restore whichever mascot state is currently equipped.
  applyMascotCustomization();
}

function triggerMascotReaction(isPositive) {
  if (isMini) return;

  const mascotCircle = document.querySelector(".character-circle.mascot-main");
  const reactionImg = document.getElementById("mascot-reaction");
  if (!mascotCircle || !reactionImg) return;

  if (mascotReactionTimeoutId) {
    clearTimeout(mascotReactionTimeoutId);
    mascotReactionTimeoutId = null;
  }

  const asset = isPositive
    ? POSITIVE_MASCOT_REACTIONS[
        Math.floor(Math.random() * POSITIVE_MASCOT_REACTIONS.length)
      ]
    : NEGATIVE_MASCOT_REACTION;

  reactionImg.src = asset;
  reactionImg.style.display = "block";
  mascotCircle.classList.add("mascot-reaction-active");

  mascotReactionTimeoutId = setTimeout(() => {
    clearMascotReaction();
  }, MASCOT_REACTION_DURATION_MS);
}

function setMainMascotMode(animatedOnly) {
  const mascotCircle = document.querySelector(".character-circle.mascot-main");
  const base = document.querySelector(".mascot-base");
  const heads = document.querySelectorAll(".mascot-head");

  if (mascotCircle) mascotCircle.classList.add("mascot-ready");

  if (base) base.style.display = animatedOnly ? "none" : "none";

  heads.forEach((head, index) => {
    if (animatedOnly) {
      const isThinking = index === heads.length - 1;
      head.style.display = isThinking ? "" : "none";
      head.style.opacity = isThinking ? "1" : "";
      if (isThinking) {
        head.classList.add("mascot-head-active");
        head.style.clipPath = "none";
      } else {
        head.classList.remove("mascot-head-active");
      }
      return;
    }

    head.classList.remove("mascot-head-active");
    head.style.display = "none";
    head.style.opacity = "";
  });
}

function reloadSvgObject(objectId) {
  const obj = document.getElementById(objectId);
  if (!obj) return null;

  const currentData = obj.getAttribute("data");
  if (!currentData) return obj;

  const replacement = obj.cloneNode(true);
  replacement.dataset.pupilFollowBound = "0";
  replacement.setAttribute("data", "");

  obj.replaceWith(replacement);

  // Reassign source after replace so the embedded SVG timeline starts fresh.
  replacement.setAttribute("data", currentData);
  return replacement;
}

function applyMascotCustomization() {
  const state = getShopState();

  const mainOutfit = document.getElementById("mascot-outfit");
  const useAnimatedDefault = state.equippedOutfit === "outfit-none";

  if (mainOutfit && useAnimatedDefault) {
    mainOutfit.style.display = "none";
    mainOutfit.src = "";
  }

  if (mainOutfit && !useAnimatedDefault) {
    applyOutfitLayer(mainOutfit, state.equippedOutfit);
  }

  setMainMascotMode(useAnimatedDefault);

  // Restart default animated mascot cleanly after returning from any outfit.
  if (useAnimatedDefault) {
    reloadSvgObject("thinking-svg-obj");
    requestAnimationFrame(() => {
      startMascotAnimation();
    });
  }

  // Shop preview mascot
  const shopPreviewOutfit = document.getElementById("shop-preview-outfit");
  const shopThinkingObj = document.getElementById("shop-thinking-svg-obj");
  const useShopAnimatedDefault = state.equippedOutfit === "outfit-none";

  applyOutfitLayer(shopPreviewOutfit, state.equippedOutfit);

  if (shopThinkingObj) {
    shopThinkingObj.style.display = useShopAnimatedDefault ? "block" : "none";
  }

  if (useShopAnimatedDefault) {
    reloadSvgObject("shop-thinking-svg-obj");
    requestAnimationFrame(() => {
      startPupilFollowTarget("shop-thinking-svg-obj", ".shop-preview-circle");
    });
  }

  if (shopPreviewOutfit && useShopAnimatedDefault) {
    shopPreviewOutfit.style.display = "none";
  }

  const walletEl = document.getElementById("shop-wallet");
  if (walletEl) {
    const visibleWallet = isGuestUser() ? 0 : state.wallet;
    walletEl.textContent = formatShopBalance(visibleWallet);
  }
}

function renderOutfitsGrid(containerId) {
  const grid = document.getElementById(containerId);
  if (!grid) return;

  const state = getShopState();
  const outfits = getCatalog();
  const canUseShopItems = currentSubscription.tier === "premium";

  grid.innerHTML = outfits
    .map((item) => {
      const owned = state.owned.includes(item.id);
      const equipped = state.equippedOutfit === item.id;

      let buttonLabel = "Buy";
      let action = "buy";
      let disabled = false;

      if (!canUseShopItems) {
        action = "upgrade";
        buttonLabel = t("shopUpgrade");
        disabled = true;
      } else if (item.id === "outfit-none") {
        action = "equip";
        buttonLabel = t("shopWearDefault");
      } else if (equipped) {
        buttonLabel = t("shopEquipped");
        action = "none";
        disabled = true;
      } else if (owned) {
        buttonLabel = t("shopWear");
        action = "equip";
      } else {
        buttonLabel = t("shopBuyWithPrice").replace(
          "{price}",
          String(item.price),
        );
      }

      const localizedName = getLocalizedShopItemName(item);
      const itemMeta = item.price ? `${item.price} 🪙` : t("free");

      return `
        <div class="shop-item ${equipped ? "equipped" : ""}">
          <div class="shop-item-icon">
            ${item.icon ? `<img src="${item.icon}" alt="${localizedName}" />` : ""}
          </div>
          <div class="shop-item-title">${localizedName}</div>
          <div class="shop-item-meta">${itemMeta}</div>
          <button class="settings-btn" data-action="${action}" data-item-id="${item.id}" ${disabled ? "disabled" : ""}>${buttonLabel}</button>
        </div>
      `;
    })
    .join("");

  grid.querySelectorAll("button[data-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const action = btn.dataset.action;
      const itemId = btn.dataset.itemId;

      if (action === "buy") {
        const result = buyItem(itemId);
        if (!result.ok) {
          window.alert(localizeShopErrorReason(result.reason));
          return;
        }
      }

      if (action === "equip" || action === "buy") {
        const equipResult = equipItem(itemId);
        if (!equipResult.ok) {
          window.alert(localizeShopErrorReason(equipResult.reason));
          return;
        }
      }

      queueShopStateSync();

      renderShopPage();
      applyMascotCustomization();
    });
  });
}

function renderShopPage() {
  renderOutfitsGrid("shop-grid-outfits");
  applyMascotCustomization();
}

function setupShopPage() {
  renderShopPage();
  startPupilFollowTarget("shop-thinking-svg-obj", ".shop-preview-circle");
}

function initProgressPage() {
  const toggleButtons = document.querySelectorAll(
    ".view-toggle-btn[data-view]",
  );
  toggleButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.locked === "1") {
        openUpgradeModal();
        return;
      }
      currentProgressView = btn.dataset.view || "weekly";
      toggleButtons.forEach((b) =>
        b.classList.toggle("active", b.dataset.view === currentProgressView),
      );
      renderProgressPage(currentProgressView);
    });
  });

  bindProgressSwipeNavigation();
  syncProgressViewAccessUI();
  renderProgressPage(currentProgressView);
}

function bindProgressSwipeNavigation() {
  if (progressSwipeBound) return;

  const grid = document.getElementById("progress-prayers-grid");
  if (!grid) return;

  progressSwipeBound = true;
  let touchStartX = 0;

  grid.addEventListener(
    "touchstart",
    (event) => {
      if (currentProgressView !== "yearly") return;
      touchStartX = event.changedTouches?.[0]?.clientX || 0;
    },
    { passive: true },
  );

  grid.addEventListener(
    "touchend",
    (event) => {
      if (currentProgressView !== "yearly") return;

      const touchEndX = event.changedTouches?.[0]?.clientX || 0;
      const deltaX = touchEndX - touchStartX;
      if (Math.abs(deltaX) < 40) return;

      if (deltaX < 0)
        yearlyCalendarMonth = Math.min(11, yearlyCalendarMonth + 1);
      else yearlyCalendarMonth = Math.max(0, yearlyCalendarMonth - 1);

      renderProgressPage("yearly");
    },
    { passive: true },
  );
}

function getDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getDateKeyDaysAgo(daysAgo) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return getDateKey(d);
}

function getPrayerHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function setPrayerHistory(history) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function updateMainStreakBadge() {
  const streakEl = document.getElementById("streak-count");
  if (!streakEl) return;

  const history = getPrayerHistory();
  const currentStreak = computeCurrentStreak(history);
  streakEl.textContent = String(currentStreak);
}

function syncTodayHistory() {
  const history = getPrayerHistory();
  history[getDateKey()] = getMarkedPrayers();
  setPrayerHistory(history);
  updateMainStreakBadge();
}

function renderProgressPage(view = "monthly") {
  const grid = document.getElementById("progress-prayers-grid");
  const monthName = document.getElementById("progress-month-name");
  const analyticsEl = document.getElementById("progress-analytics");
  const page = document.querySelector(".page-progress");
  if (!grid || !monthName || !analyticsEl) return;

  const canUseAdvancedViews = canAccessAdvancedAnalytics();
  const requestedView = view;
  if (
    !canUseAdvancedViews &&
    (requestedView === "monthly" || requestedView === "yearly")
  ) {
    view = "weekly";
  }
  if (currentProgressView !== view) {
    currentProgressView = view;
  }
  syncProgressViewAccessUI();

  const daysBack = view === "weekly" ? 7 : view === "yearly" ? 365 : 30;
  const locale = currentLanguage === LANG_AR ? "ar-EG" : "en-US";
  const history = getPrayerHistory();
  const isWeeklyView = view === "weekly";
  const isMonthlyView = view === "monthly";
  const isYearlyView = view === "yearly";

  if (page) page.classList.toggle("progress-yearly", view === "yearly");
  grid.classList.toggle("weekly", isWeeklyView);
  grid.classList.toggle("monthly", isMonthlyView);
  grid.classList.toggle("yearly", isYearlyView);

  monthName.textContent =
    view === "weekly"
      ? t("progressLast7Days")
      : view === "yearly"
        ? new Date(
            new Date().getFullYear(),
            yearlyCalendarMonth,
            1,
          ).toLocaleDateString(locale, {
            month: "long",
            year: "numeric",
          })
        : new Date().toLocaleDateString(locale, {
            month: "long",
            year: "numeric",
          });

  const averageCompletion = computeAverageCompletion(history, daysBack);
  const completeDays = computeCompleteDays(history, daysBack);
  const currentStreak = computeCurrentStreak(history);
  const bestStreak = computeBestStreak(history);
  const currentMonthTitle = new Date().toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
  });

  analyticsEl.innerHTML = `
    <div class="analytics-grid">
      <div class="analytics-card">
        <div class="analytics-label">${t("progressAverageCompletion")}</div>
        <div class="analytics-value">${averageCompletion}%</div>
      </div>
      <div class="analytics-card">
        <div class="analytics-label">${t("progressCompleteDays")}</div>
        <div class="analytics-value">${completeDays}</div>
      </div>
      <div class="analytics-card">
        <div class="analytics-label">${t("progressCurrentStreak")}</div>
        <div class="analytics-value">${currentStreak}</div>
      </div>
      <div class="analytics-card">
        <div class="analytics-label">${t("progressBestStreak")}</div>
        <div class="analytics-value">${bestStreak}</div>
      </div>
    </div>
  `;

  if (isYearlyView) {
    const year = new Date().getFullYear();
    const monthStart = new Date(year, yearlyCalendarMonth, 1);
    const monthEnd = new Date(year, yearlyCalendarMonth + 1, 0);
    const leadingEmpty = monthStart.getDay();
    const daysInMonth = monthEnd.getDate();
    const weekdayLabels = Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(2026, 0, 4 + idx);
      return d.toLocaleDateString(locale, { weekday: "short" });
    });

    const cells = [];
    for (let i = 0; i < leadingEmpty; i++) {
      cells.push(
        '<div class="progress-cal-day empty" aria-hidden="true"></div>',
      );
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, yearlyCalendarMonth, day);
      const key = getDateKey(date);
      const prayedCount = new Set(history[key] || []).size;
      const stateClass =
        prayedCount === PRAYER_NAMES.length
          ? "full"
          : prayedCount > 0
            ? "partial"
            : "none";

      cells.push(`
        <div class="progress-cal-day ${stateClass}" title="${date.toLocaleDateString(
          locale,
          {
            weekday: "long",
            month: "long",
            day: "numeric",
          },
        )} - ${prayedCount}/${PRAYER_NAMES.length} ${t("progressPrayersWord")}">
          <span class="progress-cal-date">${day}</span>
          <span class="progress-cal-meta">${prayedCount}/${PRAYER_NAMES.length}</span>
        </div>
      `);
    }

    grid.innerHTML = `
      <div class="progress-calendar-nav">
        <button
          class="progress-cal-nav-btn"
          id="progress-cal-prev-month"
          type="button"
          aria-label="${t("progressPreviousMonth")}"
          ${yearlyCalendarMonth === 0 ? "disabled" : ""}
        >
          &#x2039;
        </button>
        <div class="progress-calendar-current-month">
          ${monthStart.toLocaleDateString(locale, {
            month: "long",
            year: "numeric",
          })}
        </div>
        <button
          class="progress-cal-nav-btn"
          id="progress-cal-next-month"
          type="button"
          aria-label="${t("progressNextMonth")}"
          ${yearlyCalendarMonth === 11 ? "disabled" : ""}
        >
          &#x203A;
        </button>
      </div>
      <div class="progress-calendar-weekdays">
        ${weekdayLabels
          .map((label) => `<span class="progress-cal-weekday">${label}</span>`)
          .join("")}
      </div>
      <div class="progress-calendar-grid">
        ${cells.join("")}
      </div>
    `;

    const prevMonthBtn = document.getElementById("progress-cal-prev-month");
    const nextMonthBtn = document.getElementById("progress-cal-next-month");

    prevMonthBtn?.addEventListener("click", () => {
      yearlyCalendarMonth = Math.max(0, yearlyCalendarMonth - 1);
      renderProgressPage("yearly");
    });

    nextMonthBtn?.addEventListener("click", () => {
      yearlyCalendarMonth = Math.min(11, yearlyCalendarMonth + 1);
      renderProgressPage("yearly");
    });

    return;
  }

  const headerMarkup =
    isWeeklyView || isMonthlyView
      ? `
      ${isMonthlyView ? `<div class="progress-month-title-centered">${currentMonthTitle}</div>` : ""}
      <div class="progress-days-header" aria-hidden="true">
        <div class="progress-days-spacer"></div>
        <div class="progress-days-grid${isMonthlyView ? " monthly" : ""}">
          ${Array.from({ length: daysBack }, (_, idx) => {
            const d = new Date();
            d.setHours(0, 0, 0, 0);
            d.setDate(d.getDate() - (daysBack - 1 - idx));
            const shortDay = d.toLocaleDateString(locale, {
              weekday: "short",
            });
            const fullDate = d.toLocaleDateString(locale, {
              weekday: "long",
              month: "short",
              day: "numeric",
            });
            return `<span class="progress-day-label${isMonthlyView ? " monthly" : ""}" title="${fullDate}">${shortDay}</span>`;
          }).join("")}
        </div>
      </div>
    `
      : "";

  const prayerRows = PRAYER_NAMES.map((prayer) => {
    const squares = [];
    for (let i = daysBack - 1; i >= 0; i--) {
      const key = getDateKeyDaysAgo(i);
      const prayed = (history[key] || []).includes(prayer);
      squares.push(
        `<span class="progress-square${prayed ? " prayed" : ""}" title="${key}"></span>`,
      );
    }

    return `
      <div class="progress-prayer-row">
        <div class="progress-prayer-name">${getLocalizedPrayerName(prayer)}</div>
        <div class="progress-squares">${squares.join("")}</div>
      </div>
    `;
  }).join("");

  grid.innerHTML = `${headerMarkup}${prayerRows}`;
}

function computeAverageCompletion(history, daysBack) {
  let sum = 0;
  for (let i = 0; i < daysBack; i++) {
    const key = getDateKeyDaysAgo(i);
    const count = new Set(history[key] || []).size;
    sum += Math.round((count / PRAYER_NAMES.length) * 100);
  }
  return Math.round(sum / daysBack);
}

function computeCompleteDays(history, daysBack) {
  let count = 0;
  for (let i = 0; i < daysBack; i++) {
    const key = getDateKeyDaysAgo(i);
    if (new Set(history[key] || []).size === PRAYER_NAMES.length) count++;
  }
  return count;
}

function computeCurrentStreak(history) {
  let latestCompletedDaysAgo = null;
  for (let i = 0; i < 3650; i++) {
    const key = getDateKeyDaysAgo(i);
    if (new Set(history[key] || []).size === PRAYER_NAMES.length) {
      latestCompletedDaysAgo = i;
      break;
    }
  }

  if (latestCompletedDaysAgo === null) return 0;

  let streak = 0;
  for (let i = latestCompletedDaysAgo; i < 3650; i++) {
    const key = getDateKeyDaysAgo(i);
    if (new Set(history[key] || []).size === PRAYER_NAMES.length) streak++;
    else break;
  }
  return streak;
}

function computeBestStreak(history) {
  const keys = Object.keys(history).sort();
  let best = 0;
  let streak = 0;
  let prev = null;

  for (const key of keys) {
    const complete = new Set(history[key] || []).size === PRAYER_NAMES.length;
    if (!complete) {
      streak = 0;
      prev = null;
      continue;
    }

    if (!prev) {
      streak = 1;
    } else {
      const prevDate = new Date(prev);
      const curDate = new Date(key);
      const diffDays = Math.round((curDate - prevDate) / 86400000);
      streak = diffDays === 1 ? streak + 1 : 1;
    }

    prev = key;
    if (streak > best) best = streak;
  }

  return best;
}

function startMascotAnimation() {
  const state = getShopState();
  if (state.equippedOutfit !== "outfit-none") {
    setMainMascotMode(false);
    return;
  }

  const heads = document.querySelectorAll(".mascot-head");
  if (heads.length === 0) return;
  const mascotCircle = document.querySelector(".character-circle.mascot-main");
  const thinkingObj = document.getElementById("thinking-svg-obj");

  if (mascotCircle) mascotCircle.classList.remove("mascot-ready");

  // Show only the thinking head frame.
  heads.forEach((head, index) => {
    head.classList.remove("mascot-head-active");
    head.style.display = index === heads.length - 1 ? "" : "none";
    head.style.opacity = index === heads.length - 1 ? "1" : "";
  });

  const thinkingHead = heads[heads.length - 1];
  thinkingHead.classList.add("mascot-head-active");
  thinkingHead.style.clipPath = "none";

  // Hide neutral base so the thinking pose is fully visible.
  const base = document.querySelector(".mascot-base");
  if (base) base.style.display = "none";

  const revealMascot = () => {
    if (mascotCircle) mascotCircle.classList.add("mascot-ready");
  };

  if (thinkingObj?.contentDocument) {
    revealMascot();
  } else if (thinkingObj) {
    thinkingObj.addEventListener("load", revealMascot, { once: true });
  } else {
    revealMascot();
  }

  startPupilFollow();
}

let celebrateTimer = null;

function scrollToMascotArea() {
  const circle = document.querySelector(".character-circle");
  if (circle) circle.scrollIntoView({ behavior: "smooth", block: "center" });
}

function celebrateMark() {
  // Scroll up to the mascot area
  scrollToMascotArea();

  const circle = document.querySelector(".character-circle");

  // Show celebration emoji
  const emoji = document.createElement("div");
  emoji.className = "celebrate-emoji";
  emoji.textContent = "\uD83C\uDF89";
  if (circle) {
    circle.appendChild(emoji);
  }
  setTimeout(() => emoji.remove(), 2000);
}

function startPupilFollow() {
  startPupilFollowTarget("thinking-svg-obj", ".character-circle.mascot-main");
}

function startPupilFollowTarget(objectId, circleSelector) {
  const obj = document.getElementById(objectId);
  const circle = document.querySelector(circleSelector);
  if (!obj || !circle) return;
  if (obj.dataset.pupilFollowBound === "1") return;
  obj.dataset.pupilFollowBound = "1";

  const init = () => {
    const svgDoc = obj.contentDocument;
    if (!svgDoc) return;
    const pupilL = svgDoc.getElementById("pupil-left");
    const pupilR = svgDoc.getElementById("pupil-right");
    const scleraL = svgDoc.getElementById("sclera-left");
    const scleraR = svgDoc.getElementById("sclera-right");
    if (!pupilL || !pupilR || !scleraL || !scleraR) return;

    // Compute max allowed shift per eye from sclera vs pupil bounding boxes
    function getMaxShift(sclera, pupil) {
      const sb = sclera.getBBox();
      const pb = pupil.getBBox();
      return {
        left: pb.x - sb.x,
        right: sb.x + sb.width - (pb.x + pb.width),
        up: pb.y - sb.y,
        down: sb.y + sb.height - (pb.y + pb.height),
      };
    }

    const limL = getMaxShift(scleraL, pupilL);
    const limR = getMaxShift(scleraR, pupilR);

    document.addEventListener("mousemove", (e) => {
      const rect = circle.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      // Normalize direction, scale to a comfortable follow range
      const maxFollow = 12;
      const nx = (dx / dist) * maxFollow;
      const ny = (dy / dist) * maxFollow;

      // Clamp each eye independently to its sclera bounds
      const lx = Math.max(-limL.left, Math.min(limL.right, nx));
      const ly = Math.max(-limL.up, Math.min(limL.down, ny));
      const rx = Math.max(-limR.left, Math.min(limR.right, nx));
      const ry = Math.max(-limR.up, Math.min(limR.down, ny));

      pupilL.setAttribute("transform", `translate(${lx}, ${ly})`);
      pupilR.setAttribute("transform", `translate(${rx}, ${ry})`);
    });
  };

  if (obj.contentDocument && obj.contentDocument.getElementById("pupil-left")) {
    init();
  } else {
    obj.addEventListener("load", init);
  }
}

async function updateMiniDisplay() {
  // Recalculate prayer times to ensure mini overlay stays in sync
  if (currentLocation && currentCalculationMethod) {
    const miniTitleEl = document.getElementById("mini-title");
    const miniCountEl = document.getElementById("mini-count");

    if (isAthanPlaying && currentAthanPrayerName) {
      if (miniTitleEl) {
        miniTitleEl.textContent = getLocalizedPrayerName(
          currentAthanPrayerName,
        );
      }
      if (miniCountEl) miniCountEl.textContent = `🕌 ${t("now")}`;
      clearMiniCountdown();
    } else {
      const { nextPrayer, nextPrayerTime } = getPrayerTimes(
        currentLocation.latitude,
        currentLocation.longitude,
        currentCalculationMethod,
        currentLocation.timezone,
      );

      if (miniTitleEl) {
        miniTitleEl.textContent = `${getLocalizedPrayerName(nextPrayer)} ${t("after")}`;
      }

      startCountdown(miniCountEl, nextPrayerTime, nextPrayer);
    }
  }

  // Reschedule the next update
  if (miniUpdateTimerId) clearTimeout(miniUpdateTimerId);
  miniUpdateTimerId = setTimeout(() => updateMiniDisplay(), 60000);
}

async function initMini() {
  window.logger.info("Mini window initialized");
  loadLanguagePreferences();
  setupLanguagePreferencesSync();
  loadAudioPreferences();
  setupAudioPreferencesSync();
  setupSalawatStateSync();

  const loc = await getInternetLocation();
  const method = guessCalculationMethod(loc.countryCode);

  // Store location and method for periodic updates
  currentLocation = loc;
  currentCalculationMethod = method;

  const { nextPrayer, nextPrayerTime } = getPrayerTimes(
    loc.latitude,
    loc.longitude,
    method,
    loc.timezone,
  );

  const miniTitleEl = document.getElementById("mini-title");
  if (miniTitleEl) {
    miniTitleEl.textContent = `${getLocalizedPrayerName(nextPrayer)} ${t("after")}`;
  }

  startCountdown(
    document.getElementById("mini-count"),
    nextPrayerTime,
    nextPrayer,
  );

  // Start periodic updates for mini overlay
  if (miniUpdateTimerId) clearTimeout(miniUpdateTimerId);
  miniUpdateTimerId = setTimeout(() => updateMiniDisplay(), 60000);

  document
    .getElementById("btn-open-main")
    .addEventListener("click", async () => {
      await window.electronAPI.showMain();
      await window.electronAPI.toggleMini();
    });

  document
    .getElementById("btn-exit")
    .addEventListener("click", () => window.electronAPI.quitApp());

  document
    .getElementById("btn-mini-toggle-athan")
    ?.addEventListener("click", () => setAthanMuted(!isAthanMuted));

  document
    .getElementById("btn-mini-toggle-salawat")
    ?.addEventListener("click", () => setSalawatMuted(!isSalawatMuted));

  syncAudioToggleUI();
  applyLanguageUI();
  const { active } = readSalawatState();
  applySalawatState(active);
  startSalawatProgressSyncTimer();
}

function updateDates() {
  const now = new Date();

  const gregorianEl = document.getElementById("date-gregorian");
  const hijriEl = document.getElementById("date-hijri");

  if (gregorianEl) {
    gregorianEl.textContent = formatMiladiDate(now);
  }

  if (hijriEl) {
    hijriEl.textContent = formatHijriDate(now);
  }
}

function formatMiladiDate(date) {
  const locale = currentLanguage === LANG_AR ? "ar-EG" : "en-GB";
  const parts = formatCalendarParts(date, locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  if (!parts) {
    const fallback = date.toLocaleDateString(locale, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    return fallback;
  }

  const day = parts.day;
  const month = parts.month;
  const weekday = parts.weekday;

  if (currentLanguage === LANG_AR) {
    return `${weekday}، ${day} ${month}`;
  }

  return `${day} ${month}, ${weekday}`;
}

function formatHijriDate(date) {
  const locale =
    currentLanguage === LANG_AR
      ? "ar-SA-u-ca-islamic-umalqura"
      : "en-US-u-ca-islamic-umalqura";
  const parts = formatCalendarParts(date, locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  if (parts) {
    const day = parts.day;
    const month = parts.month;
    const year = parts.year;

    if (currentLanguage === LANG_AR) {
      return `${day} ${month} ${year}`;
    }

    return `${day} ${month}, ${year}`;
  }

  return toHijri(date, { compact: true });
}

function formatCalendarParts(date, locale, options) {
  try {
    const parts = new Intl.DateTimeFormat(locale, options).formatToParts(date);
    return {
      day: parts.find((part) => part.type === "day")?.value || "",
      month: parts.find((part) => part.type === "month")?.value || "",
      weekday: parts.find((part) => part.type === "weekday")?.value || "",
      year: parts.find((part) => part.type === "year")?.value || "",
    };
  } catch {
    return null;
  }
}

function toHijri(date, options = {}) {
  const { compact = false } = options;
  // Simple approximation - for production use a proper Hijri calendar library
  const gregorianYear = date.getFullYear();
  const gregorianMonthIndex = date.getMonth();
  const gregorianDay = date.getDate();

  // Approximate conversion (622 years difference)
  const hijriYear = Math.floor(gregorianYear - 621.5643);

  const hijriMonthsEn = [
    "Muharram",
    "Safar",
    "Rabi al-Awwal",
    "Rabi al-Thani",
    "Jumada al-Awwal",
    "Jumada al-Thani",
    "Rajab",
    "Shaban",
    "Ramadan",
    "Shawwal",
    "Dhu al-Qadah",
    "Dhu al-Hijjah",
  ];

  const hijriMonthsAr = [
    "محرم",
    "صفر",
    "ربيع الأول",
    "ربيع الآخر",
    "جمادى الأولى",
    "جمادى الآخرة",
    "رجب",
    "شعبان",
    "رمضان",
    "شوال",
    "ذو القعدة",
    "ذو الحجة",
  ];

  // Use current Gregorian month as approximation.
  const hijriMonths =
    currentLanguage === LANG_AR ? hijriMonthsAr : hijriMonthsEn;
  const hijriMonth = hijriMonths[gregorianMonthIndex];

  const dayLabel =
    currentLanguage === LANG_AR
      ? new Intl.NumberFormat("ar").format(gregorianDay)
      : String(gregorianDay);
  const yearLabel =
    currentLanguage === LANG_AR
      ? new Intl.NumberFormat("ar").format(hijriYear)
      : String(hijriYear);

  if (compact) {
    if (currentLanguage === LANG_AR) {
      return `${dayLabel}، ${hijriMonth}`;
    }
    return `${dayLabel}, ${hijriMonth}`;
  }

  return `${dayLabel} ${hijriMonth} ${yearLabel}`;
}

function updateNextPrayer(prayerName, prayerTime) {
  let nextName = prayerName;
  let nextTime = prayerTime;

  // Always recompute from current location/method so the countdown never goes stale.
  if (currentLocation && currentCalculationMethod) {
    const next = getPrayerTimes(
      currentLocation.latitude,
      currentLocation.longitude,
      currentCalculationMethod,
      currentLocation.timezone,
    );
    currentPrayerTimes = next.times;
    nextName = next.nextPrayer;
    nextTime = next.nextPrayerTime;
  }

  const now = new Date();
  const rawDiff = nextTime instanceof Date ? nextTime - now : 0;
  const diff = Math.max(0, rawDiff);

  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);

  const nextPrayerNameEl = document.getElementById("next-prayer-name");
  const nextPrayerTimeEl = document.getElementById("next-prayer-time");
  if (nextPrayerNameEl) {
    nextPrayerNameEl.textContent = getLocalizedPrayerName(nextName || "--");
  }
  if (nextPrayerTimeEl) {
    nextPrayerTimeEl.textContent =
      currentLanguage === LANG_AR
        ? hours > 0
          ? `${hours}س ${minutes}د`
          : `${minutes}د`
        : hours > 0
          ? `${hours}h ${minutes}m`
          : `${minutes}m`;
  }

  // Keep a single timer instance to avoid stacking updates.
  if (nextPrayerTimerId) clearTimeout(nextPrayerTimerId);
  nextPrayerTimerId = setTimeout(() => updateNextPrayer(), 60000);
}

function populateCarousel(times, nextPrayer) {
  const prayerKeys = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
  prayerKeys.forEach((key) => {
    const el = document.getElementById(`carousel-${key.toLowerCase()}`);
    if (el) el.textContent = formatTime(times[key]);

    const nameEl = document.querySelector(
      `#carousel-data .carousel-card[data-prayer="${key}"] .carousel-card-name`,
    );
    if (nameEl) nameEl.textContent = getLocalizedPrayerName(key);
  });
  // Highlight the next prayer card
  const cards = document.querySelectorAll("#carousel-data .carousel-card");
  cards.forEach((card) => {
    card.classList.toggle("active", card.dataset.prayer === nextPrayer);
  });
}

function initCarousel() {
  const prayerKeys = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
  const dataContainer = document.getElementById("carousel-data");
  const slotLeft = document.getElementById("carousel-slot-left");
  const slotRight = document.getElementById("carousel-slot-right");
  const prevBtn = document.getElementById("carousel-prev");
  const nextBtn = document.getElementById("carousel-next");
  if (!dataContainer || !slotLeft || !slotRight || !prevBtn || !nextBtn) return;

  const cards = Array.from(dataContainer.querySelectorAll(".carousel-card"));
  let currentIndex = 0; // left card index; right card = currentIndex + 1

  function render() {
    slotLeft.innerHTML = "";
    slotRight.innerHTML = "";
    const primaryCard = cards[currentIndex].cloneNode(true);
    const secondaryCard =
      currentIndex + 1 < cards.length
        ? cards[currentIndex + 1].cloneNode(true)
        : null;

    // In Arabic mode, keep arrows unchanged but display sequence from right to left.
    if (currentLanguage === LANG_AR) {
      slotRight.appendChild(primaryCard);
      if (secondaryCard) slotLeft.appendChild(secondaryCard);
    } else {
      slotLeft.appendChild(primaryCard);
      if (secondaryCard) slotRight.appendChild(secondaryCard);
    }
  }

  rerenderCarousel = render;

  const moveBackward = () => {
    if (currentIndex > 0) {
      currentIndex--;
      render();
    }
  };

  const moveForward = () => {
    if (currentIndex + 1 < cards.length - 1) {
      currentIndex++;
      render();
    }
  };

  prevBtn.addEventListener("click", () => {
    // Keep arrow icon direction unchanged; only swap behavior for Arabic UX.
    if (currentLanguage === LANG_AR) {
      moveForward();
      return;
    }
    moveBackward();
  });

  nextBtn.addEventListener("click", () => {
    if (currentLanguage === LANG_AR) {
      moveBackward();
      return;
    }
    moveForward();
  });

  // Start centered on next prayer if possible
  const nextActive = cards.findIndex((c) => c.classList.contains("active"));
  if (nextActive >= 0) {
    currentIndex = Math.max(0, Math.min(nextActive, cards.length - 2));
  }

  render();
}

function renderPrayerList(times) {
  const prayerKeys = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
  const markedPrayers = getMarkedPrayers();
  const markedSunnah = getMarkedSunnah();
  const now = new Date();

  const prayerListEl = document.getElementById("prayer-list");
  prayerListEl.innerHTML = "";

  prayerKeys.forEach((prayer, idx) => {
    const prayerTime = times[prayer];
    const isPast = prayerTime < now;
    const isMarked = markedPrayers.includes(prayer);
    const nextPrayerKey = prayerKeys[idx + 1];
    const nextPrayerTime = nextPrayerKey ? times[nextPrayerKey] : null;
    const isWithinUnmarkWindow = !nextPrayerTime || nextPrayerTime > now;
    const canUnmarkPrayer = isMarked && isWithinUnmarkWindow;
    const sunnahs = SUNNAH_DATA[prayer] || [];
    const beforeSunnahs = sunnahs.filter((s) => s.position === "before");
    const afterSunnahs = sunnahs.filter((s) => s.position === "after");

    // Render "before" sunnah sub-items
    beforeSunnahs.forEach((s) => {
      prayerListEl.appendChild(
        buildSunnahItem(s, isPast, isWithinUnmarkWindow, markedSunnah, times),
      );
    });

    // Render main prayer item
    const prayerItem = document.createElement("div");
    prayerItem.className = "prayer-item";
    prayerItem.setAttribute("data-prayer", prayer.toLowerCase());

    prayerItem.innerHTML = `
      <div class="prayer-checkbox ${isMarked ? "checked" : ""}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      </div>
      <div class="prayer-info">
        <div class="prayer-name">${getLocalizedPrayerName(prayer)}</div>
        <div class="prayer-time">${formatTime(prayerTime)}</div>
      </div>
      <div class="prayer-action">
        <button class="why-btn" aria-label="Why this prayer?">
          <img
            src="./icons/info.svg"
            alt=""
            aria-hidden="true"
            class="why-btn-icon"
          />
        </button>
      </div>
    `;

    prayerListEl.appendChild(prayerItem);

    // Why? button shows explanation popup
    const whyBtn = prayerItem.querySelector(".why-btn");
    if (whyBtn) {
      whyBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        showWhyPopup(getLocalizedPrayerWhy(prayer), whyBtn);
      });
    }

    const togglePrayer = () => {
      if (isMarked && canUnmarkPrayer) {
        unmarkPrayer(prayer);
      } else if (!isMarked) {
        markPrayer(prayer);
        celebrateMark();
      } else {
        return;
      }
      renderPrayerList(times);
      updateProgress({ playSoundOnReward: true });
    };

    const checkboxEl = prayerItem.querySelector(".prayer-checkbox");
    if (checkboxEl) {
      checkboxEl.addEventListener("click", (event) => {
        event.stopPropagation();
        togglePrayer();
      });
    }

    // Click on the card to toggle mark/unmark
    prayerItem.style.cursor = "pointer";
    prayerItem.addEventListener("click", (event) => {
      if (event.target.closest(".why-btn")) return;
      togglePrayer();
    });

    // Render "after" sunnah sub-items
    afterSunnahs.forEach((s) => {
      prayerListEl.appendChild(
        buildSunnahItem(s, isPast, isWithinUnmarkWindow, markedSunnah, times),
      );
    });
  });
}

function localizeSunnahLabel(label) {
  if (currentLanguage !== LANG_AR) return label;

  const exactMap = {
    "2 Rak'ah before": "ركعتان قبل الصلاة",
    "2 Rak'ah after": "ركعتان بعد الصلاة",
    "4 Rak'ah before": "أربع ركعات قبل الصلاة",
    "Sunrise (Ishraq)": "الشروق (الإشراق)",
  };

  if (exactMap[label]) return exactMap[label];

  return label
    .replace("2 Rak'ah", "ركعتان")
    .replace("4 Rak'ah", "أربع ركعات")
    .replace("before", "قبل الصلاة")
    .replace("after", "بعد الصلاة");
}

function showWhyPopup(text, anchorBtn) {
  const parentItem = anchorBtn.closest(".prayer-item, .sunnah-item");

  // If this button's popup is already open, collapse it
  const existing = parentItem && parentItem.nextElementSibling;
  if (existing && existing.classList.contains("why-popup")) {
    existing.remove();
    return;
  }

  // Close any other open popup
  const other = document.querySelector(".why-popup");
  if (other) other.remove();

  if (!text || !parentItem) return;

  const popup = document.createElement("div");
  popup.className = "why-popup";
  popup.textContent = text;
  parentItem.after(popup);

  // Close on click outside
  const closeHandler = (e) => {
    if (!popup.contains(e.target) && e.target !== anchorBtn) {
      popup.remove();
      document.removeEventListener("click", closeHandler);
    }
  };
  setTimeout(() => document.addEventListener("click", closeHandler), 0);
}

function buildSunnahItem(s, isPast, isWithinUnmarkWindow, markedSunnah, times) {
  const isMarked = markedSunnah.includes(s.id);
  const labelText = localizeSunnahLabel(s.label);
  const item = document.createElement("div");
  item.className = "sunnah-item";

  item.innerHTML = `
    <div class="sunnah-checkbox ${isMarked ? "checked" : ""}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
    </div>
    <div class="sunnah-info">
      <div class="sunnah-label">${labelText}${s.timeKey && times[s.timeKey] ? " · " + formatTime(times[s.timeKey]) : ""}</div>
    </div>
    <div class="sunnah-action">
      <button class="why-btn" aria-label="Why this sunnah?">
        <img
          src="./icons/info.svg"
          alt=""
          aria-hidden="true"
          class="why-btn-icon"
        />
      </button>
    </div>
  `;

  // Why? button shows explanation popup
  const whyBtn = item.querySelector(".why-btn");
  if (whyBtn) {
    whyBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      showWhyPopup(getLocalizedSunnahWhy(s), whyBtn);
    });
  }

  const toggleSunnah = () => {
    if (isMarked && isWithinUnmarkWindow) {
      unmarkSunnah(s.id);
    } else if (!isMarked) {
      markSunnah(s.id);
      celebrateMark();
    } else {
      return;
    }
    renderPrayerList(times);
    updateProgress({ playSoundOnReward: true });
  };

  const checkboxEl = item.querySelector(".sunnah-checkbox");
  if (checkboxEl) {
    checkboxEl.addEventListener("click", (event) => {
      event.stopPropagation();
      toggleSunnah();
    });
  }

  // Click on the sunnah card to toggle mark/unmark
  item.style.cursor = "pointer";
  item.addEventListener("click", (event) => {
    if (event.target.closest(".why-btn")) return;
    toggleSunnah();
  });

  return item;
}

function getMarkedPrayers() {
  const today = new Date().toDateString();
  const stored = localStorage.getItem(STORAGE_KEY);

  if (!stored) return [];

  try {
    const data = JSON.parse(stored);
    // Reset if it's a new day
    if (data.date !== today) {
      localStorage.removeItem(STORAGE_KEY);
      return [];
    }
    return data.prayers || [];
  } catch {
    return [];
  }
}

function markPrayer(prayerName) {
  const today = new Date().toDateString();
  const markedPrayers = getMarkedPrayers();

  if (!markedPrayers.includes(prayerName)) {
    markedPrayers.push(prayerName);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        date: today,
        prayers: markedPrayers,
      }),
    );
    syncTodayHistory();
    triggerMascotReaction(true);
  }
}

function playCoinRewardSound() {
  try {
    coinRewardAudio.currentTime = 0;
    coinRewardAudio.play().catch((err) => {
      window.logger.warn("Failed to play coin reward sound", err);
    });
  } catch (err) {
    window.logger.warn("Coin reward sound unavailable", err);
  }
}

function unmarkPrayer(prayerName) {
  const today = new Date().toDateString();
  const markedPrayers = getMarkedPrayers().filter((p) => p !== prayerName);
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ date: today, prayers: markedPrayers }),
  );
  scrollToMascotArea();
  syncTodayHistory();
  triggerMascotReaction(false);
}

function getMarkedSunnah() {
  const today = new Date().toDateString();
  const stored = localStorage.getItem(SUNNAH_STORAGE_KEY);
  if (!stored) return [];
  try {
    const data = JSON.parse(stored);
    if (data.date !== today) {
      localStorage.removeItem(SUNNAH_STORAGE_KEY);
      return [];
    }
    return data.items || [];
  } catch {
    return [];
  }
}

function markSunnah(sunnahId) {
  const today = new Date().toDateString();
  const marked = getMarkedSunnah();
  if (!marked.includes(sunnahId)) {
    marked.push(sunnahId);
    localStorage.setItem(
      SUNNAH_STORAGE_KEY,
      JSON.stringify({ date: today, items: marked }),
    );
    triggerMascotReaction(true);
  }
}

function unmarkSunnah(sunnahId) {
  const today = new Date().toDateString();
  const marked = getMarkedSunnah().filter((id) => id !== sunnahId);
  localStorage.setItem(
    SUNNAH_STORAGE_KEY,
    JSON.stringify({ date: today, items: marked }),
  );
  scrollToMascotArea();
  triggerMascotReaction(false);
}

function updateProgress(options = {}) {
  const { playSoundOnReward = false } = options;
  const markedPrayers = getMarkedPrayers();
  const markedSunnah = getMarkedSunnah();
  const todayKey = getDateKey();
  const totalPrayers = 5; // Fajr, Dhuhr, Asr, Maghrib, Isha
  const percentage = Math.round((markedPrayers.length / totalPrayers) * 100);

  const prevWallet = getShopState().wallet;

  const updatedShopState = awardCoinsForProgress(
    todayKey,
    markedPrayers.length,
    markedSunnah.length,
  );
  queueShopStateSync();
  const walletDelta = Math.max(0, updatedShopState.wallet - prevWallet);

  if (playSoundOnReward && walletDelta > 0) {
    playCoinRewardSound();
  }

  const walletEl = document.getElementById("shop-wallet");
  if (walletEl)
    walletEl.textContent = formatShopBalance(updatedShopState.wallet);

  const pointsBadgeEl = document.getElementById("points-count");
  const dailySummary = getDailyRewardSummary(todayKey);
  if (pointsBadgeEl) {
    pointsBadgeEl.textContent = String(dailySummary.earnedCoins);
  }

  const progressRingFill = document.getElementById("progress-ring-fill");
  if (progressRingFill) {
    const radius = Number(progressRingFill.getAttribute("r")) || 162;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference * (1 - percentage / 100);
    progressRingFill.style.strokeDasharray = `${circumference}`;
    progressRingFill.style.strokeDashoffset = `${offset}`;
  }

  // Update progress bar
  const progressFill = document.getElementById("progress-fill");
  if (progressFill) {
    progressFill.style.width = `${percentage}%`;
  }

  // Update progress text
  const progressText = document.getElementById("progress-text");
  if (progressText) {
    progressText.textContent = `${percentage}% ${t("progressCompleteToday")}`;
  }

  // Update prayer count
  const prayerCount = document.getElementById("prayer-count");
  if (prayerCount) {
    prayerCount.textContent = `${markedPrayers.length}/${totalPrayers}`;
  }

  queueDailyProgressSync();
}

function clearMiniCountdown() {
  if (miniCountdownIntervalId) {
    clearInterval(miniCountdownIntervalId);
    miniCountdownIntervalId = null;
  }
}

function startCountdown(el, target, prayerName = null) {
  if (!el || !(target instanceof Date) || Number.isNaN(target.getTime()))
    return;
  clearMiniCountdown();

  let athanPlayed = false;

  const update = () => {
    const diff = target - new Date();

    // Play athan when prayer time arrives (within 1 second window)
    if (diff <= 0 && diff > -1000 && !athanPlayed) {
      athanPlayed = true;
      playAthan(prayerName, target);
    }

    if (diff <= 0) return (el.textContent = `🕌 ${t("now")}`);

    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    el.textContent = `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };
  update();
  miniCountdownIntervalId = setInterval(update, 1000);
}

// Play athan sound
function playAthan(prayerName = null, prayerTime = null) {
  window.logger.info(`Playing Athan${prayerName ? ` for ${prayerName}` : ""}`);

  // Athan always has playback priority over salawat.
  if (isSalawatPlaying || (!salawatAudio.paused && !salawatAudio.ended)) {
    salawatAudio.pause();
    salawatAudio.currentTime = 0;
    resumeAzkarAfterSalawat();
  }

  shouldPlayJumuahAfterCurrentAthan = shouldChainJumuahAfterAthan(
    prayerName,
    prayerTime,
  );

  isAthanPlaying = true;
  currentAthanPrayerName = prayerName || currentAthanPrayerName;
  athanAudio.currentTime = 0;
  if (isMini) updateMiniDisplay();
  athanAudio.play().catch((err) => {
    isAthanPlaying = false;
    currentAthanPrayerName = null;
    shouldPlayJumuahAfterCurrentAthan = false;
    window.logger.error("Failed to play athan:", err);
  });
}

athanAudio.addEventListener("ended", () => {
  isAthanPlaying = false;
  currentAthanPrayerName = null;
  if (isMini) updateMiniDisplay();

  if (!shouldPlayJumuahAfterCurrentAthan) return;
  shouldPlayJumuahAfterCurrentAthan = false;
  playJumuahReminderAfterAthan();
});

athanAudio.addEventListener("pause", () => {
  if (athanAudio.ended || athanAudio.currentTime === 0) {
    isAthanPlaying = false;
    currentAthanPrayerName = null;
    shouldPlayJumuahAfterCurrentAthan = false;
    if (isMini) updateMiniDisplay();
  }
});

function clearAthanSchedule() {
  athanTimeoutIds.forEach((id) => clearTimeout(id));
  athanTimeoutIds = [];
}

// Schedule athan for all prayer times (excluding Sunrise)
function scheduleAthanForAllPrayers(times) {
  clearAthanSchedule();

  const prayerKeys = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
  const now = new Date();

  prayerKeys.forEach((prayer) => {
    const prayerTime = times[prayer];
    if (!prayerTime) return;

    const delay = prayerTime - now;
    if (delay > 0) {
      const timeoutId = setTimeout(() => {
        window.logger.info(`Athan time for ${prayer}`);
        playAthan(prayer, prayerTime);
      }, delay);
      athanTimeoutIds.push(timeoutId);
      return;
    }

    // If app startup finishes a little after prayer time, still play once.
    if (delay >= -ATHAN_STARTUP_GRACE_MS) {
      window.logger.info(
        `Athan within startup grace for ${prayer} (${Math.abs(Math.round(delay / 1000))}s late)`,
      );
      playAthan(prayer, prayerTime);
    }
  });
}

function startAthanDailyRescheduler(loc, method) {
  if (athanDateWatcherId) {
    clearInterval(athanDateWatcherId);
    athanDateWatcherId = null;
  }

  let lastDateKey = getDateKey();
  athanDateWatcherId = setInterval(() => {
    const currentDateKey = getDateKey();
    if (currentDateKey === lastDateKey) return;

    lastDateKey = currentDateKey;
    const { times, nextPrayer, nextPrayerTime } = getPrayerTimes(
      loc.latitude,
      loc.longitude,
      method,
      loc.timezone,
    );
    currentPrayerTimes = times;

    window.logger.info("Day changed - refreshing prayer schedule");
    updateDates();
    updateNextPrayer(nextPrayer, nextPrayerTime);
    renderPrayerList(times);
    populateCarousel(times, nextPrayer);
    scheduleAthanForAllPrayers(times);
  }, 30000);
}
