import { KEYS, SEED_VERSION } from '../lib/storage'
import { publicAsset, rewriteLegacyAssetPath } from '../lib/utils'
import { menuCategories, menuFoods } from './menu'

export const DEMO_ADMIN = {
  name: 'AGUS Admin',
  email: 'admin@agus.com',
  password: 'agus123',
  role: 'Administrator',
  phone: '+966 11 000 0000',
}

export const DEFAULT_LOGO = publicAsset('/brand/agus-logo.svg')
export const DEFAULT_LOGO_DARK = publicAsset('/brand/agus-logo-dark.svg')

// One-time, in-place migration of stored image paths: content/drafts/cart/
// orders saved before the WebP conversion still point at .jpg/.png files that
// no longer exist. Only exact known legacy asset paths are rewritten (see
// rewriteLegacyAssetPath); admin uploads (data URLs) and external URLs are
// untouched, and nothing else in localStorage is changed.
function migrateStoredAssetPaths() {
  if (typeof window === 'undefined') return
  const keys = [KEYS.content, KEYS.draft, KEYS.pageDrafts, KEYS.cart, KEYS.orders]
  const walk = (value) => {
    if (typeof value === 'string') return rewriteLegacyAssetPath(value)
    if (Array.isArray(value)) return value.map(walk)
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v)]))
    }
    return value
  }
  keys.forEach((key) => {
    try {
      const raw = window.localStorage.getItem(key)
      if (!raw || !/\.(?:jpg|jpeg|png)/i.test(raw)) return
      const next = JSON.stringify(walk(JSON.parse(raw)))
      if (next !== raw) window.localStorage.setItem(key, next)
    } catch {
      // Corrupt/unavailable storage is handled by the store's own fallbacks.
    }
  })
}
migrateStoredAssetPaths()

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


// Dynamic menu sections (Fixing List #5) + Universal Package Builder seed
// packages (Fixing List #4), converted from the existing promotion dishes.
// Everything here is admin-editable demo data, nothing is hardcoded in UI.
const menuSections = [
  { id: 'msec_promotions', nameEn: 'Promotions', nameAr: 'العروض', descEn: 'Limited-time offers and set menus.', descAr: 'عروض لفترة محدودة وقوائم خاصة.', active: true, order: 1 },
  { id: 'msec_gathering', nameEn: 'Gathering Boxes', nameAr: 'صناديق الجمعات', descEn: 'Boxes made for sharing.', descAr: 'صناديق مصممة للمشاركة.', active: true, order: 2 },
]

const noSchedule = () => ({
  weekdays: { enabled: false, days: [] },
  dateRange: { enabled: false, start: '', end: '' },
  dailyTime: { enabled: false, start: '11:00', end: '17:00' },
})

const packages = [
  {
    id: 'pkg_gathering_box',
    nameEn: 'Gathering Box',
    nameAr: 'صندوق الجمعات',
    descEn: 'Choose Dynamite Shrimp or Edamame, then pick up to 5 sushi items. Buy 2 boxes and get a free crab salad and laksa soup.',
    descAr: 'اختر روبيان ديناميت أو إدامامي، ثم اختر حتى 5 أصناف سوشي. اشترِ صندوقين واحصل على سلطة كراب وشوربة لاكسا مجاناً.',
    image: publicAsset('/images/menu/gathering_box.webp'),
    price: 190,
    pricingMode: 'fixed',
    quantityTiers: [],
    active: true,
    paused: false,
    order: 1,
    sectionId: 'msec_gathering',
    fixedItemsEnabled: false,
    fixedItems: [],
    selectionGroups: [
      {
        id: 'grp_starter', nameEn: 'Choose your starter', nameAr: 'اختر المقبلات',
        min: 1, max: 1, exact: 1, allowRepeat: false, repeatLimit: 1,
        items: [
          { id: 'gi_shrimp', foodId: 'food_dynamite-shrimp', extraCharge: 0 },
          { id: 'gi_edamame', foodId: 'food_edamame', extraCharge: 0 },
        ],
      },
      {
        id: 'grp_sushi', nameEn: 'Pick up to 5 sushi items', nameAr: 'اختر حتى 5 أصناف سوشي',
        min: 1, max: 5, exact: null, allowRepeat: true, repeatLimit: 2,
        items: [
          { id: 'gi_tempura', foodId: 'food_tempura-maki', extraCharge: 0 },
          { id: 'gi_crab_hoso', foodId: 'food_crab-hoso-maki', extraCharge: 0 },
          { id: 'gi_crispy', foodId: 'food_crispy-crazy', extraCharge: 0 },
          { id: 'gi_crab_maki', foodId: 'food_crab-maki', extraCharge: 0 },
          { id: 'gi_californian', foodId: 'food_californian-maki', extraCharge: 0 },
        ],
      },
    ],
    optionalItems: [
      { id: 'opt_drink', foodId: 'food_soft-drink', extraCharge: 8, maxQty: 4 },
    ],
    freeItems: [],
    quantityOffers: [
      {
        id: 'qo_buy2', minQty: 2,
        freeItems: [
          { id: 'qof_salad', foodId: 'food_kani-salad', qty: 1 },
          { id: 'qof_laksa', foodId: 'food_laksa', qty: 1 },
        ],
        messageEn: 'Buy 2 Gathering Boxes and get a free crab salad and laksa soup.',
        messageAr: 'اشترِ صندوقين واحصل على سلطة كراب وشوربة لاكسا مجاناً.',
      },
    ],
    offerRule: 'stack',
    promo: {
      titleEn: 'Gathering Box Offer', titleAr: 'عرض صندوق الجمعات',
      badgeEn: 'Buy 2 · Free items', badgeAr: 'اشترِ 2 · أصناف مجانية',
      messageEn: 'Buy 2 Gathering Boxes for SAR 380 and get a free crab salad and laksa soup.',
      messageAr: 'اشترِ صندوقين بـ 380 ريال واحصل على سلطة كراب وشوربة لاكسا مجاناً.',
      showOnCard: true, showOnDetails: true,
    },
    highlight: {
      home: true, menu: true, order: 1, layout: 'slider',
      image: '', titleEn: '', titleAr: '', descEn: '', descAr: '', messageEn: '', messageAr: '',
      homeContent: {}, menuContent: {},
    },
    schedule: noSchedule(),
    expiredBehavior: 'hide',
  },
  {
    id: 'pkg_lunch_mood',
    nameEn: 'Your Lunch With Your Mood',
    nameAr: 'غداك على ذوقك',
    descEn: 'Choose 2 maki items, a salad or soup, and a soft drink or sparkling water. Valid daily until 5 PM.',
    descAr: 'اختر صنفين ماكي وسلطة أو شوربة ومشروباً غازياً أو ماءً فوّاراً. متاح يومياً حتى 5 مساءً.',
    image: publicAsset('/images/menu/lunch_with_your_mood.webp'),
    price: 57,
    pricingMode: 'fixed',
    quantityTiers: [],
    active: true,
    paused: false,
    order: 1,
    sectionId: 'msec_promotions',
    fixedItemsEnabled: false,
    fixedItems: [],
    selectionGroups: [
      {
        id: 'grp_maki', nameEn: 'Choose 2 maki items', nameAr: 'اختر صنفين ماكي',
        min: 2, max: 2, exact: 2, allowRepeat: false, repeatLimit: 1,
        items: [
          { id: 'gi_crispy2', foodId: 'food_crispy-crazy', extraCharge: 0 },
          { id: 'gi_cal2', foodId: 'food_californian-maki', extraCharge: 0 },
          { id: 'gi_temp2', foodId: 'food_tempura-maki', extraCharge: 0 },
          { id: 'gi_crab2', foodId: 'food_crab-maki', extraCharge: 0 },
        ],
      },
      {
        id: 'grp_side', nameEn: 'Salad or soup', nameAr: 'سلطة أو شوربة',
        min: 1, max: 1, exact: 1, allowRepeat: false, repeatLimit: 1,
        items: [
          { id: 'gi_salad', foodId: 'food_agus-salad', extraCharge: 0 },
          { id: 'gi_tomyum', foodId: 'food_tom-yum-soup', extraCharge: 0 },
        ],
      },
      {
        id: 'grp_drink', nameEn: 'Your drink', nameAr: 'مشروبك',
        min: 1, max: 1, exact: 1, allowRepeat: false, repeatLimit: 1,
        items: [
          { id: 'gi_soft', foodId: 'food_soft-drink', extraCharge: 0 },
          { id: 'gi_spark', foodId: 'food_sparkling-water', extraCharge: 0 },
        ],
      },
    ],
    optionalItems: [],
    freeItems: [],
    quantityOffers: [],
    offerRule: 'stack',
    promo: {
      titleEn: 'Lunch Offer', titleAr: 'عرض الغداء',
      badgeEn: 'Daily till 5 PM', badgeAr: 'يومياً حتى 5 مساءً',
      messageEn: 'Valid daily until 5 PM (Asia/Riyadh).',
      messageAr: 'متاح يومياً حتى الساعة 5 مساءً.',
      showOnCard: true, showOnDetails: true,
    },
    highlight: {
      home: false, menu: true, order: 2, layout: 'slider',
      image: '', titleEn: '', titleAr: '', descEn: '', descAr: '', messageEn: '', messageAr: '',
      homeContent: {}, menuContent: {},
    },
    schedule: {
      weekdays: { enabled: false, days: [] },
      dateRange: { enabled: false, start: '', end: '' },
      dailyTime: { enabled: true, start: '11:00', end: '17:00' },
    },
    expiredBehavior: 'hide',
  },
  {
    id: 'pkg_all_you_can_eat',
    nameEn: 'All You Can Eat — Sun & Mon',
    nameAr: 'عرض الأكل حتى الشبع — الأحد والاثنين',
    descEn: 'Edamame and AGUS Salad, plus your selection of maki rolls. Sundays and Mondays only.',
    descAr: 'إدامامي وسلطة أغس مع تشكيلة من لفائف الماكي. الأحد والاثنين فقط.',
    image: publicAsset('/images/menu/all_you_can_eat.webp'),
    price: 99,
    pricingMode: 'fixed',
    quantityTiers: [],
    active: true,
    paused: false,
    order: 2,
    sectionId: 'msec_promotions',
    fixedItemsEnabled: true,
    fixedItems: [
      { id: 'fi_edamame', foodId: 'food_edamame', qty: 1 },
      { id: 'fi_salad', foodId: 'food_agus-salad', qty: 1 },
    ],
    selectionGroups: [
      {
        id: 'grp_rolls', nameEn: 'Choose your maki rolls', nameAr: 'اختر لفائف الماكي',
        min: 1, max: 7, exact: null, allowRepeat: true, repeatLimit: 3,
        items: [
          { id: 'gi_temp3', foodId: 'food_tempura-maki', extraCharge: 0 },
          { id: 'gi_cal3', foodId: 'food_californian-maki', extraCharge: 0 },
          { id: 'gi_crab3', foodId: 'food_crab-maki', extraCharge: 0 },
          { id: 'gi_mango', foodId: 'food_mango-hoso-maki', extraCharge: 0 },
          { id: 'gi_avocado', foodId: 'food_avocado-hoso-maki', extraCharge: 0 },
          { id: 'gi_crispy3', foodId: 'food_crispy-crazy', extraCharge: 0 },
        ],
      },
    ],
    optionalItems: [],
    freeItems: [],
    quantityOffers: [],
    offerRule: 'stack',
    promo: {
      titleEn: 'All You Can Eat', titleAr: 'الأكل حتى الشبع',
      badgeEn: 'Sun & Mon only', badgeAr: 'الأحد والاثنين فقط',
      messageEn: 'Available Sundays and Mondays only.',
      messageAr: 'متاح يومي الأحد والاثنين فقط.',
      showOnCard: true, showOnDetails: true,
    },
    highlight: {
      home: true, menu: true, order: 3, layout: 'slider',
      image: '', titleEn: '', titleAr: '', descEn: '', descAr: '', messageEn: '', messageAr: '',
      homeContent: {}, menuContent: {},
    },
    schedule: {
      weekdays: { enabled: true, days: ['Sunday', 'Monday'] },
      dateRange: { enabled: false, start: '', end: '' },
      dailyTime: { enabled: false, start: '11:00', end: '17:00' },
    },
    expiredBehavior: 'hide',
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
      { id: 'nav_home', label: 'Home', labelAr: 'الرئيسية', href: '/', active: true },
      { id: 'nav_menu', label: 'Menu', labelAr: 'القائمة', href: '/menu', active: true },
      { id: 'nav_about', label: 'About', labelAr: 'من نحن', href: '/#about', active: true },
      { id: 'nav_branches', label: 'Branches', labelAr: 'الفروع', href: '/#branches', active: true },
      { id: 'nav_contact', label: 'Contact', labelAr: 'التواصل', href: '/#contact', active: true },
    ],
    showThemeToggle: true,
    showHistory: true,
  },
  hero: {
    slides: [
      {
        id: 'slide_sushi',
        image: publicAsset('/images/hero-sushi.webp'),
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
        image: publicAsset('/images/hero-ramen.webp'),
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
        image: publicAsset('/images/hero-interior.webp'),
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
    image: publicAsset('/images/chef.webp'),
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
  packages,
  menuSections,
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
