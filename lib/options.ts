// The built-in subjects and types. These are only the starting point and the fallback:
// the admin manages the real lists in Admin > Subjects (stored in the database, see
// supabase day12-subjects-types.sql), and the app reads them with loadOptions().
export const SUBJECTS = [
  'None',
  'ODE',
  'DS2',
  'DSA',
  'INTRO2AI',
  'OS',
  'OOP',
  'PATHFIT',
  'ARTAPP',
  'STS',
] as const

export const KINDS = [
  'None',
  'Quiz',
  'LT',
  'Exam',
  'Proj',
  'Coding',
  'Activity',
  'Todo',
] as const

export const PLATFORMS = [
  'None',
  'LEonS',
  'GDrive',
  'GForm',
  'GClassroom',
  'Messenger',
  'Written',
  'Printed',
  'Wayground',
] as const
