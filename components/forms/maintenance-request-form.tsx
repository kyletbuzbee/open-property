'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import { Loader2, Sparkles, AlertTriangle, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'

import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import type { TicketPriority, TicketCategory } from '@/types/database.types'

// ─────────────────────────────────────────────
// Zod schema
// ─────────────────────────────────────────────

const maintenanceSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  description: z
    .string()
    .min(10, 'Please provide at least 10 characters of detail')
    .max(2000),
})

type MaintenanceFormValues = z.infer<typeof maintenanceSchema>

// ─────────────────────────────────────────────
// AI tag display helpers — Phase 4 extended categories
// ─────────────────────────────────────────────

const priorityColors: Record<TicketPriority, string> = {
  low: 'bg-gray-100 text-gray-700',
  medium: 'bg-yellow-100 text-yellow-700',
  high: 'bg-orange-100 text-orange-700',
  emergency: 'bg-red-100 text-red-700',
}

const categoryColors: Record<TicketCategory, string> = {
  plumbing: 'bg-blue-100 text-blue-700',
  electrical: 'bg-purple-100 text-purple-700',
  hvac: 'bg-teal-100 text-teal-700',
  appliance: 'bg-orange-100 text-orange-700',
  structural: 'bg-stone-100 text-stone-700',
  pest: 'bg-green-100 text-green-700',
  other: 'bg-gray-100 text-gray-700',
}

interface AITags {
  priority: TicketPriority
  category: TicketCategory
  summary: string
  safety_warning: string | null
}

interface MaintenanceRequestFormProps {
  /** The tenant's active unit ID — required to link the ticket */
  unitId: string
  /** Optional callback after successful submission */
  onSuccess?: () => void
}

/**
 * Maintenance Request Form (Tenant) — Phase 4
 *
 * Flow:
 * 1. Tenant fills title + description
 * 2. On submit → POST /api/analyze-ticket with description
 * 3. LLM returns { priority, category, summary, safety_warning }
 * 4. If safety_warning exists → show prominent red alert to tenant
 * 5. Insert full row into maintenance_tickets with AI tags + summary
 * 6. Show success toast + reset form
 */
export function MaintenanceRequestForm({
  unitId,
  onSuccess,
}: MaintenanceRequestFormProps) {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const [aiTags, setAiTags] = useState<AITags | null>(null)
  const [aiAnalyzing, setAiAnalyzing] = useState(false)

  const form = useForm<MaintenanceFormValues>({
    resolver: zodResolver(maintenanceSchema),
    defaultValues: {
      title: '',
      description: '',
    },
  })

  async function onSubmit(values: MaintenanceFormValues) {
    setSubmitting(true)
    setAiTags(null)

    try {
      // ── Step 1: AI Triage ──────────────────────────────────
      setAiAnalyzing(true)
      let priority: TicketPriority = 'medium'
      let category: TicketCategory = 'other'
      let summary = ''
      let safety_warning: string | null = null

      try {
        const aiResponse = await fetch('/api/analyze-ticket', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ description: values.description }),
        })

        if (aiResponse.ok) {
          const aiData = (await aiResponse.json()) as AITags & {
            warning?: string
          }
          priority = aiData.priority
          category = aiData.category
          summary = aiData.summary ?? ''
          safety_warning = aiData.safety_warning ?? null

          if (aiData.warning) {
            console.warn('[AI triage] Fallback used:', aiData.warning)
          }

          setAiTags({ priority, category, summary, safety_warning })
        }
      } catch (aiErr) {
        // AI analysis is non-blocking — proceed with defaults
        console.warn('[AI triage] Failed, using defaults:', aiErr)
      } finally {
        setAiAnalyzing(false)
      }

      // ── Step 2: Insert into Supabase ───────────────────────
      const supabase = createClient()

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError || !user) {
        toast.error('You must be signed in to submit a maintenance request')
        return
      }

      const { error: insertError } = await supabase
        .from('maintenance_tickets')
        .insert({
          unit_id: unitId,
          tenant_id: user.id,
          title: values.title,
          description: values.description,
          priority,
          category,
          status: 'open',
          // Store AI-generated summary (Phase 4)
          summary: summary || null,
        })

      if (insertError) {
        toast.error(`Failed to submit: ${insertError.message}`)
        return
      }

      // ── Step 3: Success ────────────────────────────────────
      toast.success('Maintenance request submitted!', {
        description: summary
          ? `AI summary: "${summary}"`
          : `Tagged as ${priority} priority · ${category}`,
      })

      form.reset()
      setAiTags(null)
      onSuccess?.()
      router.refresh()
    } finally {
      setSubmitting(false)
      setAiAnalyzing(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* AI analysis in-progress indicator */}
      {aiAnalyzing && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-700"
        >
          <Sparkles className="h-4 w-4 animate-pulse" aria-hidden="true" />
          AI is analyzing your request…
        </div>
      )}

      {/* 🚨 Safety warning — shown prominently if AI flags danger */}
      {aiTags?.safety_warning && (
        <div
          role="alert"
          aria-live="assertive"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-4"
        >
          <ShieldAlert
            className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold text-red-800">⚠️ Safety Alert</p>
            <p className="mt-0.5 text-sm text-red-700">
              {aiTags.safety_warning}
            </p>
          </div>
        </div>
      )}

      {/* AI tags preview — shown after analysis */}
      {aiTags && !submitting && (
        <div
          role="status"
          aria-live="polite"
          className="space-y-2 rounded-xl bg-gray-50 px-4 py-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1 text-sm text-gray-500">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              AI tagged:
            </span>
            <Badge
              variant="secondary"
              className={`rounded-full capitalize ${priorityColors[aiTags.priority]}`}
            >
              {aiTags.priority} priority
            </Badge>
            <Badge
              variant="secondary"
              className={`rounded-full capitalize ${categoryColors[aiTags.category]}`}
            >
              {aiTags.category}
            </Badge>
          </div>
          {aiTags.summary && (
            <p className="text-xs text-gray-500">
              <span className="font-medium">Summary:</span> {aiTags.summary}
            </p>
          )}
        </div>
      )}

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-5"
          noValidate
          aria-label="Submit maintenance request"
        >
          {/* Title */}
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Issue Title</FormLabel>
                <FormControl>
                  <Input
                    placeholder="e.g. Kitchen sink is leaking"
                    className="rounded-xl"
                    aria-label="Issue title"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Description */}
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Description
                  <span className="ml-2 inline-flex items-center gap-1 text-xs font-normal text-blue-500">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    AI will auto-tag priority &amp; category
                  </span>
                </FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Describe the issue in detail. The more specific you are, the better we can prioritize your request…"
                    className="min-h-[120px] rounded-xl"
                    aria-label="Issue description"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Static emergency notice */}
          <div
            role="note"
            className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 flex-shrink-0"
              aria-hidden="true"
            />
            <span>
              For life-threatening emergencies (fire, gas leak, flooding), call{' '}
              <strong>911</strong> immediately.
            </span>
          </div>

          {/* Submit */}
          <Button
            type="submit"
            className="w-full rounded-xl"
            disabled={submitting}
            aria-label="Submit maintenance request"
          >
            {submitting ? (
              <>
                <Loader2
                  className="mr-2 h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
                {aiAnalyzing ? 'Analyzing with AI…' : 'Submitting…'}
              </>
            ) : (
              'Submit Request'
            )}
          </Button>
        </form>
      </Form>
    </div>
  )
}
