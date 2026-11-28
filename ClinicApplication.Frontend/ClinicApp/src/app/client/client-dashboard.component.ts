import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../core/auth.service';
import {
  ClientApiService,
  ClientAppointment,
  ClientMedicalRecord,
  ClientPrescription,
  ClientProfile,
  ClientUser,
} from './client-api.service';

type ClientSection =
  | 'overview'
  | 'appointments'
  | 'records'
  | 'prescriptions'
  | 'account';

@Component({
  selector: 'app-client-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './client-dashboard.component.html',
  styleUrl: './client-dashboard.component.css',
})
export class ClientDashboardComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ClientApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  user: ClientUser | null = null;
  profile: ClientProfile | null = null;
  appointments: ClientAppointment[] = [];
  medicalRecords: ClientMedicalRecord[] = [];
  prescriptions: ClientPrescription[] = [];
  activeSection: ClientSection = 'overview';
  selectedAppointment: ClientAppointment | null = null;
  isLoading = true;
  isDetailsLoading = false;
  isSaving = false;
  loadError = '';
  actionError = '';
  notice = '';
  searchTerm = '';
  statusFilter = 'all';

  readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
  });

  constructor() {
    this.loadWorkspace();
  }

  get sectionTitle(): string {
    return {
      overview: 'Overview',
      appointments: 'My appointments',
      records: 'Medical records',
      prescriptions: 'Prescriptions',
      account: 'My profile',
    }[this.activeSection];
  }

  get filteredAppointments(): ClientAppointment[] {
    const search = this.searchTerm.trim().toLowerCase();
    return this.appointments.filter((appointment) => {
      const matchesText =
        !search ||
        `${appointment.doctorName} ${appointment.id}`
          .toLowerCase()
          .includes(search);
      const matchesStatus =
        this.statusFilter === 'all' ||
        appointment.status === Number(this.statusFilter);
      return matchesText && matchesStatus;
    });
  }

  get filteredMedicalRecords(): ClientMedicalRecord[] {
    const search = this.searchTerm.trim().toLowerCase();
    return this.medicalRecords.filter(
      (record) =>
        !search ||
        `${record.doctorName} ${record.departmentName} ${record.diagnosis ?? ''} ${record.visitDescription ?? ''}`
          .toLowerCase()
          .includes(search),
    );
  }

  get filteredPrescriptions(): ClientPrescription[] {
    const search = this.searchTerm.trim().toLowerCase();
    return this.prescriptions.filter(
      (prescription) =>
        !search ||
        prescription.items.some((item) =>
          `${item.medicationName} ${item.dosage} ${item.frequency}`
            .toLowerCase()
            .includes(search),
        ),
    );
  }

  get upcomingAppointments(): ClientAppointment[] {
    const now = Date.now();
    return this.appointments.filter(
      (appointment) =>
        appointment.status < 2 &&
        new Date(appointment.appointmentDatetime).getTime() >= now,
    );
  }

  get completedAppointments(): number {
    return this.appointments.filter((appointment) => appointment.status === 3)
      .length;
  }

  setSection(section: ClientSection): void {
    if (this.user?.mustChangePassword && section !== 'account') {
      this.activeSection = 'account';
      this.actionError =
        'Change your temporary password before using your portal.';
      return;
    }
    this.activeSection = section;
    this.searchTerm = '';
    this.statusFilter = 'all';
    this.actionError = '';
    this.notice = '';
  }

  loadWorkspace(): void {
    this.isLoading = true;
    this.loadError = '';
    forkJoin({
      user: this.api.getCurrentUser(),
      profile: this.api.getMyProfile(),
      appointments: this.api.getMyAppointments(),
      records: this.api.getMyMedicalRecords(),
      prescriptions: this.api.getMyPrescriptions(),
    }).subscribe({
      next: ({ user, profile, appointments, records, prescriptions }) => {
        this.user = user;
        this.profile = profile;
        this.appointments = appointments;
        this.medicalRecords = records;
        this.prescriptions = prescriptions;
        if (user.mustChangePassword) this.activeSection = 'account';
        this.isLoading = false;
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading = false;
        this.loadError = this.apiError(
          error,
          'Your client portal could not be loaded.',
        );
      },
    });
  }

  openAppointment(appointment: ClientAppointment): void {
    this.selectedAppointment = appointment;
    this.isDetailsLoading = true;
    this.actionError = '';
    this.api.getMyAppointment(appointment.id).subscribe({
      next: (details) => {
        this.selectedAppointment = details;
        this.isDetailsLoading = false;
      },
      error: (error: HttpErrorResponse) => {
        this.isDetailsLoading = false;
        this.actionError = this.apiError(
          error,
          'Appointment details could not be loaded.',
        );
      },
    });
  }

  closeAppointment(): void {
    this.selectedAppointment = null;
    this.actionError = '';
  }

  openRecordAppointment(record: ClientMedicalRecord): void {
    const appointment = this.appointments.find(
      (item) => item.id === record.appointmentId,
    );
    if (appointment) this.openAppointment(appointment);
  }

  statusLabel(status: number): string {
    return (
      ['Scheduled', 'Postponed', 'Cancelled', 'Completed'][status] ?? 'Unknown'
    );
  }

  statusClass(status: number): string {
    return (
      [
        'cp-status-scheduled',
        'cp-status-postponed',
        'cp-status-cancelled',
        'cp-status-completed',
      ][status] ?? ''
    );
  }

  changePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    const { currentPassword, newPassword, confirmPassword } =
      this.passwordForm.getRawValue();
    if (newPassword !== confirmPassword) {
      this.actionError = 'The new passwords do not match.';
      return;
    }
    this.isSaving = true;
    this.actionError = '';
    this.api.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.isSaving = false;
        this.passwordForm.reset({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
        if (this.user) this.user = { ...this.user, mustChangePassword: false };
        this.notice = 'Your password was changed successfully.';
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving = false;
        this.actionError = this.apiError(
          error,
          'Password could not be changed.',
        );
      },
    });
  }

  signOut(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }

  private apiError(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 0)
      return 'Cannot reach the API. Check the API process, CORS, and HTTPS certificate.';
    if (error.status === 401) return 'Your session expired. Sign in again.';
    return error.error?.detail ?? error.error?.title ?? fallback;
  }
}
