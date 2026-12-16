import { CommonModule, CurrencyPipe, DatePipe, TitleCasePipe } from '@angular/common';
import { Component, signal } from '@angular/core';
@Component({ selector: 'app-invoices', standalone: true, imports: [CommonModule, CurrencyPipe, DatePipe, TitleCasePipe], templateUrl: './invoices.html', styleUrl: './invoices.scss' })
export class Invoices { readonly loading = signal(false); readonly invoices = [{ number: 'INV-2026-0001', plan: 'Growth', amount: 1499, currency: 'INR', date: '2026-08-01', dueDate: '2026-08-01', status: 'paid' }, { number: 'INV-2026-0002', plan: 'Growth', amount: 1499, currency: 'INR', date: '2026-09-01', dueDate: '2026-09-05', status: 'upcoming' }]; }
