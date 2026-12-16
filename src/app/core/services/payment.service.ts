import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { RazorpayOrderResponse } from '../models/razorpay.model';
import { ApiService } from './api.service';

@Injectable({
    providedIn: 'root',
})
export class PaymentService {
    private api = inject(ApiService);

    createOrder(
        planId: string,
        billingCycle: 'monthly' | 'yearly' = 'monthly'
    ): Observable<RazorpayOrderResponse> {
        return this.api.post<RazorpayOrderResponse>(
            'payments/create-order',
            {
                planId,
                billingCycle,
            }
        );
    }

    verifyPayment(data: {
        razorpay_payment_id: string;
        razorpay_order_id: string;
        razorpay_signature: string;
    }) {
        return this.api.post(
            'payments/verify',
            data
        );
    }
}