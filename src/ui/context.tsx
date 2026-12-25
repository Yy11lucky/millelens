import { createContext, useContext } from 'react'
import type { Study, Lang } from '../core/evidence.ts'

export type Page = 'read' | 'check' | 'library' | 'compose'
export type Sheet =
  | 'evidence'
  | 'card'
  | 'repeat'
  | 'study'
  | 'method'
  | 'model'
  | 'definition'
  | 'present'
  | 'atlas'
  | null
export type Index = 0 | 1
export interface Session {
  page: Page
  study: Study
  index: Index
  lang: Lang
  t: (zh: string, en: string) => string
  go: (page: Page, study?: Study, index?: Index) => void
  show: (sheet: Sheet) => void
  toggleLang: () => void
}
export const SessionContext = createContext<Session | null>(null)
export function useSession() {
  const s = useContext(SessionContext)
  if (!s) throw Error('Session missing')
  return s
}
