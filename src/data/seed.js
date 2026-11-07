import { SEED_VERSION } from '../lib/storage'
import { publicAsset } from '../lib/utils'
import { menuCategories, menuFoods } from './menu'

export const DEMO_ADMIN = {
  name: 'AGUS Admin',
  email: 'admin@agus.com',
  password: 'agus123',
  role: 'Administrator',
  phone: '+966 11 000 0000',
}

export const DEFAULT_LOGO = publicAsset('/brand/agus-logo.png')
export const DEFAULT_LOGO_DARK = publicAsset('/brand/agus-logo-dark.png')

export const DEMO_BRANCH_NOTE =
  'Demo branch data for this frontend demonstration. Map locations are sample coordinates and are not verified restaurant addresses.'

export const SECTION_TEMPLATES = [
  {
    type: 'header',
    label: 'Header & Navigation',
    description: 'Logo, navigation links and header visibility controls.',
    icon: 'Menu',
    singleton: true,
  },
  {
    type: 'hero',
    label: 'Hero Banner & Slider',
    description: 'Full-width image slider with bilingual headings and CTAs.',
    icon: 'GalleryHorizontal',
    singleton: true,
  },
  {
    type: 'signature',
    label: 'Signature Dishes',
    description: 'Featured dishes selected from the shared digital menu.',
    icon: 'UtensilsCrossed',
    singleton: true,
  },
  {
    type: 'about',
    label: 'About AGUS',
    description: 'Two-column editorial story with image and bilingual copy.',
    icon: 'BookOpen',
    singleton: true,
  },
  {
    type: 'branches',
    label: 'Branches & Contact',
    description: 'Branch cards with maps, directions and contact details.',
    icon: 'MapPin',
    singleton: true,
  },
  {
    type: 'footer',
    label: 'Footer',
    description: 'Logo, quick links, contact details and social links.',
    icon: 'PanelBottom',
    singleton: true,
  },
  {
    type: 'cta',
    label: 'Call to Action Banner',
    description: 'A flexible promotional banner for seasonal offers.',
    icon: 'Megaphone',
    singleton: false,
  },
  {
    type: 'quote',
    label: 'Editorial Quote',
    description: 'A large pull quote with optional image and attribution.',
    icon: 'Quote',
    singleton: false,
  },
]

const categories = menuCategories
const foods = menuFoods

const branchesList = [
  {
    id: 'branch_riyadh',
    nameEn: 'AGUS Riyadh — Olaya',
    nameAr: 'أغس الرياض — العليا',
    addressEn: 'Olaya District, Riyadh, Saudi Arabia (demo location)',
    addressAr: 'حي العليا، الرياض، المملكة العربية السعودية (موقع تجريبي)',
    lat: 24.6956,
    lng: 46.685,
    phone: '+966 11 000 0001',
    hoursEn: 'Daily · 12:00 PM — 12:00 AM',
    hoursAr: 'يومياً · ١٢:٠٠ ظهراً — ١٢:٠٠ منتصف الليل',
    mapEmbed: 'https://maps.google.com/maps?q=24.6956,46.685&z=15&output=embed',
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=24.6956,46.685',
    active: true,
    order: 1,
    isDemo: true,
  },
  {
    id: 'branch_jeddah',
    nameEn: 'AGUS Jeddah — Corniche',
    nameAr: 'أغس جدة — الكورنيش',
    addressEn: 'Corniche Road, Jeddah, Saudi Arabia (demo location)',
    addressAr: 'طريق الكورنيش، جدة، المملكة العربية السعودية (موقع تجريبي)',
    lat: 21.5169,
    lng: 39.1773,
    phone: '+966 12 000 0002',
    hoursEn: 'Daily · 12:00 PM — 1:00 AM',
    hoursAr: 'يومياً · ١٢:٠٠ ظهراً — ١:٠٠ صباحاً',
    mapEmbed: 'https://maps.google.com/maps?q=21.5169,39.1773&z=15&output=embed',
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=21.5169,39.1773',
    active: true,
    order: 2,
    isDemo: true,
  },
  {
    id: 'branch_dammam',
    nameEn: 'AGUS Dammam — Waterfront',
    nameAr: 'أغس الدمام — الواجهة البحرية',
    addressEn: 'Waterfront, Dammam, Saudi Arabia (demo location)',
    addressAr: 'الواجهة البحرية، الدمام، المملكة العربية السعودية (موقع تجريبي)',
    lat: 26.4367,
    lng: 50.1033,
    phone: '+966 13 000 0003',
    hoursEn: 'Daily · 1:00 PM — 12:00 AM',
    hoursAr: 'يومياً · ١:٠٠ ظهراً — ١٢:٠٠ منتصف الليل',
    mapEmbed: 'https://maps.google.com/maps?q=26.4367,50.1033&z=15&output=embed',
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=26.4367,50.1033',
    active: true,
    order: 3,
    isDemo: true,
  },
]

const seedContent = {
  settings: {
    siteName: 'AGUS Restaurant',
    logo: DEFAULT_LOGO,
    defaultTheme: 'system',
    contact: {
      phone: '+966 11 000 0000',
      email: 'hello@agus-restaurant.demo',
      addressEn: 'Riyadh, Saudi Arabia (demo contact)',
      addressAr: 'الرياض، المملكة العربية السعودية (بيانات تجريبية)',
    },
    socials: [
      { id: 'soc_instagram', platform: 'Instagram', label: 'Instagram', href: 'https://instagram.com', active: true },
      { id: 'soc_x', platform: 'X', label: 'X (Twitter)', href: 'https://x.com', active: true },
      { id: 'soc_facebook', platform: 'Facebook', label: 'Facebook', href: 'https://facebook.com', active: true },
      { id: 'soc_tiktok', platform: 'TikTok', label: 'TikTok', href: 'https://tiktok.com', active: true },
    ],
    seoTitle: 'AGUS Restaurant — Authentic Japanese Dining',
    metaDescription:
      'Discover AGUS Restaurant: premium sushi, ramen and Japanese signature dishes, served with modern hospitality.',
  },
  header: {
    logo: DEFAULT_LOGO,
    nav: [
      { id: 'nav_home', label: 'Home', href: '/', active: true },
      { id: 'nav_menu', label: 'Menu', href: '/menu', active: true },
      { id: 'nav_about', label: 'About', href: '/#about', active: true },
      { id: 'nav_branches', label: 'Branches', href: '/#branches', active: true },
      { id: 'nav_contact', label: 'Contact', href: '/#contact', active: true },
    ],
    showThemeToggle: true,
    showHistory: true,
  },
  hero: {
    slides: [
      {
        id: 'slide_sushi',
        image: publicAsset('/images/hero-sushi.jpg'),
        headingEn: 'Taste the Authentic Japanese Experience',
        headingAr: 'تذوّق التجربة اليابانية الأصيلة',
        descriptionEn: 'Fresh ingredients, exceptional taste. A modern Japanese dining experience crafted with quiet precision.',
        descriptionAr: 'مكونات طازجة ومذاق استثنائي. تجربة يابانية حديثة مصنوعة بعناية وهدوء.',
        ctaTextEn: 'Explore Menu',
        ctaTextAr: 'استكشف القائمة',
        link: '/menu',
        active: true,
        order: 1,
      },
      {
        id: 'slide_ramen',
        image: publicAsset('/images/hero-ramen.jpg'),
        headingEn: 'Crafted Bowls, Timeless Tradition',
        headingAr: 'أطباق مصنوعة بحب وتقاليد عريقة',
        descriptionEn: 'Slow-simmered broths, springy noodles and the warm ritual of a perfect bowl of ramen.',
        descriptionAr: 'مرق مطهو ببطء، نودلز طازجة، وطقس دافئ حول طبق رامن مثالي.',
        ctaTextEn: 'View Menu',
        ctaTextAr: 'اطّلع على القائمة',
        link: '/menu',
        active: true,
        order: 2,
      },
      {
        id: 'slide_room',
        image: publicAsset('/images/hero-interior.jpg'),
        headingEn: 'An Evening to Remember',
        headingAr: 'أمسية لا تُنسى',
        descriptionEn: 'Warm light, considered detail and a table made for unhurried conversation.',
        descriptionAr: 'ضوء دافئ، تفاصيل مدروسة، وطاولة صُممت للأحاديث الهادئة.',
        ctaTextEn: 'Discover Our Story',
        ctaTextAr: 'اكتشف قصتنا',
        link: '/#about',
        active: true,
        order: 3,
      },
    ],
  },
  signature: {
    kickerEn: 'Chef’s Selection',
    kickerAr: 'اختيار الشيف',
    headingEn: 'Our Signature Dishes',
    headingAr: 'أطباقنا المميزة',
    descriptionEn: 'A curated selection of the dishes our guests return for — precise, seasonal and unmistakably AGUS.',
    descriptionAr: 'تشكيلة مختارة من الأطباق التي يعود إليها ضيوفنا — دقيقة، موسمية، وبطابع أغس الذي لا يُنسى.',
    foodIds: [
      'food_dynamite-shrimp',
      'food_californian-maki',
      'food_samurai-salmon',
      'food_chicken-cashew',
      'food_beef-fillet',
      'food_teriyaki-salmon',
    ],
    maxItems: 6,
  },
  about: {
    image: publicAsset('/images/chef.jpg'),
    kickerEn: 'Our Story',
    kickerAr: 'قصتنا',
    headingEn: 'The Art of Japanese Hospitality',
    headingAr: 'فن الضيافة اليابانية',
    descriptionEn:
      'AGUS was born from a simple belief: that a great meal should feel both precise and personal. Every plate begins with careful sourcing, patient preparation and a deep respect for Japanese craft. Our kitchen balances tradition with a modern, quietly luxurious point of view — so each visit feels familiar, yet never ordinary.',
    descriptionAr:
      'وُلد أغس من إيمان بسيط: أن الوجبة العظيمة يجب أن تجمع بين الدقة والدفء الإنساني. كل طبق يبدأ باختيار دقيق للمكونات، وتحضير صبور، واحترام عميق للحرفية اليابانية. يوازن مطبخنا بين التقاليد ورؤية حديثة تتسم بالهدوء والفخامة، لتكون كل زيارة مألوفة ومميزة في آن واحد.',
    buttonTextEn: 'Discover Our Story',
    buttonTextAr: 'اكتشف قصتنا',
    buttonLink: '/menu',
  },
  branches: {
    kickerEn: 'Visit Us',
    kickerAr: 'زورونا',
    headingEn: 'Branches & Contact',
    headingAr: 'الفروع والتواصل',
    descriptionEn: 'Find your nearest AGUS and join us for an unhurried Japanese meal.',
    descriptionAr: 'اعثر على أقرب فرع لأغس وشاركنا وجبة يابانية هادئة.',
    branchIds: ['branch_riyadh', 'branch_jeddah', 'branch_dammam'],
  },
  footer: {
    logo: DEFAULT_LOGO,
    taglineEn: 'Modern Japanese dining, crafted with quiet precision.',
    taglineAr: 'تجربة يابانية حديثة، مصنوعة بعناية وهدوء.',
    quickLinks: [
      { id: 'fl_home', labelEn: 'Home', labelAr: 'الرئيسية', href: '/', active: true },
      { id: 'fl_menu', labelEn: 'Menu', labelAr: 'القائمة', href: '/menu', active: true },
      { id: 'fl_about', labelEn: 'About', labelAr: 'من نحن', href: '/#about', active: true },
      { id: 'fl_branches', labelEn: 'Branches', labelAr: 'الفروع', href: '/#branches', active: true },
      { id: 'fl_contact', labelEn: 'Contact', labelAr: 'التواصل', href: '/#contact', active: true },
    ],
    contact: {
      phone: '+966 11 000 0000',
      email: 'hello@agus-restaurant.demo',
      addressEn: 'Riyadh, Saudi Arabia (demo contact)',
      addressAr: 'الرياض، المملكة العربية السعودية (بيانات تجريبية)',
    },
    socials: [
      { id: 'fs_instagram', platform: 'Instagram', label: 'Instagram', href: 'https://instagram.com', active: true },
      { id: 'fs_x', platform: 'X', label: 'X (Twitter)', href: 'https://x.com', active: true },
      { id: 'fs_facebook', platform: 'Facebook', label: 'Facebook', href: 'https://facebook.com', active: true },
      { id: 'fs_tiktok', platform: 'TikTok', label: 'TikTok', href: 'https://tiktok.com', active: true },
    ],
    copyrightEn: '© 2026 AGUS Restaurant. All rights reserved.',
    copyrightAr: '© ٢٠٢٦ مطعم أغس. جميع الحقوق محفوظة.',
  },
  homepageSections: [
    { id: 'sec_header', type: 'header', title: 'Header & Navigation', active: true, order: 1 },
    { id: 'sec_hero', type: 'hero', title: 'Hero Banner & Slider', active: true, order: 2 },
    { id: 'sec_signature', type: 'signature', title: 'Signature Dishes', active: true, order: 3 },
    { id: 'sec_about', type: 'about', title: 'About AGUS', active: true, order: 4 },
    { id: 'sec_branches', type: 'branches', title: 'Branches & Contact', active: true, order: 5 },
    { id: 'sec_footer', type: 'footer', title: 'Footer', active: true, order: 6 },
  ],
  categories,
  foods,
  branchesList,
}

export function createSeedContent() {
  const clone = JSON.parse(JSON.stringify(seedContent))
  clone.homepageSections = clone.homepageSections.map((section, index) => ({ ...section, order: index + 1 }))
  return clone
}

export function createSeedMeta() {
  const now = Date.now()
  return {
    seedVersion: SEED_VERSION,
    lastSaved: null,
    lastPublished: now - 1000 * 60 * 60 * 6,
    activity: [
      { id: 'act_1', type: 'food', action: 'updated', label: 'Dynamite Shrimp', at: now - 1000 * 60 * 18 },
      { id: 'act_2', type: 'homepage', action: 'published', label: 'Homepage content', at: now - 1000 * 60 * 60 * 6 },
      { id: 'act_3', type: 'category', action: 'updated', label: 'Beverages', at: now - 1000 * 60 * 60 * 24 },
      { id: 'act_4', type: 'branch', action: 'updated', label: 'AGUS Jeddah — Corniche', at: now - 1000 * 60 * 60 * 30 },
    ],
  }
}
