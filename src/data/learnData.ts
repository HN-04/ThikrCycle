export const LEARN_SOURCES = [
  {
    id: 'taahirah',
    title: 'The Fiqh of Menstruation (Ḥayḍ) and Irregular Bleeding (Istiḥāḍah): A Brief Guide',
    publisher: 'Taahirah Health · Reviewed by Imam Bilal Brown',
    url: 'https://taahirah.health/fiqh-rulings-on-menstruation-%E1%B8%A5ay%E1%B8%8D-and-isti%E1%B8%A5a%E1%B8%8Dah-a-brief-guide/',
  },
  {
    id: 'haydh-handbook',
    title: 'The Haydh Handbook & Journal',
    publisher: 'Islamic Studies Resources',
    url: 'https://www.islamicstudiesresources.com/uploads/1/9/8/1/19819855/the_haydh_handbook_and_journal-_pdf_version.pdf',
  },
] as const;

/* Exact Sunnah & Fard sequence from The Haydh Handbook & Journal (p. 50) */
export const GHUSL_STEP_CHECKLIST: Array<{ id: string; label: string; tag: 'Sunnah' | 'Fard' }> = [
  { id: 'intention', label: 'Start with the name of Allah and an intention', tag: 'Sunnah' },
  { id: 'hands', label: 'Wash both hands up to the wrists', tag: 'Sunnah' },
  { id: 'private-parts', label: 'Wash the private parts and any other filth away from the body', tag: 'Sunnah' },
  { id: 'wudu', label: 'Perform the full sunnah wuḍūʾ (including rinsing mouth & nose)', tag: 'Sunnah' },
  { id: 'mouth-nose', label: 'Ensure the mouth and nose are thoroughly rinsed', tag: 'Fard' },
  {
    id: 'right-left',
    label: 'Pour water 3 times over the right side of the body, then 3 times over the left (including hair)',
    tag: 'Sunnah',
  },
  { id: 'whole-body', label: 'Ensure the whole body is washed', tag: 'Fard' },
];
