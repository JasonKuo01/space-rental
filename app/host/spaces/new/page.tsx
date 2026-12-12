import { requireRole } from '@/lib/auth'
import { getLocations } from '@/lib/data/public'
import { createSpace } from '@/app/actions/host'
import { PageTitle } from '@/components/dashboard-shell'
import { ActionForm } from '@/components/action-form'
import { SpaceFormFields } from '@/components/space-form-fields'
import { SubmitButton } from '@/components/ui/submit-button'
import { Alert } from '@/components/ui/card'

export default async function NewSpace() {
  await requireRole('host')
  const locations = await getLocations()
  return (
    <div className="max-w-4xl">
      <PageTitle title="新增場地" description="建立後可上傳照片、設定方案與營業時間，再送出審核。" />
      {!locations.length && <Alert tone="warn" className="mb-6">尚無據點資料，請聯繫管理者建立據點。</Alert>}
      <ActionForm action={createSpace} className="rounded-lg border border-border bg-white p-6">
        <SpaceFormFields locations={locations} />
        <SubmitButton className="mt-8" size="lg">建立場地草稿</SubmitButton>
      </ActionForm>
    </div>
  )
}
