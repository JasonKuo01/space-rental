import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { PageTitle } from '@/components/dashboard-shell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ROLE_LABEL } from '@/lib/utils'
import { ProfileForm } from './profile-form'

export default async function ProfilePage() {
  const profile = await requireUser('/account/profile')
  return (
    <div className="max-w-2xl space-y-6">
      <PageTitle title="會員資料" description={`${profile.email}・${ROLE_LABEL[profile.role]}`} />
      <Card>
        <CardHeader><CardTitle>基本資料</CardTitle></CardHeader>
        <CardContent><ProfileForm profile={profile} /></CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>帳號安全</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-ink/80">定期更新密碼以保護帳號安全。</p>
          <Button asChild variant="outline"><Link href="/forgot-password">變更密碼</Link></Button>
        </CardContent>
      </Card>
    </div>
  )
}
