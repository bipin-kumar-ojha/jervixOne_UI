export type SubscriptionStatus = 'active' | 'trial' | 'past_due' | 'expired' | 'suspended' | 'cancelled' | string;

export interface SubscriptionUsage { current: number; limit: number | null; remaining: number | null; percentage: number; }
export interface SubscriptionData {
  subscriptionId: string;
  status: SubscriptionStatus;
  plan: { id: string; name: string; code: string; description?: string; basePrice: number };
  billing: { currency: string; basePrice: number; effectivePrice: number; billingCycle: string; autoRenew: boolean; subscriptionStartAt?: string | null; subscriptionEndAt?: string | null; nextRenewalDate?: string | null; trialStartAt?: string | null; trialEndAt?: string | null; gracePeriodEndAt?: string | null; };
  limits: { users: number | null; employees: number | null; storageGB: number | null; socialAccounts: number | null; };
  usage: { users: SubscriptionUsage; employees: SubscriptionUsage; };
  features: string[];
  promotion?: { code?: string; discount?: number; discountAmount?: number; description?: string } | null;
}
export interface SubscriptionResponse { success: boolean; data: SubscriptionData | null; }

export interface AvailablePlan {
  id: string;
  name: string;
  code: string;
  description?: string;
  pricing: number | Record<string, number | string | null> | null;
  currency: string;
  limits: { users: number | null; employees: number | null; storageGB: number | null; socialAccounts: number | null; };
  features: string[];
  isCurrentPlan: boolean;
}
export interface AvailablePlansResponse { success: boolean; data: { plans: AvailablePlan[] }; }

export interface CreatePlanOrderResponse {
  success: boolean;
  message: string;
  data: {
    orderId: string;
    amount: number;
    currency: string;
    keyId: string;
    paymentId: string;
    pricing: {
      baseAmount: number;
      discountAmount: number;
      taxPercentage: number;
      taxAmount: number;
      totalAmount: number;
    };
    plan: {
      id: string;
      name: string;
      code: string;
    };
    billingCycle: string;
  };
}
