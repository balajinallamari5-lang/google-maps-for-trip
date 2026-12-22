import { GoogleGenAI } from '@google/genai';
import { calculateBudgetBreakdown, recomputeDayCosts } from '../lib/budget.ts';
import type { ExtractedRequirements, ItineraryDay, PlaceCitation, Trip } from '../types/travel.ts';

const MODEL = 'gemini-helium';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export function isGeminiConfigured(): boolean {
  const apiKey = process.env['GEMINI_API_KEY'];
  return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
}

const ITINERARY_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    summary: { type: 'string' },
    category: { type: 'string' },
    tips: { type: 'array', items: { type: 'string' } },
    budgetEstimates: {
      type: 'object',
      properties: {
        transportation: { type: 'number' },
        accommodation: { type: 'number' },
        food: { type: 'number' },
        activities: { type: 'number' },
        other: { type: 'number' },
      },
      required: ['transportation', 'accommodation', 'food', 'activities', 'other'],
    },
    days: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          dayNumber: { type: 'integer' },
          theme: { type: 'string' },
          notes: { type: 'string' },
          places: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                visitOrder: { type: 'integer' },
                name: { type: 'string' },
                category: { type: 'string' },
                address: { type: 'string' },
                description: { type: 'string' },
                estimatedDuration: { type: 'string' },
                estimatedCost: { type: 'number' },
                expenseCategory: {
                  type: 'string',
                  enum: ['transportation', 'accommodation', 'food', 'activities', 'other'],
                },
                latitude: { type: 'number' },
                longitude: { type: 'number' },
              },
              required: [
                'visitOrder',
                'name',
                'category',
                'address',
                'description',
                'estimatedDuration',
                'estimatedCost',
                'expenseCategory',
              ],
            },
          },
        },
        required: ['dayNumber', 'theme', 'notes', 'places'],
      },
    },
  },
  required: ['title', 'summary', 'category', 'tips', 'budgetEstimates', 'days'],
};

const REQUIREMENTS_SCHEMA = {
  type: 'object',
  properties: {
    origin: { type: 'string' },
    destination: { type: 'string' },
    durationDays: { type: 'integer' },
    budget: { type: 'number' },
    currency: { type: 'string' },
    travelersCount: { type: 'integer' },
    interests: { type: 'array', items: { type: 'string' } },
    transportPreference: { type: 'string' },
    accommodationPreference: { type: 'string' },
    missingFields: { type: 'array', items: { type: 'string' } },
  },
};

export interface GenerateItineraryInput {
  origin: string;
  destination: string;
  startDate?: string;
  durationDays: number;
  travelersCount: number;
  budget: number;
  currency: string;
  interests: string[];
  transportPreference: string;
  accommodationPreference: string;
  extraNotes?: string;
}

export async function generateStructuredItinerary(input: GenerateItineraryInput) {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const prompt = `Create a realistic, well-paced day-wise travel itinerary based on these exact requirements:
- Origin: ${input.origin}
- Destination: ${input.destination}
- Duration: ${input.durationDays} days
- Travelers: ${input.travelersCount}
- Total Budget: ${input.budget} ${input.currency}
- Interests: ${input.interests.join(', ') || 'General sightseeing'}
- Transport: ${input.transportPreference}
- Accommodation: ${input.accommodationPreference}
- Start date: ${input.startDate || 'Flexible'}
${input.extraNotes ? `- Additional notes: ${input.extraNotes}` : ''}

Rules:
1. Keep daily schedules realistic (3 to 4 stops per day, balanced travel times).
2. Provide honest estimated costs in ${input.currency} that fit near or under ${input.budget} ${input.currency}. Do NOT present costs as guaranteed prices.
3. For each place, include approximate area/address and optional latitude/longitude only if confident; otherwise omit coordinates.
4. Include 3 to 5 practical travel tips and budget-saving ideas.
5. Make sure every day has distinct, thoughtful activities matching the user's interests.`;

  const interaction = await ai.interactions.create({
    model: MODEL,
    input: prompt,
    system_instruction:
      'You are TravelPlanningAgent for Google Maps AI. Return strictly structured JSON matching the requested schema. Do not invent fake opening hours, guaranteed ticket prices, or claim live map verification.',
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: ITINERARY_SCHEMA,
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Gemini returned an empty itinerary response.');
  }

  const parsed = JSON.parse(text) as {
    title: string;
    summary: string;
    category: string;
    tips: string[];
    budgetEstimates: {
      transportation: number;
      accommodation: number;
      food: number;
      activities: number;
      other: number;
    };
    days: Array<{
      dayNumber: number;
      theme: string;
      notes: string;
      places: Array<{
        visitOrder: number;
        name: string;
        category: string;
        address: string;
        description: string;
        estimatedDuration: string;
        estimatedCost: number;
        expenseCategory: 'transportation' | 'accommodation' | 'food' | 'activities' | 'other';
        latitude?: number;
        longitude?: number;
      }>;
    }>;
  };

  const startMs = input.startDate ? Date.parse(input.startDate) : NaN;
  const days: ItineraryDay[] = recomputeDayCosts(
    (parsed.days ?? []).map((day, idx) => {
      let computedDate: string | null = null;
      if (Number.isFinite(startMs)) {
        const d = new Date(startMs + idx * 86400000);
        computedDate = d.toISOString().slice(0, 10);
      }
      return {
        dayNumber: day.dayNumber || idx + 1,
        date: computedDate,
        theme: day.theme || `Day ${idx + 1}`,
        notes: day.notes || '',
        estimatedCost: 0,
        places: (day.places ?? []).map((place, pIdx) => ({
          visitOrder: place.visitOrder || pIdx + 1,
          name: place.name,
          category: place.category || 'Attraction',
          address: place.address || input.destination,
          description: place.description || '',
          estimatedDuration: place.estimatedDuration || '1.5 hours',
          estimatedCost: Math.max(0, Number(place.estimatedCost) || 0),
          expenseCategory: place.expenseCategory || 'activities',
          latitude: typeof place.latitude === 'number' ? place.latitude : null,
          longitude: typeof place.longitude === 'number' ? place.longitude : null,
          verificationStatus: 'ai_suggestion' as const,
        })),
      };
    })
  );

  // Deterministic arithmetic budget breakdown (never trust LLM math)
  const budgetBreakdown = calculateBudgetBreakdown(
    input.budget,
    input.currency,
    days,
    parsed.budgetEstimates
  );

  return {
    title: parsed.title || `${input.origin} to ${input.destination}`,
    summary: parsed.summary || '',
    category: parsed.category || 'Road Trip',
    tips: Array.isArray(parsed.tips) ? parsed.tips.slice(0, 6) : [],
    days,
    budgetBreakdown,
    verificationSource: 'ai_suggestion' as const,
  };
}

export async function refineStructuredItinerary(trip: Trip, instruction: string) {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const prompt = `Refine this existing travel itinerary strictly according to the user's request.

Current Trip JSON:
${JSON.stringify({
  title: trip.title,
  origin: trip.origin,
  destination: trip.destination,
  durationDays: trip.durationDays,
  travelersCount: trip.travelersCount,
  budget: trip.budget,
  currency: trip.currency,
  interests: trip.interests,
  transportPreference: trip.transportPreference,
  accommodationPreference: trip.accommodationPreference,
  budgetBreakdown: trip.budgetBreakdown,
  days: trip.days,
})}

User Refinement Request:
"${instruction}"

Return the complete revised itinerary in the exact JSON schema. Preserve good stops when appropriate, adjust duration/budget/pace as requested, and include practical notes explaining what changed.`;

  const interaction = await ai.interactions.create({
    model: MODEL,
    input: prompt,
    system_instruction:
      'You are TravelPlanningAgent for Google Maps AI. Refine travel plans thoughtfully in structured JSON. Never fabricate guaranteed prices or claim live Google Maps verification.',
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: ITINERARY_SCHEMA,
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Gemini returned an empty refined itinerary.');
  }

  const parsed = JSON.parse(text);
  const targetBudget = extractBudgetFromInstruction(instruction) ?? trip.budget;
  const days: ItineraryDay[] = recomputeDayCosts(
    (parsed.days ?? []).map((day: ItineraryDay, idx: number) => ({
      dayNumber: day.dayNumber || idx + 1,
      date: day.date ?? null,
      theme: day.theme || `Day ${idx + 1}`,
      notes: day.notes || '',
      estimatedCost: 0,
      places: (day.places ?? []).map((place, pIdx) => ({
        visitOrder: place.visitOrder || pIdx + 1,
        name: place.name,
        category: place.category || 'Attraction',
        address: place.address || trip.destination,
        description: place.description || '',
        estimatedDuration: place.estimatedDuration || '1.5 hours',
        estimatedCost: Math.max(0, Number(place.estimatedCost) || 0),
        expenseCategory: place.expenseCategory || 'activities',
        latitude: typeof place.latitude === 'number' ? place.latitude : null,
        longitude: typeof place.longitude === 'number' ? place.longitude : null,
        verificationStatus: 'ai_suggestion' as const,
      })),
    }))
  );

  const budgetBreakdown = calculateBudgetBreakdown(
    targetBudget,
    trip.currency,
    days,
    parsed.budgetEstimates
  );

  return {
    title: parsed.title || trip.title,
    summary: parsed.summary || trip.summary,
    category: parsed.category || trip.category,
    tips: Array.isArray(parsed.tips) ? parsed.tips.slice(0, 6) : trip.tips,
    durationDays: days.length || trip.durationDays,
    budget: targetBudget,
    days,
    budgetBreakdown,
    verificationSource: 'ai_suggestion' as const,
  };
}

function extractBudgetFromInstruction(text: string): number | null {
  const match = text.match(/(?:₹|rs\.?|inr|\$|usd|eur|€)\s*([\d,]+)/i);
  if (match && match[1]) {
    const val = Number(match[1].replace(/,/g, ''));
    if (Number.isFinite(val) && val >= 500) {
      return val;
    }
  }
  return null;
}

export async function extractTravelRequirements(message: string): Promise<ExtractedRequirements> {
  const ai = getGeminiClient();
  if (!ai) {
    return {};
  }

  try {
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: `Extract structured travel planning requirements from this user message. Only populate fields that are explicitly mentioned or strongly implied. List any missing essentials among: origin, destination, durationDays, budget, interests in missingFields.\n\nMessage: "${message}"`,
      system_instruction: 'Return JSON strictly matching the schema.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: REQUIREMENTS_SCHEMA,
      },
    });
    const text = interaction.output_text?.trim();
    if (!text) return {};
    return JSON.parse(text) as ExtractedRequirements;
  } catch (err) {
    console.error('Requirement extraction skipped:', err);
    return {};
  }
}

export async function chatWithTravelAssistant(
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
  userMessage: string,
  coordinates?: { lat: number; lng: number } | null
): Promise<{ reply: string; placeCitations: PlaceCitation[]; extractedData: ExtractedRequirements }> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const transcript = history
    .slice(-10)
    .map((m) => `${m.role === 'user' ? 'Traveler' : 'Assistant'}: ${m.content}`)
    .join('\n\n');

  const inputPrompt = transcript
    ? `Conversation so far:\n${transcript}\n\nTraveler: ${userMessage}`
    : userMessage;

  const mapsTool: { type: 'google_maps'; latitude?: number; longitude?: number } = {
    type: 'google_maps',
  };
  if (
    coordinates &&
    Number.isFinite(coordinates.lat) &&
    Number.isFinite(coordinates.lng)
  ) {
    mapsTool.latitude = coordinates.lat;
    mapsTool.longitude = coordinates.lng;
  }

  // Run requirement extraction and grounded Google Maps chat in parallel
  const [extractedData, interaction] = await Promise.all([
    extractTravelRequirements(userMessage),
    ai.interactions.create({
      model: MODEL,
      input: inputPrompt,
      system_instruction: `You are Google Maps AI — an intelligent, friendly road trip and travel planning assistant.
Guidelines:
- Extract and briefly acknowledge any stated travel details (origin, destination, duration, budget, interests, travelers).
- If essential details (origin, destination, duration, or budget) are missing for a full plan, politely ask 1–2 crisp follow-up questions.
- Use Google Maps grounding when recommending real places, restaurants, attractions, or routes.
- Never invent exact opening hours, guaranteed ticket prices, or unverified distances.
- Format your answer clearly with clean Markdown headings and bullet points.`,
      tools: [mapsTool],
      store: false,
    }),
  ]);

  const reply =
    interaction.output_text?.trim() ||
    'I received your request, though no text response was returned. Please try rephrasing with your origin, destination, budget, and trip length.';

  // Extract place links and review snippets from google_maps_result steps and text annotations
  const placesByUrl = new Map<string, PlaceCitation>();
  for (const step of interaction.steps ?? []) {
    if (step.type === 'google_maps_result') {
      const results = (step as { result?: Array<{ places?: Array<{ name?: string; url?: string; review_snippets?: unknown[] }> }> }).result ?? [];
      for (const res of results) {
        for (const place of res.places ?? []) {
          if (place.url && (place.url.startsWith('https://') || place.url.startsWith('http://'))) {
            placesByUrl.set(place.url, {
              name: place.name,
              url: place.url,
              reviewSnippets: place.review_snippets,
            });
          }
        }
      }
    } else if (step.type === 'model_output') {
      const content = (step as { content?: Array<{ type: string; annotations?: Array<{ type: string; url?: string; name?: string; title?: string; review_snippets?: unknown[] }> }> }).content ?? [];
      for (const block of content) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'place_citation' && ann.url && !placesByUrl.has(ann.url)) {
              placesByUrl.set(ann.url, {
                name: ann.name,
                url: ann.url,
                reviewSnippets: ann.review_snippets,
              });
            } else if (ann.type === 'url_citation' && ann.url && !placesByUrl.has(ann.url)) {
              placesByUrl.set(ann.url, {
                name: ann.title,
                url: ann.url,
              });
            }
          }
        }
      }
    }
  }

  return {
    reply,
    placeCitations: Array.from(placesByUrl.values()),
    extractedData,
  };
}
