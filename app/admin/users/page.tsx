import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { setUserRole } from '@/app/actions/admin'
import { PageTitle } from '@/components/dashboard-shell'
import { Input, Select } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { SubmitButton } from '@/components/ui/submit-button'
import { ROLE_LABEL, formatDate } from '@/lib/utils'
import { Pagination } from '@/components/section'

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; page?: string }> }) {
  const sp = await searchParams
  const me = await requireRole('admin')
  const supabase = await createClient()
  const page = Math.max(1, Number(sp.page) || 1)
  let q = supabase.from('profiles').select('*', { count: 'exact' })
  if (sp.role && sp.role in ROLE_LABEL) q = q.eq('role', sp.role)
  if (sp.q) {
    const t = sp.q.replace(/[%,()]/g, '')
    q = q.or(`full_name.ilike.%${t}%,email.ilike.%${t}%,phone.ilike.%${t}%,company_name.ilike.%${t}%`)
  }
  const { data, count } = await q.order('created_at', { ascending: false }).range((page - 1) * 50, page * 50 - 1)
  return (
    <div>
      <PageTitle title="會員與權限" description={`共 ${count ?? 0} 位`} />
      <form className="mb-6 flex flex-wrap gap-3" method="get">
        <Input name="q" placeholder="姓名／Email／電話／公司" defaultValue={sp.q} className="max-w-xs" aria-label="搜尋" />
        <Select name="role" defaultValue={sp.role ?? ''} className="w-40" aria-label="角色"><option value="">全部角色</option>{Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
        <Button type="submit">搜尋</Button>
      </form>
      <div className="overflow-x-auto rounded-lg border border-border bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-border bg-muted/50 text-muted-foreground"><tr>{['姓名', 'Email', '電話', '公司／統編', '註冊日', '角色'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-border">
            {(data ?? []).map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">{u.full_name}</td>
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3">{u.phone}</td>
                <td className="px-4 py-3">{u.company_name}{u.tax_id && `（${u.tax_id}）`}</td>
                <td className="px-4 py-3 whitespace-nowrap">{formatDate(u.created_at, false)}</td>
                <td className="px-4 py-3">
                  <form action={setUserRole} className="flex gap-2">
                    <input type="hidden" name="id" value={u.id} />
                    <Select name="role" defaultValue={u.role} className="h-9 w-32" aria-label="角色" disabled={u.id === me.id}>{Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
                    {u.id !== me.id && <SubmitButton size="sm" variant="outline">更新</SubmitButton>}
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} total={count ?? 0} pageSize={50} makeHref={(p) => `?${new URLSearchParams({ q: sp.q ?? '', role: sp.role ?? '', page: String(p) })}`} />
    </div>
  )
}
