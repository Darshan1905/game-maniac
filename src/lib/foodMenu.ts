import { foodBuyFromSell } from '../types'
import type { InventoryItem } from '../types'

/** Round menu prices to nearest ₹10 (129→130, 99→100, 199→200). */
export function roundMenuPrice(price: number): number {
  return Math.round(price / 10) * 10
}

type SeedRow = { group: string; name: string; price: number }

const RAW_MENU: SeedRow[] = [
  // 8 Inch Pizza
  { group: '8 Inch Pizza', name: 'Classic Margherita', price: 189 },
  { group: '8 Inch Pizza', name: 'Classic Margherita (Cheese Blast)', price: 269 },
  { group: '8 Inch Pizza', name: 'Double Cheese Margherita', price: 219 },
  { group: '8 Inch Pizza', name: 'Double Cheese Margherita (Cheese Blast)', price: 299 },
  { group: '8 Inch Pizza', name: 'Smoky Chipotle Pizza', price: 219 },
  { group: '8 Inch Pizza', name: 'Smoky Chipotle Pizza (Cheese Blast)', price: 299 },
  { group: '8 Inch Pizza', name: 'Jalapeño Olive Fiesta', price: 229 },
  { group: '8 Inch Pizza', name: 'Jalapeño Olive Fiesta (Cheese Blast)', price: 309 },
  { group: '8 Inch Pizza', name: 'Paneer Makhani Supreme', price: 239 },
  { group: '8 Inch Pizza', name: 'Paneer Makhani Supreme (Cheese Blast)', price: 319 },
  { group: '8 Inch Pizza', name: 'Ultimate 4 Cheese Overload', price: 259 },
  { group: '8 Inch Pizza', name: 'Ultimate 4 Cheese Overload (Cheese Blast)', price: 339 },

  // Burgers
  { group: 'Burgers', name: 'Classic Veg Burger — Cheese', price: 129 },
  { group: 'Burgers', name: 'Spicy Schezwan Burger — Cheese', price: 139 },
  { group: 'Burgers', name: 'Smoky Chipotle Burger — Cheese', price: 139 },

  // Burger Combos
  { group: 'Burger Combos', name: 'Classic Combo (Burger + Salted Fries)', price: 199 },
  { group: 'Burger Combos', name: 'Spicy Combo (Schezwan + Peri Peri Fries)', price: 219 },
  { group: 'Burger Combos', name: 'Smoky Combo (Chipotle + Peri Peri Fries)', price: 229 },

  // Pasta
  { group: 'Pasta', name: 'Pink Sauce Pasta', price: 229 },
  { group: 'Pasta', name: 'Pink Sauce Pasta (Extra Cheese)', price: 259 },
  { group: 'Pasta', name: 'White Sauce Pasta', price: 229 },
  { group: 'Pasta', name: 'White Sauce Pasta (Extra Cheese)', price: 259 },
  { group: 'Pasta', name: 'Peri Peri Pasta', price: 219 },
  { group: 'Pasta', name: 'Peri Peri Pasta (Extra Cheese)', price: 249 },

  // Grill Sandwiches
  { group: 'Grill Sandwiches', name: 'Cheese Chutney', price: 129 },
  { group: 'Grill Sandwiches', name: 'Cheese Chutney (Cheese)', price: 159 },
  { group: 'Grill Sandwiches', name: 'Cheese Chilli', price: 149 },
  { group: 'Grill Sandwiches', name: 'Cheese Chilli (Cheese)', price: 179 },
  { group: 'Grill Sandwiches', name: 'Island Veg Grill', price: 129 },
  { group: 'Grill Sandwiches', name: 'Island Veg Grill (Cheese)', price: 169 },
  { group: 'Grill Sandwiches', name: 'Peri Peri Crunch Melt', price: 129 },
  { group: 'Grill Sandwiches', name: 'Peri Peri Crunch Melt (Cheese)', price: 169 },
  { group: 'Grill Sandwiches', name: 'Smoky Chipotle Melt', price: 129 },
  { group: 'Grill Sandwiches', name: 'Smoky Chipotle Melt (Cheese)', price: 139 },
  { group: 'Grill Sandwiches', name: 'Tandoori Paneer Cheese', price: 179 },
  { group: 'Grill Sandwiches', name: 'Tandoori Paneer Cheese (Extra Cheese)', price: 209 },
  { group: 'Grill Sandwiches', name: 'Smoky Makhani Paneer Cheese', price: 179 },
  { group: 'Grill Sandwiches', name: 'Smoky Makhani Paneer Cheese (Extra Cheese)', price: 209 },
  { group: 'Grill Sandwiches', name: 'Peri Peri Paneer Cheese', price: 179 },
  { group: 'Grill Sandwiches', name: 'Peri Peri Paneer Cheese (Extra Cheese)', price: 209 },

  // Frankies
  { group: 'Frankies', name: 'Classic Veg Frankie', price: 129 },
  { group: 'Frankies', name: 'Classic Veg Frankie (Cheese)', price: 159 },
  { group: 'Frankies', name: 'Fire Schezwan Frankie', price: 129 },
  { group: 'Frankies', name: 'Fire Schezwan Frankie (Cheese)', price: 159 },
  { group: 'Frankies', name: 'Creamy Mayo Frankie', price: 129 },
  { group: 'Frankies', name: 'Creamy Mayo Frankie (Cheese)', price: 159 },
  { group: 'Frankies', name: 'Smoky Chipotle Frankie', price: 129 },
  { group: 'Frankies', name: 'Smoky Chipotle Frankie (Cheese)', price: 159 },
  { group: 'Frankies', name: 'Peri Peri Paneer Frankie', price: 179 },
  { group: 'Frankies', name: 'Peri Peri Paneer Frankie (Cheese)', price: 209 },
  { group: 'Frankies', name: 'Tandoori Paneer Cheese Frankie', price: 179 },
  { group: 'Frankies', name: 'Tandoori Paneer Cheese Frankie (Cheese)', price: 209 },
  { group: 'Frankies', name: 'Makhani Paneer Cheese Frankie', price: 179 },
  { group: 'Frankies', name: 'Makhani Paneer Cheese Frankie (Cheese)', price: 209 },
  { group: 'Frankies', name: 'Mexican Salsa Frankie', price: 139 },
  { group: 'Frankies', name: 'Mexican Salsa Frankie (Cheese)', price: 169 },
  { group: 'Frankies', name: 'Cheese Harabhara Kabab Frankie', price: 179 },
  { group: 'Frankies', name: 'Cheese Harabhara Kabab Frankie (Cheese)', price: 209 },
  { group: 'Frankies', name: 'Cheese Veg Finger Frankie', price: 179 },
  { group: 'Frankies', name: 'Cheese Veg Finger Frankie (Cheese)', price: 209 },
  { group: 'Frankies', name: 'Pizza Pasta Cheese Frankie', price: 179 },
  { group: 'Frankies', name: 'Pizza Pasta Cheese Frankie (Cheese)', price: 209 },
  { group: 'Frankies', name: 'Solid Masti Frankie', price: 139 },
  { group: 'Frankies', name: 'Solid Masti Frankie (Cheese)', price: 169 },
  { group: 'Frankies', name: 'Cream & Onion Frankie', price: 139 },
  { group: 'Frankies', name: 'Cream & Onion Frankie (Cheese)', price: 169 },

  // Maggie
  { group: 'Maggie', name: 'Classic Masala Maggie', price: 99 },
  { group: 'Maggie', name: 'Classic Masala Maggie (Cheese)', price: 129 },
  { group: 'Maggie', name: 'Double Masala Loaded Maggie', price: 119 },
  { group: 'Maggie', name: 'Double Masala Loaded Maggie (Cheese)', price: 149 },
  { group: 'Maggie', name: 'Schezwan Fire Maggie', price: 129 },
  { group: 'Maggie', name: 'Schezwan Fire Maggie (Cheese)', price: 159 },
  { group: 'Maggie', name: 'Cheesy Blast Maggie', price: 159 },

  // Momos
  { group: 'Momos (5 pcs)', name: 'Crispy Veg Momos', price: 129 },
  { group: 'Momos (5 pcs)', name: 'Cheesy Corn Momos', price: 149 },
  { group: 'Momos (5 pcs)', name: 'Paneer Delight Momos', price: 159 },
  { group: 'Momos (5 pcs)', name: 'Crunchy Kurkure Momos', price: 169 },
  { group: 'Momos (5 pcs)', name: 'Crispy Veg Spring Rolls', price: 149 },

  // Fries
  { group: 'Fries', name: 'Classic Salted Fries', price: 100 },
  { group: 'Fries', name: 'Peri Peri Fries', price: 120 },

  // Fries Bowl
  { group: 'Fries Bowl', name: 'Tandoori Cheese Fries Bowl', price: 199 },
  { group: 'Fries Bowl', name: 'Chipotle Cheese Fries Bowl', price: 199 },
  { group: 'Fries Bowl', name: 'Jalapeño Cheese Fries Bowl', price: 219 },
  { group: 'Fries Bowl', name: 'Spicy Chilli Cheese Bowl', price: 219 },
  { group: 'Fries Bowl', name: 'Ultimate Cheese Bowl', price: 239 },

  // Dips
  { group: 'Dips', name: 'Tandoori Dip', price: 20 },
  { group: 'Dips', name: 'Cheese Dip', price: 20 },
  { group: 'Dips', name: 'Cheese Jalapeño Dip', price: 20 },
  { group: 'Dips', name: 'Peri Peri Dip', price: 20 },

  // Beverages (from café menu)
  { group: 'Beverages', name: 'Classic Cold Coffee', price: 149 },
]

export const FOOD_MENU_GROUPS = [
  '8 Inch Pizza',
  'Burgers',
  'Burger Combos',
  'Pasta',
  'Grill Sandwiches',
  'Frankies',
  'Maggie',
  'Momos (5 pcs)',
  'Fries',
  'Fries Bowl',
  'Dips',
  'Beverages',
] as const

function slugId(group: string, name: string): string {
  const raw = `food-${group}-${name}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return raw.slice(0, 80)
}

export function buildFoodMenuItems(now = Date.now()): InventoryItem[] {
  return RAW_MENU.map((row, index) => {
    const sellPrice = roundMenuPrice(row.price)
    return {
      id: slugId(row.group, row.name),
      name: row.name,
      category: 'food' as const,
      menuGroup: row.group,
      buyPrice: foodBuyFromSell(sellPrice),
      sellPrice,
      stock: 0,
      active: true,
      createdAt: now + index,
      updatedAt: now + index,
    }
  })
}
