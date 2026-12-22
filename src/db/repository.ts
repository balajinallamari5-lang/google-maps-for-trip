import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from './index.ts';
import {
  chatConversations,
  chatMessages,
  favoritePlaces,
  itineraryDays,
  itineraryPlaces,
  savedTravelPlans,
  trips,
  userPreferences,
  users,
} from './schema.ts';
import { calculateBudgetBreakdown, recomputeDayCosts } from '../lib/budget.ts';
import type {
  BudgetBreakdown,
  ItineraryDay,
  PlaceCitation,
  Trip,
  TripStatus,
  UserPreferences,
  VerificationStatus,
} from '../types/travel.ts';

function wrapDbError(context: string, error: unknown): Error {
  console.error(`Database error (${context}):`, error);
  return new Error('Database operation failed. Please try again later.', { cause: error });
}

export async function upsertUserByUid(
  uid: string,
  email: string,
  fullName?: string,
  avatarUrl?: string | null
) {
  try {
    const [user] = await db
      .insert(users)
      .values({
        uid,
        email,
        fullName: fullName || email.split('@')[0] || 'Traveler',
        avatarUrl: avatarUrl ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          updatedAt: new Date(),
        },
      })
      .returning();

    // Ensure preferences row exists atomically
    await db
      .insert(userPreferences)
      .values({
        userId: user.id,
        preferredCurrency: 'INR',
        defaultBudget: '15000',
        interests: ['Historical Places', 'Nature'],
      })
      .onConflictDoNothing({ target: userPreferences.userId });

    return user;
  } catch (error) {
    throw wrapDbError('upsertUserByUid', error);
  }
}

export async function getUserProfile(userId: string) {
  try {
    const [row] = await db.select().from(users).where(eq(users.id, userId));
    return row ?? null;
  } catch (error) {
    throw wrapDbError('getUserProfile', error);
  }
}

export async function updateUserProfile(
  userId: string,
  data: { fullName?: string; homeCity?: string; phone?: string; bio?: string }
) {
  try {
    const [updated] = await db
      .update(users)
      .set({
        ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
        ...(data.homeCity !== undefined ? { homeCity: data.homeCity } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.bio !== undefined ? { bio: data.bio } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return updated ?? null;
  } catch (error) {
    throw wrapDbError('updateUserProfile', error);
  }
}

export async function getUserPreferences(userId: string): Promise<UserPreferences> {
  try {
    const [row] = await db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId));
    if (!row) {
      return {
        preferredCurrency: 'INR',
        defaultBudget: 15000,
        interests: ['Historical Places', 'Nature'],
        transportPreference: 'Car / Road Trip',
        accommodationPreference: 'Mid-range Hotel',
        pacePreference: 'Balanced',
        dietaryPreference: 'No Preference',
      };
    }
    return {
      preferredCurrency: row.preferredCurrency,
      defaultBudget: Number(row.defaultBudget),
      interests: row.interests ?? [],
      transportPreference: row.transportPreference,
      accommodationPreference: row.accommodationPreference,
      pacePreference: row.pacePreference,
      dietaryPreference: row.dietaryPreference,
    };
  } catch (error) {
    throw wrapDbError('getUserPreferences', error);
  }
}

export async function updateUserPreferences(userId: string, prefs: Partial<UserPreferences>) {
  try {
    const [updated] = await db
      .insert(userPreferences)
      .values({
        userId,
        preferredCurrency: prefs.preferredCurrency ?? 'INR',
        defaultBudget: String(prefs.defaultBudget ?? 15000),
        interests: prefs.interests ?? [],
        transportPreference: prefs.transportPreference ?? 'Car / Road Trip',
        accommodationPreference: prefs.accommodationPreference ?? 'Mid-range Hotel',
        pacePreference: prefs.pacePreference ?? 'Balanced',
        dietaryPreference: prefs.dietaryPreference ?? 'No Preference',
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: {
          ...(prefs.preferredCurrency !== undefined
            ? { preferredCurrency: prefs.preferredCurrency }
            : {}),
          ...(prefs.defaultBudget !== undefined
            ? { defaultBudget: String(prefs.defaultBudget) }
            : {}),
          ...(prefs.interests !== undefined ? { interests: prefs.interests } : {}),
          ...(prefs.transportPreference !== undefined
            ? { transportPreference: prefs.transportPreference }
            : {}),
          ...(prefs.accommodationPreference !== undefined
            ? { accommodationPreference: prefs.accommodationPreference }
            : {}),
          ...(prefs.pacePreference !== undefined ? { pacePreference: prefs.pacePreference } : {}),
          ...(prefs.dietaryPreference !== undefined
            ? { dietaryPreference: prefs.dietaryPreference }
            : {}),
          updatedAt: new Date(),
        },
      })
      .returning();
    return {
      preferredCurrency: updated.preferredCurrency,
      defaultBudget: Number(updated.defaultBudget),
      interests: updated.interests ?? [],
      transportPreference: updated.transportPreference,
      accommodationPreference: updated.accommodationPreference,
      pacePreference: updated.pacePreference,
      dietaryPreference: updated.dietaryPreference,
    };
  } catch (error) {
    throw wrapDbError('updateUserPreferences', error);
  }
}

function mapTripRow(
  row: typeof trips.$inferSelect,
  days: ItineraryDay[] = []
): Trip {
  const budgetNum = Number(row.budget) || 0;
  const fallbackBreakdown = calculateBudgetBreakdown(budgetNum, row.currency, days);
  return {
    id: row.id,
    title: row.title,
    origin: row.origin,
    destination: row.destination,
    startDate: row.startDate,
    endDate: row.endDate,
    durationDays: row.durationDays,
    travelersCount: row.travelersCount,
    budget: budgetNum,
    currency: row.currency,
    interests: row.interests ?? [],
    transportPreference: row.transportPreference,
    accommodationPreference: row.accommodationPreference,
    status: row.status as TripStatus,
    category: row.category,
    summary: row.summary,
    tips: row.tips ?? [],
    budgetBreakdown: (row.budgetBreakdown as BudgetBreakdown) ?? fallbackBreakdown,
    verificationSource: (row.verificationSource as VerificationStatus) ?? 'ai_suggestion',
    days,
    createdAt: row.createdAt?.toISOString(),
    updatedAt: row.updatedAt?.toISOString(),
  };
}

export async function listTripsForUser(userId: string): Promise<Trip[]> {
  try {
    const rows = await db
      .select()
      .from(trips)
      .where(eq(trips.userId, userId))
      .orderBy(desc(trips.updatedAt));
    return rows.map((row) => mapTripRow(row, []));
  } catch (error) {
    throw wrapDbError('listTripsForUser', error);
  }
}

export async function getTripByIdForUser(userId: string, tripId: string): Promise<Trip | null> {
  try {
    const [row] = await db
      .select()
      .from(trips)
      .where(and(eq(trips.id, tripId), eq(trips.userId, userId)));
    if (!row) return null;

    const dayRows = await db
      .select()
      .from(itineraryDays)
      .where(eq(itineraryDays.tripId, row.id))
      .orderBy(asc(itineraryDays.dayNumber));

    const dayIds = dayRows.map((d) => d.id);
    const placeRows =
      dayIds.length > 0
        ? await db
            .select()
            .from(itineraryPlaces)
            .where(inArray(itineraryPlaces.dayId, dayIds))
            .orderBy(asc(itineraryPlaces.visitOrder))
        : [];

    const placesByDay = new Map<string, ItineraryDay['places']>();
    for (const p of placeRows) {
      const list = placesByDay.get(p.dayId) ?? [];
      list.push({
        id: p.id,
        visitOrder: p.visitOrder,
        name: p.name,
        category: p.category,
        address: p.address,
        description: p.description,
        estimatedDuration: p.estimatedDuration,
        estimatedCost: Number(p.estimatedCost) || 0,
        expenseCategory: p.expenseCategory as ItineraryDay['places'][number]['expenseCategory'],
        latitude: p.latitude,
        longitude: p.longitude,
        googlePlaceId: p.googlePlaceId,
        verificationStatus: (p.verificationStatus as VerificationStatus) ?? 'ai_suggestion',
      });
      placesByDay.set(p.dayId, list);
    }

    const days: ItineraryDay[] = dayRows.map((d) => ({
      id: d.id,
      dayNumber: d.dayNumber,
      date: d.date,
      theme: d.theme,
      notes: d.notes,
      estimatedCost: Number(d.estimatedCost) || 0,
      places: placesByDay.get(d.id) ?? [],
    }));

    return mapTripRow(row, days);
  } catch (error) {
    throw wrapDbError('getTripByIdForUser', error);
  }
}

export async function createTripForUser(
  userId: string,
  input: {
    title: string;
    origin: string;
    destination: string;
    startDate?: string | null;
    endDate?: string | null;
    durationDays: number;
    travelersCount: number;
    budget: number;
    currency: string;
    interests: string[];
    transportPreference: string;
    accommodationPreference: string;
    status?: TripStatus;
    category?: string;
    summary?: string;
    tips?: string[];
    budgetBreakdown?: BudgetBreakdown;
    verificationSource?: VerificationStatus;
    days?: ItineraryDay[];
  }
): Promise<Trip> {
  try {
    const cleanDays = recomputeDayCosts(input.days ?? []);
    const breakdown =
      input.budgetBreakdown ??
      calculateBudgetBreakdown(input.budget, input.currency, cleanDays);

    const [created] = await db
      .insert(trips)
      .values({
        userId,
        title: input.title,
        origin: input.origin,
        destination: input.destination,
        startDate: input.startDate ?? null,
        endDate: input.endDate ?? null,
        durationDays: input.durationDays,
        travelersCount: input.travelersCount,
        budget: String(input.budget),
        currency: input.currency,
        interests: input.interests,
        transportPreference: input.transportPreference,
        accommodationPreference: input.accommodationPreference,
        status: input.status ?? 'Planned',
        category: input.category ?? 'Road Trip',
        summary: input.summary ?? '',
        tips: input.tips ?? [],
        budgetBreakdown: breakdown,
        verificationSource: input.verificationSource ?? 'ai_suggestion',
      })
      .returning();

    if (cleanDays.length > 0) {
      await replaceTripDays(created.id, cleanDays);
    }

    const full = await getTripByIdForUser(userId, created.id);
    if (!full) throw new Error('Trip created but could not be reloaded.');
    return full;
  } catch (error) {
    throw wrapDbError('createTripForUser', error);
  }
}

async function replaceTripDays(tripId: string, days: ItineraryDay[]) {
  await db.delete(itineraryDays).where(eq(itineraryDays.tripId, tripId));
  for (const day of days) {
    const [insertedDay] = await db
      .insert(itineraryDays)
      .values({
        tripId,
        dayNumber: day.dayNumber,
        date: day.date ?? null,
        theme: day.theme || `Day ${day.dayNumber}`,
        notes: day.notes || '',
        estimatedCost: String(day.estimatedCost || 0),
      })
      .returning();

    if (day.places?.length) {
      await db.insert(itineraryPlaces).values(
        day.places.map((p, idx) => ({
          dayId: insertedDay.id,
          visitOrder: p.visitOrder || idx + 1,
          name: p.name,
          category: p.category || 'Attraction',
          address: p.address || '',
          description: p.description || '',
          estimatedDuration: p.estimatedDuration || '1.5 hours',
          estimatedCost: String(Math.max(0, Number(p.estimatedCost) || 0)),
          expenseCategory: p.expenseCategory || 'activities',
          latitude: p.latitude ?? null,
          longitude: p.longitude ?? null,
          googlePlaceId: p.googlePlaceId ?? null,
          verificationStatus: p.verificationStatus ?? 'ai_suggestion',
        }))
      );
    }
  }
}

export async function updateTripForUser(
  userId: string,
  tripId: string,
  patch: Partial<{
    title: string;
    origin: string;
    destination: string;
    startDate: string | null;
    endDate: string | null;
    durationDays: number;
    travelersCount: number;
    budget: number;
    currency: string;
    interests: string[];
    transportPreference: string;
    accommodationPreference: string;
    status: TripStatus;
    category: string;
    summary: string;
    tips: string[];
    budgetBreakdown: BudgetBreakdown;
    verificationSource: VerificationStatus;
    days: ItineraryDay[];
  }>
): Promise<Trip | null> {
  try {
    const existing = await getTripByIdForUser(userId, tripId);
    if (!existing) return null;

    const cleanDays = patch.days ? recomputeDayCosts(patch.days) : undefined;
    const targetBudget = patch.budget ?? existing.budget;
    const targetCurrency = patch.currency ?? existing.currency;
    const breakdown =
      patch.budgetBreakdown ??
      (cleanDays
        ? calculateBudgetBreakdown(targetBudget, targetCurrency, cleanDays)
        : existing.budgetBreakdown);

    await db
      .update(trips)
      .set({
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.origin !== undefined ? { origin: patch.origin } : {}),
        ...(patch.destination !== undefined ? { destination: patch.destination } : {}),
        ...(patch.startDate !== undefined ? { startDate: patch.startDate } : {}),
        ...(patch.endDate !== undefined ? { endDate: patch.endDate } : {}),
        ...(patch.durationDays !== undefined ? { durationDays: patch.durationDays } : {}),
        ...(patch.travelersCount !== undefined ? { travelersCount: patch.travelersCount } : {}),
        ...(patch.budget !== undefined ? { budget: String(patch.budget) } : {}),
        ...(patch.currency !== undefined ? { currency: patch.currency } : {}),
        ...(patch.interests !== undefined ? { interests: patch.interests } : {}),
        ...(patch.transportPreference !== undefined
          ? { transportPreference: patch.transportPreference }
          : {}),
        ...(patch.accommodationPreference !== undefined
          ? { accommodationPreference: patch.accommodationPreference }
          : {}),
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.category !== undefined ? { category: patch.category } : {}),
        ...(patch.summary !== undefined ? { summary: patch.summary } : {}),
        ...(patch.tips !== undefined ? { tips: patch.tips } : {}),
        ...(patch.verificationSource !== undefined
          ? { verificationSource: patch.verificationSource }
          : {}),
        budgetBreakdown: breakdown,
        updatedAt: new Date(),
      })
      .where(and(eq(trips.id, tripId), eq(trips.userId, userId)));

    if (cleanDays) {
      await replaceTripDays(tripId, cleanDays);
    }

    return await getTripByIdForUser(userId, tripId);
  } catch (error) {
    throw wrapDbError('updateTripForUser', error);
  }
}

export async function deleteTripForUser(userId: string, tripId: string): Promise<boolean> {
  try {
    const deleted = await db
      .delete(trips)
      .where(and(eq(trips.id, tripId), eq(trips.userId, userId)))
      .returning({ id: trips.id });
    return deleted.length > 0;
  } catch (error) {
    throw wrapDbError('deleteTripForUser', error);
  }
}

export async function duplicateTripForUser(userId: string, tripId: string): Promise<Trip | null> {
  try {
    const source = await getTripByIdForUser(userId, tripId);
    if (!source) return null;

    const duplicatedDays: ItineraryDay[] = source.days.map((day) => ({
      dayNumber: day.dayNumber,
      date: day.date ?? null,
      theme: day.theme,
      notes: day.notes,
      estimatedCost: day.estimatedCost,
      places: day.places.map((p) => ({
        visitOrder: p.visitOrder,
        name: p.name,
        category: p.category,
        address: p.address,
        description: p.description,
        estimatedDuration: p.estimatedDuration,
        estimatedCost: p.estimatedCost,
        expenseCategory: p.expenseCategory,
        latitude: p.latitude,
        longitude: p.longitude,
        googlePlaceId: p.googlePlaceId ?? null,
        verificationStatus: p.verificationStatus,
      })),
    }));

    return await createTripForUser(userId, {
      title: `${source.title} (Copy)`.slice(0, 160),
      origin: source.origin,
      destination: source.destination,
      startDate: source.startDate ?? null,
      endDate: source.endDate ?? null,
      durationDays: source.durationDays,
      travelersCount: source.travelersCount,
      budget: source.budget,
      currency: source.currency,
      interests: source.interests,
      transportPreference: source.transportPreference,
      accommodationPreference: source.accommodationPreference,
      status: 'Planned',
      category: source.category,
      summary: source.summary,
      tips: source.tips,
      budgetBreakdown: source.budgetBreakdown,
      verificationSource: source.verificationSource,
      days: duplicatedDays,
    });
  } catch (error) {
    throw wrapDbError('duplicateTripForUser', error);
  }
}

export async function listFavoritesForUser(userId: string) {
  try {
    const rows = await db
      .select()
      .from(favoritePlaces)
      .where(eq(favoritePlaces.userId, userId))
      .orderBy(desc(favoritePlaces.createdAt));
    return rows.map((r) => ({
      ...r,
      verificationStatus: r.verificationStatus as VerificationStatus,
      createdAt: r.createdAt?.toISOString(),
    }));
  } catch (error) {
    throw wrapDbError('listFavoritesForUser', error);
  }
}

export async function createFavoriteForUser(
  userId: string,
  input: {
    placeName: string;
    googlePlaceId?: string | null;
    category?: string;
    address?: string;
    description?: string;
    imageUrl?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    rating?: number | null;
    verificationStatus?: VerificationStatus;
    notes?: string;
  }
) {
  try {
    const [created] = await db
      .insert(favoritePlaces)
      .values({
        userId,
        placeName: input.placeName,
        googlePlaceId: input.googlePlaceId ?? null,
        category: input.category ?? 'Destination',
        address: input.address ?? '',
        description: input.description ?? '',
        imageUrl: input.imageUrl ?? null,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        rating: input.rating ?? null,
        verificationStatus: input.verificationStatus ?? 'ai_suggestion',
        notes: input.notes ?? '',
      })
      .returning();
    return {
      ...created,
      verificationStatus: created.verificationStatus as VerificationStatus,
      createdAt: created.createdAt?.toISOString(),
    };
  } catch (error) {
    throw wrapDbError('createFavoriteForUser', error);
  }
}

export async function deleteFavoriteForUser(userId: string, favoriteId: string): Promise<boolean> {
  try {
    const deleted = await db
      .delete(favoritePlaces)
      .where(and(eq(favoritePlaces.id, favoriteId), eq(favoritePlaces.userId, userId)))
      .returning({ id: favoritePlaces.id });
    return deleted.length > 0;
  } catch (error) {
    throw wrapDbError('deleteFavoriteForUser', error);
  }
}

export async function listConversationsForUser(userId: string) {
  try {
    const rows = await db
      .select()
      .from(chatConversations)
      .where(eq(chatConversations.userId, userId))
      .orderBy(desc(chatConversations.updatedAt));
    return rows.map((r) => ({
      ...r,
      createdAt: r.createdAt?.toISOString(),
      updatedAt: r.updatedAt?.toISOString(),
    }));
  } catch (error) {
    throw wrapDbError('listConversationsForUser', error);
  }
}

export async function getConversationWithMessages(userId: string, conversationId: string) {
  try {
    const [conv] = await db
      .select()
      .from(chatConversations)
      .where(and(eq(chatConversations.id, conversationId), eq(chatConversations.userId, userId)));
    if (!conv) return null;

    const msgs = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.conversationId, conv.id))
      .orderBy(asc(chatMessages.createdAt));

    return {
      ...conv,
      createdAt: conv.createdAt?.toISOString(),
      updatedAt: conv.updatedAt?.toISOString(),
      messages: msgs.map((m) => ({
        ...m,
        role: m.role as 'user' | 'assistant',
        mode: m.mode as 'live_gemini' | 'demo_sample',
        createdAt: m.createdAt?.toISOString(),
      })),
    };
  } catch (error) {
    throw wrapDbError('getConversationWithMessages', error);
  }
}

export async function createConversationForUser(
  userId: string,
  title: string,
  tripId?: string | null
) {
  try {
    const [created] = await db
      .insert(chatConversations)
      .values({
        userId,
        title: title.slice(0, 80) || 'Travel Planning Chat',
        tripId: tripId ?? null,
      })
      .returning();
    return created;
  } catch (error) {
    throw wrapDbError('createConversationForUser', error);
  }
}

export async function appendChatMessage(
  conversationId: string,
  role: 'user' | 'assistant',
  content: string,
  placeCitations: PlaceCitation[] = [],
  extractedData: Record<string, unknown> | null = null,
  mode: 'live_gemini' | 'demo_sample' = 'live_gemini'
) {
  try {
    const [msg] = await db
      .insert(chatMessages)
      .values({
        conversationId,
        role,
        content,
        placeCitations,
        extractedData,
        mode,
      })
      .returning();

    await db
      .update(chatConversations)
      .set({
        ...(extractedData ? { extractedRequirements: extractedData } : {}),
        updatedAt: new Date(),
      })
      .where(eq(chatConversations.id, conversationId));

    return {
      ...msg,
      role: msg.role as 'user' | 'assistant',
      mode: msg.mode as 'live_gemini' | 'demo_sample',
      createdAt: msg.createdAt?.toISOString(),
    };
  } catch (error) {
    throw wrapDbError('appendChatMessage', error);
  }
}

export async function listSavedPlansForUser(userId: string) {
  try {
    const rows = await db
      .select()
      .from(savedTravelPlans)
      .where(eq(savedTravelPlans.userId, userId))
      .orderBy(desc(savedTravelPlans.createdAt));
    return rows.map((r) => ({
      ...r,
      sourceMode: r.sourceMode as VerificationStatus,
      createdAt: r.createdAt?.toISOString(),
    }));
  } catch (error) {
    throw wrapDbError('listSavedPlansForUser', error);
  }
}

export async function createSavedPlanForUser(
  userId: string,
  input: {
    tripId?: string | null;
    title: string;
    origin: string;
    destination: string;
    planSnapshot: Record<string, unknown>;
    notes?: string;
    sourceMode?: VerificationStatus;
  }
) {
  try {
    const [created] = await db
      .insert(savedTravelPlans)
      .values({
        userId,
        tripId: input.tripId ?? null,
        title: input.title,
        origin: input.origin,
        destination: input.destination,
        planSnapshot: input.planSnapshot,
        notes: input.notes ?? '',
        sourceMode: input.sourceMode ?? 'ai_suggestion',
      })
      .returning();
    return {
      ...created,
      sourceMode: created.sourceMode as VerificationStatus,
      createdAt: created.createdAt?.toISOString(),
    };
  } catch (error) {
    throw wrapDbError('createSavedPlanForUser', error);
  }
}

export async function deleteSavedPlanForUser(userId: string, planId: string): Promise<boolean> {
  try {
    const deleted = await db
      .delete(savedTravelPlans)
      .where(and(eq(savedTravelPlans.id, planId), eq(savedTravelPlans.userId, userId)))
      .returning({ id: savedTravelPlans.id });
    return deleted.length > 0;
  } catch (error) {
    throw wrapDbError('deleteSavedPlanForUser', error);
  }
}
