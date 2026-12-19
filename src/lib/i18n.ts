import { ref, watchEffect } from 'vue'

export type Lang = 'en' | 'bn'

const KEY = 'dhaka-air-lang'
const initial = (): Lang => {
  try {
    const v = localStorage.getItem(KEY)
    if (v === 'en' || v === 'bn') return v
  } catch {
    /* private mode */
  }
  return navigator.language?.toLowerCase().startsWith('bn') ? 'bn' : 'en'
}

export const lang = ref<Lang>(initial())

watchEffect(() => {
  document.documentElement.lang = lang.value
  try {
    localStorage.setItem(KEY, lang.value)
  } catch {
    /* ignore */
  }
})

const en = {
  appName: 'Dhaka Air',
  tagline: 'Air, weather and a ride score for Dhaka',
  'nav.now': 'Now',
  'nav.forecast': 'Forecast',
  'nav.history': 'History',
  'nav.areas': 'Areas',
  'nav.about': 'About',
  area: 'Area',
  updated: 'Updated',
  minutesAgo: '{n} min ago',
  hoursAgo: '{n} h ago',
  justNow: 'just now',
  loading: 'Loading…',
  error: 'Could not load data.',
  retry: 'Retry',
  noData: 'No data yet. The first hourly fetch fills this in.',
  modelled: 'Modelled data, not street-level sensors',
  modelledLong:
    'Air quality comes from the global CAMS atmospheric model via Open-Meteo. The model grid is coarse (kilometres, not streets), so nearby neighbourhoods get the same or very similar values. Treat it as a city-wide picture, not a reading from your street.',
  daylightOnly: 'Show daylight hours only',
  noDaylightHours: 'No daylight hours in this forecast.',
  usAqi: 'US AQI',
  mainPollutant: 'Main pollutant',
  pollutants: 'Pollutants',
  pmWindow: 'PM · 24 h average',
  aqiNote: 'US AQI from Open-Meteo (PM uses a 24 h average)',
  'cat.good': 'Good',
  'cat.moderate': 'Moderate',
  'cat.usg': 'Unhealthy for sensitive groups',
  'cat.unhealthy': 'Unhealthy',
  'cat.very-unhealthy': 'Very unhealthy',
  'cat.hazardous': 'Hazardous',
  'health.good': 'Air is clean. Enjoy the ride.',
  'health.moderate': 'Acceptable. Unusually sensitive people should limit long outdoor exposure.',
  'health.usg': 'Sensitive groups (asthma, heart disease, children, older adults) should cut long outdoor exertion. Riders: wear a mask.',
  'health.unhealthy': 'Everyone may feel effects. Wear an N95 and keep rides short.',
  'health.very-unhealthy': 'Health alert. Skip non-essential rides; wear an N95 if you must go.',
  'health.hazardous': 'Emergency conditions. Stay indoors if you can.',
  shouldRide: 'Should I ride today?',
  rideScore: 'Ride score',
  rideNow: 'Right now',
  'verdict.great': 'Great',
  'verdict.ok': 'OK',
  'verdict.mask': 'Mask up',
  'verdict.caution': 'Caution',
  'verdict.avoid': 'Avoid',
  'verdictMsg.great': 'Good conditions for a ride.',
  'verdictMsg.ok': 'Fine for a ride, with small drawbacks.',
  'verdictMsg.mask': 'The air is the problem. Ride with an N95.',
  'verdictMsg.caution': 'Ride carefully: the weather is against you.',
  'verdictMsg.avoid': 'Avoid riding if you can.',
  mask: 'N95 mask recommended',
  noMask: 'No mask needed for air quality',
  breakdown: 'Score breakdown',
  howScored: 'How it is scored',
  points: 'pts',
  'factor.air': 'Air (PM2.5)',
  'factor.rain': 'Rain',
  'factor.heat': 'Heat',
  'factor.wind': 'Wind gusts',
  'factor.visibility': 'Visibility',
  'factor.uv': 'UV',
  'factor.night': 'Night',
  'factorDesc.air': 'AQI {v} from PM2.5 {x} µg/m³ this hour',
  'factorDesc.rain': '{v}% chance · {x} mm',
  'factorDesc.heat': 'Feels like {v}°C',
  'factorDesc.wind': 'Gusts {v} km/h',
  'factorDesc.visibility': '{v} km',
  'factorDesc.uv': 'UV index {v}',
  'factorDesc.night': 'Dark: harder to see and be seen',
  'factorDesc.day': 'Daylight',
  bestWindows: 'Best riding windows',
  bestWindowsSub: 'Next 48 hours · quiet hours 23:00–05:00 skipped',
  noWindows: 'No good window in the next 48 hours.',
  'planner.timezone': 'Enter your availability in Dhaka time (UTC+6).',
  'planner.from': 'Free from',
  'planner.to': 'Free until',
  'planner.duration': 'Ride duration (minutes)',
  'planner.find': 'Find rides',
  'planner.reset': 'Reset',
  'planner.invalid': 'Enter an end time after the start.',
  'planner.ranked': 'Ranked by average forecast score over your ride.',
  'planner.empty': 'No ride of that length fits your availability and the forecast.',
  'planner.drivers': 'Average points off:',
  'planner.noPenalties': 'No forecast penalties for this window.',
  avg: 'avg',
  today: 'Today',
  rushOverlap: 'Typical rush hour',
  weather: 'Weather',
  feelsLike: 'Feels like',
  humidity: 'Humidity',
  rainChance: 'Rain chance',
  rain: 'Rain',
  wind: 'Wind',
  gusts: 'gusts',
  uv: 'UV',
  visibility: 'Visibility',
  sunrise: 'Sunrise',
  sunset: 'Sunset',
  next48: 'Next 48 hours',
  forecastMissing: 'A dash means no forecast value was provided.',
  seeForecast: 'Full forecast',
  share: 'Share',
  shareTitle: 'Share today',
  download: 'Download PNG',
  copyText: 'Copy text',
  copied: 'Copied',
  close: 'Close',
  todayIn: 'Today in Dhaka',
  station: 'Measured station',
  stationNote: 'A real sensor reading for comparison',
  bestHour: 'Best hour',
  worstHour: 'Worst hour',
  hour: 'Hour',
  temp: 'Temp',
  score: 'Score',
  typicalRush: 'Typical rush hours (not live)',
  rushNote:
    'There is no free live traffic feed for Dhaka, so this is a static guide to commonly known peaks: Sun–Thu 08–11 and 17–21, lighter on Saturday evening, quiet on Friday. Real traffic varies.',
  'wcode.clear': 'Clear',
  'wcode.mostly-clear': 'Mostly clear',
  'wcode.partly': 'Partly cloudy',
  'wcode.overcast': 'Overcast',
  'wcode.fog': 'Fog',
  'wcode.drizzle': 'Drizzle',
  'wcode.rain': 'Rain',
  'wcode.heavy-rain': 'Heavy rain',
  'wcode.showers': 'Showers',
  'wcode.storm': 'Thunderstorm',
  'wcode.unknown': '—',
  history: 'History',
  historySub: 'Daily average US AQI, from readings stored every hour',
  days: '{n} days',
  average: 'Average',
  worstDay: 'Worst day',
  bestDay: 'Best day',
  unhealthyDays: 'Unhealthy days',
  unhealthyDaysSub: 'daily avg above 150',
  calendar: 'Calendar',
  dailyAvg: 'Daily average',
  typicalDay: 'Typical day',
  typicalDaySub: 'Average AQI by hour of day',
  historyFrom: 'Stored since {d}. The first run seeds about three months of past model data from Open-Meteo.',
  compare: 'Compare areas',
  compareSub: 'Current hour, modelled at each neighbourhood centre',
  table: 'Table',
  map: 'Map',
  todayMax: 'Today max',
  gridNote:
    'Each neighbourhood is modelled at its centre point, but the air-quality model is coarse, so nearby areas show the same or very similar numbers. Small differences here are model interpolation, not measured street-level differences.',
  madeBy: 'Made by',
  dataBy: 'Data',
  install: 'Install app',
  lang: 'বাংলা',
  theme: 'Theme',
}

type Key = keyof typeof en

const bn: Partial<Record<Key, string>> = {
  appName: 'ঢাকা এয়ার',
  tagline: 'ঢাকার বাতাস, আবহাওয়া আর রাইড স্কোর',
  'nav.now': 'এখন',
  'nav.forecast': 'পূর্বাভাস',
  'nav.history': 'ইতিহাস',
  'nav.areas': 'এলাকা',
  'nav.about': 'বিস্তারিত',
  area: 'এলাকা',
  updated: 'হালনাগাদ',
  minutesAgo: '{n} মিনিট আগে',
  hoursAgo: '{n} ঘণ্টা আগে',
  justNow: 'এইমাত্র',
  loading: 'লোড হচ্ছে…',
  error: 'ডেটা আনা যায়নি।',
  retry: 'আবার চেষ্টা',
  noData: 'এখনো ডেটা নেই। প্রথম ঘণ্টার আপডেটে চলে আসবে।',
  modelled: 'মডেলভিত্তিক ডেটা, রাস্তার সেন্সর নয়',
  modelledLong:
    'বায়ুমান Open-Meteo-র মাধ্যমে বৈশ্বিক CAMS বায়ুমণ্ডলীয় মডেল থেকে আসে। মডেলের গ্রিড মোটা দাগের (রাস্তা নয়, কয়েক কিলোমিটার), তাই আশপাশের এলাকায় একই বা প্রায় একই মান দেখায়। এটাকে পুরো শহরের চিত্র হিসেবে দেখুন, আপনার রাস্তার মাপা মান হিসেবে নয়।',
  usAqi: 'US AQI',
  mainPollutant: 'প্রধান দূষক',
  pollutants: 'দূষক',
  pmWindow: 'পিএম · ২৪ ঘণ্টার গড়',
  daylightOnly: 'শুধু দিনের আলোর সময় দেখান',
  noDaylightHours: 'এই পূর্বাভাসে দিনের আলোর কোনো সময় নেই।',
  aqiNote: 'Open-Meteo-র US AQI (PM-এর জন্য ২৪ ঘণ্টার গড়)',
  'cat.good': 'ভালো',
  'cat.moderate': 'মাঝারি',
  'cat.usg': 'সংবেদনশীলদের জন্য অস্বাস্থ্যকর',
  'cat.unhealthy': 'অস্বাস্থ্যকর',
  'cat.very-unhealthy': 'খুবই অস্বাস্থ্যকর',
  'cat.hazardous': 'বিপজ্জনক',
  'health.good': 'বাতাস পরিষ্কার। নিশ্চিন্তে চালান।',
  'health.moderate': 'গ্রহণযোগ্য। অতি সংবেদনশীলরা দীর্ঘ সময় বাইরে থাকা কমান।',
  'health.usg': 'সংবেদনশীলরা (হাঁপানি, হৃদরোগী, শিশু, বয়স্ক) বাইরে দীর্ঘ পরিশ্রম কমান। রাইডাররা মাস্ক পরুন।',
  'health.unhealthy': 'সবার ওপর প্রভাব পড়তে পারে। N95 মাস্ক পরুন, রাইড ছোট রাখুন।',
  'health.very-unhealthy': 'স্বাস্থ্য সতর্কতা। জরুরি না হলে রাইড এড়িয়ে চলুন; বেরোলে N95 পরুন।',
  'health.hazardous': 'জরুরি অবস্থা। সম্ভব হলে ঘরে থাকুন।',
  shouldRide: 'আজ কি বাইক চালাব?',
  rideScore: 'রাইড স্কোর',
  rideNow: 'এই মুহূর্তে',
  'verdict.great': 'দারুণ',
  'verdict.ok': 'চলবে',
  'verdict.mask': 'মাস্ক পরুন',
  'verdict.caution': 'সাবধানে',
  'verdict.avoid': 'এড়িয়ে চলুন',
  'verdictMsg.great': 'রাইডের জন্য ভালো সময়।',
  'verdictMsg.ok': 'রাইড করা যায়, ছোটখাটো অসুবিধা আছে।',
  'verdictMsg.mask': 'সমস্যা বাতাসে। N95 পরে চালান।',
  'verdictMsg.caution': 'সাবধানে চালান: আবহাওয়া অনুকূলে নেই।',
  'verdictMsg.avoid': 'সম্ভব হলে আজ বাইক চালানো এড়িয়ে চলুন।',
  mask: 'N95 মাস্ক পরার পরামর্শ',
  noMask: 'বায়ুমানের জন্য মাস্ক লাগবে না',
  breakdown: 'স্কোরের হিসাব',
  howScored: 'কীভাবে হিসাব হয়',
  points: 'পয়েন্ট',
  'factor.air': 'বাতাস (PM2.5)',
  'factor.rain': 'বৃষ্টি',
  'factor.heat': 'গরম',
  'factor.wind': 'দমকা হাওয়া',
  'factor.visibility': 'দৃশ্যমানতা',
  'factor.uv': 'ইউভি',
  'factor.night': 'রাত',
  'factorDesc.air': 'এই ঘণ্টায় PM2.5 {x} µg/m³ থেকে AQI {v}',
  'factorDesc.rain': '{v}% সম্ভাবনা · {x} মিমি',
  'factorDesc.heat': 'অনুভূত {v}°C',
  'factorDesc.wind': 'দমকা {v} কিমি/ঘ',
  'factorDesc.visibility': '{v} কিমি',
  'factorDesc.uv': 'ইউভি সূচক {v}',
  'factorDesc.night': 'অন্ধকার: দেখা ও দেখা যাওয়া কঠিন',
  'factorDesc.day': 'দিনের আলো',
  bestWindows: 'রাইডের সেরা সময়',
  bestWindowsSub: 'পরের ৪৮ ঘণ্টা · রাত ১১টা–ভোর ৫টা বাদ',
  noWindows: 'পরের ৪৮ ঘণ্টায় ভালো সময় নেই।',
  'planner.timezone': 'ঢাকার সময়ে (UTC+6) আপনার অবসর সময় দিন।',
  'planner.from': 'অবসর শুরু',
  'planner.to': 'অবসর শেষ',
  'planner.duration': 'রাইডের দৈর্ঘ্য (মিনিট)',
  'planner.find': 'রাইডের সময় খুঁজুন',
  'planner.reset': 'রিসেট',
  'planner.invalid': 'শেষের সময় শুরুর সময়ের পরে দিন।',
  'planner.ranked': 'পুরো রাইডের গড় পূর্বাভাস স্কোর অনুযায়ী সাজানো।',
  'planner.empty': 'আপনার অবসর ও পূর্বাভাসের মধ্যে এই দৈর্ঘ্যের কোনো রাইড সম্ভব নয়।',
  'planner.drivers': 'গড়ে কাটা পয়েন্ট:',
  'planner.noPenalties': 'এই সময়ে পূর্বাভাসের জন্য কোনো পয়েন্ট কাটা হয়নি।',
  avg: 'গড়',
  today: 'আজ',
  rushOverlap: 'সাধারণত ভিড়ের সময়',
  weather: 'আবহাওয়া',
  feelsLike: 'অনুভূত',
  humidity: 'আর্দ্রতা',
  rainChance: 'বৃষ্টির সম্ভাবনা',
  rain: 'বৃষ্টি',
  wind: 'বাতাস',
  gusts: 'দমকা',
  uv: 'ইউভি',
  visibility: 'দৃশ্যমানতা',
  sunrise: 'সূর্যোদয়',
  sunset: 'সূর্যাস্ত',
  next48: 'পরের ৪৮ ঘণ্টা',
  forecastMissing: 'ড্যাশ মানে পূর্বাভাসে এই মানটি দেওয়া হয়নি।',
  seeForecast: 'পূর্ণ পূর্বাভাস',
  share: 'শেয়ার',
  shareTitle: 'আজকের অবস্থা শেয়ার করুন',
  download: 'PNG ডাউনলোড',
  copyText: 'লেখা কপি',
  copied: 'কপি হয়েছে',
  close: 'বন্ধ',
  todayIn: 'আজ ঢাকায়',
  station: 'মাপা স্টেশন',
  stationNote: 'তুলনার জন্য আসল সেন্সরের মান',
  bestHour: 'সেরা ঘণ্টা',
  worstHour: 'সবচেয়ে খারাপ ঘণ্টা',
  hour: 'সময়',
  temp: 'তাপমাত্রা',
  score: 'স্কোর',
  typicalRush: 'সাধারণ ভিড়ের সময় (লাইভ নয়)',
  rushNote:
    'ঢাকার কোনো ফ্রি লাইভ ট্রাফিক ফিড নেই, তাই এটা পরিচিত ভিড়ের সময়ের একটা স্থির নির্দেশিকা: রবি–বৃহস্পতি সকাল ৮–১১ ও বিকেল ৫–রাত ৯, শনিবার সন্ধ্যায় কম, শুক্রবার ফাঁকা। আসল যানজট ভিন্ন হতে পারে।',
  'wcode.clear': 'পরিষ্কার আকাশ',
  'wcode.mostly-clear': 'প্রায় পরিষ্কার',
  'wcode.partly': 'আংশিক মেঘলা',
  'wcode.overcast': 'মেঘাচ্ছন্ন',
  'wcode.fog': 'কুয়াশা',
  'wcode.drizzle': 'গুঁড়ি বৃষ্টি',
  'wcode.rain': 'বৃষ্টি',
  'wcode.heavy-rain': 'ভারী বৃষ্টি',
  'wcode.showers': 'থেমে থেমে বৃষ্টি',
  'wcode.storm': 'বজ্রঝড়',
  history: 'ইতিহাস',
  historySub: 'প্রতি ঘণ্টায় সংরক্ষিত মান থেকে দৈনিক গড় US AQI',
  days: '{n} দিন',
  average: 'গড়',
  worstDay: 'সবচেয়ে খারাপ দিন',
  bestDay: 'সেরা দিন',
  unhealthyDays: 'অস্বাস্থ্যকর দিন',
  unhealthyDaysSub: 'দৈনিক গড় ১৫০-এর বেশি',
  calendar: 'ক্যালেন্ডার',
  dailyAvg: 'দৈনিক গড়',
  typicalDay: 'একটি সাধারণ দিন',
  typicalDaySub: 'দিনের প্রতি ঘণ্টার গড় AQI',
  historyFrom: '{d} থেকে সংরক্ষিত। প্রথমবার চালুর সময় Open-Meteo থেকে প্রায় তিন মাসের পুরোনো মডেল ডেটা যোগ হয়।',
  compare: 'এলাকা তুলনা',
  compareSub: 'চলতি ঘণ্টা, প্রতিটি এলাকার কেন্দ্রে মডেলভিত্তিক মান',
  table: 'টেবিল',
  map: 'মানচিত্র',
  todayMax: 'আজ সর্বোচ্চ',
  gridNote:
    'প্রতিটি এলাকার কেন্দ্রবিন্দুতে মডেল চালানো হয়, কিন্তু বায়ুমান মডেলটি মোটা দাগের, তাই কাছাকাছি এলাকায় একই বা প্রায় একই সংখ্যা দেখায়। এখানে ছোট পার্থক্য মডেলের হিসাব, রাস্তায় মাপা পার্থক্য নয়।',
  madeBy: 'তৈরি করেছেন',
  dataBy: 'ডেটা',
  install: 'অ্যাপ ইনস্টল',
  lang: 'English',
  theme: 'থিম',
}

export function t(key: Key, vars?: Record<string, string | number>): string {
  let s = (lang.value === 'bn' ? bn[key] : undefined) ?? en[key] ?? key
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
  return s
}
export type I18nKey = Key

const BN_DIGITS = '০১২৩৪৫৬৭৮৯'
/** Localise digits (Bangla numerals in bn mode). */
export const digits = (s: string | number) =>
  lang.value === 'bn' ? String(s).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]) : String(s)

/** Format a number with fixed decimals, localised. */
export function num(v: number | null | undefined, decimals = 0): string {
  if (v == null || !Number.isFinite(v)) return '—'
  return digits(v.toFixed(decimals))
}

const bnPeriod = (h: number) =>
  h < 4 ? 'রাত' : h < 6 ? 'ভোর' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 18 ? 'বিকেল' : h < 20 ? 'সন্ধ্যা' : 'রাত'

/** "6 AM" / "সকাল ৬টা" for a local "YYYY-MM-DDTHH:mm" key. */
export function fmtHour(ts: string, short = false): string {
  const h = Number(ts.slice(11, 13))
  const m = ts.slice(14, 16)
  const h12 = h % 12 === 0 ? 12 : h % 12
  if (lang.value === 'bn') {
    const base = m && m !== '00' ? `${digits(h12)}:${digits(m)}` : `${digits(h12)}টা`
    return short ? digits(h12) : `${bnPeriod(h)} ${base}`
  }
  const mm = m && m !== '00' ? `:${m}` : ''
  return short ? `${h12}${h < 12 ? 'a' : 'p'}` : `${h12}${mm} ${h < 12 ? 'AM' : 'PM'}`
}

const BN_DAYS = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহস্পতি', 'শুক্র', 'শনি']
const BN_MONTHS = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে']

/** "Mon 23 Nov" / "সোম ২৩ নভে" for a date key. */
export function fmtDate(date: string, withDay = true): string {
  const d = new Date(`${date.slice(0, 10)}T00:00:00Z`)
  if (lang.value === 'bn') {
    const s = `${digits(d.getUTCDate())} ${BN_MONTHS[d.getUTCMonth()]}`
    return withDay ? `${BN_DAYS[d.getUTCDay()]} ${s}` : s
  }
  return d.toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: withDay ? 'short' : undefined, day: 'numeric', month: 'short' })
}

/** Weekday name (short) for a date key. */
export function fmtWeekday(date: string): string {
  const d = new Date(`${date.slice(0, 10)}T00:00:00Z`)
  return lang.value === 'bn' ? BN_DAYS[d.getUTCDay()] : d.toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short' })
}

export function ago(ms: number | null): string {
  if (!ms) return '—'
  const min = Math.round((Date.now() - ms) / 60000)
  if (min < 1) return t('justNow')
  if (min < 90) return t('minutesAgo', { n: digits(min) })
  return t('hoursAgo', { n: digits(Math.round(min / 60)) })
}
