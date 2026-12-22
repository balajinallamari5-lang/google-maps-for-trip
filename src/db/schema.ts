import { relations } from 'drizzle-orm';
import {
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export interface BudgetBreakdownJson {
  transportation: number;
  accommodation: number;
  food: number;
  activities: number;
  other: number;
  totalEstimated: number;
  remaining: number;
  currency: string;
}

export interface PlaceCitationJson {
  name?: string;
  url: string;
  reviewSnippets?: unknown[];
}

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    fullName: text('full_name').notNull().default('Traveler'),
    avatarUrl: text('avatar_url'),
    homeCity: text('home_city').notNull().default(''),
    phone: text('phone').notNull().default(''),
    bio: text('bio').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('users_uid_idx').on(table.uid), index('users_email_idx').on(table.email)]
);

export const userPreferences = pgTable('user_preferences', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  preferredCurrency: text('preferred_currency').notNull().default('INR'),
  defaultBudget: numeric('default_budget', { precision: 12, scale: 2 }).notNull().default('15000'),
  interests: jsonb('interests').$type<string[]>().notNull().default([]),
  transportPreference: text('transport_preference').notNull().default('Car / Road Trip'),
  accommodationPreference: text('accommodation_preference').notNull().default('Mid-range Hotel'),
  pacePreference: text('pace_preference').notNull().default('Balanced'),
  dietaryPreference: text('dietary_preference').notNull().default('No Preference'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const trips = pgTable(
  'trips',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    origin: text('origin').notNull(),
    destination: text('destination').notNull(),
    startDate: text('start_date'),
    endDate: text('end_date'),
    durationDays: integer('duration_days').notNull().default(3),
    travelersCount: integer('travelers_count').notNull().default(2),
    budget: numeric('budget', { precision: 12, scale: 2 }).notNull().default('10000'),
    currency: text('currency').notNull().default('INR'),
    interests: jsonb('interests').$type<string[]>().notNull().default([]),
    transportPreference: text('transport_preference').notNull().default('Car / Road Trip'),
    accommodationPreference: text('accommodation_preference').notNull().default('Mid-range Hotel'),
    status: text('status').notNull().default('Planned'), // Planned | Upcoming | Ongoing | Completed | Cancelled
    category: text('category').notNull().default('Road Trip'),
    summary: text('summary').notNull().default(''),
    tips: jsonb('tips').$type<string[]>().notNull().default([]),
    budgetBreakdown: jsonb('budget_breakdown').$type<BudgetBreakdownJson>(),
    verificationSource: text('verification_source').notNull().default('ai_suggestion'), // verified_maps | ai_suggestion | demo_sample
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('trips_user_idx').on(table.userId), index('trips_status_idx').on(table.status)]
);

export const itineraryDays = pgTable(
  'itinerary_days',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tripId: uuid('trip_id')
      .notNull()
      .references(() => trips.id, { onDelete: 'cascade' }),
    dayNumber: integer('day_number').notNull(),
    date: text('date'),
    theme: text('theme').notNull().default(''),
    notes: text('notes').notNull().default(''),
    estimatedCost: numeric('estimated_cost', { precision: 12, scale: 2 }).notNull().default('0'),
  },
  (table) => [
    uniqueIndex('itinerary_days_trip_day_idx').on(table.tripId, table.dayNumber),
    index('itinerary_days_trip_idx').on(table.tripId),
  ]
);

export const itineraryPlaces = pgTable(
  'itinerary_places',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    dayId: uuid('day_id')
      .notNull()
      .references(() => itineraryDays.id, { onDelete: 'cascade' }),
    visitOrder: integer('visit_order').notNull().default(1),
    name: text('name').notNull(),
    category: text('category').notNull().default('Attraction'),
    address: text('address').notNull().default(''),
    description: text('description').notNull().default(''),
    estimatedDuration: text('estimated_duration').notNull().default('1.5 hours'),
    estimatedCost: numeric('estimated_cost', { precision: 12, scale: 2 }).notNull().default('0'),
    expenseCategory: text('expense_category').notNull().default('activities'), // transportation | accommodation | food | activities | other
    latitude: doublePrecision('latitude'),
    longitude: doublePrecision('longitude'),
    googlePlaceId: text('google_place_id'),
    verificationStatus: text('verification_status').notNull().default('ai_suggestion'), // verified_maps | ai_suggestion | unverified
  },
  (table) => [index('itinerary_places_day_idx').on(table.dayId)]
);

export const favoritePlaces = pgTable(
  'favorite_places',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    placeName: text('place_name').notNull(),
    googlePlaceId: text('google_place_id'),
    category: text('category').notNull().default('Destination'),
    address: text('address').notNull().default(''),
    description: text('description').notNull().default(''),
    imageUrl: text('image_url'),
    latitude: doublePrecision('latitude'),
    longitude: doublePrecision('longitude'),
    rating: doublePrecision('rating'),
    verificationStatus: text('verification_status').notNull().default('ai_suggestion'),
    notes: text('notes').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('favorite_places_user_idx').on(table.userId)]
);

export const chatConversations = pgTable(
  'chat_conversations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tripId: uuid('trip_id').references(() => trips.id, { onDelete: 'set null' }),
    title: text('title').notNull().default('New Travel Chat'),
    extractedRequirements: jsonb('extracted_requirements').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('chat_conversations_user_idx').on(table.userId)]
);

export const chatMessages = pgTable(
  'chat_messages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => chatConversations.id, { onDelete: 'cascade' }),
    role: text('role').notNull(), // user | assistant
    content: text('content').notNull(),
    placeCitations: jsonb('place_citations').$type<PlaceCitationJson[]>().notNull().default([]),
    extractedData: jsonb('extracted_data').$type<Record<string, unknown>>(),
    mode: text('mode').notNull().default('live_gemini'), // live_gemini | demo_sample
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('chat_messages_conv_idx').on(table.conversationId)]
);

export const savedTravelPlans = pgTable(
  'saved_travel_plans',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tripId: uuid('trip_id').references(() => trips.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    origin: text('origin').notNull(),
    destination: text('destination').notNull(),
    planSnapshot: jsonb('plan_snapshot').$type<Record<string, unknown>>().notNull(),
    notes: text('notes').notNull().default(''),
    sourceMode: text('source_mode').notNull().default('ai_suggestion'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('saved_travel_plans_user_idx').on(table.userId)]
);

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  preferences: one(userPreferences, {
    fields: [users.id],
    references: [userPreferences.userId],
  }),
  trips: many(trips),
  favorites: many(favoritePlaces),
  conversations: many(chatConversations),
  savedPlans: many(savedTravelPlans),
}));

export const tripsRelations = relations(trips, ({ one, many }) => ({
  user: one(users, {
    fields: [trips.userId],
    references: [users.id],
  }),
  days: many(itineraryDays),
  conversations: many(chatConversations),
  savedPlans: many(savedTravelPlans),
}));

export const itineraryDaysRelations = relations(itineraryDays, ({ one, many }) => ({
  trip: one(trips, {
    fields: [itineraryDays.tripId],
    references: [trips.id],
  }),
  places: many(itineraryPlaces),
}));

export const itineraryPlacesRelations = relations(itineraryPlaces, ({ one }) => ({
  day: one(itineraryDays, {
    fields: [itineraryPlaces.dayId],
    references: [itineraryDays.id],
  }),
}));

export const chatConversationsRelations = relations(chatConversations, ({ one, many }) => ({
  user: one(users, {
    fields: [chatConversations.userId],
    references: [users.id],
  }),
  trip: one(trips, {
    fields: [chatConversations.tripId],
    references: [trips.id],
  }),
  messages: many(chatMessages),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  conversation: one(chatConversations, {
    fields: [chatMessages.conversationId],
    references: [chatConversations.id],
  }),
}));
