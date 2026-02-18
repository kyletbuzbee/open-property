import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { z } from 'zod'
import type { TicketPriority, TicketCategory } from '@/types/database.types'

// ─────────────────────────────────────────────
// Request / Response types
// ─────────────────────────────────────────────

const requestSchema = z.object({
  description: z.string().min(1, 'Description is required').max(2000),
})

interface AnalysisResult {
  priority: TicketPriority
  category: TicketCategory
}

// ─────────────────────────────────────────────
// Groq client (OpenAI-SDK compatible, free tier)
// Uses llama-3.1-8b-instant via Groq's OpenAI-compatible API
// ─────────────────────────────────────────────

function getGroqClient(): OpenAI {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) {
    throw new Error('GROQ_API_KEY environment variable is not set')
  }
  // Groq is fully compatible with the OpenAI SDK — just swap the baseURL
  return new OpenAI({
    apiKey,
    baseURL: 'https://api.groq.com/openai/v1',
  })
}

// ─────────────────────────────────────────────
// POST /api/analyze-ticket
// ─────────────────────────────────────────────

/**
 * Accepts a maintenance ticket description string.
 * Sends it to llama-3.1-8b-instant (via Groq, free tier) with a structured system prompt.
 * Returns { priority, category } as JSON.
 *
 * Priority: 'low' | 'medium' | 'high' | 'emergency'
 * Category: 'plumbing' | 'electrical' | 'hvac' | 'other'
 */
export async function POST(request: NextRequest) {
  // 1. Parse and validate request body
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400 }
    )
  }

  const parsed = requestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues.map((e: { message: string }) => e.message).join(', ') },
      { status: 400 }
    )
  }

  const { description } = parsed.data

  // 2. Call Groq (llama-3.1-8b-instant)
  try {
    const groq = getGroqClient()

    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      temperature: 0,
      // Force JSON output to prevent hallucination
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `You are an expert facility manager for a residential property management company.
Your job is to analyze maintenance requests submitted by tenants and classify them.

You MUST respond with valid JSON only, using this exact schema:
{
  "priority": "low" | "medium" | "high" | "emergency",
  "category": "plumbing" | "electrical" | "hvac" | "other"
}

Priority definitions:
- "emergency": Immediate danger (gas leak, flooding, no heat in winter, electrical fire)
- "high": Urgent but not immediately dangerous (major leak, no hot water, broken lock)
- "medium": Inconvenient but manageable (appliance issue, minor leak, pest sighting)
- "low": Cosmetic or minor (paint touch-up, squeaky door, burnt-out bulb)

Category definitions:
- "plumbing": Water, pipes, drains, toilets, sinks, water heater
- "electrical": Outlets, wiring, circuit breaker, lighting fixtures, smoke detectors
- "hvac": Heating, cooling, air conditioning, ventilation, thermostat
- "other": Everything else

Analyze the tenant's description and return only the JSON object. No explanation.`,
        },
        {
          role: 'user',
          content: description,
        },
      ],
    })

    // 3. Parse and validate the LLM response
    const rawContent = completion.choices[0]?.message?.content
    if (!rawContent) {
      throw new Error('Empty response from Groq')
    }

    let result: AnalysisResult
    try {
      result = JSON.parse(rawContent) as AnalysisResult
    } catch {
      throw new Error('Groq returned invalid JSON')
    }

    // 4. Validate the returned values against our enum types
    const validPriorities: TicketPriority[] = ['low', 'medium', 'high', 'emergency']
    const validCategories: TicketCategory[] = ['plumbing', 'electrical', 'hvac', 'other']

    if (!validPriorities.includes(result.priority)) {
      result.priority = 'medium' // safe fallback
    }
    if (!validCategories.includes(result.category)) {
      result.category = 'other' // safe fallback
    }

    return NextResponse.json(result, { status: 200 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI analysis failed'
    console.error('[analyze-ticket] Error:', message)

    // Return a safe fallback so the form can still submit
    const fallback: AnalysisResult = { priority: 'medium', category: 'other' }
    return NextResponse.json(
      { ...fallback, warning: message },
      { status: 200 }
    )
  }
}
