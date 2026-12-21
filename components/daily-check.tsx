'use client'

import { useEffect } from 'react'
import { recordVisitDay } from '@/app/day-actions'

const KEY = 'csb-visit-day'

// Renders nothing. Once per day (Philippine time) per device, tells the server the app was opened.
export function DailyCheck() {
  useEffect(() => {
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })
    try {
      if (localStorage.getItem(KEY) === today) return
    } catch {
      // storage blocked: just ask the server (it ignores repeats)
    }
    recordVisitDay()
      .then(() => {
        try {
          localStorage.setItem(KEY, today)
        } catch {
          // ignore
        }
      })
      .catch(() => {})
  }, [])
  return null
}
