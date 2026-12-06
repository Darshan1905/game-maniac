import { useEffect, useMemo, useRef, useState } from 'react'
import { uid } from '../lib/defaults'
import { buildFoodMenuItems } from '../lib/foodMenu'
import {
  removeInventoryItem,
  replaceFoodMenu,
  saveInventoryItem,
  subscribeInventory,
} from '../lib/storage'
import type { InventoryCategory, InventoryItem, InventoryItemInput } from '../types'
import { foodBuyFromSell } from '../types'

export function useInventory() {
  const [items, setItems] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const autoSeeded = useRef(false)

  useEffect(() => {
    const unsub = subscribeInventory((data) => {
      setItems(data)
      setLoading(false)

      // First visit with empty food menu → load Game Maniac menu once
      if (!autoSeeded.current) {
        const foods = data.filter((i) => i.category === 'food')
        if (foods.length === 0) {
          autoSeeded.current = true
          void replaceFoodMenu(buildFoodMenuItems())
        } else {
          autoSeeded.current = true
        }
      }
    })
    return unsub
  }, [])

  const drinks = useMemo(
    () => items.filter((i) => i.category === 'drink' && i.active !== false),
    [items],
  )
  const foods = useMemo(
    () =>
      items
        .filter((i) => i.category === 'food' && i.active !== false)
        .sort((a, b) => {
          const g = (a.menuGroup || '').localeCompare(b.menuGroup || '')
          if (g !== 0) return g
          return a.name.localeCompare(b.name)
        }),
    [items],
  )

  async function upsert(input: InventoryItemInput, id?: string) {
    const now = Date.now()
    const existing = id ? items.find((i) => i.id === id) : undefined
    const buyPrice =
      input.category === 'food' ? foodBuyFromSell(input.sellPrice) : input.buyPrice || 0
    const item: InventoryItem = {
      ...input,
      menuGroup: input.menuGroup || existing?.menuGroup || '',
      buyPrice,
      stock: input.stock || 0,
      active: input.active !== false,
      id: id || uid(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    }
    await saveInventoryItem(item)
    return item
  }

  async function remove(id: string) {
    await removeInventoryItem(id)
  }

  async function adjustStock(id: string, delta: number) {
    const item = items.find((i) => i.id === id)
    if (!item) return
    await saveInventoryItem({
      ...item,
      stock: Math.max(0, (item.stock || 0) + delta),
      updatedAt: Date.now(),
    })
  }

  async function loadCafeFoodMenu() {
    await replaceFoodMenu(buildFoodMenuItems())
  }

  function byCategory(category: InventoryCategory) {
    return items
      .filter((i) => i.category === category)
      .sort((a, b) => {
        const g = (a.menuGroup || '').localeCompare(b.menuGroup || '')
        if (g !== 0) return g
        return a.name.localeCompare(b.name)
      })
  }

  return {
    items,
    drinks,
    foods,
    loading,
    upsert,
    remove,
    adjustStock,
    byCategory,
    loadCafeFoodMenu,
  }
}
