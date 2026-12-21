import type { Role } from '@/lib/auth'

// ============================================================================================
//  AVATAR BORDERS AND THEIR QUESTS  (the one place to tune the numbers)
//
//  Change a `target` below and the border card, the progress bar and the server check all follow.
//  `{n}` in a label is replaced by the target. Unlocks are permanent: lowering a number unlocks
//  borders for people who now qualify; raising one never takes a border away from anyone.
//
//  What each metric counts (see quest_counts() in SQL file 11):
//    gender         1 once male/female was chosen on the welcome page
//    courses        1 once the person has picked their courses
//    push           1 when the person has a push device AND notifications are not switched off
//    seen           announcements the person opened (bulk "clean start" rows are ignored)
//    done           announcements the person marked done (bulk "clean start" rows are ignored)
//    doDates        announcements that have a do date set by the person
//    earlyDone      announcements marked done BEFORE their due date
//    streak         the longest run of days in a row the person logged in / opened the app
//    avatarChanged  1 once the person has changed their avatar at least once
// ============================================================================================

export type Metric =
  | 'gender'
  | 'courses'
  | 'push'
  | 'seen'
  | 'done'
  | 'doDates'
  | 'earlyDone'
  | 'streak'
  | 'avatarChanged'

export type Metrics = Record<Metric, number>

export const EMPTY_METRICS: Metrics = {
  gender: 0,
  courses: 0,
  push: 0,
  seen: 0,
  done: 0,
  doDates: 0,
  earlyDone: 0,
  streak: 0,
  avatarChanged: 0,
}

export type Need = {
  metric: Metric
  target: number
  // Shown on the card. {n} becomes the target.
  label: string
}

export type BorderDef = {
  key: string // matches public/borders/<key>.png
  name: string
  style: 'cute' | 'cool' | 'staff'
  // Every need must be met to unlock. Empty for the staff borders.
  needs: Need[]
  // Given automatically to these roles (cannot be earned by anyone else).
  roles?: Role[]
  // Shown instead of the needs for automatic borders.
  note?: string
}

export const BORDERS: BorderDef[] = [
  {
    key: 'b01',
    name: 'Cloud Puffs',
    style: 'cute',
    needs: [{ metric: 'gender', target: 1, label: 'Choose male or female on the welcome page' }],
  },
  {
    key: 'b02',
    name: 'Shadow Smoke',
    style: 'cool',
    needs: [{ metric: 'done', target: 10, label: 'Mark {n} announcements done' }],
  },
  {
    key: 'b03',
    name: 'Bunny Ears',
    style: 'cute',
    needs: [
      { metric: 'courses', target: 1, label: 'Pick your courses' },
      { metric: 'push', target: 1, label: 'Turn on push notifications' },
      { metric: 'seen', target: 10, label: 'Open {n} announcements' },
    ],
  },
  {
    key: 'b04',
    name: 'Lightning',
    style: 'cool',
    needs: [{ metric: 'doDates', target: 10, label: 'Set a do date on {n} announcements' }],
  },
  {
    key: 'b05',
    name: 'Strawberry',
    style: 'cute',
    needs: [{ metric: 'avatarChanged', target: 1, label: 'Change your avatar once' }],
  },
  {
    key: 'b06',
    name: 'Cyber Circuit',
    style: 'cool',
    needs: [{ metric: 'streak', target: 7, label: 'Log in {n} days in a row' }],
  },
  {
    key: 'b07',
    name: 'Candy Rainbow',
    style: 'cute',
    needs: [{ metric: 'done', target: 25, label: 'Mark {n} announcements done' }],
  },
  {
    key: 'b08',
    name: 'Dragon Fire',
    style: 'cool',
    needs: [{ metric: 'earlyDone', target: 10, label: 'Finish {n} tasks before their due date' }],
  },
  {
    key: 'b09',
    name: 'Kitty Paws',
    style: 'cute',
    needs: [{ metric: 'seen', target: 100, label: 'Open {n} announcements' }],
  },
  {
    key: 'b10',
    name: 'Golden Crown',
    style: 'cool',
    needs: [{ metric: 'done', target: 100, label: 'Mark {n} announcements done' }],
  },
  {
    key: 'b11',
    name: 'Mod Shield',
    style: 'staff',
    needs: [],
    roles: ['mod', 'admin'],
    note: 'Automatic for mods and admins. It cannot be earned.',
  },
  {
    key: 'b12',
    name: 'Admin Crown Key',
    style: 'staff',
    needs: [],
    roles: ['admin'],
    note: 'Automatic for admins only. It cannot be earned.',
  },
]

export const BORDER_KEYS = BORDERS.map((b) => b.key)

export function isBorderKey(key: unknown): key is string {
  return typeof key === 'string' && BORDER_KEYS.includes(key)
}

export function needLabel(n: Need) {
  return n.label.replace('{n}', String(n.target))
}

export function needValue(metrics: Metrics, n: Need) {
  return Math.min(metrics[n.metric] ?? 0, n.target)
}

export function isEarned(b: BorderDef, metrics: Metrics, role: Role) {
  if (b.roles?.includes(role)) return true
  if (b.needs.length === 0) return false
  return b.needs.every((n) => (metrics[n.metric] ?? 0) >= n.target)
}
