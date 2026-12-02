import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, ViewEncapsulation } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../core/auth.service';
import {
  DoctorApiService,
  DoctorAppointment,
  DoctorAppointmentDetails,
  DoctorUser,
  MedicalRecordHistory,
  PatientMedicalHistory,
  PrescriptionItem,
} from './doctor-api.service';
import { DoctorScheduleSectionComponent } from './sections/schedule/doctor-schedule-section.component';

type DoctorSection = 'overview' | 'schedule' | 'account';
type DoctorModal = 'appointment' | 'record' | 'prescription' | null;

@Component({
  selector: 'app-doctor-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    DoctorScheduleSectionComponent,
  ],
  templateUrl: './doctor-dashboard.component.html',
  styleUrl: './doctor-dashboard.component.css',
  encapsulation: ViewEncapsulation.None,
})
export class DoctorDashboardComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(DoctorApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  user: DoctorUser | null = null;
  appointments: DoctorAppointment[] = [];
  activeSection: DoctorSection = 'overview';
  activeModal: DoctorModal = null;
  selectedAppointment: DoctorAppointmentDetails | null = null;
  patientHistory: PatientMedicalHistory | null = null;
  isLoading = true;
  isAppointmentLoading = false;
  isSaving = false;
  isHistoryLoading = false;
  loadError = '';
  actionError = '';
  notice = '';
  searchTerm = '';
  selectedDate = this.localDateToday();
  statusFilter = 'all';

  readonly recordForm = this.fb.nonNullable.group({
    visitDescription: ['', Validators.maxLength(1000)],
    diagnosis: ['', Validators.maxLength(1000)],
    notes: ['', Validators.maxLength(1000)],
    patientInstructions: ['', Validators.maxLength(1000)],
  });
  readonly prescriptionForm = this.fb.group({
    items: this.fb.array([this.createPrescriptionItemForm()]),
  });
  readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
  });

  constructor() {
    this.loadWorkspace();
  }

  get prescriptionItems() {
    return this.prescriptionForm.controls.items;
  }

  get todayDate(): string {
    return this.localDateToday();
  }

  get filteredAppointments(): DoctorAppointment[] {
    const search = this.searchTerm.trim().toLowerCase();
    return this.appointments.filter(
      (appointment) =>
        !search ||
        `${appointment.clientName} ${appointment.clientCode} ${appointment.id}`
          .toLowerCase()
          .includes(search),
    );
  }

  get todaysAppointments(): DoctorAppointment[] {
    return this.appointments.filter(
      (appointment) =>
        this.toLocalDate(appointment.appointmentDatetime) ===
        this.localDateToday(),
    );
  }

  get upcomingAppointments(): DoctorAppointment[] {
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

  get selectedVisit() {
    return (
      this.patientHistory?.visits.find(
        (visit) => visit.appointmentId === this.selectedAppointment?.id,
      ) ?? null
    );
  }

  setSection(section: DoctorSection): void {
    if (this.user?.mustChangePassword && section !== 'account') {
      this.activeSection = 'account';
      this.actionError =
        'Change your temporary password before using the workspace.';
      return;
    }
    const returnToOverview =
      section === 'overview' && this.activeSection === 'schedule';
    this.activeSection = section;
    this.actionError = '';
    this.notice = '';
    this.searchTerm = '';
    if (returnToOverview) this.loadWorkspace();
  }

  loadWorkspace(): void {
    this.isLoading = true;
    this.loadError = '';
    forkJoin({
      user: this.api.getCurrentUser(),
      appointments: this.api.getAppointments(),
    }).subscribe({
      next: ({ user, appointments }) => {
        this.user = user;
        this.appointments = appointments;
        if (user.mustChangePassword) this.activeSection = 'account';
        this.isLoading = false;
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading = false;
        this.loadError = this.apiError(
          error,
          'Your doctor workspace could not be loaded.',
        );
      },
    });
  }

  loadAppointments(): void {
    this.isLoading = true;
    const status =
      this.statusFilter === 'all' ? null : Number(this.statusFilter);
    this.api.getAppointments(this.selectedDate || undefined, status).subscribe({
      next: (appointments) => {
        this.appointments = appointments;
        this.isLoading = false;
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading = false;
        this.loadError = this.apiError(
          error,
          'Appointments could not be loaded.',
        );
      },
    });
  }

  openAppointment(appointment: DoctorAppointment): void {
    this.selectedAppointment = {
      ...appointment,
      clientId: 0,
      doctorId: 0,
      doctorName: '',
      postponeReason: null,
    };
    this.patientHistory = null;
    this.isAppointmentLoading = true;
    this.isHistoryLoading = false;
    this.activeModal = 'appointment';
    this.actionError = '';
    this.api.getAppointment(appointment.id).subscribe({
      next: (details) => {
        this.selectedAppointment = details;
        this.isHistoryLoading = true;
        this.api.getPatientHistory(details.clientId).subscribe({
          next: (history) => {
            this.patientHistory = history;
            this.isAppointmentLoading = false;
            this.isHistoryLoading = false;
          },
          error: (error: HttpErrorResponse) => {
            this.isAppointmentLoading = false;
            this.isHistoryLoading = false;
            this.actionError = this.apiError(
              error,
              'The patient history could not be loaded.',
            );
          },
        });
      },
      error: (error: HttpErrorResponse) => {
        this.isAppointmentLoading = false;
        this.actionError = this.apiError(
          error,
          'Appointment details could not be loaded.',
        );
      },
    });
  }

  completeAppointment(appointment: DoctorAppointment): void {
    if (appointment.status > 1) return;
    if (
      !window.confirm(
        `Mark the appointment for ${appointment.clientName} as completed?`,
      )
    )
      return;
    this.isSaving = true;
    this.actionError = '';
    this.api.completeAppointment(appointment.id).subscribe({
      next: () => {
        this.isSaving = false;
        this.appointments = this.appointments.map((item) =>
          item.id === appointment.id ? { ...item, status: 3 } : item,
        );
        const selected = this.selectedAppointment;
        if (selected?.id === appointment.id)
          this.selectedAppointment = { ...selected, status: 3 };
        this.notice = 'Appointment marked as completed.';
      },
      error: (error: HttpErrorResponse) =>
        this.failAction(error, 'Appointment could not be completed.'),
    });
  }

  openMedicalRecord(): void {
    const record = this.selectedVisit?.medicalRecord ?? null;
    this.recordForm.reset({
      visitDescription: record?.visitDescription ?? '',
      diagnosis: record?.diagnosis ?? '',
      notes: record?.notes ?? '',
      patientInstructions: record?.patientInstructions ?? '',
    });
    this.activeModal = 'record';
    this.actionError = '';
  }

  saveMedicalRecord(): void {
    if (!this.selectedAppointment || this.recordForm.invalid) {
      this.recordForm.markAllAsTouched();
      return;
    }
    const value = this.recordForm.getRawValue();
    const payload = {
      visitDescription: value.visitDescription.trim() || null,
      diagnosis: value.diagnosis.trim() || null,
      notes: value.notes.trim() || null,
      patientInstructions: value.patientInstructions.trim() || null,
    };
    const existingRecord = this.selectedVisit?.medicalRecord;
    this.isSaving = true;
    this.actionError = '';
    if (existingRecord) {
      this.api.updateMedicalRecord(existingRecord.id, payload).subscribe({
        next: () => {
          this.patchCurrentRecord({ ...existingRecord, ...payload });
          this.finishRecordAction('Medical record updated.');
        },
        error: (error: HttpErrorResponse) =>
          this.failAction(error, 'Medical record could not be updated.'),
      });
    } else {
      this.api
        .createMedicalRecord(this.selectedAppointment.id, payload)
        .subscribe({
          next: ({ id }) => {
            this.patchCurrentRecord({
              id,
              createdAt: new Date().toISOString(),
              ...payload,
              prescriptions: [],
            });
            this.finishRecordAction('Medical record created.');
          },
          error: (error: HttpErrorResponse) =>
            this.failAction(error, 'Medical record could not be created.'),
        });
    }
  }

  openPrescription(): void {
    this.prescriptionItems.clear();
    this.prescriptionItems.push(this.createPrescriptionItemForm());
    this.activeModal = 'prescription';
    this.actionError = '';
  }

  addPrescriptionItem(): void {
    this.prescriptionItems.push(this.createPrescriptionItemForm());
  }

  removePrescriptionItem(index: number): void {
    if (this.prescriptionItems.length > 1)
      this.prescriptionItems.removeAt(index);
  }

  savePrescription(): void {
    const record = this.selectedVisit?.medicalRecord;
    if (!record) {
      this.actionError =
        'Save the medical record before adding a prescription.';
      return;
    }
    if (this.prescriptionForm.invalid) {
      this.prescriptionForm.markAllAsTouched();
      return;
    }
    const values = this.prescriptionItems.getRawValue();
    const items: PrescriptionItem[] = values.map((item) => ({
      medicationName: item.medicationName.trim(),
      dosage: item.dosage.trim(),
      frequency: item.frequency.trim(),
      startDate: item.startDate,
      endDate: item.endDate || null,
      specialInstructions: item.specialInstructions.trim() || null,
    }));
    this.isSaving = true;
    this.actionError = '';
    this.api.addPrescription(record.id, items).subscribe({
      next: () => {
        this.patchCurrentRecord({
          ...record,
          prescriptions: [
            ...record.prescriptions,
            { createdAt: new Date().toISOString(), items },
          ],
        });
        this.isSaving = false;
        this.activeModal = 'appointment';
        this.notice = 'Prescription saved.';
      },
      error: (error: HttpErrorResponse) =>
        this.failAction(error, 'Prescription could not be saved.'),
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
      error: (error: HttpErrorResponse) =>
        this.failAction(error, 'Password could not be changed.'),
    });
  }

  statusLabel(status: number): string {
    return (
      ['Scheduled', 'Postponed', 'Cancelled', 'Completed'][status] ?? 'Unknown'
    );
  }

  statusClass(status: number): string {
    return (
      [
        'dc-status-scheduled',
        'dc-status-postponed',
        'dc-status-cancelled',
        'dc-status-completed',
      ][status] ?? ''
    );
  }

  closeModal(): void {
    if (this.isSaving) return;
    this.activeModal = null;
    this.selectedAppointment = null;
    this.patientHistory = null;
    this.actionError = '';
  }

  signOut(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }

  private createPrescriptionItemForm() {
    return this.fb.nonNullable.group({
      medicationName: ['', [Validators.required, Validators.maxLength(100)]],
      dosage: ['', [Validators.required, Validators.maxLength(50)]],
      frequency: ['', [Validators.required, Validators.maxLength(50)]],
      startDate: ['', Validators.required],
      endDate: [''],
      specialInstructions: ['', Validators.maxLength(200)],
    });
  }

  private patchCurrentRecord(record: MedicalRecordHistory): void {
    const visit = this.patientHistory?.visits.find(
      (item) => item.appointmentId === this.selectedAppointment?.id,
    );
    if (visit) visit.medicalRecord = record;
  }

  private finishRecordAction(message: string): void {
    this.isSaving = false;
    this.activeModal = 'appointment';
    this.actionError = '';
    this.notice = message;
  }

  private failAction(error: HttpErrorResponse, fallback: string): void {
    this.isSaving = false;
    this.actionError = this.apiError(error, fallback);
  }

  private apiError(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 0)
      return 'Cannot reach the API. Check the API process, CORS, and HTTPS certificate.';
    if (error.status === 401) return 'Your session expired. Sign in again.';
    return error.error?.detail ?? error.error?.title ?? fallback;
  }

  private localDateToday(): string {
    return this.toLocalDate(new Date());
  }

  private toLocalDate(value: string | Date): string {
    const date = typeof value === 'string' ? new Date(value) : value;
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  }
}
