import {
  LayoutDashboard,
  Map,
  ChartNoAxesCombined,
  Sprout,
  BookOpen,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { PageKey } from './routes'

export interface NavigationItem {
  page: PageKey
  icon: LucideIcon
}

export const NAVIGATION_ITEMS = [
  {
    page: 'overview',
    icon: LayoutDashboard,
  },
  {
    page: 'mapExplorer',
    icon: Map,
  },
  {
    page: 'production',
    icon: ChartNoAxesCombined,
  },
  {
    page: 'land',
    icon: Sprout,
  },
  {
    page: 'methodology',
    icon: BookOpen,
  },
] as const satisfies readonly NavigationItem[]
