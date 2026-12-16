import { Injectable, computed, signal } from '@angular/core';
import { catchError, finalize, shareReplay, tap, throwError } from 'rxjs';
import { ApiService } from './api.service';
import { AvailablePlan, AvailablePlansResponse, CreatePlanOrderResponse, SubscriptionData, SubscriptionResponse } from '../models/subscription.model';

@Injectable({ providedIn: 'root' })
export class SubscriptionService {
  private request$?: ReturnType<ApiService['get']>;
  readonly subscription = signal<SubscriptionData | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly hasSubscription = computed(() => !!this.subscription());
  readonly availablePlans = signal<AvailablePlan[]>([]);
  readonly plansLoading = signal(false);
  readonly plansError = signal<string | null>(null);

  constructor(private api: ApiService) { }
  load(force = false) {
    if (!force && this.subscription()) return this.request$ || this.api.get<SubscriptionResponse>('subscription/me');
    if (this.request$ && !force) return this.request$;
    this.loading.set(true); this.error.set(null);
    this.request$ = this.api.get<SubscriptionResponse>('subscription/me').pipe(
      tap(response => this.subscription.set(response.data || null)),
      catchError(error => { this.error.set(error?.error?.message || 'Subscription details could not be loaded.'); return throwError(() => error); }),
      finalize(() => { this.loading.set(false); this.request$ = undefined; }),
      shareReplay(1),
    );
    return this.request$;
  }
  refresh() { return this.load(true); }
  loadAvailablePlans(force = false) {
    if (!force && this.availablePlans().length) return this.api.get<AvailablePlansResponse>('subscription/plans');
    this.plansLoading.set(true); this.plansError.set(null);
    return this.api.get<AvailablePlansResponse>('subscription/plans').pipe(
      tap(response => this.availablePlans.set(response.data?.plans || [])),
      catchError(error => { this.plansError.set(error?.error?.message || 'Plans could not be loaded.'); return throwError(() => error); }),
      finalize(() => this.plansLoading.set(false)),
    );
  }

  createPlanOrder(
    planId: string,
    billingCycle: 'monthly' | 'yearly' = 'monthly'
  ) {
    return this.api.post<CreatePlanOrderResponse>(
      'payment/create-order',
      {
        planId,
        billingCycle,
      }
    );
  }

  verifyPayment(payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) {
    return this.api.post(
      'payment/verify',
      payload
    );
  }

  hasFeature(feature: string): boolean { return this.subscription()?.features?.includes(feature) ?? false; }
  isLimitReached(kind: 'users' | 'employees'): boolean { const usage = this.subscription()?.usage?.[kind]; return !!usage && usage.limit !== null && usage.current >= usage.limit; }


}

