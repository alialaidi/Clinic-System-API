import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  readonly loginForm = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
    password: ['', Validators.required],
  });
  passwordVisible = false;
  isSubmitting = false;
  errorMessage = '';

  togglePasswordVisibility(): void {
    this.passwordVisible = !this.passwordVisible;
  }

  submit(): void {
    this.errorMessage = '';
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.authService.login(this.loginForm.getRawValue())
      .pipe(finalize(() => (this.isSubmitting = false)))
      .subscribe({
        next: (response) => {
          const route = this.authService.getRoleRoute(response.role);
          if (!route || response.role.toLowerCase() !== 'admin') {
            this.authService.logout();
            this.errorMessage = 'The Iqar Care Admin workspace is currently available to admin accounts.';
            return;
          }
          void this.router.navigateByUrl(route);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage = error.status === 401
            ? 'The email or password is incorrect.'
            : error.status === 0
              ? 'Could not reach the API at https://localhost:7286. Check the API, browser certificate trust, and CORS settings.'
              : error.error?.detail ?? 'Login failed. Please try again.';
        },
      });
  }
}
