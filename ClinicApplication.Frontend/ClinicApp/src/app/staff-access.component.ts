import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { RouterLink } from '@angular/router';
import { AdminApiService, CurrentUser } from './admin/services/admin-api.service';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-staff-access',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <main class="staff-page">
      <section class="staff-card">
        <a class="staff-brand" routerLink="/login">Iqar <b>Care</b></a>
        @if (user) {
          <span class="staff-eyebrow"
            >{{ user.role.toUpperCase() }} WORKSPACE</span
          >
          <h1>Welcome, {{ user.firstName }}</h1>
          <p class="staff-copy">
            Your staff workspace is being prepared. You can update your
            temporary password here.
          </p>
          @if (user.mustChangePassword) {
            <div class="staff-warning">
              Change your temporary password before continuing.
            </div>
          }
          <form [formGroup]="passwordForm" (ngSubmit)="changePassword()">
            <label
              >Current password<input
                type="password"
                formControlName="currentPassword"
                autocomplete="current-password"
            /></label>
            <label
              >New password<input
                type="password"
                formControlName="newPassword"
                autocomplete="new-password"
            /></label>
            <label
              >Confirm new password<input
                type="password"
                formControlName="confirmPassword"
                autocomplete="new-password"
            /></label>
            @if (errorMessage) {
              <div class="staff-error" role="alert">{{ errorMessage }}</div>
            }
            @if (notice) {
              <div class="staff-success" role="status">{{ notice }}</div>
            }
            <button type="submit" [disabled]="isSaving">
              {{ isSaving ? 'Saving…' : 'Update password' }}
            </button>
          </form>
          <button class="staff-signout" type="button" (click)="signOut()">
            Sign out
          </button>
        } @else if (errorMessage) {
          <div class="staff-error" role="alert">{{ errorMessage }}</div>
        } @else {
          <p class="staff-copy">Loading your account…</p>
        }
      </section>
    </main>
  `,
  styles: [
    `
      :host {
        display: block;
        min-height: 100vh;
        font-family: 'DM Sans', sans-serif;
        color: #23453a;
      }
      .staff-page {
        min-height: 100vh;
        display: grid;
        place-items: center;
        padding: 24px;
        background: #f5f8f6;
      }
      .staff-card {
        width: min(100%, 430px);
        padding: 34px;
        border: 1px solid #e3ece6;
        border-radius: 14px;
        background: #fff;
        box-shadow: 0 12px 40px #244a3610;
      }
      .staff-brand {
        display: inline-block;
        margin-bottom: 36px;
        color: #174d43;
        text-decoration: none;
        font-size: 20px;
        font-weight: 700;
      }
      .staff-brand b {
        color: #5b9a78;
        font-weight: 500;
      }
      .staff-eyebrow {
        display: block;
        color: #6d9c80;
        font-size: 10px;
        letter-spacing: 1.4px;
        font-weight: 700;
      }
      .staff-card h1 {
        margin: 10px 0;
        color: #193b32;
        font-size: 25px;
      }
      .staff-copy {
        margin: 0 0 20px;
        color: #82938a;
        font-size: 12px;
        line-height: 1.7;
      }
      .staff-warning,
      .staff-error,
      .staff-success {
        margin: 12px 0;
        padding: 10px;
        border-radius: 7px;
        font-size: 11px;
      }
      .staff-warning {
        background: #fcf7ea;
        color: #8d6d36;
      }
      .staff-error {
        background: #fff3f1;
        color: #a14d47;
      }
      .staff-success {
        background: #eef7f0;
        color: #3b7654;
      }
      .staff-card form {
        display: grid;
        gap: 12px;
      }
      .staff-card label {
        display: grid;
        gap: 6px;
        color: #61766b;
        font-size: 11px;
      }
      .staff-card input {
        padding: 11px;
        border: 1px solid #dfe8e2;
        border-radius: 7px;
        font: inherit;
      }
      .staff-card input:focus {
        outline: 2px solid #6b9b7d40;
        border-color: #6b9b7d;
      }
      .staff-card form button {
        margin-top: 6px;
        padding: 11px;
        border: 0;
        border-radius: 7px;
        background: #21634f;
        color: #fff;
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .staff-card form button:disabled {
        opacity: 0.6;
      }
      .staff-signout {
        margin-top: 16px;
        padding: 8px;
        border: 0;
        background: transparent;
        color: #71827a;
        font: inherit;
        font-size: 11px;
        cursor: pointer;
      }
    `,
  ],
})
export class StaffAccessComponent {
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
  });
  user: CurrentUser | null = null;
  isSaving = false;
  errorMessage = '';
  notice = '';

  constructor() {
    this.api.getCurrentUser().subscribe({
      next: (user) => (this.user = user),
      error: () =>
        (this.errorMessage =
          'Your account could not be loaded. Please sign in again.'),
    });
  }

  changePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    const { currentPassword, newPassword, confirmPassword } =
      this.passwordForm.getRawValue();
    if (newPassword !== confirmPassword) {
      this.errorMessage = 'The new passwords do not match.';
      return;
    }
    this.isSaving = true;
    this.errorMessage = '';
    this.api.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.isSaving = false;
        if (this.user) this.user = { ...this.user, mustChangePassword: false };
        this.passwordForm.reset({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
        this.notice = 'Password updated successfully.';
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving = false;
        this.errorMessage =
          error.error?.detail ?? 'The password could not be updated.';
      },
    });
  }

  signOut(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}
