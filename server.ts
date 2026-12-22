import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  appendChatMessage,
  createConversationForUser,
  createFavoriteForUser,
  createSavedPlanForUser,
  createTripForUser,
  deleteFavoriteForUser,
  deleteSavedPlanForUser,
  deleteTripForUser,
  duplicateTripForUser,
  getConversationWithMessages,
  getTripByIdForUser,
  getUserPreferences,
  getUserProfile,
  listConversationsForUser,
  listFavoritesForUser,
  listSavedPlansForUser,
  listTripsForUser,
  updateTripForUser,
  updateUserPreferences,
  updateUserProfile,
  upsertUserByUid,
} from './src/db/repository.ts';
import {
  chatWithTravelAssistant,
  generateStructuredItinerary,
  isGeminiConfigured,
  refineStructuredItinerary,
} from './src/server/geminiAgent.ts';
import { calculateBudgetBreakdown } from './src/lib/budget.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env['PORT'] || 3000);

app.use(express.json({ limit: '2mb' }));

// Helper to verify authenticated user and upsert PostgreSQL profile
async function resolveDbUser(req: AuthRequest) {
  const token = req.user!;
  return upsertUserByUid(
    token.uid,
    token.email ?? '',
    token.name ?? undefined,
    token.picture ?? null
  );
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(id: string): boolean {
  return UUID_REGEX.test(id);
}

// --- Validation Schemas ---
const itineraryPlaceSchema = z.object({
  visitOrder: z.number().int().min(1).default(1),
  name: z.string().min(1).max(200),
  category: z.string().max(80).default('Attraction'),
  address: z.string().max(300).default(''),
  description: z.string().max(1500).default(''),
  estimatedDuration: z.string().max(80).default('1.5 hours'),
  estimatedCost: z.number().min(0).default(0),
  expenseCategory: z
    .enum(['transportation', 'accommodation', 'food', 'activities', 'other'])
    .default('activities'),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  googlePlaceId: z.string().max(200).nullable().optional(),
  verificationStatus: z
    .enum(['verified_maps', 'ai_suggestion', 'demo_sample', 'unverified'])
    .default('ai_suggestion'),
});

const itineraryDaySchema = z.object({
  dayNumber: z.number().int().min(1).max(30),
  date: z.string().nullable().optional(),
  theme: z.string().max(200).default(''),
  notes: z.string().max(1500).default(''),
  estimatedCost: z.number().min(0).default(0),
  places: z.array(itineraryPlaceSchema).default([]),
});

const tripCreateSchema = z.object({
  title: z.string().min(1).max(160),
  origin: z.string().min(1).max(120),
  destination: z.string().min(1).max(120),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  durationDays: z.number().int().min(1).max(30).default(3),
  travelersCount: z.number().int().min(1).max(30).default(2),
  budget: z.number().min(0).max(100000000).default(10000),
  currency: z.string().min(3).max(5).default('INR'),
  interests: z.array(z.string().max(60)).max(20).default([]),
  transportPreference: z.string().max(80).default('Car / Road Trip'),
  accommodationPreference: z.string().max(80).default('Mid-range Hotel'),
  status: z.enum(['Planned', 'Upcoming', 'Ongoing', 'Completed', 'Cancelled']).default('Planned'),
  category: z.string().max(60).default('Road Trip'),
  summary: z.string().max(3000).default(''),
  tips: z.array(z.string().max(400)).max(15).default([]),
  budgetBreakdown: z
    .object({
      transportation: z.number().min(0),
      accommodation: z.number().min(0),
      food: z.number().min(0),
      activities: z.number().min(0),
      other: z.number().min(0),
      totalEstimated: z.number().min(0),
      remaining: z.number(),
      currency: z.string(),
    })
    .optional(),
  verificationSource: z
    .enum(['verified_maps', 'ai_suggestion', 'demo_sample', 'unverified'])
    .default('ai_suggestion'),
  days: z.array(itineraryDaySchema).default([]),
});

const generateItinerarySchema = z.object({
  origin: z.string().min(1).max(120),
  destination: z.string().min(1).max(120),
  startDate: z.string().optional(),
  durationDays: z.number().int().min(1).max(14).default(3),
  travelersCount: z.number().int().min(1).max(20).default(2),
  budget: z.number().min(500).max(50000000).default(10000),
  currency: z.string().min(3).max(5).default('INR'),
  interests: z.array(z.string().max(60)).default([]),
  transportPreference: z.string().max(80).default('Car / Road Trip'),
  accommodationPreference: z.string().max(80).default('Mid-range Hotel'),
  extraNotes: z.string().max(800).optional(),
  saveTrip: z.boolean().optional(),
});

// --- Public Service Status ---
app.get('/api/v1/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'google-maps-ai-web',
    geminiReady: isGeminiConfigured(),
    mapsReady: Boolean(process.env['VITE_GOOGLE_MAPS_API_KEY']),
  });
});

// --- Auth & User Profile ---
app.get('/api/v1/auth/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const preferences = await getUserPreferences(user.id);
    res.json({ user, preferences });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to load profile.' });
  }
});

app.get('/api/v1/users/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const profile = await getUserProfile(user.id);
    res.json({ profile });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to load profile.' });
  }
});

app.put('/api/v1/users/profile', requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({
    fullName: z.string().min(1).max(120).optional(),
    homeCity: z.string().max(120).optional(),
    phone: z.string().max(40).optional(),
    bio: z.string().max(600).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile details.', details: parsed.error.flatten() });
    return;
  }
  try {
    const user = await resolveDbUser(req);
    const profile = await updateUserProfile(user.id, parsed.data);
    res.json({ profile });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to update profile.' });
  }
});

app.get('/api/v1/users/preferences', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const preferences = await getUserPreferences(user.id);
    res.json({ preferences });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to load preferences.' });
  }
});

app.put('/api/v1/users/preferences', requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({
    preferredCurrency: z.string().min(3).max(5).optional(),
    defaultBudget: z.number().min(0).max(50000000).optional(),
    interests: z.array(z.string().max(60)).max(20).optional(),
    transportPreference: z.string().max(80).optional(),
    accommodationPreference: z.string().max(80).optional(),
    pacePreference: z.string().max(60).optional(),
    dietaryPreference: z.string().max(60).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid preferences.', details: parsed.error.flatten() });
    return;
  }
  try {
    const user = await resolveDbUser(req);
    const preferences = await updateUserPreferences(user.id, parsed.data);
    res.json({ preferences });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to update preferences.' });
  }
});

// --- Trips CRUD ---
app.get('/api/v1/trips', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const rows = await listTripsForUser(user.id);
    res.json({ trips: rows });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to load trips.' });
  }
});

app.post('/api/v1/trips', requireAuth, async (req: AuthRequest, res) => {
  const parsed = tripCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid trip data.', details: parsed.error.flatten() });
    return;
  }
  try {
    const user = await resolveDbUser(req);
    const trip = await createTripForUser(user.id, {
      ...parsed.data,
      days: parsed.data.days.map((d) => ({
        ...d,
        places: d.places.map((p) => ({
          ...p,
          latitude: p.latitude ?? null,
          longitude: p.longitude ?? null,
        })),
      })),
    });
    res.status(201).json({ trip });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to create trip.' });
  }
});

app.get('/api/v1/trips/:tripId', requireAuth, async (req: AuthRequest, res) => {
  const tripId = String(req.params['tripId'] ?? '');
  if (!isValidUuid(tripId)) {
    res.status(400).json({ error: 'Invalid trip identifier.' });
    return;
  }
  try {
    const user = await resolveDbUser(req);
    const trip = await getTripByIdForUser(user.id, tripId);
    if (!trip) {
      res.status(404).json({ error: 'Trip not found.' });
      return;
    }
    res.json({ trip });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to load trip.' });
  }
});

app.put('/api/v1/trips/:tripId', requireAuth, async (req: AuthRequest, res) => {
  const tripId = String(req.params['tripId'] ?? '');
  if (!isValidUuid(tripId)) {
    res.status(400).json({ error: 'Invalid trip identifier.' });
    return;
  }
  const parsed = tripCreateSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid trip update.', details: parsed.error.flatten() });
    return;
  }
  try {
    const user = await resolveDbUser(req);
    const { days: rawDays, ...rest } = parsed.data;
    const trip = await updateTripForUser(user.id, tripId, {
      ...rest,
      ...(rawDays
        ? {
            days: rawDays.map((d) => ({
              ...d,
              places: d.places.map((p) => ({
                ...p,
                latitude: p.latitude ?? null,
                longitude: p.longitude ?? null,
              })),
            })),
          }
        : {}),
    });
    if (!trip) {
      res.status(404).json({ error: 'Trip not found.' });
      return;
    }
    res.json({ trip });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to update trip.' });
  }
});

app.delete('/api/v1/trips/:tripId', requireAuth, async (req: AuthRequest, res) => {
  const tripId = String(req.params['tripId'] ?? '');
  if (!isValidUuid(tripId)) {
    res.status(400).json({ error: 'Invalid trip identifier.' });
    return;
  }
  try {
    const user = await resolveDbUser(req);
    const deleted = await deleteTripForUser(user.id, tripId);
    if (!deleted) {
      res.status(404).json({ error: 'Trip not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to delete trip.' });
  }
});

app.post('/api/v1/trips/:tripId/duplicate', requireAuth, async (req: AuthRequest, res) => {
  const tripId = String(req.params['tripId'] ?? '');
  if (!isValidUuid(tripId)) {
    res.status(400).json({ error: 'Invalid trip identifier.' });
    return;
  }
  try {
    const user = await resolveDbUser(req);
    const duplicated = await duplicateTripForUser(user.id, tripId);
    if (!duplicated) {
      res.status(404).json({ error: 'Trip not found.' });
      return;
    }
    res.status(201).json({ trip: duplicated });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to duplicate trip.' });
  }
});

// --- AI Itinerary Generation & Refinement ---
app.post('/api/v1/ai/generate-itinerary', requireAuth, async (req: AuthRequest, res) => {
  const parsed = generateItinerarySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please check your trip details.', details: parsed.error.flatten() });
    return;
  }
  if (!isGeminiConfigured()) {
    res.status(503).json({
      error: 'Gemini API key is not configured yet. Please add it in Settings > Secrets.',
    });
    return;
  }

  try {
    const user = await resolveDbUser(req);
    const generated = await generateStructuredItinerary(parsed.data);

    let savedTrip = null;
    if (parsed.data.saveTrip !== false) {
      savedTrip = await createTripForUser(user.id, {
        title: generated.title,
        origin: parsed.data.origin,
        destination: parsed.data.destination,
        startDate: parsed.data.startDate ?? null,
        durationDays: parsed.data.durationDays,
        travelersCount: parsed.data.travelersCount,
        budget: parsed.data.budget,
        currency: parsed.data.currency,
        interests: parsed.data.interests,
        transportPreference: parsed.data.transportPreference,
        accommodationPreference: parsed.data.accommodationPreference,
        status: 'Planned',
        category: generated.category,
        summary: generated.summary,
        tips: generated.tips,
        budgetBreakdown: generated.budgetBreakdown,
        verificationSource: generated.verificationSource,
        days: generated.days,
      });
    }

    res.json({
      generated,
      trip: savedTrip,
      mode: 'live_gemini',
    });
  } catch (error) {
    console.error('Error generating itinerary:', error);
    res.status(502).json({
      error:
        error instanceof Error
          ? error.message
          : 'Unable to generate itinerary right now. Please try again.',
    });
  }
});

app.post('/api/v1/ai/refine-itinerary', requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({
    tripId: z.string().uuid(),
    instruction: z.string().min(3).max(800),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a clear refinement instruction.' });
    return;
  }
  if (!isGeminiConfigured()) {
    res.status(503).json({
      error: 'Gemini API key is not configured yet. Please add it in Settings > Secrets.',
    });
    return;
  }

  try {
    const user = await resolveDbUser(req);
    const existingTrip = await getTripByIdForUser(user.id, parsed.data.tripId);
    if (!existingTrip) {
      res.status(404).json({ error: 'Trip not found.' });
      return;
    }

    // Returns a revised draft without overwriting the saved trip (requires user confirmation)
    const draft = await refineStructuredItinerary(existingTrip, parsed.data.instruction);
    res.json({ draft, mode: 'live_gemini' });
  } catch (error) {
    console.error('Error refining itinerary:', error);
    res.status(502).json({
      error: error instanceof Error ? error.message : 'Unable to refine itinerary right now.',
    });
  }
});

// --- Deterministic Budget Calculator API ---
app.post('/api/v1/budget/calculate', (req, res) => {
  const schema = z.object({
    totalBudget: z.number().min(0),
    currency: z.string().default('INR'),
    transportation: z.number().min(0).default(0),
    accommodation: z.number().min(0).default(0),
    food: z.number().min(0).default(0),
    activities: z.number().min(0).default(0),
    other: z.number().min(0).default(0),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid budget values.' });
    return;
  }
  const breakdown = calculateBudgetBreakdown(parsed.data.totalBudget, parsed.data.currency, [], {
    transportation: parsed.data.transportation,
    accommodation: parsed.data.accommodation,
    food: parsed.data.food,
    activities: parsed.data.activities,
    other: parsed.data.other,
  });
  res.json({ budgetBreakdown: breakdown });
});

// --- AI Conversations & Chat ---
app.get('/api/v1/ai/conversations', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const conversations = await listConversationsForUser(user.id);
    res.json({ conversations });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to load conversations.' });
  }
});

app.get('/api/v1/ai/conversations/:conversationId', requireAuth, async (req: AuthRequest, res) => {
  const conversationId = String(req.params['conversationId'] ?? '');
  if (!isValidUuid(conversationId)) {
    res.status(400).json({ error: 'Invalid conversation identifier.' });
    return;
  }
  try {
    const user = await resolveDbUser(req);
    const conversation = await getConversationWithMessages(user.id, conversationId);
    if (!conversation) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    res.json({ conversation });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to load conversation.' });
  }
});

app.post('/api/v1/ai/chat', requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({
    conversationId: z.string().uuid().optional().nullable(),
    tripId: z.string().uuid().optional().nullable(),
    message: z.string().min(1).max(2000),
    coordinates: z
      .object({
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
      })
      .optional()
      .nullable(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid message.' });
    return;
  }
  if (!isGeminiConfigured()) {
    res.status(503).json({
      error: 'Gemini API key is not configured yet. Please add it in Settings > Secrets.',
    });
    return;
  }

  try {
    const user = await resolveDbUser(req);
    let convId = parsed.data.conversationId ?? null;
    let history: Array<{ role: 'user' | 'assistant'; content: string }> = [];

    if (convId) {
      const existing = await getConversationWithMessages(user.id, convId);
      if (!existing) {
        res.status(404).json({ error: 'Conversation not found.' });
        return;
      }
      history = existing.messages.map((m) => ({ role: m.role, content: m.content }));
    } else {
      const created = await createConversationForUser(
        user.id,
        parsed.data.message.slice(0, 64),
        parsed.data.tripId ?? null
      );
      convId = created.id;
    }

    const userMsg = await appendChatMessage(convId, 'user', parsed.data.message);
    const aiResult = await chatWithTravelAssistant(
      history,
      parsed.data.message,
      parsed.data.coordinates ?? null
    );
    const assistantMsg = await appendChatMessage(
      convId,
      'assistant',
      aiResult.reply,
      aiResult.placeCitations,
      aiResult.extractedData as Record<string, unknown>,
      'live_gemini'
    );

    res.json({
      conversationId: convId,
      userMessage: userMsg,
      assistantMessage: assistantMsg,
      extractedRequirements: aiResult.extractedData,
      mode: 'live_gemini',
    });
  } catch (error) {
    console.error('Error in AI chat:', error);
    res.status(502).json({
      error:
        error instanceof Error
          ? error.message
          : 'Unable to reach Gemini right now. Please try again.',
    });
  }
});

// --- Favorites CRUD ---
app.get('/api/v1/favorites', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const favorites = await listFavoritesForUser(user.id);
    res.json({ favorites });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to load favorites.' });
  }
});

app.post('/api/v1/favorites', requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({
    placeName: z.string().min(1).max(200),
    googlePlaceId: z.string().max(200).nullable().optional(),
    category: z.string().max(80).default('Destination'),
    address: z.string().max(300).default(''),
    description: z.string().max(1500).default(''),
    imageUrl: z.string().max(600).nullable().optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
    rating: z.number().min(0).max(5).nullable().optional(),
    verificationStatus: z
      .enum(['verified_maps', 'ai_suggestion', 'demo_sample', 'unverified'])
      .default('ai_suggestion'),
    notes: z.string().max(600).default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid favorite place data.' });
    return;
  }
  try {
    const user = await resolveDbUser(req);
    const favorite = await createFavoriteForUser(user.id, parsed.data);
    res.status(201).json({ favorite });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to save favorite.' });
  }
});

app.delete('/api/v1/favorites/:favoriteId', requireAuth, async (req: AuthRequest, res) => {
  const favoriteId = String(req.params['favoriteId'] ?? '');
  if (!isValidUuid(favoriteId)) {
    res.status(400).json({ error: 'Invalid favorite identifier.' });
    return;
  }
  try {
    const user = await resolveDbUser(req);
    const deleted = await deleteFavoriteForUser(user.id, favoriteId);
    if (!deleted) {
      res.status(404).json({ error: 'Favorite not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to delete favorite.' });
  }
});

// --- Saved Travel Plans CRUD ---
app.get('/api/v1/saved-plans', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const plans = await listSavedPlansForUser(user.id);
    res.json({ plans });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to load saved plans.' });
  }
});

app.post('/api/v1/saved-plans', requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({
    tripId: z.string().uuid().optional().nullable(),
    title: z.string().min(1).max(200),
    origin: z.string().min(1).max(120),
    destination: z.string().min(1).max(120),
    planSnapshot: z.record(z.string(), z.unknown()),
    notes: z.string().max(800).default(''),
    sourceMode: z
      .enum(['verified_maps', 'ai_suggestion', 'demo_sample', 'unverified'])
      .default('ai_suggestion'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid saved plan data.' });
    return;
  }
  try {
    const user = await resolveDbUser(req);
    const plan = await createSavedPlanForUser(user.id, parsed.data);
    res.status(201).json({ plan });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to save travel plan.' });
  }
});

app.delete('/api/v1/saved-plans/:planId', requireAuth, async (req: AuthRequest, res) => {
  const planId = String(req.params['planId'] ?? '');
  if (!isValidUuid(planId)) {
    res.status(400).json({ error: 'Invalid plan identifier.' });
    return;
  }
  try {
    const user = await resolveDbUser(req);
    const deleted = await deleteSavedPlanForUser(user.id, planId);
    if (!deleted) {
      res.status(404).json({ error: 'Saved plan not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to delete saved plan.' });
  }
});

// --- Dashboard Summary ---
app.get('/api/v1/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const [tripRows, favRows, convRows, savedRows] = await Promise.all([
      listTripsForUser(user.id),
      listFavoritesForUser(user.id),
      listConversationsForUser(user.id),
      listSavedPlansForUser(user.id),
    ]);
    res.json({
      trips: tripRows,
      favorites: favRows,
      conversations: convRows,
      savedPlans: savedRows,
    });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unable to load dashboard.' });
  }
});

// Unknown API routes return clean JSON 404
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  const isProd = process.env['NODE_ENV'] === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Google Maps AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
