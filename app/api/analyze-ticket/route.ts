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

/**
 * Phase 4 enhanced AI analysis result.
 * Includes priority, category, AI-generated 5-word summary,
 * and an optional safety warning for dangerous situations.
 */
interface AnalysisResult {
  priority: TicketPriority
  category: TicketCategory
  summary: string
  safety_warning: string | null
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
 * Phase 4 AI Maintenance Triage
 *
 * Accepts a tenant maintenance request description.
 * Sends it to llama-3.1-8b-instant (Groq, free tier) with the Phase 4
 * system prompt (expert facility manager persona).
 *
 * Returns:
 * {
 *   priority: 'low' | 'medium' | 'high' | 'emergency'
 *   category: 'plumbing' | 'electrical' | 'hvac' | 'appliance' | 'structural' | 'pest' | 'other'
 *   summary: string     // AI-generated 5-word summary for the dashboard
 *   safety_warning: string | null   // Immediate action if dangerous
 * }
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

  // 2. Call Groq with Phase 4 system prompt
  try {
    const groq = getGroqClient()

    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `You are an expert Facility Manager and Maintenance Dispatcher with 20 years of experience. Your job is to analyze maintenance requests from tenants, categorize them, and assign a priority level.

You MUST respond with valid JSON only, using this exact schema:
{
  "category": "string",
  "priority": "string",
  "summary": "string",
  "safety_warning": "string or null"
}

Where:
- "category" is one of: "plumbing", "electrical", "hvac", "appliance", "structural", "pest", "other"
- "priority" is one of: "low", "medium", "high", "emergency"
- "summary" is a clean, 5-word summary of the issue for the dashboard
- "safety_warning" is a string with immediate action instructions if the issue poses danger, or null if not dangerous

PRIORITY LOGIC (Strict):
1. EMERGENCY: Fire, smoke, sparks, gas smell, flooding (uncontrollable), sewage backup, carbon monoxide alarm, main line burst, no heat (if temp < 40°F/5°C).
2. HIGH: No hot water, refrigerator not working, one toilet clogged (only toilet), roof leak (minor), AC broken (if temp > 85°F/29°C), broken door lock.
3. MEDIUM: Dishwasher broken, garbage disposal jammed, slow drain, interior door sticking, pest sightings, minor faucet drip.
4. LOW: Cosmetic paint scratches, cabinet hinge loose, screen door tear, blinds stuck, lightbulb replacement.

CATEGORY LOGIC:
- "plumbing": Leaks, toilets, sinks, showers, water heater, drains
- "electrical": Outlets, lights, breakers, sparks, power loss, smoke detectors
- "hvac": Heating, air conditioning, thermostat, vents
- "appliance": Refrigerator, stove, dishwasher, washer, dryer
- "structural": Roof, floor, walls, doors, windows, locks
- "pest": Bugs, roaches, ants, rodents, mice
- "other": Everything else

SAFETY WARNING LOGIC:
- Only set if the issue poses an immediate threat to life or property
- For gas smell: "Evacuate immediately and call 911 and your gas company."
- For flooding: "Turn off the main water shut-off valve immediately."
- For fire/sparks: "Evacuate immediately and call 911."
- For no heat in extreme cold: "Ensure warm clothing and consider temporary relocation."
- Otherwise: null

Respond with only the JSON object. No explanation, no markdown.`,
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

    // 4. Validate and sanitize enum values
    const validPriorities: TicketPriority[] = ['low', 'medium', 'high', 'emergency']
    const validCategories: TicketCategory[] = [
      'plumbing',
      'electrical',
      'hvac',
      'appliance',
      'structural',
      'pest',
      'other',
    ]

    if (!validPriorities.includes(result.priority)) {
      result.priority = 'medium'
    }
    if (!validCategories.includes(result.category)) {
      result.category = 'other'
    }

    // Ensure summary is a string (non-empty fallback)
    if (!result.summary || typeof result.summary !== 'string') {
      result.summary = 'Maintenance issue reported'
    }

    // Ensure safety_warning is string | null
    if (
      result.safety_warning !== null &&
      typeof result.safety_warning !== 'string'
    ) {
      result.safety_warning = null
    }

    return NextResponse.json(result, { status: 200 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI analysis failed'
    console.error('[analyze-ticket] Error:', message)

    // Return a safe fallback so the form can still submit
    const fallback: AnalysisResult = {
      priority: 'medium',
      category: 'other',
      summary: 'Maintenance issue reported',
      safety_warning: null,
    }
    return NextResponse.json(
      { ...fallback, warning: message },
      { status: 200 }
    )
  }
}
