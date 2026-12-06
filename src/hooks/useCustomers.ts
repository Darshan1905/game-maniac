import { useEffect, useState } from 'react'
import { removeCustomer, renameCustomer, saveCustomer, subscribeCustomers } from '../lib/storage'
import { customerIdFromName, customerNameKey, isValidCustomerName } from '../lib/customers'
import type { Customer } from '../types'

export function useCustomers() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = subscribeCustomers(
      (data) => {
        setCustomers(data)
        setLoading(false)
      },
      () => setLoading(false),
    )
    return unsub
  }, [])

  async function rename(id: string, name: string) {
    return renameCustomer(id, name)
  }

  async function remove(id: string) {
    await removeCustomer(id)
  }

  async function add(name: string) {
    const trimmed = name.trim()
    if (!isValidCustomerName(trimmed)) return null
    const id = customerIdFromName(trimmed)
    if (!id) return null
    const now = Date.now()
    const customer: Customer = {
      id,
      name: trimmed,
      nameKey: customerNameKey(trimmed),
      lastVisitAt: now,
      createdAt: now,
      updatedAt: now,
    }
    await saveCustomer(customer)
    return customer
  }

  return { customers, loading, rename, remove, add }
}
