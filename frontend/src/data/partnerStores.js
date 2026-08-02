// Partner stores offering a *standing* discount to Passion to Serve volunteers.
//
// This is not the voucher catalogue (see VOUCHER_CATALOGUE in
// HoursCertificates.vue) — a voucher is a one-time code that gets burned.
// A partner perk is permanent: once your cumulative service hours pass a
// tier, that tier's stores stay unlocked for as long as you volunteer, and
// the discount can be used as often as you like.
//
// ponytail: hardcoded demo catalogue, no logos — move to a `partner_stores`
// table when an operator needs to add/edit partners without a deploy.
export const PARTNER_STORES = [
  // 10 hrs — the first thank-you, deliberately easy to reach
  { name: 'Ya Kun Kaya Toast',  category: 'Breakfast & kopi',    icon: '☕', hours: 10,  perk: '10% off' },
  { name: 'Toast Box',          category: 'Breakfast & kopi',    icon: '🍞', hours: 10,  perk: '10% off' },
  { name: 'Mr Bean',            category: 'Snacks & drinks',     icon: '🥤', hours: 10,  perk: '10% off' },
  { name: 'Old Chang Kee',      category: 'Snacks & drinks',     icon: '🥟', hours: 10,  perk: '10% off' },
  { name: 'Koi Thé',            category: 'Snacks & drinks',     icon: '🧋', hours: 10,  perk: '10% off' },

  // 25 hrs — everyday groceries and food courts
  { name: 'NTUC FairPrice',     category: 'Groceries',           icon: '🛒', hours: 25,  perk: '10% off' },
  { name: 'Sheng Siong',        category: 'Groceries',           icon: '🥦', hours: 25,  perk: '10% off' },
  { name: 'Koufu',              category: 'Food court',          icon: '🍜', hours: 25,  perk: '10% off' },
  { name: 'Kopitiam',           category: 'Food court',          icon: '🍚', hours: 25,  perk: '10% off' },
  { name: '7-Eleven',           category: 'Convenience',         icon: '🏪', hours: 25,  perk: '10% off' },

  // 50 hrs — health, household, quick meals
  { name: 'Guardian',           category: 'Health & pharmacy',   icon: '💊', hours: 50,  perk: '10% off' },
  { name: 'Watsons',            category: 'Health & pharmacy',   icon: '🧴', hours: 50,  perk: '10% off' },
  { name: 'Unity Pharmacy',     category: 'Health & pharmacy',   icon: '⚕️', hours: 50,  perk: '10% off' },
  { name: 'Cheers',             category: 'Convenience',         icon: '🏬', hours: 50,  perk: '10% off' },
  { name: 'Subway',             category: 'Food & dining',       icon: '🥪', hours: 50,  perk: '10% off' },

  // 75 hrs — bigger weekly shops and treats
  { name: 'Cold Storage',       category: 'Groceries',           icon: '🥬', hours: 75,  perk: '10% off' },
  { name: 'Giant',              category: 'Groceries',           icon: '🧺', hours: 75,  perk: '10% off' },
  { name: 'BreadTalk',          category: 'Bakery',              icon: '🥐', hours: 75,  perk: '10% off' },
  { name: "Swensen's",          category: 'Food & dining',       icon: '🍨', hours: 75,  perk: '10% off' },
  { name: 'Popular Bookstore',  category: 'Books & stationery',  icon: '📚', hours: 75,  perk: '10% off' },

  // 100 hrs — clothing and everyday goods
  { name: 'Uniqlo',             category: 'Apparel',             icon: '👕', hours: 100, perk: '10% off' },
  { name: 'Cotton On',          category: 'Apparel',             icon: '👖', hours: 100, perk: '10% off' },
  { name: 'Bata',               category: 'Footwear',            icon: '👟', hours: 100, perk: '10% off' },
  { name: 'Decathlon',          category: 'Sports & outdoors',   icon: '🏸', hours: 100, perk: '10% off' },
  { name: 'Royal Sporting House', category: 'Sports & outdoors', icon: '⚽', hours: 100, perk: '10% off' },

  // 150 hrs — getting around, staying well
  { name: 'Grab',               category: 'Transport',           icon: '🚗', hours: 150, perk: '10% off rides' },
  { name: 'ComfortDelGro',      category: 'Transport',           icon: '🚕', hours: 150, perk: '10% off fares' },
  { name: 'Shell Select',       category: 'Convenience',         icon: '⛽', hours: 150, perk: '10% off' },
  { name: 'ActiveSG Gyms',      category: 'Fitness',             icon: '🏋️', hours: 150, perk: '10% off' },
  { name: 'Golden Village',     category: 'Entertainment',       icon: '🎬', hours: 150, perk: '10% off tickets' },

  // 200 hrs — the long-service tier, discount steps up to 15%
  { name: 'Challenger',         category: 'Electronics',         icon: '💻', hours: 200, perk: '15% off' },
  { name: 'Best Denki',         category: 'Electronics',         icon: '📺', hours: 200, perk: '15% off' },
  { name: 'Courts',             category: 'Home & furniture',    icon: '🛋️', hours: 200, perk: '15% off' },
  { name: 'IKEA',               category: 'Home & furniture',    icon: '🪑', hours: 200, perk: '15% off' },
  { name: 'Mandai Wildlife',    category: 'Entertainment',       icon: '🦁', hours: 200, perk: '15% off tickets' },
]

/**
 * Every store as one flat list: the ones you've already unlocked first, then
 * the rest by how soon they unlock. That ordering is the point — a volunteer
 * reads "what do I have" straight down, then "what's next" without scanning.
 */
export function partnerList(totalHours) {
  return PARTNER_STORES
    .map(store => ({
      ...store,
      unlocked: totalHours >= store.hours,
      remaining: Math.max(0, store.hours - totalHours),
    }))
    // Stable sort, so stores inside one milestone keep the catalogue's order.
    .sort((a, b) => (b.unlocked - a.unlocked) || (a.hours - b.hours))
}

/** The same list, plus counts and the next milestone, for the summary strip. */
export function partnerProgress(totalHours) {
  const stores = partnerList(totalHours)
  const next = stores.find(s => !s.unlocked)
  return {
    stores,
    unlocked: stores.filter(s => s.unlocked),
    total: stores.length,
    next: next && {
      hours: next.hours,
      remaining: next.remaining,
      count: stores.filter(s => s.hours === next.hours).length,
    },
  }
}
