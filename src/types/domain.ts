export type Role = "donor" | "claimer" | "admin";

export type VerificationStatus =
  | "demo_unverified"
  | "unverified"
  | "contact_verified"
  | "organisation_reviewed";

export type FoodType = "vegetarian" | "non_vegetarian" | "vegan" | "unknown";

export type AllergenStatus = "known" | "confirmed_none" | "unknown";

export type ListingStatus =
  | "draft"
  | "pending_confirmation"
  | "active"
  | "full"
  | "expired"
  | "cancelled";

export type ClaimStatus =
  | "reserved"
  | "pickup_pending"
  | "collected"
  | "cancelled"
  | "expired";

export type LocationVerificationMode = "geocoded" | "manual_text_confirmed";

export interface DemoAccount {
  id: string;
  name: string;
  role: "donor" | "claimer";
  organisation_name: string;
  verification_status: VerificationStatus;
  is_demo: true;
  badge_label: string;
}

export interface Listing {
  id: string;
  donor_id: string;
  donor_name: string;
  donor_organisation: string;
  donor_verification_status: VerificationStatus;
  food_name: string;
  unit: string;
  total_quantity: number;
  available_quantity: number;
  food_type: FoodType;
  allergens: string[];
  allergen_status: AllergenStatus;
  pickup_address: string;
  area_label: string;
  latitude: number | null;
  longitude: number | null;
  location_verification_mode: LocationVerificationMode | null;
  location_confirmed_at: string | null;
  collection_deadline: string;
  food_expiry: string | null;
  notes: string | null;
  donor_confirmed_at: string | null;
  status: ListingStatus;
  created_at: string;
  updated_at: string;
}

export interface Claim {
  id: string;
  listing_id: string;
  claimer_id: string;
  claimer_name: string;
  claimer_organisation: string;
  quantity: number;
  status: ClaimStatus;
  handover_confirmed_at: string | null;
  receipt_confirmed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PickupToken {
  id: string;
  claim_id: string;
  token_hash: string;
  expires_at: string;
  used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export interface AuditEvent {
  id: string;
  actor_id: string;
  action: string;
  entity_type: "listing" | "claim" | "pickup_token" | "session";
  entity_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface StoreState {
  listings: Listing[];
  claims: Claim[];
  pickup_tokens: PickupToken[];
  audit_logs: AuditEvent[];
}
