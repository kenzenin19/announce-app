import { redirect } from 'next/navigation'

// Settings used to be one page with tabs. Old links still work.
export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const { tab } = await searchParams
  if (tab === 'avatar') redirect('/settings/avatar')
  if (tab === 'borders') redirect('/settings/borders')
  redirect('/settings/notifications')
}
