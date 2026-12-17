export type DishCourseId = 'karahi' | 'bbq' | 'steak';
export type LightingMood = 'candlelight' | 'pass' | 'midnight';
export type MenuCategory =
  | 'all'
  | 'specials'
  | 'karahi'
  | 'bbq'
  | 'steak'
  | 'pizza'
  | 'chinese'
  | 'breakfast'
  | 'hightea';

export interface CafeelaDish {
  id: string;
  itemNumber: string;
  category: Exclude<MenuCategory, 'all'>;
  title: string;
  subtitle: string;
  description: string;
  servingNote: string;
  pricePkr: number;
  sculptureId: DishCourseId;
  image?: string;
  imageAlt?: string;
  tagNote: string;
  isDeal?: boolean;
}

export interface BreakfastItem {
  id: string;
  title: string;
  hours: string;
  description: string;
  pricePkr: number;
}

export interface SeatingZone {
  id: 'shahbaz' | 'terrace' | 'lounge';
  name: string;
  capacity: string;
  description: string;
  minSpendNote: string;
}

export const CAFEELA_INFO = {
  brand: 'Cafeela',
  branch: 'DHA Phase-6, Karachi',
  address: '44-C, Street 10, Shahbaz Commercial, DHA Phase-6, Karachi',
  phones: '021-111-112-999 · 0321-9256235',
  hours: 'Daily 11:30 AM – 11:45 PM · Sunday Breakfast 8:00 AM – 1:00 PM',
  minOrderPkr: 600,
  website: 'https://dha.cafeela.pk/',
};

export const MENU_CATEGORIES: Array<{ id: MenuCategory; label: string }> = [
  { id: 'all', label: 'All Menu' },
  { id: 'specials', label: "Today's Special" },
  { id: 'karahi', label: 'Desi & Karahi' },
  { id: 'bbq', label: 'BBQ & Seafood' },
  { id: 'steak', label: 'Steaks' },
  { id: 'pizza', label: 'Pizza & Deals' },
  { id: 'chinese', label: 'Chinese & Thai' },
  { id: 'hightea', label: 'High-Tea & Dessert' },
];

export const CAFEELA_MENU: CafeelaDish[] = [
  {
    id: 'chicken-white-karahi',
    itemNumber: '01',
    category: 'karahi',
    title: 'Mutton & Chicken White Karahi',
    subtitle: 'Creamy white pepper gravy · Julienne ginger · Green chili',
    description:
      'Cafeela’s celebrated Shahbaz Commercial signature—tender cuts simmered in hand-whisked cream, crushed white pepper, and desi ghee in a hammered copper karahi.',
    servingNote: 'Served sizzling with Roghni or Garlic Naan',
    pricePkr: 2850,
    sculptureId: 'karahi',
    image: './src/assets/images/cafeela_karahi_wagyu_1797499343372.jpg',
    imageAlt: 'Hammered copper karahi filled with creamy Pakistani White Karahi, ginger, and naan',
    tagNote: 'Popular · Full Karahi',
  },
  {
    id: 'dumba-namkeen-platter',
    itemNumber: '02',
    category: 'bbq',
    title: 'Dumba Namkeen Boti & Seekh Platter',
    subtitle: 'Dumba Namkeen Boti (500g) · Mutton Ribs · Reshmi Seekh Kabab',
    description:
      'Charcoal-seared lamb cuts seasoned with pink salt and cracked black pepper alongside smoky mutton ribs and hand-minced seekh kababs over live coals.',
    servingNote: 'Includes emerald mint chutney & charred onions',
    pricePkr: 3650,
    sculptureId: 'bbq',
    image: './src/assets/images/cafeela_bbq_platter_1797499343576.jpg',
    imageAlt: 'Sizzling Pakistani BBQ platter with Dumba Namkeen Boti, mutton ribs, and seekh kababs',
    tagNote: 'Live Charcoal Sigri · 500g',
  },
  {
    id: 'beef-tarragon-steak',
    itemNumber: '03',
    category: 'steak',
    title: 'Prime Beef Tarragon Steak',
    subtitle: 'Charcoal-grilled tenderloin · Velvety tarragon cream · Herb potatoes',
    description:
      'Aged prime beef medallion seared to order on high flame, draped in Cafeela’s signature tarragon cream sauce with roasted garlic bulb and charred baby potatoes.',
    servingNote: 'Served on a sizzling cast-iron skillet',
    pricePkr: 2250,
    sculptureId: 'steak',
    image: './src/assets/images/cafeela_tarragon_steak_1797499343062.jpg',
    imageAlt: 'Charcoal-seared Prime Beef Tarragon Steak with creamy tarragon sauce',
    tagNote: "Cafeela's Steak · Best Seller",
  },
  {
    id: 'mutton-seekh-karahi',
    itemNumber: '04',
    category: 'specials',
    title: 'Mutton Seekh Kabab Karahi',
    subtitle: "Today's Special · Charcoal seekh kababs in blistered tomato masala",
    description:
      'A signature Cafeela DHA fusion: smoky charcoal-grilled mutton seekh kababs folded into a rich tomato-ginger karahi gravy with fresh coriander.',
    servingNote: 'Full Karahi · Pairs with Garlic Rice or Naan',
    pricePkr: 2950,
    sculptureId: 'karahi',
    tagNote: "Today's Special · Fusion",
  },
  {
    id: 'fantastic-4-deal',
    itemNumber: '05',
    category: 'pizza',
    title: 'Fantastic 4 Family Pizza Deal',
    subtitle: '1 Large Pizza · 1 Small Pan Pizza · 1.5L Drink · 2 Kheers · Dips',
    description:
      'Cafeela’s most-ordered DHA combo bundle featuring Chicken Tikka or Fajita large pizza, small pan pizza, garlic mayo dips, 1.5L soft drink, and two traditional kheers.',
    servingNote: 'Feeds 4–5 · Cheesy Pizza Deal',
    pricePkr: 3299,
    sculptureId: 'bbq',
    tagNote: 'Combo Deal · Best Value',
    isDeal: true,
  },
  {
    id: 'chicken-tikka-pizza',
    itemNumber: '06',
    category: 'pizza',
    title: 'Cafeela Special Chicken Tikka Pizza (Large)',
    subtitle: 'Wood-oven crust · Charcoal chicken tikka · Mozzarella & jalapeño',
    description:
      'Hand-stretched artisan dough topped with smoky BBQ chicken tikka chunks, red onions, bell peppers, and bubbling mozzarella cheese.',
    servingNote: '14-inch Large · Extra cheese crust option',
    pricePkr: 1550,
    sculptureId: 'bbq',
    tagNote: 'Cafeela Special Pizza',
  },
  {
    id: 'lahori-chargha-pulao',
    itemNumber: '07',
    category: 'bbq',
    title: 'Lahori Chargha with Garlic Rice',
    subtitle: 'Whole spiced crisp chicken · Roasted garlic basmati · Chutney',
    description:
      'Marinated overnight in yogurt, carom seeds, and warm Lahori spices before steam-roasting and flash-crisping over fragrant garlic-infused basmati.',
    servingNote: 'Full bird · Ideal for 2–3 guests',
    pricePkr: 2450,
    sculptureId: 'bbq',
    tagNote: 'House Classic · Family Sharing',
  },
  {
    id: 'whole-grilled-fish',
    itemNumber: '08',
    category: 'bbq',
    title: 'Whole Grilled Red Snapper (700g)',
    subtitle: 'Karachi harbour catch · Ajwain & lemon-butter glaze · Veggies',
    description:
      'Fresh whole fish scored and charcoal-basted with ajwain, crushed red chili, and clarified butter until flaky and crisp-skinned. Grilled Calamari also available.',
    servingNote: '700g whole fish · Grilled Calamari PKR 1,550',
    pricePkr: 2950,
    sculptureId: 'bbq',
    tagNote: 'Sea Food · Gluten-Free',
  },
  {
    id: 'mutton-sukha-tawa',
    itemNumber: '09',
    category: 'karahi',
    title: 'Mutton Sukha Boneless & White Daal Mash',
    subtitle: 'Slow-seared tawa mutton · Signature Bhindi · Home-style Daal',
    description:
      'Deeply caramelized boneless mutton tossed on a seasoned iron tawa, paired with Cafeela’s legendary home-style White Daal Mash and Mutton Tawa Kaleji.',
    servingNote: 'Mutton Sukha PKR 3,450 · Daal Mash PKR 650',
    pricePkr: 3450,
    sculptureId: 'karahi',
    tagNote: 'Desi Home-Style · Regulars’ Pick',
  },
  {
    id: 'beef-american-steak',
    itemNumber: '10',
    category: 'steak',
    title: 'Beef American Steak & Crispy Quesadillas',
    subtitle: 'Sautéed onions & mushrooms · Sunny-side egg · Pepper jus',
    description:
      'Prime seared beef steak topped with caramelized mushrooms, sweet onions, and a farm-fresh sunny-side egg, served with crispy quesadillas or fries.',
    servingNote: 'Crispy Quesadillas PKR 1,150 · Pizza Fries PKR 750',
    pricePkr: 2350,
    sculptureId: 'steak',
    tagNote: 'Continental & Sandwiches',
  },
  {
    id: 'chicken-shashlik-chowmein',
    itemNumber: '11',
    category: 'chinese',
    title: 'Chicken Shashlik, Manchurian & Chow Mein',
    subtitle: 'Egg-fried rice · Wok-tossed noodles · Hot & Sour Prawn Soup',
    description:
      'Prepared fresh in high-flame woks: tender chicken shashlik or fiery garlic Manchurian served alongside aromatic egg-fried rice and smoky vegetable chow mein.',
    servingNote: 'Hot & Sour Soup (for 2–3) PKR 1,070 · Prawn Soup PKR 1,650',
    pricePkr: 1680,
    sculptureId: 'steak',
    tagNote: 'Chinese & Thai Wok',
  },
  {
    id: 'cafeela-hightea-platter',
    itemNumber: '12',
    category: 'hightea',
    title: 'Cafeela Evening High-Tea & Chaat Platter',
    subtitle: 'Dahi Bhalla · Chicken Club Sandwiches · Brownie & Mint Lemonade',
    description:
      'Curated afternoon platter combining tangy Chaat Corner favorites, grilled club sandwiches, crispy spring rolls, warm brownie squares, and fresh cardamom chai.',
    servingNote: 'Served 3:30 PM – 6:30 PM · Ideal for 2',
    pricePkr: 2150,
    sculptureId: 'bbq',
    tagNote: 'High-Tea & Desserts',
    isDeal: true,
  },
];

export const SUNDAY_BREAKFAST: BreakfastItem[] = [
  {
    id: 'bf-anda-ghotala',
    title: 'Anda Ghotala',
    hours: 'Sunday 8:00 AM – 1:00 PM',
    description: 'Spiced scrambled eggs folded with caramelized onions, tomatoes, green chilies, and buttered paratha.',
    pricePkr: 650,
  },
  {
    id: 'bf-cheese-omelet',
    title: 'Pakistani & Cheese Omelet',
    hours: 'Sunday 8:00 AM – 1:00 PM',
    description: 'Fluffy three-egg folded omelet with aged cheddar, fresh coriander, and crisp toast.',
    pricePkr: 780,
  },
  {
    id: 'bf-anda-channa',
    title: 'Anda Channa Masala',
    hours: 'Sunday 8:00 AM – 1:00 PM',
    description: 'Slow-simmered Lahori spiced chickpeas finished with black pepper and soft-boiled egg.',
    pricePkr: 550,
  },
  {
    id: 'bf-gajar-halwa',
    title: 'Desi Ghee Gajar Ka Halwa',
    hours: 'Sunday 8:00 AM – 1:00 PM',
    description: 'Slow-reduced winter red carrots simmered in pure khoya, green cardamom, and roasted pistachios.',
    pricePkr: 750,
  },
];

export const SEATING_ZONES: SeatingZone[] = [
  {
    id: 'shahbaz',
    name: 'Shahbaz Main Dining Hall',
    capacity: '2–8 Guests',
    description: 'Warm fluted walnut booths and candlelit tables in the heart of DHA Phase-6.',
    minSpendNote: 'No booking fee · Priority family seating',
  },
  {
    id: 'terrace',
    name: 'Live Charcoal & Grill Pass',
    capacity: '2–6 Guests',
    description: 'Front-row tables beside the copper karahi station and open charcoal BBQ sigri.',
    minSpendNote: 'Direct view of the live grill & naan tandoor',
  },
  {
    id: 'lounge',
    name: 'Private Family & Corporate Lounge',
    capacity: '8–24 Guests',
    description: 'Enclosed acoustic suite tailored for dawat dinners, high-tea parties, and executive lunches.',
    minSpendNote: 'Custom karahi, BBQ & continental banquet menu',
  },
];

export const CAFEELA_INTERIOR_IMAGE = './src/assets/images/cafeela_dha_interior_1797499343227.jpg';
