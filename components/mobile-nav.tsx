'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Menu } from 'lucide-react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { Button } from './ui/button'

export function MobileNav({ items, loggedIn, dash }: { items: { href: string; label: string }[]; loggedIn: boolean; dash: { href: string; label: string } | null }) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button className="rounded-md p-2 lg:hidden" aria-label="開啟選單">
          <Menu className="size-6" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-obsidian/40" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-[85%] max-w-sm flex-col bg-background p-6 shadow-soft">
          <Dialog.Title className="font-serif text-lg">選單</Dialog.Title>
          <Dialog.Close className="absolute right-4 top-5 p-1" aria-label="關閉選單">
            <X className="size-6" />
          </Dialog.Close>
          <nav className="mt-6 flex-1">
            <ul className="space-y-1 text-lg">
              {items.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} onClick={close} className="block rounded-md px-3 py-3 hover:bg-cream">
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="space-y-3">
            {dash && (
              <Button asChild variant="outline" className="w-full">
                <Link href={dash.href} onClick={close}>{dash.label}</Link>
              </Button>
            )}
            <Button asChild variant="outline" className="w-full">
              <Link href={loggedIn ? '/account' : '/login'} onClick={close}>{loggedIn ? '會員中心' : '登入／註冊'}</Link>
            </Button>
            <Button asChild variant="gold" className="w-full">
              <Link href="/spaces" onClick={close}>立即預約</Link>
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
