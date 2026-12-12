'use client'
import * as AccordionPrimitive from '@radix-ui/react-accordion'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export function FaqAccordion({ items, className }: { items: { id: string; question: string; answer: string }[]; className?: string }) {
  return (
    <AccordionPrimitive.Root type="single" collapsible className={cn('divide-y divide-border border-y border-border', className)}>
      {items.map((f) => (
        <AccordionPrimitive.Item key={f.id} value={f.id}>
          <AccordionPrimitive.Header>
            <AccordionPrimitive.Trigger className="group flex w-full items-center justify-between gap-4 py-5 text-left text-[1.05rem] font-medium text-obsidian hover:text-terracotta">
              {f.question}
              <ChevronDown className="size-5 shrink-0 transition-transform group-data-[state=open]:rotate-180" aria-hidden />
            </AccordionPrimitive.Trigger>
          </AccordionPrimitive.Header>
          <AccordionPrimitive.Content className="overflow-hidden pb-5 pr-8 leading-relaxed text-ink">
            {f.answer}
          </AccordionPrimitive.Content>
        </AccordionPrimitive.Item>
      ))}
    </AccordionPrimitive.Root>
  )
}
