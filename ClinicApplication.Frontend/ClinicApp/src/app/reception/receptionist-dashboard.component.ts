import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, ViewEncapsulation } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../core/auth.service';
import {
  CreatedClientAccount,
  ReceptionAppointment,
  ReceptionClient,
  ReceptionDepartment,
  ReceptionDoctor,
  ReceptionistApiService,
  ReceptionistUser,
  ReceptionPayment,
} from './receptionist-api.service';
import { ReceptionistAppointmentsSectionComponent } from './sections/appointments/receptionist-appointments-section.component';
import { ReceptionistPatientsSectionComponent } from './sections/patients/receptionist-patients-section.component';
import { ReceptionistPaymentsSectionComponent } from './sections/payments/receptionist-payments-section.component';

type ReceptionSection =
  | 'overview'
  | 'appointments'
  | 'patients'
  | 'payments'
  | 'account';
type ReceptionModal =
  | 'client-create'
  | 'client-edit'
  | 'client-created'
  | 'client-reset'
  | 'appointment-create'
  | 'appointment-details'
  | 'appointment-postpone'
  | 'payment-create'
  | null;

@Component({
  selector: 'app-receptionist-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    ReceptionistAppointmentsSectionComponent,
    ReceptionistPatientsSectionComponent,
    ReceptionistPaymentsSectionComponent,
  ],
  templateUrl: './receptionist-dashboard.component.html',
  styleUrl: './receptionist-dashboard.component.css',
  encapsulation: ViewEncapsulation.None,
  styles: [':host{display:block;min-height:100vh}'],
})
export class ReceptionistDashboardComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ReceptionistApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  user: ReceptionistUser | null = null;
  clients: ReceptionClient[] = [];
  appointments: ReceptionAppointment[] = [];
  payments: ReceptionPayment[] = [];
  doctors: ReceptionDoctor[] = [];
  departments: ReceptionDepartment[] = [];
  activeSection: ReceptionSection = 'overview';
  activeModal: ReceptionModal = null;
  selectedClient: ReceptionClient | null = null;
  selectedAppointment: ReceptionAppointment | null = null;
  appointmentPayments: ReceptionPayment[] = [];
  createdClient: CreatedClientAccount | null = null;
  resetTemporaryPassword = '';
  isLoading = true;
  isSaving = false;
  isDetailsLoading = false;
  loadError = '';
  actionError = '';
  notice = '';
  searchTerm = '';
  statusFilter = 'all';
  codeLookup = '';
  codeLookupError = '';
  codeLookupClient: ReceptionClient | null = null;

  readonly clientCreateForm = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    email: [
      '',
      [Validators.required, Validators.email, Validators.maxLength(100)],
    ],
    phone: ['', [Validators.required, Validators.maxLength(20)]],
    dateOfBirth: [''],
    gender: [''],
    address: ['', Validators.maxLength(200)],
  });
  readonly clientEditForm = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    phone: ['', [Validators.required, Validators.maxLength(20)]],
    dateOfBirth: [''],
    gender: [''],
    address: ['', Validators.maxLength(200)],
  });
  readonly appointmentForm = this.fb.nonNullable.group({
    clientId: [0, [Validators.required, Validators.min(1)]],
    doctorId: [0, [Validators.required, Validators.min(1)]],
    appointmentDatetime: ['', Validators.required],
  });
  readonly postponeForm = this.fb.nonNullable.group({
    appointmentDatetime: ['', Validators.required],
    postponeReason: ['', Validators.maxLength(300)],
  });
  readonly paymentForm = this.fb.nonNullable.group({
    amount: [0, [Validators.required, Validators.min(0.01)]],
    paymentMethod: ['', Validators.required],
    notes: ['', Validators.maxLength(200)],
  });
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
      appointments: 'Appointments',
      patients: 'Patients',
      payments: 'Payments',
      account: 'My account',
    }[this.activeSection];
  }

  get sectionDescription(): string {
    return {
      overview: 'Your front desk at a glance.',
      appointments: 'Schedule visits and keep today running smoothly.',
      patients: 'Find patient records and manage account access.',
      payments: 'Review and record appointment payments.',
      account: 'Manage your receptionist account and password.',
    }[this.activeSection];
  }

  get filteredAppointments(): ReceptionAppointment[] {
    const term = this.searchTerm.trim().toLowerCase();
    return this.appointments.filter((appointment) => {
      const matchesText =
        !term ||
        `${appointment.clientName} ${appointment.clientCode} ${appointment.doctorName} ${appointment.id}`
          .toLowerCase()
          .includes(term);
      const matchesStatus =
        this.statusFilter === 'all' ||
        appointment.status === Number(this.statusFilter);
      return matchesText && matchesStatus;
    });
  }

  get filteredClients(): ReceptionClient[] {
    const term = this.searchTerm.trim().toLowerCase();
    return term
      ? this.clients.filter((client) =>
          `${client.fullName} ${client.clientCode} ${client.email ?? ''} ${client.phone}`
            .toLowerCase()
            .includes(term),
        )
      : this.clients;
  }

  get filteredPayments(): ReceptionPayment[] {
    const term = this.searchTerm.trim().toLowerCase();
    return term
      ? this.payments.filter((payment) => {
          const appointment = this.appointments.find(
            (item) => item.id === payment.appointmentId,
          );
          return `${payment.paymentMethod} ${payment.notes ?? ''} ${payment.appointmentId} ${appointment?.clientName ?? ''}`
            .toLowerCase()
            .includes(term);
        })
      : this.payments;
  }

  get todayAppointments(): ReceptionAppointment[] {
    const today = new Date().toDateString();
    return this.appointments.filter(
      (appointment) =>
        new Date(appointment.appointmentDatetime).toDateString() === today,
    );
  }

  get upcomingAppointments(): ReceptionAppointment[] {
    const now = Date.now();
    return this.appointments.filter(
      (appointment) =>
        appointment.status < 2 &&
        new Date(appointment.appointmentDatetime).getTime() >= now,
    );
  }

  get totalPayments(): number {
    return this.payments.reduce((sum, payment) => sum + payment.amount, 0);
  }

  get activeDoctors(): ReceptionDoctor[] {
    return this.doctors.filter((doctor) => doctor.isActive === true);
  }

  get minimumAppointmentDateTime(): string {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  }

  setSection(section: ReceptionSection): void {
    if (this.user?.mustChangePassword && section !== 'account') {
      this.actionError =
        'Update your temporary password before using the workspace.';
      this.activeSection = 'account';
      return;
    }
    this.activeSection = section;
    this.searchTerm = '';
    this.statusFilter = 'all';
    this.actionError = '';
    this.notice = '';
    this.codeLookupError = '';
    this.codeLookupClient = null;
  }

  loadWorkspace(): void {
    this.isLoading = true;
    this.loadError = '';
    forkJoin({
      user: this.api.getCurrentUser(),
      clients: this.api.getClients(),
      appointments: this.api.getAppointments(),
      payments: this.api.getPayments(),
      doctors: this.api.getDoctors(),
      departments: this.api.getDepartments(),
    }).subscribe({
      next: (data) => {
        this.user = data.user;
        this.clients = data.clients;
        this.appointments = data.appointments;
        this.payments = data.payments;
        this.doctors = data.doctors;
        this.departments = data.departments;
        if (data.user.mustChangePassword) this.activeSection = 'account';
        this.isLoading = false;
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading = false;
        this.loadError = this.apiError(
          error,
          'We could not load the receptionist workspace.',
        );
      },
    });
  }

  openClientCreate(): void {
    this.selectedClient = null;
    this.clientCreateForm.reset({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      dateOfBirth: '',
      gender: '',
      address: '',
    });
    this.openModal('client-create');
  }

  openClientEdit(client: ReceptionClient): void {
    this.api.getClient(client.id).subscribe({
      next: (details) => {
        this.selectedClient = details;
        this.clientEditForm.reset({
          firstName: details.firstName,
          lastName: details.lastName,
          phone: details.phone,
          dateOfBirth: details.dateOfBirth ?? '',
          gender: details.gender ?? '',
          address: details.address ?? '',
        });
        this.openModal('client-edit');
      },
      error: (error: HttpErrorResponse) =>
        (this.actionError = this.apiError(
          error,
          'Patient details could not be loaded.',
        )),
    });
  }

  saveClient(): void {
    const form = this.selectedClient
      ? this.clientEditForm
      : this.clientCreateForm;
    if (form.invalid) {
      form.markAllAsTouched();
      return;
    }
    this.isSaving = true;
    this.actionError = '';

    if (this.selectedClient) {
      const value = this.clientEditForm.getRawValue();
      this.api
        .updateClient(this.selectedClient.id, {
          ...value,
          firstName: value.firstName.trim(),
          lastName: value.lastName.trim(),
          phone: value.phone.trim(),
          dateOfBirth: value.dateOfBirth || null,
          gender: value.gender || null,
          address: value.address.trim() || null,
        })
        .subscribe({
          next: () => this.finishAction('Patient details updated.'),
          error: (error: HttpErrorResponse) => this.failAction(error),
        });
      return;
    }

    const value = this.clientCreateForm.getRawValue();
    this.api
      .createClient({
        firstName: value.firstName.trim(),
        lastName: value.lastName.trim(),
        email: value.email.trim(),
        phone: value.phone.trim(),
        dateOfBirth: value.dateOfBirth || null,
        gender: value.gender || null,
        address: value.address.trim() || null,
      })
      .subscribe({
        next: (created) => {
          this.isSaving = false;
          this.createdClient = created;
          this.activeModal = 'client-created';
          this.loadWorkspace();
        },
        error: (error: HttpErrorResponse) => this.failAction(error),
      });
  }

  lookupClientByCode(): void {
    const code = this.codeLookup.trim();
    if (!code) {
      this.codeLookupError = 'Enter a patient code first.';
      return;
    }
    this.codeLookupError = '';
    this.codeLookupClient = null;
    this.api.getClientByCode(code).subscribe({
      next: (client) => (this.codeLookupClient = client),
      error: (error: HttpErrorResponse) =>
        (this.codeLookupError = this.apiError(
          error,
          'No patient was found with that code.',
        )),
    });
  }

  resetClientPassword(client: ReceptionClient): void {
    if (
      !window.confirm(`Generate a temporary password for ${client.fullName}?`)
    )
      return;
    this.selectedClient = client;
    this.isSaving = true;
    this.actionError = '';
    this.api.resetClientPassword(client.id).subscribe({
      next: (result) => {
        this.isSaving = false;
        this.resetTemporaryPassword = result.temporaryPassword;
        this.activeModal = 'client-reset';
      },
      error: (error: HttpErrorResponse) => this.failAction(error),
    });
  }

  openAppointmentCreate(): void {
    this.selectedAppointment = null;
    this.appointmentForm.reset({
      clientId: 0,
      doctorId: 0,
      appointmentDatetime: '',
    });
    this.openModal('appointment-create');
  }

  createAppointment(): void {
    if (this.appointmentForm.invalid) {
      this.appointmentForm.markAllAsTouched();
      return;
    }
    const value = this.appointmentForm.getRawValue();
    this.isSaving = true;
    this.actionError = '';
    this.api.createAppointment(value).subscribe({
      next: () => this.finishAction('Appointment scheduled.'),
      error: (error: HttpErrorResponse) => this.failAction(error),
    });
  }

  openAppointmentDetails(appointment: ReceptionAppointment): void {
    this.selectedAppointment = appointment;
    this.appointmentPayments = [];
    this.isDetailsLoading = true;
    this.openModal('appointment-details');
    this.api.getAppointment(appointment.id).subscribe({
      next: (details) => {
        this.selectedAppointment = details;
        this.isDetailsLoading = false;
        this.api.getPaymentsForAppointment(details.id).subscribe({
          next: (payments) => (this.appointmentPayments = payments),
          error: (error: HttpErrorResponse) =>
            (this.actionError = this.apiError(
              error,
              'Payment history could not be loaded.',
            )),
        });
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

  openPostpone(appointment: ReceptionAppointment): void {
    this.selectedAppointment = appointment;
    this.postponeForm.reset({ appointmentDatetime: '', postponeReason: '' });
    this.openModal('appointment-postpone');
  }

  postponeAppointment(): void {
    if (!this.selectedAppointment || this.postponeForm.invalid) {
      this.postponeForm.markAllAsTouched();
      return;
    }
    const value = this.postponeForm.getRawValue();
    this.isSaving = true;
    this.actionError = '';
    this.api
      .postponeAppointment(
        this.selectedAppointment.id,
        value.appointmentDatetime,
        value.postponeReason.trim() || null,
      )
      .subscribe({
        next: () => this.finishAction('Appointment rescheduled.'),
        error: (error: HttpErrorResponse) => this.failAction(error),
      });
  }

  cancelAppointment(appointment: ReceptionAppointment): void {
    if (
      !window.confirm(`Cancel the appointment for ${appointment.clientName}?`)
    )
      return;
    this.isSaving = true;
    this.actionError = '';
    this.api.cancelAppointment(appointment.id).subscribe({
      next: () => this.finishAction('Appointment cancelled.'),
      error: (error: HttpErrorResponse) => this.failAction(error),
    });
  }

  openPayment(appointment: ReceptionAppointment): void {
    this.selectedAppointment = appointment;
    this.paymentForm.reset({ amount: 0, paymentMethod: '', notes: '' });
    this.openModal('payment-create');
  }

  createPayment(): void {
    if (!this.selectedAppointment || this.paymentForm.invalid) {
      this.paymentForm.markAllAsTouched();
      return;
    }
    const value = this.paymentForm.getRawValue();
    this.isSaving = true;
    this.actionError = '';
    this.api
      .createPayment(this.selectedAppointment.id, {
        amount: value.amount,
        paymentMethod: value.paymentMethod,
        notes: value.notes.trim() || null,
      })
      .subscribe({
        next: () => this.finishAction('Payment recorded.'),
        error: (error: HttpErrorResponse) => this.failAction(error),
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
      error: (error: HttpErrorResponse) => this.failAction(error),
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
        'rp-status-scheduled',
        'rp-status-postponed',
        'rp-status-cancelled',
        'rp-status-completed',
      ][status] ?? ''
    );
  }

  appointmentForPayment(
    payment: ReceptionPayment,
  ): ReceptionAppointment | undefined {
    return this.appointments.find(
      (appointment) => appointment.id === payment.appointmentId,
    );
  }

  openPaymentAppointment(payment: ReceptionPayment): void {
    const appointment = this.appointmentForPayment(payment);
    if (appointment) this.openAppointmentDetails(appointment);
  }

  async copyTemporaryPassword(): Promise<void> {
    const password =
      this.createdClient?.temporaryPassword ?? this.resetTemporaryPassword;
    if (!password || typeof navigator === 'undefined' || !navigator.clipboard)
      return;
    try {
      await navigator.clipboard.writeText(password);
      this.notice = 'Temporary password copied.';
    } catch {
      this.actionError =
        'Could not copy the password. Select and copy it manually.';
    }
  }

  closeModal(): void {
    if (this.isSaving) return;
    this.activeModal = null;
    this.selectedClient = null;
    this.selectedAppointment = null;
    this.createdClient = null;
    this.resetTemporaryPassword = '';
    this.actionError = '';
  }

  signOut(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }

  private openModal(modal: ReceptionModal): void {
    this.actionError = '';
    this.notice = '';
    this.activeModal = modal;
  }

  private finishAction(message: string): void {
    this.isSaving = false;
    this.activeModal = null;
    this.selectedAppointment = null;
    this.selectedClient = null;
    this.createdClient = null;
    this.resetTemporaryPassword = '';
    this.actionError = '';
    this.notice = message;
    this.loadWorkspace();
  }

  private failAction(error: HttpErrorResponse): void {
    this.isSaving = false;
    this.actionError = this.apiError(
      error,
      'The request could not be completed.',
    );
  }

  private apiError(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 0)
      return 'Cannot reach the API. Check the API process, CORS, and HTTPS certificate.';
    if (error.status === 401) return 'Your session expired. Sign in again.';
    return error.error?.detail ?? error.error?.title ?? fallback;
  }
}
