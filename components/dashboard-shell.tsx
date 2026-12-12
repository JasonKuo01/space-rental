import { SiteHeader } from './site-header'
import { DashboardNav } from './dashboard-nav'

export interface NavItem {
  href: string
  label: string
  icon: string
}

export function DashboardShell({ title, nav, children }: { title: string; nav: NavItem[]; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <div className="container grid gap-8 py-8 lg:grid-cols-[230px_1fr] lg:py-10">
        <aside>
          <p className="mb-3 px-3 text-xs font-semibold tracking-[0.25em] text-terracotta">{title}</p>
          <DashboardNav items={nav} />
        </aside>
        <main id="main" className="min-w-0">
          {children}
        </main>
      </div>
    </>
  )
}

export function PageTitle({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-serif text-2xl font-semibold sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function StatCard({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-lg border border-border bg-white p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
