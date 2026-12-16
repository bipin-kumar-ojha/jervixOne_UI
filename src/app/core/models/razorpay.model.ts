export interface RazorpayOrderResponse {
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
        billingCycle: 'monthly' | 'yearly';
    };
}

export interface RazorpayVerifyResponse {
    success: boolean;
    message: string;
    data: {
        paymentId: string;
        razorpayPaymentId: string;
        subscriptionId: string;
        status: string;
        plan: {
            id: string;
            name: string;
            code: string;
        };
        billing: {
            billingCycle: string;
            basePrice: number;
            effectivePrice: number;
            currency: string;
            subscriptionStartAt: string;
            subscriptionEndAt: string;
            nextBillingDate: string;
        };
    };
}

export interface RazorpayCheckoutResponse {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
}

declare global {
    interface Window {
        Razorpay: any;
    }
}