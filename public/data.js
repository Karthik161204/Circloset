// CIRCLOSET 2.0 — Core Data Model, Seed, Translations & Helpers

const IC = {
  home: 'M3 11l9-8 9 8v10H3zM9 21v-7h6v7',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5',
  cal: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
  hanger: 'M12 6a2 2 0 112 2c0 1-2 1.5-2 3M12 11l9 6H3z',
  leaf: 'M5 19C5 9 11 4 20 4c0 9-5 15-15 15zM5 19l8-8',
  user: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c0-4 4-6 8-6s8 2 8 6',
  bell: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4',
  heart: 'M12 20S4 14.5 4 9a4 4 0 018-1 4 4 0 018 1c0 5.5-8 11-8 11z',
  pin: 'M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11zM12 7a3 3 0 100 6 3 3 0 000-6z',
  check: 'M5 12l5 5 9-10',
  shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
  admin: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  msg: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z',
  spark: 'M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  menu: 'M4 6h16M4 12h16M4 18h16',
  gift: 'M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 110-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 100-5C13 2 12 7 12 7z',
  flag: 'M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7',
  moon: 'M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z',
  layers: 'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
  plus: 'M12 5v14M5 12h14',
  x: 'M18 6L6 18M6 6l12 12'
};

const ic = (n, cls = 'ic') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n] || IC.spark}"/></svg>`;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
const pad = n => String(n).padStart(2, '0');
const iso = (o = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + o);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const df = s => s ? new Date(s + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—';
const dfl = s => s ? new Date(s + 'T00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) : '—';
const nd = (a, b) => Math.max(1, Math.round((new Date(b + 'T00:00') - new Date(a + 'T00:00')) / 864e5) + 1);
const addd = (s, n) => {
  const d = new Date(s + 'T00:00');
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const AREAS = {
  'Velachery': [12.976, 80.221],
  'Tambaram': [12.925, 80.127],
  'Anna Nagar': [13.085, 80.210],
  'T. Nagar': [13.041, 80.234],
  'Adyar': [13.006, 80.257],
  'Chromepet': [12.951, 80.146],
  'Pallavaram': [12.967, 80.149],
  'Guindy': [13.007, 80.221],
  'Porur': [13.038, 80.157],
  'OMR': [12.912, 80.227]
};

const PICK = {
  'Velachery': 'Velachery MRTS Station, Gate 1',
  'Tambaram': 'Tambaram Railway Station, East Entrance',
  'Anna Nagar': 'Anna Nagar Tower Metro, Gate 2',
  'T. Nagar': 'Panagal Park Main Gate',
  'Adyar': 'Adyar Gate Junction, Main Road',
  'Chromepet': 'Chromepet Bus Terminus, GST Road',
  'Pallavaram': 'Pallavaram Flyover Metro Point',
  'Guindy': 'Guindy Metro Station, Gate 1',
  'Porur': 'Porur Junction, Near Bus Stop',
  'OMR': 'OMR Thoraipakkam Toll Plaza Meetup'
};

const DEFAULT_CATS = [
  'Shirts', 'T-shirts', 'Trousers', 'Dresses', 'Sarees',
  'Kurtis', 'Jackets', 'Ethnic Wear', 'Party Wear', 'Wedding Wear', 'Accessories'
];

const OCC = {
  W: 'Wedding',
  I: 'Interview',
  P: 'Party',
  C: 'College Event',
  F: 'Festival',
  S: 'Photoshoot',
  O: 'Formal Event',
  D: 'Casual'
};

const REL = {
  Wedding: ['Festival', 'Formal Event'],
  Festival: ['Wedding', 'College Event'],
  Interview: ['Formal Event'],
  'Formal Event': ['Interview', 'Wedding'],
  Party: ['Photoshoot', 'College Event'],
  Photoshoot: ['Party'],
  'College Event': ['Party', 'Festival', 'Casual'],
  Casual: ['College Event', 'Party']
};

const SZ = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const SIZE_CHART = {
  XS: { chest: 84, waist: 68, hip: 90 },
  S:  { chest: 89, waist: 73, hip: 95 },
  M:  { chest: 94, waist: 78, hip: 100 },
  L:  { chest: 100, waist: 84, hip: 106 },
  XL: { chest: 106, waist: 91, hip: 112 },
  XXL:{ chest: 114, waist: 99, hip: 120 }
};

const BOOKING_STAGES = [
  'Requested', 'Accepted', 'Ready for Pickup', 'Picked Up',
  'Active', 'Return Pending', 'Returned'
];
const ALL_BOOKING_STATUSES = [
  'Requested', 'Accepted', 'Rejected', 'Ready for Pickup',
  'Picked Up', 'Active', 'Return Pending', 'Returned', 'Cancelled'
];

const CFG0 = {
  w: { Occasion: 25, Size: 20, Budget: 20, Availability: 15, Style: 10, Distance: 10 },
  kg: 0.6,
  water: 2000,
  fee: 10,
  feePlus: 6,
  del: 80,
  referralReward: 150
};

// Bilingual UI Dictionary (English + Tamil)
const I18N = {
  en: {
    tagline: 'Wear More. Buy Less. Share More.',
    nav_home: 'Home',
    nav_explore: 'Explore',
    nav_categories: 'Categories',
    nav_how: 'How It Works',
    nav_studio: 'Style Studio',
    nav_community: 'Community',
    nav_about: 'About',
    nav_login: 'Login',
    nav_profile: 'Profile',
    hero_badge: 'Chennai Community · Hyperlocal Circular Fashion',
    hero_title: 'Wear More. Buy Less. Share More.',
    hero_sub: 'Rent occasion-ready outfits from neighbours across Chennai — or turn the clothes sitting in your wardrobe into steady income.',
    cta_explore: 'Explore Clothes',
    cta_lend: 'Start Lending',
    smart_match: 'Smart Match',
    featured: 'Featured Listings',
    popular_cats: 'Popular Categories',
    trending: 'Trending Outfits',
    impact_title: 'Your Circular Fashion Impact',
    testimonials: 'Community Stories',
    lender_benefits: 'Why Lend on CIRCLOSET',
    faq_title: 'Frequently Asked Questions',
    book_now: 'Book Now',
    available: 'Available',
    booked: 'Booked',
    unavailable: 'Unavailable',
    clear_filters: 'Clear all filters',
    search_placeholder: 'Search shirts, sarees, blazers, brands...'
  },
  ta: {
    tagline: 'அதிகம் அணியுங்கள். குறைவாக வாங்குங்கள். அதிகம் பகிருங்கள்.',
    nav_home: 'முகப்பு',
    nav_explore: 'உலாவு',
    nav_categories: 'வகைகள்',
    nav_how: 'செயல்பாடு',
    nav_studio: 'ஸ்டைல் ஸ்டுடியோ',
    nav_community: 'சமூகம்',
    nav_about: 'எங்களைப் பற்றி',
    nav_login: 'உள்நுழைக',
    nav_profile: 'சுயவிவரம்',
    hero_badge: 'சென்னை சமூகம் · உள்ளூர் ஆடை பகிர்வு தளம்',
    hero_title: 'அதிகம் அணியுங்கள். குறைவாக வாங்குங்கள். அதிகம் பகிருங்கள்.',
    hero_sub: 'சென்னையில் உங்கள் அருகிலுள்ளவர்களிடம் இருந்து விழா ஆடைகளை வாடகைக்கு எடுங்கள் — அல்லது உங்கள் அலமாரியில் உள்ள ஆடைகள் மூலம் வருமானம் ஈட்டுங்கள்.',
    cta_explore: 'ஆடைகளைப் பார்க்க',
    cta_lend: 'ஆடை பகிரத் தொடங்குங்கள்',
    smart_match: 'ஸ்மார்ட் தேர்வு',
    featured: 'சிறப்பு ஆடைகள்',
    popular_cats: 'பிரபல வகைகள்',
    trending: 'ட்ரெண்டிங் ஆடைகள்',
    impact_title: 'உங்கள் வட்டார ஆடை தாக்கம்',
    testimonials: 'சமூக அனுபவங்கள்',
    lender_benefits: 'ஏன் CIRCLOSET-ல் பகிர வேண்டும்',
    faq_title: 'அடிக்கடி கேட்கப்படும் கேள்விகள்',
    book_now: 'இப்போது முன்பதிவு செய்',
    available: 'கிடைக்கிறது',
    booked: 'முன்பதிவு செய்யப்பட்டது',
    unavailable: 'கிடைக்கவில்லை',
    clear_filters: 'அனைத்து வடிகட்டிகளையும் அழி',
    search_placeholder: 'சட்டை, சேலை, பிளேசர், பிராண்ட் தேடுக...'
  }
};

const t = key => (I18N[S?.lang || 'en'] && I18N[S?.lang || 'en'][key]) || I18N.en[key] || key;

const OWNERS = [
  { id: 'u1', n: 'Meera S.', area: 'Velachery', v: 1, ret: 98, joined: '2025-04-12' },
  { id: 'u2', n: 'Arjun K.', area: 'Guindy', v: 1, ret: 96, joined: '2025-05-20' },
  { id: 'u3', n: 'Divya R.', area: 'Anna Nagar', v: 1, ret: 100, joined: '2025-02-08' },
  { id: 'u4', n: 'Karthik V.', area: 'T. Nagar', v: 1, ret: 94, joined: '2025-06-15' },
  { id: 'u5', n: 'Lakshmi N.', area: 'Adyar', v: 1, ret: 99, joined: '2025-01-19' },
  { id: 'u6', n: 'Rahul M.', area: 'Tambaram', v: 0, ret: 91, joined: '2025-08-03' },
  { id: 'u7', n: 'Sneha P.', area: 'Porur', v: 1, ret: 97, joined: '2025-03-27' },
  { id: 'u8', n: 'Vignesh T.', area: 'OMR', v: 1, ret: 95, joined: '2025-07-10' },
  { id: 'u9', n: 'Anitha B.', area: 'Chromepet', v: 1, ret: 100, joined: '2025-04-30' },
  { id: 'u10', n: 'Farhan A.', area: 'Pallavaram', v: 1, ret: 93, joined: '2025-09-01' }
];

// [title, cat, size, brand, colorHex, occCodes, style, cond, cleanDays, price, deposit, area, rating, rentals, ownerIdx, gender, mrp, blockedOffsets, localDist, desc]
const SEED_ITEMS = [
  ['Emerald Green Anarkali', 'Wedding Wear', 'M', 'Biba', '#1f7a5a', 'WFCO', 'Elegant', 'Excellent', 2, 650, 1500, 'Velachery', 4.8, 42, 0, 'F', 3200, [[14, 16]], 1.2, 'Floor-length embroidered Anarkali with matching dupatta. Ideal for sangeet, weddings, and festive evenings.'],
  ['Tailored Black Blazer', 'Jackets', 'L', 'Zara', '#1c1c1c', 'IOSP', 'Formal', 'Excellent', 3, 450, 1500, 'Guindy', 4.7, 31, 1, 'U', 4500, [], 1.1, 'Structured single-breasted black blazer with satin lapel lining. Sharp fit for interviews and corporate events.'],
  ['Designer Bridal Lehenga', 'Wedding Wear', 'S', 'Libas', '#b03a48', 'WF', 'Traditional', 'Like New', 1, 900, 3000, 'Anna Nagar', 4.9, 57, 2, 'F', 12000, [[1, 3]], 0.9, 'Crimson & gold zari work lehenga set with net dupatta and stitched blouse.'],
  ['Cream Silk Sherwani', 'Ethnic Wear', 'XL', 'Manyavar', '#e5d8b8', 'WF', 'Traditional', 'Excellent', 4, 750, 2500, 'T. Nagar', 4.6, 24, 3, 'M', 8500, [], 1.5, 'Classic ivory-cream raw silk sherwani with antique buttons and churidar.'],
  ['Royal Blue Kanjivaram Saree', 'Sarees', 'Free', 'Nalli', '#1f3d7a', 'WFC', 'Traditional', 'Excellent', 5, 550, 2000, 'Adyar', 4.9, 63, 4, 'F', 7500, [], 1.2, 'Pure mulberry silk Kanjivaram saree with temple border and unstitched/M blouse option.'],
  ['Pastel Pink Georgette Saree', 'Sarees', 'Free', 'Sangria', '#e8b4bc', 'CPF', 'Elegant', 'Good', 6, 350, 1200, 'Porur', 4.5, 19, 6, 'F', 2400, [], 1.9, 'Lightweight pastel georgette saree with subtle sequin border, easy to drape for college farewells.'],
  ['Navy Slim-Fit Suit', 'Party Wear', 'M', 'Raymond', '#1b2a49', 'IOW', 'Formal', 'Like New', 2, 800, 3000, 'Anna Nagar', 4.8, 28, 7, 'M', 9500, [], 1.3, 'Two-piece navy wool-blend suit with tailored trousers. Dry cleaned after every rental.'],
  ['Mustard Cotton Silk Kurti', 'Kurtis', 'L', 'Fabindia', '#d9a520', 'FCD', 'Traditional', 'Excellent', 3, 300, 1000, 'Tambaram', 4.6, 22, 5, 'F', 2800, [], 0.8, 'Breathable handloom cotton-silk kurti with block print detailing.'],
  ['Wine Velvet Evening Gown', 'Party Wear', 'M', 'Mango', '#6b1f3a', 'PSW', 'Elegant', 'Excellent', 4, 850, 2500, 'T. Nagar', 4.7, 26, 2, 'F', 7000, [[6, 8]], 1.0, 'Rich wine velvet floor-length gown with subtle side slit for cocktail nights and receptions.'],
  ['Sage Green Cocktail Dress', 'Dresses', 'S', 'AND', '#7d9b76', 'PSC', 'Modern', 'Like New', 1, 500, 1500, 'Adyar', 4.8, 35, 8, 'F', 3600, [], 0.7, 'Pleated midi cocktail dress in sage green. Comfortable and photogenic.'],
  ['Ivory Kurta with Nehru Jacket', 'Kurtis', 'M', 'Manyavar', '#efe6d5', 'WFC', 'Elegant', 'Excellent', 3, 500, 1800, 'Velachery', 4.5, 18, 3, 'M', 4500, [], 1.1, 'Crisp ivory kurta paired with a textured woven Nehru jacket.'],
  ['Oxford Crisp White Shirt', 'Shirts', 'M', 'Marks & Spencer', '#f5f5f2', 'IOD', 'Formal', 'Like New', 2, 220, 700, 'OMR', 4.7, 29, 7, 'M', 2600, [], 0.9, '100% Egyptian cotton formal white shirt, freshly steamed and starched.'],
  ['Linen Olive Casual Shirt', 'Shirts', 'L', 'linen club', '#5e6b4c', 'DCD', 'Modern', 'Excellent', 2, 240, 800, 'Chromepet', 4.6, 16, 8, 'M', 2400, [], 1.1, 'Breezy Chennai-friendly pure linen shirt in olive green.'],
  ['Oversized Vintage Graphic Tee', 'T-shirts', 'L', 'H&M', '#2d3138', 'DCP', 'Modern', 'Good', 1, 150, 500, 'Velachery', 4.5, 14, 0, 'U', 1499, [], 0.8, 'Heavyweight cotton streetwear tee, great for campus fests and photoshoots.'],
  ['Sage Relaxed Polo T-shirt', 'T-shirts', 'M', 'Uniqlo', '#6d8270', 'DC', 'Modern', 'Like New', 2, 180, 600, 'Pallavaram', 4.7, 19, 9, 'M', 1990, [], 1.0, 'Airism breathable knit polo, versatile for smart-casual meetups.'],
  ['Pleated Charcoal Trousers', 'Trousers', 'M', 'Zara', '#36393f', 'IOD', 'Formal', 'Excellent', 2, 280, 900, 'Guindy', 4.8, 25, 1, 'U', 3200, [], 1.2, 'High-rise pleated tailored trousers that pair effortlessly with shirts or blazers.'],
  ['Beige Linen Chino Trousers', 'Trousers', 'L', 'Massimo Dutti', '#c9bc9c', 'DOC', 'Modern', 'Like New', 3, 300, 1000, 'Adyar', 4.7, 17, 4, 'M', 4200, [], 0.9, 'Tailored summer-weight linen chinos in warm sand beige.'],
  ['Denim Trucker Jacket', 'Jackets', 'M', 'Levi\'s', '#3c5a78', 'DCP', 'Modern', 'Excellent', 4, 350, 1100, 'OMR', 4.8, 27, 7, 'U', 4500, [], 1.3, 'Classic medium-wash denim jacket for evening outings and campus events.'],
  ['Lavender Chiffon Midi Dress', 'Dresses', 'XS', 'Only', '#b9a6d6', 'PSC', 'Modern', 'Excellent', 3, 400, 1200, 'T. Nagar', 4.5, 14, 2, 'F', 2900, [], 1.2, 'Flowy lavender chiffon wrap dress with flutter sleeves.'],
  ['Polki Necklace & Jhumka Set', 'Accessories', 'Free', 'Voylla', '#c9a24a', 'WFS', 'Traditional', 'Excellent', 2, 250, 1500, 'Velachery', 4.8, 39, 0, 'F', 3500, [], 0.6, 'Handcrafted kundan-polki choker with matching jhumkas in velvet box.'],
  ['Gold Zari Kanchipuram Saree', 'Sarees', 'Free', 'Pothys', '#c9a24a', 'WF', 'Traditional', 'Excellent', 4, 700, 2500, 'Tambaram', 4.9, 48, 8, 'F', 12500, [], 1.0, 'Heirloom-grade gold zari border Kanchipuram silk saree.'],
  ['Teal Sharara Festive Set', 'Ethnic Wear', 'L', 'W for Woman', '#1b6f7a', 'WPF', 'Elegant', 'Good', 5, 600, 1800, 'Guindy', 4.6, 17, 6, 'F', 4200, [], 0.9, 'Embroidered short kurti with flared sharara pants and organza dupatta.']
];

function defaultMeas(cat, sz) {
  const base = SIZE_CHART[sz] || SIZE_CHART.M;
  const len = cat === 'Sarees' ? 550 : cat === 'Trousers' ? 102 : cat === 'Dresses' || cat === 'Wedding Wear' ? 128 : 72;
  return { chest: base.chest + 2, waist: base.waist + 2, hip: base.hip + 2, length: len };
}

function seed() {
  const items = SEED_ITEMS.map((r, i) => ({
    id: i + 1,
    t: r[0],
    c: r[1],
    s: r[2],
    b: r[3],
    col: r[4],
    occ: [...r[5]].map(x => OCC[x]),
    st: r[6],
    cd: r[7],
    clean: r[8],
    p: r[9],
    d: r[10],
    area: r[11],
    serviceAreas: [r[11]],
    r: r[12],
    n: r[13],
    o: OWNERS[r[14]].n,
    ownerId: OWNERS[r[14]].id,
    g: r[15],
    mrp: r[16],
    blk: r[17].map(x => [iso(x[0]), iso(x[1])]),
    j: r[18],
    desc: r[19],
    meas: defaultMeas(r[1], r[2]),
    live: 1,
    off: 0,
    ok: 1,
    imgs: []
  }));

  items.push(
    {
      id: 101,
      t: 'Peach Kanjivaram Silk Saree',
      c: 'Sarees',
      s: 'Free',
      b: 'Kalanjali',
      col: '#e9a48a',
      occ: ['Wedding', 'Festival', 'College Event'],
      st: 'Elegant',
      cd: 'Excellent',
      clean: 5,
      p: 450,
      d: 1500,
      area: 'Velachery',
      serviceAreas: ['Velachery', 'Guindy', 'Adyar'],
      r: 4.8,
      n: 6,
      o: 'Priya Sharma',
      ownerId: 'me',
      g: 'F',
      mrp: 5200,
      blk: [],
      j: 0.5,
      desc: 'Soft peach pure silk saree with delicate gold zari border. Stored in breathable muslin.',
      meas: defaultMeas('Sarees', 'M'),
      live: 1,
      off: 0,
      ok: 1,
      util: 35,
      imgs: []
    },
    {
      id: 102,
      t: 'Grey Wrap Party Dress',
      c: 'Dresses',
      s: 'M',
      b: 'Zara',
      col: '#8a8f98',
      occ: ['Party', 'Photoshoot'],
      st: 'Modern',
      cd: 'Good',
      clean: 9,
      p: 380,
      d: 1200,
      area: 'Velachery',
      serviceAreas: ['Velachery', 'OMR'],
      r: 4.6,
      n: 4,
      o: 'Priya Sharma',
      ownerId: 'me',
      g: 'F',
      mrp: 3200,
      blk: [],
      j: 0.5,
      desc: 'Flattering satin-finish wrap dress in slate grey. Comfortable stretch.',
      meas: defaultMeas('Dresses', 'M'),
      live: 1,
      off: 0,
      ok: 1,
      util: 22,
      imgs: []
    }
  );

  const mkBk = (id, itemId, rentPerDay, status, s, e, dep, extra = {}) => {
    const days = nd(s, e);
    const rent = (rentPerDay || 0) * days;
    const fee = Math.round(rent * 0.1);
    const del = extra.del || 0;
    return Object.assign({
      id,
      item: itemId,
      renter: 'Priya Sharma',
      renterId: 'me',
      start: s,
      end: e,
      days,
      rent,
      dep,
      fee,
      del,
      creditUsed: 0,
      total: rent + dep + fee + del,
      status,
      created: iso(-20),
      rv: 0,
      ful: 'pickup',
      paymentStatus: status === 'Requested' ? 'Pending' : 'Paid (Demo)'
    }, extra);
  };

  const bookings = [
    mkBk('CC-24071', 10, 500, 'Returned', iso(-21), iso(-20), 1500, { rv: 1, del: 80 }),
    mkBk('CC-24118', 11, 500, 'Accepted', iso(6), iso(7), 1800),
    mkBk('CC-24102', 101, 450, 'Active', iso(-1), iso(1), 1500, { renter: 'Karthik R.', renterId: 'u20' }),
    mkBk('CC-24090', 101, 450, 'Returned', iso(-14), iso(-13), 1500, { renter: 'Ananya M.', renterId: 'u21', rv: 1 }),
    mkBk('CC-24124', 102, 380, 'Requested', iso(4), iso(5), 1200, { renter: 'Ananya M.', renterId: 'u21' })
  ];

  const users = [
    { id: 'me', name: 'Priya Sharma', email: 'priya@circloset.in', pass: 'demo123', role: 'Both', area: 'Velachery', v: 1, suspended: false, plus: 0, refCode: 'PRIYA-CC20', credits: 150, meas: { prefSize: 'M', chest: 92, waist: 76, hip: 98, height: 164 }, joined: '2025-01-10' },
    { id: 'admin', name: 'CIRCLOSET Admin', email: 'admin@circloset.in', pass: 'admin123', role: 'Admin', area: 'T. Nagar', v: 1, suspended: false, plus: 0, refCode: 'ADMIN-CC', credits: 0, meas: { prefSize: 'M', chest: 94, waist: 78, hip: 100, height: 170 }, joined: '2025-01-01' },
    ...OWNERS.map(o => ({ id: o.id, name: o.n, email: o.n.toLowerCase().replace(/[^a-z]/g, '') + '@circloset.in', pass: 'demo123', role: 'Lender', area: o.area, v: o.v, suspended: false, plus: 0, refCode: o.n.slice(0, 4).toUpperCase() + '-CC', credits: 0, joined: o.joined })),
    { id: 'u20', name: 'Karthik R.', email: 'karthik@circloset.in', pass: 'demo123', role: 'Renter', area: 'Guindy', v: 1, suspended: false, plus: 0, refCode: 'KARTHIK-CC', credits: 0, joined: '2025-05-12' },
    { id: 'u21', name: 'Ananya M.', email: 'ananya@circloset.in', pass: 'demo123', role: 'Renter', area: 'Adyar', v: 0, suspended: false, plus: 0, refCode: 'ANANYA-CC', credits: 0, joined: '2025-09-14' }
  ];

  const reviews = [
    { id: 1, b: 'CC-24071', itemId: 10, itemTitle: 'Sage Green Cocktail Dress', by: 'Priya Sharma', byId: 'me', toOwner: 'Anitha B.', rating: 5, comment: 'Spotless condition and super punctual pickup at Adyar!', date: iso(-19), verified: true, reply: 'Thank you Priya! Glad you loved the dress.', reported: false },
    { id: 2, b: 'CC-24090', itemId: 101, itemTitle: 'Peach Kanjivaram Silk Saree', by: 'Ananya M.', byId: 'u21', toOwner: 'Priya Sharma', rating: 5, comment: 'Gorgeous drape and smelled fresh. Easy Velachery MRTS handoff.', date: iso(-12), verified: true, reply: '', reported: false }
  ];

  const collections = [
    { id: 'c1', name: 'Wedding', items: [1, 3, 5] },
    { id: 'c2', name: 'College', items: [6, 10, 14] },
    { id: 'c3', name: 'Party', items: [9, 10] },
    { id: 'c4', name: 'Casual', items: [12, 13, 17] }
  ];

  const savedOutfits = [
    { id: 'out1', name: 'Formal Interview Look', itemIds: [2, 12, 16], created: iso(-5) },
    { id: 'out2', name: 'Festive Saree & Polki', itemIds: [5, 20], created: iso(-2) }
  ];

  const threads = [];

  const posts = [
    {
      id: 1,
      authorId: 'u3',
      authorName: 'Divya R.',
      area: 'Anna Nagar',
      title: 'Sangeet night in rented Kanjivaram + Polki!',
      tip: 'Paired a royal blue silk saree with a statement Polki choker. Saved ₹9,500 instead of buying new for one evening.',
      itemId: 5,
      tags: ['Wedding', 'Saree', 'Sustainable'],
      likes: 24,
      likedByMe: false,
      saved: false,
      reported: false,
      date: iso(-3),
      comments: [
        { by: 'Priya Sharma', text: 'Love how the gold zari pops with Polki!', time: '2d ago' }
      ]
    },
    {
      id: 2,
      authorId: 'u2',
      authorName: 'Arjun K.',
      area: 'Guindy',
      title: 'Placement week capsule: 1 blazer, 2 trousers',
      tip: 'If you are a final-year student in Chennai, renting a tailored blazer for interview week is way smarter than spending ₹4,500.',
      itemId: 2,
      tags: ['Interview', 'StudentFriendly', 'Blazer'],
      likes: 18,
      likedByMe: true,
      saved: true,
      reported: false,
      date: iso(-1),
      comments: []
    }
  ];

  const reports = [
    {
      id: 1,
      type: 'Damage Claim',
      b: 'CC-24051',
      item: 'Cream Silk Sherwani',
      by: 'Karthik V.',
      against: 'Rahul M.',
      note: 'Small ink stain on inner cuff — dry cleaning quote ₹300.',
      amt: 300,
      dep: 2500,
      st: 'Open',
      resolutionNote: '',
      date: iso(-2)
    }
  ];

  const referrals = {
    invited: [
      { name: 'Swathi R.', email: 'swathi.r@example.in', status: 'Completed First Rental', reward: 150, date: iso(-10) }
    ],
    history: [
      { desc: 'Referral bonus: Swathi R. completed first rental', amount: 150, date: iso(-10) }
    ]
  };

  return {
    version: 3,
    user: null, // null = guest browsing, 'me' = logged-in member, 'admin' = Admin
    mode: 'rent', // 'rent' | 'lend'
    route: 'home',
    param: null,
    lang: 'en',
    exploreView: 'grid',
    studioIds: [2, 12, 16],
    lenderTab: 'overview',
    adminTab: 'overview',
    activeThread: 't1',
    me: {
      id: 'me',
      name: 'Priya Sharma',
      email: 'priya@circloset.in',
      area: 'Velachery',
      plus: 0,
      refCode: 'PRIYA-CC20',
      credits: 150,
      meas: { prefSize: 'M', chest: 92, waist: 76, hip: 98, height: 164 }
    },
    items,
    bookings,
    favsByUser: { me: [5, 11] },
    collectionsByUser: { me: collections },
    savedOutfits,
    threads,
    posts,
    reviews,
    reports,
    referrals,
    categories: [...DEFAULT_CATS],
    notifs: [],
    users,
    cfg: JSON.parse(JSON.stringify(CFG0)),
    q: { occ: 'Wedding', g: 'Any', size: 'M', style: 'Any', color: 'Any', budget: 750, start: iso(7), days: 1, max: 10, ex: null },
    f: { txt: '', cat: '', occ: '', size: '', brand: '', color: '', area: '', minP: '', maxP: '', dist: 25, sort: 'match', start: '' },
    sel: {}
  };
}

let S;
try {
  const raw2 = localStorage.getItem('circloset2');
  if (raw2) S = JSON.parse(raw2);
} catch (e) {}
if (!S || !S.favsByUser) S = seed();
if (!S.version || S.version < 3) {
  S.version = 3;
  S.threads = [];
  S.notifs = [];
  try { localStorage.setItem('circloset2', JSON.stringify(S)); } catch (e) {}
}

// Restore per-tab session so different tabs can stay logged in as different users
try {
  const sess = JSON.parse(sessionStorage.getItem('circloset_session') || 'null');
  if (sess) {
    S.user = sess.user ?? null;
    if (sess.me) S.me = sess.me;
    if (sess.mode) S.mode = sess.mode;
    if (sess.route) S.route = sess.route;
    if (sess.param !== undefined) S.param = sess.param;
    if (sess.activeThread) S.activeThread = sess.activeThread;
  }
} catch (e) {}

let T = { bell: false, mobileMenu: false, co: null, msgItem: false, activeImg: 0, editId: null };
const syncChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('circloset_sync') : null;

const save = (broadcast = true) => {
  try {
    const { user, mode, route, param, activeThread, me, ...shared } = S;
    localStorage.setItem('circloset2', JSON.stringify({ ...shared, user: null, mode: 'rent', route: 'home', param: null, activeThread: null, me: seed().me }));
    sessionStorage.setItem('circloset_session', JSON.stringify({ user, mode, route, param, activeThread, me }));
    if (broadcast && syncChannel) syncChannel.postMessage({ from: S.me?.id || 'guest', ts: Date.now() });
  } catch (e) {}
};

const toast = m => {
  const el = $('#toast');
  if (!el) return;
  el.textContent = m;
  el.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('on'), 2800);
};

const notif = (m, type = 'info', targetUserId = null) => {
  const uid = targetUserId || S.me?.id || 'me';
  const timeStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  S.notifs.unshift({ id: Date.now() + Math.floor(Math.random() * 1000), userId: uid, m, t: timeStr, ts: Date.now(), read: false, type });
  save();
};

const myNotifs = () => S.user ? S.notifs.filter(n => n.userId === (S.user === 'admin' ? 'admin' : S.me.id)) : [];
const myThreads = () => S.user ? S.threads.filter(th => (th.participants || []).includes(S.user === 'admin' ? 'admin' : S.me.id)) : [];
const threadUnread = th => (th.unreadFor && th.unreadFor[S.me.id]) || 0;
const myFavs = () => {
  if (!S.user) return [];
  const uid = S.me.id;
  if (!S.favsByUser[uid]) S.favsByUser[uid] = [];
  return S.favsByUser[uid];
};
const myCollections = () => {
  if (!S.user) return [];
  const uid = S.me.id;
  if (!S.collectionsByUser[uid]) {
    S.collectionsByUser[uid] = [
      { id: 'c1-' + uid, name: 'Wedding', items: [] },
      { id: 'c2-' + uid, name: 'College', items: [] },
      { id: 'c3-' + uid, name: 'Party', items: [] },
      { id: 'c4-' + uid, name: 'Casual', items: [] }
    ];
  }
  return S.collectionsByUser[uid];
};

// Color & Distance Helpers
const hue = h => {
  const hex = (h || '#888888').replace('#', '');
  const n = parseInt(hex.length === 3 ? hex.replace(/(.)/g, '$1$1') : hex, 16) || 0;
  const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let H = 0;
  if (d) {
    H = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    H = (H * 60 + 360) % 360;
  }
  return { H, l, s: d };
};

const cf = c => {
  const { H, l, s } = hue(c);
  if (l < 0.22) return 'Black';
  if (s < 0.08 || l > 0.85) return 'Neutral';
  return H < 20 || H >= 345 ? 'Red' : H < 70 ? 'Gold' : H < 170 ? 'Green' : H < 260 ? 'Blue' : 'Pink';
};

const hav = (a, b) => {
  const r = x => x * Math.PI / 180;
  const h = Math.sin(r(b[0] - a[0]) / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(r(b[1] - a[1]) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

const dist = it => {
  const myArea = S.me?.area || 'Velachery';
  const a1 = AREAS[myArea] || AREAS.Velachery;
  const a2 = AREAS[it.area] || AREAS.Velachery;
  if (it.area === myArea) return +(it.j || 0.8).toFixed(1);
  return +(hav(a1, a2) * 1.25 + (it.j || 0.6) * 0.4).toFixed(1);
};

// Overlapping booking prevention
function isDateBlocked(it, dStr) {
  if (!it.live || it.off) return true;
  if ((it.blk || []).some(x => dStr >= x[0] && dStr <= x[1])) return true;
  const blockingStatuses = ['Requested', 'Accepted', 'Ready for Pickup', 'Picked Up', 'Active', 'Return Pending'];
  return S.bookings.some(b => b.item === it.id && blockingStatuses.includes(b.status) && dStr >= b.start && dStr <= b.end);
}

function avail(it, s, e) {
  if (!it || !it.live || it.off || !it.ok) return false;
  if ((it.blk || []).some(x => s <= x[1] && e >= x[0])) return false;
  const blockingStatuses = ['Requested', 'Accepted', 'Ready for Pickup', 'Picked Up', 'Active', 'Return Pending'];
  return !S.bookings.some(b => b.item === it.id && blockingStatuses.includes(b.status) && s <= b.end && e >= b.start);
}

const itemStatus = (it, s, e) => !it.live || it.off ? t('unavailable') : avail(it, s, e) ? t('available') : t('booked');

// Trust Score computed from actual bookings & reviews
function ownerInfo(it) {
  const isMe = S.user && (it.ownerId === S.me.id || it.o === S.me.name);
  const ownerName = isMe ? S.me.name : it.o;
  const u = S.users.find(x => (it.ownerId && x.id === it.ownerId) || x.name === ownerName) || OWNERS.find(x => x.n === ownerName) || { v: 1, ret: 96 };
  const ownerItems = S.items.filter(x => (it.ownerId && x.ownerId === it.ownerId) || x.o === ownerName).map(x => x.id);
  const completed = S.bookings.filter(b => ownerItems.includes(b.item) && b.status === 'Returned').length + (it.ownerId && it.ownerId.startsWith('u-') ? 0 : (isMe ? 4 : 12));
  const revs = S.reviews.filter(r => r.toOwner === ownerName);
  const avgRating = revs.length ? +(revs.reduce((a, r) => a + r.rating, 0) / revs.length).toFixed(1) : (it.r || 4.7);
  return {
    id: it.ownerId || u.id || null,
    n: ownerName,
    v: u.v ? 1 : 0,
    ret: u.ret || 98,
    completed,
    rating: avgRating,
    reviewCount: revs.length
  };
}

// Matching Engine (preserved + enhanced)
function score(it, q) {
  const w = S.cfg.w, e = addd(q.start, q.days - 1), f = {};
  f.Occasion = it.occ.includes(q.occ) ? 100 : it.occ.some(o => (REL[q.occ] || []).includes(o)) ? 55 : 15;
  const i = SZ.indexOf(it.s), j = SZ.indexOf(q.size);
  f.Size = it.s === 'Free' || q.size === 'Any' || it.s === q.size ? 100 : Math.abs(i - j) === 1 ? 50 : 10;
  const cost = it.p * q.days;
  f.Budget = cost <= q.budget ? Math.min(100, Math.round(100 - (1 - cost / q.budget) * 12)) : Math.max(0, Math.round(100 - (cost - q.budget) / q.budget * 160));
  const sm = q.style === 'Any' || it.st === q.style ? 100 : 45;
  const cm = q.color === 'Any' || cf(it.col) === q.color ? 100 : 40;
  f.Style = Math.round((sm + (q.color === 'Any' ? sm : cm)) / 2);
  const d = dist(it);
  f.Distance = Math.max(0, Math.round(100 - d / q.max * 30));
  f.Availability = avail(it, q.start, e) ? 100 : 0;
  const tw = Object.values(w).reduce((a, b) => a + b, 0) || 1;
  const total = Object.keys(w).reduce((a, k) => a + w[k] * f[k], 0) / tw;
  return { t: Math.round(total), f, d, cost };
}

function matches(q) {
  const e = addd(q.start, q.days - 1);
  return S.items
    .filter(it => avail(it, q.start, e) && dist(it) <= q.max && (q.g === 'Any' || it.g === 'U' || (q.g === 'Women' ? it.g === 'F' : it.g === 'M')) && it.ok && (!S.user || S.user === 'admin' || (it.ownerId !== S.me.id && it.o !== S.me.name)))
    .map(it => ({ it, sc: score(it, q) }))
    .sort((a, b) => b.sc.t - a.sc.t);
}

// Smart Size Recommendation Helper
function recommendSize(meas, it) {
  const m = meas || S.me.meas || { prefSize: 'M', chest: 92, waist: 76, hip: 98 };
  const target = it.meas || defaultMeas(it.c, it.s);
  if (it.s === 'Free') {
    return {
      recommended: 'Free Size',
      matchLabel: 'Universal Fit',
      fitNote: 'This garment is Free Size (draped/adjustable). Fits most body types comfortably.',
      diffs: []
    };
  }
  const diffs = [
    { part: 'Chest', user: +m.chest || 92, garment: target.chest },
    { part: 'Waist', user: +m.waist || 76, garment: target.waist },
    { part: 'Hip', user: +m.hip || 98, garment: target.hip }
  ];
  let bestSz = 'M', minErr = 1e9;
  for (const [sz, vals] of Object.entries(SIZE_CHART)) {
    const err = Math.abs(vals.chest - (+m.chest || 92)) + Math.abs(vals.waist - (+m.waist || 76)) + Math.abs(vals.hip - (+m.hip || 98));
    if (err < minErr) { minErr = err; bestSz = sz; }
  }
  const maxTight = Math.min(...diffs.map(d => d.garment - d.user));
  let fitNote = 'Good relaxed fit based on your measurements.';
  if (maxTight < -2) fitNote = 'May feel snug — consider sizing up or checking exact garment measurements.';
  else if (maxTight > 10) fitNote = 'Relaxed/roomy fit — may need light pinning or styling.';
  return {
    recommended: bestSz,
    matchLabel: bestSz === it.s ? 'Matches Your Size (' + it.s + ')' : 'Recommended: ' + bestSz + ' (Item is ' + it.s + ')',
    fitNote,
    diffs
  };
}

// Editorial Garment SVG & Multi-View Renderer
function art(it, viewIdx = 0) {
  const uploaded = (it.imgs && it.imgs.length) ? it.imgs : (it.img ? [it.img] : []);
  if (uploaded[viewIdx]) {
    return `<img src="${uploaded[viewIdx]}" alt="${esc(it.t)}" loading="lazy">`;
  }
  const c = it.col || '#234d36', k = it.c;
  const bg = viewIdx === 1 ? `${c}38` : viewIdx === 2 ? '#f2ece1' : `${c}22`;
  let s = '';
  if (viewIdx === 1) {
    // Fabric & detail close-up SVG
    s = `<rect x="25" y="25" width="150" height="190" rx="14" fill="${c}" opacity="0.9"/>
         <path d="M25 65h150M25 105h150M25 145h150M25 185h150" stroke="#fff3" stroke-width="2"/>
         <path d="M65 25v190M105 25v190M145 25v190" stroke="#0002" stroke-width="2"/>
         <circle cx="100" cy="120" r="32" fill="#fff2" stroke="#fff6" stroke-width="2"/>
         <text x="100" y="124" text-anchor="middle" fill="#fff" font-size="11" font-family="Inter,sans-serif" font-weight="600">${esc(it.cd.toUpperCase())}</text>`;
  } else if (k === 'Sarees') {
    s = `<path d="M72 34q28-16 56 0l36 196H36z" fill="${c}"/><path d="M58 72l112 58v28L58 102z" fill="#ffffff45"/><path d="M104 30l58 200h-36z" fill="#00000022"/><path d="M40 220h120" stroke="#d4af37" stroke-width="5"/>`;
  } else if (['Kurtis', 'Ethnic Wear', 'Shirts', 'T-shirts', 'Jackets', 'Party Wear'].includes(k) && (it.g === 'M' || k === 'Jackets' || k === 'Shirts' || k === 'T-shirts')) {
    const collar = k === 'T-shirts' ? `<path d="M82 34q18 18 36 0" fill="none" stroke="#fff6" stroke-width="3"/>` : `<path d="M76 34l24 38 24-38" fill="#ffffff38"/>`;
    s = `<path d="M76 34l24 12 24-12 48 30-14 44-20-8v130H62V100l-20 8-14-44z" fill="${c}"/><path d="M100 46v184" stroke="#0003" stroke-width="2.5"/>${collar}<circle cx="100" cy="78" r="3" fill="#0005"/><circle cx="100" cy="108" r="3" fill="#0005"/>`;
  } else if (k === 'Trousers') {
    s = `<path d="M64 34h72l10 196h-34l-12-115-12 115H54z" fill="${c}"/><rect x="64" y="34" width="72" height="14" fill="#0003"/><path d="M100 48v55" stroke="#fff4" stroke-width="2"/>`;
  } else if (k === 'Accessories') {
    s = `<path d="M52 60q48 130 96 0" fill="none" stroke="${c}" stroke-width="7"/><circle cx="100" cy="142" r="15" fill="${c}"/><circle cx="74" cy="124" r="7" fill="${c}"/><circle cx="126" cy="124" r="7" fill="${c}"/><circle cx="70" cy="196" r="10" fill="${c}"/><circle cx="130" cy="196" r="10" fill="${c}"/>`;
  } else {
    s = `<path d="M84 30h32l6 62q58 40 74 138H20q16-98 74-138z" fill="${c}"/><path d="M84 30q16 22 32 0" stroke="#0004" fill="none" stroke-width="3"/><path d="M50 172q50 16 100 0M40 206q60 18 120 0" stroke="#fff5" fill="none" stroke-width="3"/>`;
  }
  return `<svg viewBox="0 0 200 240" role="img" aria-label="${esc(it.t)} — ${esc(it.c)}"><rect width="200" height="240" fill="${bg}"/>${s}</svg>`;
}
