import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../core/auth.service';

interface Doctor {
  id: number;
  fullName: string;
  departmentName: string;
  specialization: string | null;
}
interface Receptionist {
  id: number;
  fullName: string;
}
interface Department {
  id: number;
  name: string;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css',
})
export class AdminDashboardComponent {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly user = this.auth.getStoredUser();
  doctors: Doctor[] = [];
  receptionists: Receptionist[] = [];
  departments: Department[] = [];
  isLoading = true;
  errorMessage = '';
  searchTerm = '';

  constructor() {
    this.loadOverview();
  }

  get filteredDoctors(): Doctor[] {
    const term = this.searchTerm.trim().toLowerCase();
    return term
      ? this.doctors.filter((doctor) =>
          `${doctor.fullName} ${doctor.departmentName} ${doctor.specialization ?? ''}`
            .toLowerCase()
            .includes(term),
        )
      : this.doctors;
  }

  loadOverview(): void {
    this.isLoading = true;
    this.errorMessage = '';
    const api = environment.apiBaseUrl;
    forkJoin({
      doctors: this.http.get<Doctor[]>(`${api}/api/doctors`),
      receptionists: this.http.get<Receptionist[]>(`${api}/api/receptionists`),
      departments: this.http.get<Department[]>(`${api}/api/departments`),
    }).subscribe({
      next: (data) => {
        this.doctors = data.doctors;
        this.receptionists = data.receptionists;
        this.departments = data.departments;
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage =
          error.status === 401 || error.status === 403
            ? 'Your admin session is no longer authorized. Please sign in again.'
            : 'We could not load the admin overview. Check that the API is running, then try again.';
      },
    });
  }

  signOut(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}
