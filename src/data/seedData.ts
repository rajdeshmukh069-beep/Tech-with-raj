import { Transaction } from '../types';

/**
 * Deterministic seeded PRNG so sample ledger looks rich and authentic
 * yet stays completely stable across resets.
 */
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatIso(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

// Monthly seasonality multipliers (Jan slow post-holiday, May/Jun wedding cakes, Nov/Dec holiday surge)
const SEASONALITY = [0.84, 0.88, 0.96, 1.04, 1.12, 1.14, 1.05, 1.02, 1.06, 1.1, 1.22, 1.38];

const WHOLESALE_CLIENTS = [
  'Harbor Street Café',
  'Morningside Espresso',
  'Linden Hotel Kitchen',
  'Alder & Bean Roasters',
];

const CATERING_CLIENTS = [
  'Northgate Design Studio',
  'St. Claire Gallery Opening',
  'Civic Library Brunch',
  'Oakridge Architects',
  'Riverbend Bookshop',
];

const CAKE_CUSTOMERS = [
  'Elena Morales — Tiered Wedding Cake',
  'David & Maya Lin — Anniversary Cake',
  'Hannah Brooks — Birthday Croquembouche',
  'Samuel Park — Retirement Celebration Cake',
  'Claire Bennett — Baby Shower Cake',
  'Owen Carter — Graduation Entremet',
];

const INGREDIENT_VENDORS = [
  { name: 'Central Milling Co.', desc: 'Organic bread flour & rye sacks' },
  { name: 'Meadowvale Creamery', desc: 'Cultured European butter & heavy cream' },
  { name: 'Valrhona Wholesale', desc: 'Dark couverture chocolate & cocoa' },
  { name: 'Orchard Valley Dairy', desc: 'Free-range eggs & whole milk' },
  { name: 'Pacific Spice & Grain', desc: 'Vanilla bean, cardamom & cane sugar' },
  { name: 'Greenleaf Produce', desc: 'Seasonal berries, apples & citrus' },
];

export function generateSeedTransactions(): Transaction[] {
  const rng = createRng(20261228);
  const tx: Transaction[] = [];
  let seq = 1;

  const INR_SCALE = 85;

  const push = (entry: Omit<Transaction, 'id'>) => {
    tx.push({
      id: `tx-${pad2(Math.floor(seq / 100))}${pad2(seq % 100)}-${seq}`,
      ...entry,
      amount: roundMoney(Math.round(entry.amount * INR_SCALE)),
    });
    seq += 1;
  };

  // Generate 12 months of realistic records for 2026 up to Dec 28, 2026
  const year = 2026;
  for (let m = 0; m < 12; m++) {
    const season = SEASONALITY[m];
    const daysInMonth = m === 11 ? 28 : new Date(year, m + 1, 0).getDate();

    // Daily/bi-daily counter sales & coffee batches (clustered across all days of week)
    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(year, m, d);
      const dow = dateObj.getDay(); // 0 = Sun, 6 = Sat
      const isWeekend = dow === 0 || dow === 6;
      const isFriday = dow === 5;
      const weekendMult = dow === 6 ? 1.52 : dow === 0 ? 1.38 : isFriday ? 1.18 : 0.88;

      // Keep total dataset crisp & snappy (~190-220 rows) by recording every weekday as batched
      // counter sales on most days, and every weekend day individually so day-of-week charts shine.
      const shouldLogCounter = isWeekend || isFriday || d % 2 === 1;
      if (shouldLogCounter) {
        const baseCounter = (isWeekend ? 890 : 620) * season * weekendMult * (0.9 + rng() * 0.22);
        const payment = rng() > 0.26 ? 'Card' : 'Cash';
        push({
          date: formatIso(year, m, d),
          type: 'income',
          category: 'Counter Sales',
          description: isWeekend ? 'Weekend sourdough & pastry counter' : 'Daily bread & viennoiserie sales',
          counterparty: 'Walk-in Customers',
          amount: roundMoney(baseCounter),
          paymentMethod: payment,
        });
      }

      // Coffee & Drinks logged every few days + weekends
      if (isWeekend || d % 4 === 2) {
        const drinksBase = (isWeekend ? 310 : 225) * season * weekendMult * (0.88 + rng() * 0.26);
        push({
          date: formatIso(year, m, d),
          type: 'income',
          category: 'Coffee & Drinks',
          description: isWeekend ? 'Weekend espresso bar & matcha' : 'Espresso bar & seasonal lattes',
          counterparty: 'Walk-in Customers',
          amount: roundMoney(drinksBase),
          paymentMethod: rng() > 0.22 ? 'Card' : 'Cash',
        });
      }
    }

    // Wholesale account invoices (2 per month)
    const ws1Day = Math.min(daysInMonth, 5);
    const ws2Day = Math.min(daysInMonth, 19);
    const wsClientA = WHOLESALE_CLIENTS[m % WHOLESALE_CLIENTS.length];
    const wsClientB = WHOLESALE_CLIENTS[(m + 2) % WHOLESALE_CLIENTS.length];

    push({
      date: formatIso(year, m, ws1Day),
      type: 'income',
      category: 'Wholesale Accounts',
      description: 'Standing morning croissant & loaf delivery',
      counterparty: wsClientA,
      amount: roundMoney((2150 + rng() * 480) * season),
      paymentMethod: 'Invoice',
    });
    push({
      date: formatIso(year, m, ws2Day),
      type: 'income',
      category: 'Wholesale Accounts',
      description: 'Bi-weekly café pastry supply invoice',
      counterparty: wsClientB,
      amount: roundMoney((1840 + rng() * 520) * season),
      paymentMethod: 'Bank Transfer',
    });

    // Custom Cakes (2 per month, higher in May-Sep)
    const cakeDayA = Math.min(daysInMonth, 8 + Math.floor(rng() * 6));
    const cakeDayB = Math.min(daysInMonth, 20 + Math.floor(rng() * 6));
    const cakeBoost = m >= 4 && m <= 8 ? 1.35 : 1.0;

    push({
      date: formatIso(year, m, cakeDayA),
      type: 'income',
      category: 'Custom Cakes',
      description: CAKE_CUSTOMERS[m % CAKE_CUSTOMERS.length],
      counterparty: 'Private Commission',
      amount: roundMoney((480 + rng() * 420) * cakeBoost),
      paymentMethod: 'Card',
    });
    push({
      date: formatIso(year, m, cakeDayB),
      type: 'income',
      category: 'Custom Cakes',
      description: CAKE_CUSTOMERS[(m + 3) % CAKE_CUSTOMERS.length],
      counterparty: 'Private Commission',
      amount: roundMoney((360 + rng() * 340) * cakeBoost),
      paymentMethod: 'Bank Transfer',
    });

    // Catering Events (1 most months)
    if (m % 2 === 0 || m === 10 || m === 11) {
      push({
        date: formatIso(year, m, Math.min(daysInMonth, 14 + (m % 5))),
        type: 'income',
        category: 'Catering Events',
        description: 'Morning pastry platter & coffee box catering',
        counterparty: CATERING_CLIENTS[m % CATERING_CLIENTS.length],
        amount: roundMoney((780 + rng() * 620) * season),
        paymentMethod: 'Invoice',
      });
    }

    // Seasonal Pre-Orders (peak in Feb Valentine's, Apr Easter, Nov Thanksgiving, Dec Holiday)
    if ([1, 3, 9, 10, 11].includes(m)) {
      const preDesc =
        m === 1
          ? 'Valentine’s heart tart & macaron boxes'
          : m === 3
            ? 'Spring brioche & hot cross bun pre-orders'
            : m === 9
              ? 'Autumn apple galette pre-orders'
              : m === 10
                ? 'Thanksgiving pie & dinner roll pickup'
                : 'Holiday panettone, stollen & cookie tins';
      push({
        date: formatIso(year, m, Math.min(daysInMonth, m === 11 ? 22 : 18)),
        type: 'income',
        category: 'Seasonal Pre-Orders',
        description: preDesc,
        counterparty: 'Online Pre-Orders',
        amount: roundMoney((m === 11 ? 3920 : m === 10 ? 2840 : 1290) * (0.94 + rng() * 0.14)),
        paymentMethod: 'Card',
      });
    }

    // --- EXPENSES ---

    // Rent & Utilities (monthly on 1st and 15th)
    push({
      date: formatIso(year, m, 1),
      type: 'expense',
      category: 'Rent & Utilities',
      description: 'Bakery storefront & kitchen lease',
      counterparty: 'Mercer Property Group',
      amount: 3450,
      paymentMethod: 'Bank Transfer',
    });
    const utilityAmount = roundMoney((m >= 5 && m <= 8 ? 1090 : m === 11 || m === 0 ? 1140 : 920) + rng() * 140);
    push({
      date: formatIso(year, m, 15),
      type: 'expense',
      category: 'Rent & Utilities',
      description: 'Commercial deck oven gas, electric & water',
      counterparty: 'Metro Power & Gas',
      amount: utilityAmount,
      paymentMethod: 'Bank Transfer',
    });

    // Staff Wages (bi-weekly payroll)
    push({
      date: formatIso(year, m, 12),
      type: 'expense',
      category: 'Staff Wages',
      description: 'Bakers & front-of-house payroll (Period 1)',
      counterparty: 'Payroll Run',
      amount: roundMoney((4920 + rng() * 280) * (m === 11 ? 1.14 : m === 10 ? 1.07 : 1)),
      paymentMethod: 'Bank Transfer',
    });
    push({
      date: formatIso(year, m, Math.min(daysInMonth, 26)),
      type: 'expense',
      category: 'Staff Wages',
      description: 'Bakers & front-of-house payroll (Period 2)',
      counterparty: 'Payroll Run',
      amount: roundMoney((4980 + rng() * 310) * (m === 11 ? 1.18 : m === 10 ? 1.08 : 1)),
      paymentMethod: 'Bank Transfer',
    });

    // Flour & Ingredients (3–4 supplier runs per month)
    const ingRuns = 4;
    for (let r = 0; r < ingRuns; r++) {
      const vendor = INGREDIENT_VENDORS[(m * 2 + r) % INGREDIENT_VENDORS.length];
      const day = Math.min(daysInMonth, 3 + r * 7);
      const baseIng = (r === 0 ? 1580 : r === 1 ? 1420 : 1090) * season * (0.9 + rng() * 0.22);
      push({
        date: formatIso(year, m, day),
        type: 'expense',
        category: 'Flour & Ingredients',
        description: vendor.desc,
        counterparty: vendor.name,
        amount: roundMoney(baseIng),
        paymentMethod: r % 2 === 0 ? 'Invoice' : 'Card',
      });
    }

    // Packaging & Boxes (1–2 per month)
    push({
      date: formatIso(year, m, Math.min(daysInMonth, 9)),
      type: 'expense',
      category: 'Packaging & Boxes',
      description: m === 11 ? 'Holiday cookie tins, ribbon & cake boxes' : 'Kraft pastry bags, cake boxes & cups',
      counterparty: 'ClearPack Eco Supplies',
      amount: roundMoney((m === 11 ? 1680 : m === 10 ? 1320 : 790) + rng() * 240),
      paymentMethod: 'Card',
    });

    // Equipment & Repairs (occasional, realistic)
    if ([1, 4, 6, 9, 11].includes(m)) {
      const equipNotes =
        m === 1
          ? 'Planetary mixer belt & bearing replacement'
          : m === 4
            ? 'Espresso machine group-head gasket service'
            : m === 6
              ? 'Walk-in cooler condenser coil cleaning'
              : m === 9
                ? 'Deck oven stone calibration & thermostat'
                : 'New stainless sheet pan rack & parchment dispensers';
      push({
        date: formatIso(year, m, Math.min(daysInMonth, 17)),
        type: 'expense',
        category: 'Equipment & Repairs',
        description: equipNotes,
        counterparty: 'ProBake Service Tech',
        amount: roundMoney(m === 6 ? 1180 : 420 + rng() * 520),
        paymentMethod: 'Card',
      });
    }

    // Marketing & Ads (monthly)
    push({
      date: formatIso(year, m, Math.min(daysInMonth, 7)),
      type: 'expense',
      category: 'Marketing & Ads',
      description: m === 11 ? 'Holiday menu photography & local ads' : 'Local social campaigns & seasonal flyers',
      counterparty: 'Meta & Print Shop',
      amount: roundMoney((m === 11 ? 940 : 480) + rng() * 220),
      paymentMethod: 'Card',
    });

    // Delivery & Fees (monthly merchant + courier fees)
    push({
      date: formatIso(year, m, Math.min(daysInMonth, 27)),
      type: 'expense',
      category: 'Delivery & Fees',
      description: 'Card processing fees & wholesale fuel/courier',
      counterparty: 'Square & Courier Co.',
      amount: roundMoney((520 + rng() * 140) * season),
      paymentMethod: 'Bank Transfer',
    });
  }

  // Sort newest first
  tx.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id)));
  return tx;
}

export const INITIAL_SEED_TRANSACTIONS: Transaction[] = generateSeedTransactions();
