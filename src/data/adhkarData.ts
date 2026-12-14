import { AthkarModule, BlessedDuaTime, EducationTopic, PrayerTimeInfo, ScheduledItem } from '../types/app';

export const PRAYER_TIMES: PrayerTimeInfo[] = [
  { id: 'fajr', label: 'Fajr', timeLabel: '05:18 AM', defaultHour: 5, icon: 'sunrise' },
  { id: 'dhuhr', label: 'Dhuhr', timeLabel: '12:24 PM', defaultHour: 12, icon: 'sun' },
  { id: 'asr', label: 'Asr', timeLabel: '03:02 PM', defaultHour: 15, icon: 'afternoon' },
  { id: 'maghrib', label: 'Maghrib', timeLabel: '05:15 PM', defaultHour: 17, icon: 'sunset' },
  { id: 'isha', label: 'Isha', timeLabel: '06:45 PM', defaultHour: 19, icon: 'moon' },
];

export const HOURS_24 = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];

export function formatHourLabel(hour: number): string {
  if (hour === 0) return '12:00 AM';
  if (hour < 12) return `${hour}:00 AM`;
  if (hour === 12) return '12:00 PM';
  return `${hour - 12}:00 PM`;
}

export function isMorningAndEveningAthkar(mod: AthkarModule): boolean {
  return (
    !mod.isCustomDua &&
    mod.recommendedSlots.includes('fajr') &&
    mod.recommendedSlots.includes('maghrib')
  );
}

export const INITIAL_ATHKAR: AthkarModule[] = [
  {
    id: 'treasure-of-paradise',
    title: 'Treasure of Paradise',
    shortSubtitle: 'La hawla wa la quwwata...',
    arabic: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    transliteration: 'La hawla wa la quwwata illa billah',
    translation: 'There is no might and no power except with Allah.',
    targetCount: 100,
    rewardHeadline: 'A treasure from the treasures of Paradise',
    hadithText:
      'Abu Musa al-Ash\'ari reported that the Messenger of Allah ﷺ said to him: "Should I not direct you to a treasure from the treasures of Paradise?" I said: "Of course, O Messenger of Allah." He said: "La hawla wa la quwwata illa billah (There is no might and no power except with Allah)."',
    hadithSource: 'Sahih al-Bukhari & Sahih Muslim',
    categories: ['High Reward'],
    recommendedSlots: ['fajr', 'asr', 'isha'],
    theme: 'periwinkle',
    illustration: 'diamond',
  },
  {
    id: 'morning-athkar-sea-foam',
    title: 'Morning & Evening Athkar',
    shortSubtitle: 'SubhanAllahi wa bihamdihi',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    transliteration: 'SubhanAllahi wa bihamdihi',
    translation: 'Glory be to Allah and all praise is due to Him.',
    targetCount: 100,
    rewardHeadline: 'Sins forgiven even if like sea foam & unsurpassed on the Day of Resurrection',
    hadithText:
      'The Messenger of Allah ﷺ said: "Whoever recites SubhanAllahi wa bihamdihi a hundred times in a day, all his sins are forgiven, even if they are like the foam of the sea." And: "Whoever says it one hundred times in the morning and evening will not be surpassed on the Day of Resurrection except by one who said the same or more."',
    hadithSource: 'Sahih al-Bukhari & Sahih Muslim 2692',
    categories: ['Morning / Evening / Night', 'High Reward'],
    recommendedSlots: ['fajr', 'asr', 'maghrib'],
    recommendedTimeNote: 'SubhanAllahi wa bihamdihi (100×) is especially rewarded in the morning (around Fajr) and evening (around Asr/Maghrib)!',
    theme: 'butter',
    illustration: 'sun',
  },
  {
    id: 'palm-trees-paradise',
    title: 'Palm Trees in Paradise',
    shortSubtitle: 'SubhanAllahi al-\'Adhim wa bihamdihi',
    arabic: 'سُبْحَانَ اللَّهِ الْعَظِيمِ وَبِحَمْدِهِ',
    transliteration: 'SubhanAllahi al-\'Adhim wa bihamdihi',
    translation: 'Glory be to Allah the Supreme and praise be to Him.',
    targetCount: 33,
    rewardHeadline: 'A date-palm tree planted for you in Paradise',
    hadithText:
      'Jabir (RA) narrated that the Prophet ﷺ said: "Whoever says SubhanAllahi al-\'Adhim wa bihamdihi (Glory be to Allah the Supreme and praise be to Him), a palm tree will be planted for him in Paradise."',
    hadithSource: 'Jami\' at-Tirmidhi 3464 (Sahih)',
    categories: ['High Reward'],
    recommendedSlots: ['dhuhr', 'asr'],
    theme: 'mint',
    illustration: 'palm',
  },
  {
    id: 'sayyid-al-istighfar',
    title: 'Sayyid al-Istighfar',
    shortSubtitle: 'Allahumma anta Rabbi...',
    arabic:
      'اللَّهُمَّ أَنْتَ رَبِّي، لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ لَكَ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    transliteration:
      'Allahumma anta Rabbi la ilaha illa anta, khalaqtani wa ana \'abduka, wa ana \'ala \'ahdika wa wa\'dika mastata\'tu, a\'udhu bika min sharri ma sana\'tu, abu\'u laka bini\'matika \'alayya, wa abu\'u laka bidhanbi faghfir li fa innahu la yaghfiru adh-dhunuba illa anta',
    translation:
      'O Allah, You are my Lord, none has the right to be worshipped except You. You created me and I am Your servant, and I abide by Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I acknowledge Your blessings upon me and I admit my sins, so forgive me, for none forgives sins except You.',
    targetCount: 1,
    rewardHeadline: 'Master of seeking forgiveness — promise of Paradise morning & evening',
    hadithText:
      'Narrated Shaddad bin Aus (RA): The Prophet ﷺ said: "The most superior way of asking for forgiveness from Allah is Sayyid al-Istighfar. If somebody recites it during the day with firm faith in it and dies before the evening, they will be from the people of Paradise; and if somebody recites it at night with firm faith and dies before the morning, they will be from the people of Paradise."',
    hadithSource: 'Sahih al-Bukhari 6306',
    categories: ['Morning / Evening / Night', 'High Reward', 'Dua'],
    recommendedSlots: ['fajr', 'maghrib'],
    recommendedTimeNote: 'Sayyid al-Istighfar is best recited in the morning (after Fajr) and evening (after Asr/Maghrib)!',
    theme: 'peach',
    illustration: 'beads',
  },
  {
    id: 'ayatul-kursi',
    title: 'Ayatul Kursi',
    shortSubtitle: 'Allahu la ilaha illa Huwa...',
    arabic:
      'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    transliteration:
      'Allahu la ilaha illa Huwal-Hayyul-Qayyum. La ta\'khudhuhu sinatun wa la nawm. Lahu ma fis-samawati wa ma fil-ard...',
    translation:
      'Allah — there is no deity except Him, the Ever-Living, the Sustainer of all existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth...',
    targetCount: 1,
    rewardHeadline: 'Daily protection from morning until evening & evening until morning',
    hadithText:
      'The Messenger of Allah ﷺ said: "Whoever recites Ayatul Kursi when rising in the morning will be protected from devils until retiring in the evening, and whoever says it when retiring in the evening will be protected from them until rising in the morning." Reciting it after every prayer is also a means of entering Paradise.',
    hadithSource: 'Al-Hakim 1:562 (Sahih) & An-Nasa\'i',
    categories: ['Morning / Evening / Night', 'Protection'],
    recommendedSlots: ['fajr', 'maghrib', 'isha'],
    recommendedTimeNote: 'Ayatul Kursi is strongly recommended every morning after Fajr, evening after Asr/Maghrib, and before sleep!',
    theme: 'lavender',
    illustration: 'book',
  },
  {
    id: 'four-words-heavy-weight',
    title: 'Four Words of Heavy Weight',
    shortSubtitle: 'SubhanAllahi wa bihamdihi, \'adada...',
    arabic:
      'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ',
    transliteration:
      'SubhanAllahi wa bihamdihi, \'adada khalqihi, wa rida nafsihi, wa zinata \'arshihi, wa midada kalimatihi',
    translation:
      'Exalted be Allah and praise is due to Him according to the number of His creation, according to the pleasure of His Self, according to the weight of His Throne, and according to the ink of His Words.',
    targetCount: 3,
    rewardHeadline: 'Outweighs an entire morning of continuous dhikr',
    hadithText:
      'Juwairiya bint al-Harith (RA) reported that the Prophet ﷺ left her sitting in remembrance after dawn prayer and returned in the forenoon to find her still there. He said: "I recited four phrases three times after leaving you, and if they were weighed against all you recited since morning, they would outweigh them."',
    hadithSource: 'Sahih Muslim 2726',
    categories: ['Morning / Evening / Night', 'High Reward'],
    recommendedSlots: ['fajr'],
    recommendedTimeNote: 'The Four Words of Heavy Weight (3×) is a beloved morning sunnah right after Fajr!',
    theme: 'blush',
    illustration: 'scales',
  },
  {
    id: 'hundred-tasbihat',
    title: '100 Tasbihat',
    shortSubtitle: 'SubhanAllah (100×)',
    arabic: 'سُبْحَانَ اللَّهِ',
    transliteration: 'SubhanAllah',
    translation: 'Glory and perfection be to Allah.',
    targetCount: 100,
    rewardHeadline: '1,000 good deeds written & 1,000 evil deeds wiped away',
    hadithText:
      'The Messenger of Allah ﷺ said: "When one of you recites a hundred Tasbihat (SubhanAllah 100 times), a thousand good deeds are written for him, and a thousand evil deeds are wiped away from him."',
    hadithSource: 'At-Tirmidhi 3463 & Sahih Muslim 2698',
    categories: ['High Reward'],
    recommendedSlots: ['fajr', 'dhuhr', 'isha'],
    theme: 'sky',
    illustration: 'sparkleHeart',
  },
  {
    id: 'five-comprehensive-words',
    title: 'Five Words That Suffice',
    shortSubtitle: 'SubhanAllah, walhamdulillah...',
    arabic:
      'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    transliteration:
      'SubhanAllah, walhamdulillah, wa la ilaha illAllah, wallahu akbar, wa la hawla wa la quwwata illa billah',
    translation:
      'Glory be to Allah, all praise is for Allah, there is no deity worthy of worship except Allah, Allah is the Greatest, and there is no might nor power except with Allah.',
    targetCount: 33,
    rewardHeadline: 'A complete dhikr taught by the Prophet ﷺ to suffice the heart',
    hadithText:
      'Ibn Abi Awfa (RA) narrated: A man came to the Prophet ﷺ and said, "I cannot learn the Qur\'an, so teach me something that will suffice me." He ﷺ replied: "Say: SubhanAllah, walhamdulillah, wa la ilaha illAllah, wallahu akbar, wa la hawla wa la quwwata illa billah."',
    hadithSource: 'Sunan Abi Dawud 832 & An-Nasa\'i 2/143',
    categories: ['High Reward'],
    recommendedSlots: ['dhuhr', 'asr', 'isha'],
    theme: 'mint',
    illustration: 'beads',
  },
  {
    id: 'health-wellbeing-dua',
    title: 'Dua for Health & Afiyah',
    shortSubtitle: 'Allahumma \'afini fi badani...',
    arabic:
      'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ',
    transliteration:
      'Allahumma \'afini fi badani, Allahumma \'afini fi sam\'i, Allahumma \'afini fi basari, la ilaha illa ant',
    translation:
      'O Allah, grant me health in my body; O Allah, grant me health in my hearing; O Allah, grant me health in my sight. There is no deity worthy of worship except You.',
    targetCount: 3,
    rewardHeadline: 'Daily protection & wellbeing in body, hearing, and sight',
    hadithText:
      'Abdur-Rahman ibn Abi Bakrah reported that his father would recite this supplication three times every morning and three times every evening, saying: "I heard the Messenger of Allah ﷺ supplicating with these words, and I love to follow his Sunnah."',
    hadithSource: 'Sunan Abi Dawud 5090 (Hasan)',
    categories: ['Morning / Evening / Night', 'Protection', 'Dua'],
    recommendedSlots: ['fajr', 'maghrib'],
    recommendedTimeNote: 'This beautiful Afiyah dua is practiced 3× every morning (Fajr) and 3× every evening (Maghrib)!',
    theme: 'blush',
    illustration: 'shield',
  },
  {
    id: 'protection-anxiety-debt',
    title: 'Relief from Anxiety & Debt',
    shortSubtitle: 'Allahumma inni a\'udhu bika minal-hamm...',
    arabic:
      'اَللّٰهُمَّ إِنِّيْ أَعُوْذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ ، وَأَعُوْذُ بِكَ مِنَ الْعَجْزِ وَالْكَسَلِ، وَأَعُوْذُ بِكَ مِنَ الْجُبْنِ وَالْبُخْلِ ، وَأَعُوْذُ بِكَ مِنْ غَلَبَةِ الدَّيْنِ وَقَهْرِ الرِّجَالِ.',
    transliteration:
      'Allahumma inni a\'udhu bika minal-hammi wal-hazan, wa a\'udhu bika minal-\'ajzi wal-kasal, wa a\'udhu bika minal-jubni wal-bukhl, wa a\'udhu bika min ghalabatid-dayni wa qahrir-rijal.',
    translation:
      'O Allah, I seek refuge in You from worry and grief, from helplessness and laziness, from cowardice and miserliness, and from being overwhelmed by debt and overpowered by people.',
    targetCount: 1,
    rewardHeadline: 'Allah removes your worries and settles your debts',
    hadithText:
      'Abu Sa\'id al-Khudri (RA) narrated that the Messenger of Allah ﷺ saw Abu Umamah (RA) sitting in the masjid burdened by worries and debts, and said: "Shall I not teach you words by which, when you say them in the morning and evening, Allah will remove your worries and settle your debts?" Abu Umamah (RA) said: "I did that, and Allah removed my worries and settled my debts."',
    hadithSource: 'Sunan Abi Dawud 1555',
    categories: ['Morning / Evening / Night', 'Protection', 'Dua'],
    recommendedSlots: ['fajr', 'maghrib'],
    recommendedTimeNote:
      'The Prophet ﷺ taught Abu Umamah (RA) to say this dua in the morning (Fajr) and evening (Maghrib)!',
    theme: 'sky',
    illustration: 'shield',
  },
  {
    id: 'protection-four-evils',
    title: 'Protection from Four Evils',
    shortSubtitle: 'Allahumma fatiras-samawati wal-ard...',
    arabic:
      'اَللّٰهُمَّ فَاطِرَ السَّمٰوَاتِ وَالْأَرْضِ ، عَالِمَ الْغَيْبِ وَالشَّهَادَةِ ، رَبَّ كُلِّ شَيْءٍ وَمَلِيْكَهُ ، أَشْهَدُ أَنْ لَّا إِلٰهَ إِلَّا أَنْتَ ، أَعُوْذُ بِكَ مِنْ شَرِّ نَفْسِيْ ، وَمِنْ شَرِّ الشَّيْطَانِ وَشِرْكِهِ ، وَأَنْ أَقْتَرِفَ عَلَىٰ نَفْسِيْ سُوْءًا أَوْ أَجُرَّهُ إِلَىٰ مُسْلِمٍ.',
    transliteration:
      'Allahumma fatiras-samawati wal-ard, \'alimal-ghaybi wash-shahadah, Rabba kulli shay\'in wa malikah, ashhadu an la ilaha illa Ant, a\'udhu bika min sharri nafsi, wa min sharrish-shaytani wa shirkih, wa an aqtarifa \'ala nafsi su\'an aw ajurrahu ila muslim.',
    translation:
      'O Allah, Creator of the heavens and the earth, Knower of the unseen and the seen, the Lord and Sovereign of everything; I bear witness that there is no god worthy of worship but You. I seek Your protection from the evil of my own self, from the evil of Shaytan and from the evil of polytheism to which he calls, and from inflicting evil on myself, or bringing it upon a Muslim.',
    targetCount: 1,
    rewardHeadline: 'Comprehensive protection taught to Abu Bakr as-Siddiq (RA)',
    hadithText:
      'Abu Bakr as-Siddiq (RA) said: "O Messenger of Allah, instruct me what to say in the morning and in the evening." He ﷺ replied: "Say these words in the morning, in the evening, and when you retire to bed."',
    hadithSource: 'Jami\' at-Tirmidhi 3392, 3529',
    categories: ['Morning / Evening / Night', 'Protection', 'Dua'],
    recommendedSlots: ['fajr', 'maghrib', 'isha'],
    recommendedTimeNote:
      'Taught to Abu Bakr as-Siddiq (RA) for the morning (Fajr), evening (Maghrib), and bedtime (Isha)!',
    theme: 'peach',
    illustration: 'duaHands',
  },
  {
    id: 'waking-up-night-dhikr',
    title: 'Upon Waking at Night',
    shortSubtitle: 'La ilaha illallahu wahdahu la sharika lah...',
    arabic:
      'لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيْكَ لَهُ ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيْرٌ ، اَلْحَمْدُ لِلّٰهِ ، وَسُبْحَانَ اللّٰهِ ، وَلَا إِلٰهَ إِلَّا اللّٰهُ ، وَاللّٰهُ أَكْبَرُ ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ ، اَللّٰهُمَّ اغْفِرْ لِيْ.',
    transliteration:
      'La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamd, wa Huwa \'ala kulli shay\'in qadir. Alhamdulillah, wa SubhanAllah, wa la ilaha illAllah, wallahu Akbar, wa la hawla wa la quwwata illa billah. Allahummaghfir li.',
    translation:
      'There is none worthy of worship except Allah alone, without partner. To Him belongs dominion and all praise, and He is over all things capable. All praise is for Allah, glory be to Allah, there is no deity except Allah, Allah is the Greatest, and there is no might nor power except with Allah. O Allah, forgive me.',
    targetCount: 1,
    rewardHeadline: 'Forgiveness and du\'a accepted upon waking in the night',
    hadithText:
      'The Messenger of Allah ﷺ said: "Whoever wakes up at night and says these words and then says: \'O Allah, forgive me\' or makes du\'a, it will be accepted. If they perform wudu and pray, their prayer will be accepted."',
    hadithSource: 'Sahih al-Bukhari 1154',
    categories: ['Morning / Evening / Night', 'Dua', 'High Reward'],
    recommendedSlots: ['isha', 'fajr'],
    recommendedTimeNote:
      'Best kept for waking up during the night (between Isha and Fajr) before making your personal dua!',
    theme: 'periwinkle',
    illustration: 'crescent',
  },
];

export const INITIAL_SCHEDULE: ScheduledItem[] = [
  {
    instanceId: 'sched-1',
    moduleId: 'treasure-of-paradise',
    prayerSlot: 'fajr',
    hourSlot: 5,
    completedToday: false,
    completedCount: 34,
  },
  {
    instanceId: 'sched-2',
    moduleId: 'morning-athkar-sea-foam',
    prayerSlot: 'fajr',
    hourSlot: 6,
    completedToday: true,
    completedCount: 100,
  },
  {
    instanceId: 'sched-3',
    moduleId: 'palm-trees-paradise',
    prayerSlot: 'dhuhr',
    hourSlot: 12,
    completedToday: false,
    completedCount: 0,
  },
  {
    instanceId: 'sched-4',
    moduleId: 'sayyid-al-istighfar',
    prayerSlot: 'asr',
    hourSlot: 15,
    completedToday: false,
    completedCount: 0,
  },
  {
    instanceId: 'sched-5',
    moduleId: 'ayatul-kursi',
    prayerSlot: 'maghrib',
    hourSlot: 17,
    completedToday: false,
    completedCount: 0,
  },
];

export const BLESSED_DUA_TIMES: BlessedDuaTime[] = [
  {
    id: 'last-third-night',
    number: 1,
    title: 'The Last Third of the Night',
    bestWindow: 'Before Fajr',
    recommendedSlot: 'fajr',
    summary: 'Our Lord descends to the lowest heaven asking who is calling upon Him, asking of Him, or seeking forgiveness.',
    hadith:
      'Abu Hurairah (RA) narrated that the Prophet ﷺ said: "In the last third of every night our Rabb descends to the lowermost heaven and says: Who is calling Me, so that I may answer him? Who is asking Me so that I may grant him? Who is seeking forgiveness from Me so that I may forgive him?"',
    source: 'Sahih al-Bukhari (Hadith Qudsi) · At-Tirmidhi',
    theme: 'lavender',
  },
  {
    id: 'between-adhan-iqamah',
    number: 2,
    title: 'Between Adhan & Iqamah',
    bestWindow: 'At every prayer window',
    recommendedSlot: 'dhuhr',
    summary: 'A quiet, precious 10–15 minute window around every prayer time where supplications are never rejected—open even during menstruation!',
    hadith:
      'Anas (RA) narrated that the Messenger of Allah ﷺ said: "A supplication made between the Adhan and the Iqamah is not rejected."',
    source: 'Ahmad, Abu Dawud #521, At-Tirmidhi #212 (Sahih)',
    theme: 'butter',
  },
  {
    id: 'hour-on-friday',
    number: 3,
    title: 'The Blessed Hour on Friday',
    bestWindow: 'Friday between Asr & Maghrib',
    recommendedSlot: 'asr',
    summary:
      'Scholars highlight two primary windows from authentic hadith: from when the Imam sits for the Jumu\'ah khutbah until the end of the prayer (Sahih Muslim 853), and especially the final hour after Asr before sunset (Maghrib).',
    hadith:
      'Jabir ibn \'Abdillah (RA) narrated that the Messenger of Allah ﷺ said: "Friday is twelve hours, in which there is no Muslim slave who asks Allah for something except that He grants it to him—so seek it in the last hour after \'Asr."',
    source: 'Sunan Abi Dawud 1048 & Sunan an-Nasa\'i 1389 (Sahih); see also Sahih al-Bukhari 935 & Sahih Muslim 853',
    theme: 'peach',
  },
  {
    id: 'wednesday-dhuhr-asr',
    number: 4,
    title: 'Wednesday Between Dhuhr & Asr',
    bestWindow: 'Wednesday 12:30 PM – 3:00 PM',
    recommendedSlot: 'dhuhr',
    summary: 'The Prophet ﷺ supplicated three days at Masjid al-Fath and was answered on Wednesday between Dhuhr and Asr.',
    hadith:
      'Jabir ibn \'Abdillah (RA) said: "The Messenger of Allah ﷺ supplicated in Masjid al-Fath on Monday, Tuesday, and Wednesday, and his du\'a was answered between the two prayers of Wednesday." Jabir said: "Nothing important ever came to me except that I chose that time to make du\'a, and I was granted it."',
    source: 'Musnad Ahmad 3/332 (Authenticated by al-Albani)',
    theme: 'mint',
  },
  {
    id: 'at-the-adhan',
    number: 5,
    title: 'When the Adhan Is Called',
    bestWindow: 'Start of every prayer time',
    recommendedSlot: 'maghrib',
    summary: 'The doors of the skies open at the call to prayer—an ideal moment to pause for dua even on days you are not praying.',
    hadith:
      'The Messenger of Allah ﷺ said: "When the prayer is called, the doors of the skies are opened, and the du\'a is answered."',
    source: 'Al-Tayalisi #2106, Al-Sahihah #1413',
    theme: 'blush',
  },
  {
    id: 'during-rain',
    number: 6,
    title: 'While Rain Is Falling',
    bestWindow: 'Anytime it rains',
    recommendedSlot: 'asr',
    summary: 'Rain is a descending mercy from Allah; turn to Him with heartfelt dua whenever you hear raindrops.',
    hadith:
      'Sahl ibn Sa\'d (RA) narrated that the Messenger of Allah ﷺ said: "Two will not be rejected: supplication when the Adhan is called, and at the time of rain."',
    source: 'Al-Hakim 2:114, Abu Dawud #2540',
    theme: 'sky',
  },
  {
    id: 'waking-up-night',
    number: 7,
    title: 'When Waking Up at Night',
    bestWindow: 'Middle of the night',
    recommendedSlot: 'isha',
    summary: 'Reciting the Sunnah remembrance upon waking in the night opens immediate acceptance for forgiveness and dua.',
    hadith:
      'Ubada ibn as-Samit (RA) narrated that the Prophet ﷺ said: "Whoever wakes up at night and says La ilaha illallahu wahdahu la sharika lahu... Alhamdulillah, SubhanAllah, La ilaha illAllah, Allahu Akbar, La hawla wa la quwwata illa billah, and then says Allahumma-ghfir li or makes du\'a, he will be responded to."',
    source: 'Sahih al-Bukhari',
    theme: 'lavender',
  },
  {
    id: 'laylatul-qadr',
    number: 8,
    title: 'The Night of Decree (Laylatul Qadr)',
    bestWindow: 'Odd nights of the last 10 nights of Ramadan',
    recommendedSlot: 'isha',
    summary: 'Better than a thousand months—full of dhikr, dua, istighfar, and Qur\'an reflection, completely accessible even during menstruation!',
    hadith:
      '"The Night of Decree is better than a thousand months." (Surah al-Qadr 97:3). Ask abundantly: Allahumma innaka \'Afuwwun tuhibbul-\'afwa fa\'fu \'anni.',
    source: 'Surah al-Qadr 97:3 & At-Tirmidhi',
    theme: 'peach',
  },
];

export const EDUCATION_TOPICS: EducationTopic[] = [
  {
    id: 'permissible-worship',
    title: 'Permissible Acts of Worship During Menstruation',
    subtitle: 'Your connection with Allah never pauses',
    summary:
      'Menstruation is a natural state decreed by Allah for the daughters of Adam (Sahih al-Bukhari). While formal Salah and fasting are paused out of mercy, the doors of dhikr, dua, gratitude, and spiritual closeness remain wide open.',
    keyPoints: [
      'All forms of Dhikr & Tasbih (SubhanAllah, Alhamdulillah, La ilaha illAllah, Istighfar, Salawat on the Prophet ﷺ) are completely permissible and richly rewarded.',
      'Making personal Dua at any time—including between Adhan & Iqamah, on Friday afternoons, on Wednesday between Dhuhr & Asr, and in the last third of the night.',
      'Listening to the Qur\'an, reflecting on tafsir, studying Islamic knowledge, giving charity, and serving others.',
      'Reciting Qur\'an: Many scholars (including the Maliki school and Ibn Taymiyyah) permit reciting Qur\'an without touching the physical Mushaf—using a phone screen, barrier, or memory—especially for review, adhkar (like Ayatul Kursi), or teaching. The Hanafi & Shafi\'i majority restrict verbal recitation with intent of tilawah while permitting Qur\'anic verses recited with the intention of dhikr/dua (such as Ayatul Kursi & the 3 Quls).',
    ],
    scholarlyNote:
      'When you abstain from prayer and fasting out of obedience to Allah\'s command during your period, that very obedience is itself an act of worship.',
    trustedSources: ['Sahih al-Bukhari 294', 'Yaqeen Institute', 'SeekersGuidance Fiqh'],
    theme: 'blush',
  },
  {
    id: 'stay-connected-salah',
    title: 'Staying Connected Around Prayer Times',
    subtitle: 'Keeping your heart anchored five times a day',
    summary:
      'Classical scholars recommend that a woman on her period still take a quiet moment around prayer times to perform wudu if she wishes, face the Qiblah, sit briefly, and remember Allah through adhkar and dua.',
    keyPoints: [
      'Protects the rhythm of pausing five times a day so returning to Salah after purity feels seamless and joyful.',
      'Captures blessed dua windows like the call of the Adhan and the pause between Adhan and Iqamah.',
      'Allows you to continue your daily Morning & Evening Adhkar (like Sayyid al-Istighfar, 100× SubhanAllahi wa bihamdihi, and Four Words of Heavy Weight) without breaking your streak.',
      'Remember the hadith: whoever maintains a righteous habit and is excused by a valid reason continues to have the reward written for them.',
    ],
    scholarlyNote:
      'Even 2 quiet minutes of breathing, tasbih, and whispering a personal dua around Dhuhr or Asr nourishes your soul.',
    trustedSources: ['Imam an-Nawawi (al-Adhkar)', 'Sahih al-Bukhari 2996', 'Rabata / Daybreak Press'],
    theme: 'lavender',
  },
  {
    id: 'ghusl-purification',
    title: 'Ghusl (Ritual Purification) Step by Step',
    subtitle: 'Returning to purity (Tuhr) with clarity and ease',
    summary:
      'Once bleeding completely stops—recognized by either clear white discharge (al-qassah al-bayda) or complete dryness (al-jufuf)—performing Ghusl restores ritual purity for Salah and fasting.',
    keyPoints: [
      'Obligatory essentials (Fard): Make the intention (niyyah) in your heart for purification, and ensure water reaches every external part of the body, including the roots of the hair (and rinsing the mouth & nose per the Hanafi/Hanbali schools; strongly Sunnah in Shafi\'i/Maliki).',
      'Complete Sunnah method: Say Bismillah, wash hands 3×, wash private area thoroughly, perform a complete Wudu, pour water over the head 3× massaging to the scalp, then wash the right side of the body followed by the left side.',
      'Hair braids: Umm Salamah (RA) asked the Prophet ﷺ if she needed to undo her tightly braided hair for ghusl after menstruation; he ﷺ told her pouring three handfuls of water over her head so it reaches the roots suffices (Sahih Muslim 330).',
      'Missed prayers during menses do NOT need to be made up; missed Ramadan fasts are gently made up later in the year.',
    ],
    scholarlyNote:
      'If purity is confirmed right before a prayer time ends (e.g., before Maghrib), perform Ghusl and offer that prayer.',
    trustedSources: ['Sahih Muslim 330', 'Sahih al-Bukhari 321', 'SeekersGuidance'],
    theme: 'mint',
  },
  {
    id: 'hayd-vs-istihadah',
    title: 'Understanding Hayd vs. Istihadah',
    subtitle: 'Distinguishing menstruation from irregular bleeding',
    summary:
      'Knowing the basic boundaries between regular menstrual bleeding (Hayd) and non-menstrual bleeding (Istihadah) removes anxiety and helps you worship with confidence.',
    keyPoints: [
      'Typical menstruation (Hayd) has recognizable cycle timing and lasts within standard fiqh windows (commonly up to 10 days in Hanafi fiqh or 15 days in Shafi\'i/Hanbali/Maliki fiqh).',
      'Bleeding that continues beyond the maximum menstrual duration, or spotting outside your habitual window depending on your school, may be classified as Istihadah.',
      'During Istihadah, Salah and fasting remain obligatory: a woman washes the area, uses fresh protection, and makes fresh Wudu for each prayer time after the time enters (Sahih al-Bukhari 228).',
      'Tracking your start date, flow intensity, and cycle length each month makes recognizing your habitual pattern effortless and empowers you if you ever consult a qualified female scholar (Alimah).',
    ],
    scholarlyNote:
      'For complex or irregular bleeding patterns, always reach out to a qualified female scholar familiar with your madhhab—and consult a healthcare provider for unusual pain or heavy bleeding.',
    trustedSources: ['Sahih al-Bukhari 228', 'Coming of Age / Fiqh of Menstruation', 'Yaqeen Institute'],
    theme: 'butter',
  },
];

export const THEME_STYLES: Record<
  AthkarModule['theme'],
  { card: string; border: string; chipBg: string; accentText: string; badgeBg: string }
> = {
  periwinkle: {
    card: 'bg-gradient-to-br from-[#DCE6FF] via-[#E4ECFF] to-[#EEF3FF] dark:from-[#263259] dark:via-[#212B4C] dark:to-[#1B233E]',
    border: 'border-[#C6D6FB] dark:border-[#3A4A7C]',
    chipBg: 'bg-white/75 dark:bg-black/30',
    accentText: 'text-[#32467A] dark:text-[#C5D6FF]',
    badgeBg: 'bg-[#C8D9FF] dark:bg-[#314070]',
  },
  butter: {
    card: 'bg-gradient-to-br from-[#FFF0B5] via-[#FFF4C9] to-[#FFF9E2] dark:from-[#47391A] dark:via-[#3C3016] dark:to-[#302611]',
    border: 'border-[#F2DF95] dark:border-[#6B5628]',
    chipBg: 'bg-white/75 dark:bg-black/30',
    accentText: 'text-[#6A5212] dark:text-[#F8E29D]',
    badgeBg: 'bg-[#FBE69B] dark:bg-[#5A4720]',
  },
  mint: {
    card: 'bg-gradient-to-br from-[#D2EFE0] via-[#DDF4E8] to-[#ECF9F2] dark:from-[#1B3E31] dark:via-[#17352A] dark:to-[#132B22]',
    border: 'border-[#B4E0C9] dark:border-[#2C5E4B]',
    chipBg: 'bg-white/75 dark:bg-black/30',
    accentText: 'text-[#1F563D] dark:text-[#B6E8D1]',
    badgeBg: 'bg-[#BEE7D2] dark:bg-[#244F3F]',
  },
  peach: {
    card: 'bg-gradient-to-br from-[#FFD6C7] via-[#FFE0D4] to-[#FFECE5] dark:from-[#4B2C23] dark:via-[#40251D] dark:to-[#341E18]',
    border: 'border-[#F5BFA9] dark:border-[#704336]',
    chipBg: 'bg-white/75 dark:bg-black/30',
    accentText: 'text-[#733725] dark:text-[#FBCBB9]',
    badgeBg: 'bg-[#FCC5B2] dark:bg-[#5E372C]',
  },
  lavender: {
    card: 'bg-gradient-to-br from-[#E6DCF8] via-[#EDE5FA] to-[#F5F0FD] dark:from-[#362750] dark:via-[#2E2144] dark:to-[#251B38]',
    border: 'border-[#D4C3F0] dark:border-[#533D78]',
    chipBg: 'bg-white/75 dark:bg-black/30',
    accentText: 'text-[#4C3275] dark:text-[#DBC9FA]',
    badgeBg: 'bg-[#D9C8F5] dark:bg-[#463366]',
  },
  blush: {
    card: 'bg-gradient-to-br from-[#FADCE7] via-[#FDE6EF] to-[#FFF1F6] dark:from-[#4A2636] dark:via-[#3E202D] dark:to-[#321924]',
    border: 'border-[#F2C0D3] dark:border-[#6F3B52]',
    chipBg: 'bg-white/75 dark:bg-black/30',
    accentText: 'text-[#742A48] dark:text-[#F7C5D8]',
    badgeBg: 'bg-[#F7C6D9] dark:bg-[#5D3044]',
  },
  sky: {
    card: 'bg-gradient-to-br from-[#D7EFFA] via-[#E4F4FC] to-[#F0F9FE] dark:from-[#1B3A4D] dark:via-[#173141] dark:to-[#132836]',
    border: 'border-[#B8DFF2] dark:border-[#2C5B78]',
    chipBg: 'bg-white/75 dark:bg-black/30',
    accentText: 'text-[#20516B] dark:text-[#BCE6FA]',
    badgeBg: 'bg-[#C2E6F7] dark:bg-[#244D66]',
  },
};
