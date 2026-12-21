'use server'

import { createClient } from '@/lib/supabase/server'
import { refreshBordersLater } from '@/lib/borders-server'

// Called once a day per device when the app is opened. It counts as a "login day" for the
// 7-days-in-a-row border (people stay signed in for weeks, so only counting the login
// form would miss most days).
export async function recordVisitDay(): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const { error } = await supabase.rpc('record_login_day')
  if (error) return
  refreshBordersLater(user.id)
}
