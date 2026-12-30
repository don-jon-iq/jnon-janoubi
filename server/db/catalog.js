'use strict';

/**
 * The printed product catalog of December 2026 (southern-obsession_catalog.pdf).
 * Only the starting point: once imported, products are edited in /admin.
 */

const METAL = [{ label: 'المادة', value: 'معدن' }];

const photos = (...names) => names.map((name) => `assets/catalog/${name}.webp`);

module.exports = [
  {
    id: 'basra-map',
    name: 'مجموعة خارطة البصرة',
    description: 'هذه المجموعة استلهمنا فكرتها من شكل خارطة البصرة وتفاصيلها الجميلة: نخلتها الشامخة، وشناشيل بيوتها القديمة، وزورق شط العرب حين يلتقي دجلة بالفرات.',
    items: [
      // Colored first: the first window is navy, and the dark silver piece disappears on it.
      {
        id: 'basra-map-keychain-colored',
        name: 'ميدالية مفاتيح خارطة البصرة – ملونة',
        description: 'تعبئة مينا ملونة.',
        price: 7000,
        images: photos('map-keychain-colored', 'map-keychain-colored-back'),
        details: METAL
      },
      {
        id: 'basra-map-keychain-silver',
        name: 'ميدالية مفاتيح خارطة البصرة – فضي',
        description: 'تفاصيل منقوشة بلمسة فضية معتقة.',
        price: 7000,
        images: photos('map-keychain-silver', 'map-keychain-silver-back'),
        details: METAL
      },
      {
        id: 'basra-map-pin',
        name: 'دبوس خارطة البصرة',
        description: 'يُثبّت على الملابس والحقائب بقفل خلفي.',
        price: 6000,
        images: photos('map-pin', 'map-pin-back'),
        details: METAL
      },
      {
        id: 'basra-map-phone-sticker',
        name: 'ستيكر موبايل خارطة البصرة',
        description: 'يُلصق على ظهر الموبايل أو الغطاء بلاصق خلفي.',
        price: 5000,
        images: photos('map-sticker', 'map-sticker-back'),
        details: METAL
      },
      {
        id: 'basra-map-fridge-magnet',
        name: 'مغناطيس ثلاجة خارطة البصرة',
        description: 'لتزيين الثلاجة أو أي سطح معدني.',
        price: 12000,
        images: photos('map-magnet', 'map-magnet-back'),
        details: METAL
      }
    ]
  },
  {
    id: 'basra-letters',
    name: 'مجموعة Basra',
    description: null,
    items: [
      {
        id: 'basra-fridge-magnet',
        name: 'مغناطيس البصرة للثلاجة',
        description: 'مغناطيس بحروف اسم البصرة، كل حرف يحمل رمزاً من المدينة: تمثال بدر شاكر السياب تحت الشمس، ونخلة البصرة الشامخة بتمرها، والجسر الإيطالي، وسمكة الصبور. وعلى الأطراف يظهر ملعب جذع النخلة. قطعة وحدة تحمل روح البصرة.',
        price: 12000,
        images: photos('basra-magnet', 'basra-magnet-back'),
        details: METAL
      },
      {
        id: 'basra-bag-keychain',
        name: 'ميدالية البصرة للحقيبة',
        description: 'ميدالية بي في سي بارزة بألوان زاهية تزيّن الحقيبة بنخلة البصرة وتمرها، وعلى جانبيها المهفة، المروحة اليدوية المصنوعة من خوص النخل والتي خففت حر البصرة عن أهلها. وتحمل اسم البصرة بالعربية والإنجليزية.',
        price: 5000,
        images: photos('basra-bag-keychain'),
        details: [{ label: 'المادة', value: 'بي في سي' }]
      }
    ]
  },
  {
    id: 'packaging',
    name: 'أنواع التعبئة المتوفرة',
    description: null,
    items: [
      { id: 'pack-palm-basket', name: 'سلة الخوص', price: 30000, images: photos('pack-basket') },
      { id: 'pack-flat-palm', name: 'الخوص المسطح', price: 25000, images: photos('pack-flat') },
      { id: 'pack-cardboard', name: 'البكج الكارتوني', price: 30000, images: photos('pack-box') }
    ]
  }
];
