export type TripStatus = 'Planned' | 'Upcoming' | 'Ongoing' | 'Completed' | 'Cancelled';

export type VerificationStatus = 'verified_maps' | 'ai_suggestion' | 'demo_sample' | 'unverified';

export type AppPage =
  | 'landing'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'plan'
  | 'assistant'
  | 'explore'
  | 'map'
  | 'trips'
  | 'trip-detail'
  | 'saved'
  | 'favorites'
  | 'profile'
  | 'settings'
  | 'architecture'
  | 'not-found';

export interface UserProfile {
  id: string;
  uid: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  homeCity: string;
  phone: string;
  bio: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserPreferences {
  preferredCurrency: string;
  defaultBudget: number;
  interests: string[];
  transportPreference: string;
  accommodationPreference: string;
  pacePreference: string;
  dietaryPreference: string;
}

export interface BudgetBreakdown {
  transportation: number;
  accommodation: number;
  food: number;
  activities: number;
  other: number;
  totalEstimated: number;
  remaining: number;
  currency: string;
}

export interface ItineraryPlace {
  id?: string;
  visitOrder: number;
  name: string;
  category: string;
  address: string;
  description: string;
  estimatedDuration: string;
  estimatedCost: number;
  expenseCategory: 'transportation' | 'accommodation' | 'food' | 'activities' | 'other';
  latitude: number | null;
  longitude: number | null;
  googlePlaceId?: string | null;
  verificationStatus: VerificationStatus;
}

export interface ItineraryDay {
  id?: string;
  dayNumber: number;
  date?: string | null;
  theme: string;
  notes: string;
  estimatedCost: number;
  places: ItineraryPlace[];
}

export interface Trip {
  id: string;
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
  status: TripStatus;
  category: string;
  summary: string;
  tips: string[];
  budgetBreakdown: BudgetBreakdown;
  verificationSource: VerificationStatus;
  days: ItineraryDay[];
  createdAt?: string;
  updatedAt?: string;
  isDemo?: boolean;
}

export interface FavoritePlace {
  id: string;
  placeName: string;
  googlePlaceId?: string | null;
  category: string;
  address: string;
  description: string;
  imageUrl?: string | null;
  latitude: number | null;
  longitude: number | null;
  rating?: number | null;
  verificationStatus: VerificationStatus;
  notes: string;
  createdAt?: string;
  isDemo?: boolean;
}

export interface PlaceCitation {
  name?: string;
  url: string;
  reviewSnippets?: unknown[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  placeCitations: PlaceCitation[];
  extractedData?: ExtractedRequirements | null;
  mode: 'live_gemini' | 'demo_sample';
  createdAt?: string;
}

export interface ChatConversation {
  id: string;
  tripId?: string | null;
  title: string;
  extractedRequirements?: ExtractedRequirements | null;
  messages?: ChatMessage[];
  createdAt?: string;
  updatedAt?: string;
}

export interface SavedTravelPlan {
  id: string;
  tripId?: string | null;
  title: string;
  origin: string;
  destination: string;
  planSnapshot: Record<string, unknown>;
  notes: string;
  sourceMode: VerificationStatus;
  createdAt?: string;
}

export interface ExtractedRequirements {
  origin?: string;
  destination?: string;
  durationDays?: number;
  budget?: number;
  currency?: string;
  travelersCount?: number;
  interests?: string[];
  transportPreference?: string;
  accommodationPreference?: string;
  missingFields?: string[];
}

export interface MapDestination {
  id: string;
  name: string;
  category: string;
  address: string;
  description: string;
  lat: number;
  lng: number;
  rating?: number;
  imageUrl?: string;
  verificationStatus: VerificationStatus;
  googlePlaceId?: string;
}
