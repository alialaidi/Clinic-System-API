import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  AdminApiService,
  CurrentUser,
  Department,
  Doctor,
  Receptionist,
  StaffAccountCreated,
} from './admin-api.service';
import { AuthService } from '../core/auth.service';

type AdminSection =
  | 'overview'
  | 'doctors'
  | 'departments'
  | 'receptionists'
  | 'account';
type AdminModal =
  | 'doctor-create'
  | 'doctor-edit'
  | 'doctor-move'
  | 'receptionist-create'
  | 'receptionist-edit'
  | 'department'
  | 'transfer'
  | 'credentials'
  | null;

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './admin-dashboard.component.html',
  styles: [':host{display:block;min-height:100vh}'],
})
export class AdminDashboardComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  doctors: Doctor[] = [];
  receptionists: Receptionist[] = [];
  departments: Department[] = [];
  currentUser: CurrentUser | null = null;
  isLoading = true;
  isSaving = false;
  loadError = '';
  actionError = '';
  notice = '';
  searchTerm = '';
  activeSection: AdminSection = 'overview';
  activeModal: AdminModal = null;
  editingDoctor: Doctor | null = null;
  movingDoctor: Doctor | null = null;
  editingReceptionist: Receptionist | null = null;
  editingDepartment: Department | null = null;
  transferSource: Department | null = null;
  createdAccount: StaffAccountCreated | null = null;

  readonly doctorCreateForm = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    dateOfBirth: [''],
    gender: [''],
    phone: ['', [Validators.required, Validators.maxLength(20)]],
    address: ['', Validators.maxLength(200)],
    email: [
      '',
      [Validators.required, Validators.email, Validators.maxLength(100)],
    ],
    departmentId: [0, [Validators.required, Validators.min(1)]],
    specialization: ['', Validators.maxLength(100)],
  });
  readonly doctorEditForm = this.fb.nonNullable.group({
    departmentId: [0, [Validators.required, Validators.min(1)]],
    specialization: ['', Validators.maxLength(100)],
  });
  readonly doctorMoveForm = this.fb.nonNullable.group({
    destinationDepartmentId: [0, [Validators.required, Validators.min(1)]],
  });
  readonly receptionistCreateForm = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    dateOfBirth: [''],
    gender: [''],
    phone: ['', [Validators.required, Validators.maxLength(20)]],
    address: ['', Validators.maxLength(200)],
    email: [
      '',
      [Validators.required, Validators.email, Validators.maxLength(100)],
    ],
  });
  readonly receptionistEditForm = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    dateOfBirth: [''],
    gender: [''],
    phone: ['', [Validators.required, Validators.maxLength(20)]],
    address: ['', Validators.maxLength(200)],
  });
  readonly departmentForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    description: ['', Validators.maxLength(300)],
  });
  readonly transferForm = this.fb.nonNullable.group({
    destinationDepartmentId: [0, [Validators.required, Validators.min(1)]],
  });
  readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
  });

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

  get filteredReceptionists(): Receptionist[] {
    const term = this.searchTerm.trim().toLowerCase();
    return term
      ? this.receptionists.filter((person) =>
          `${person.fullName} ${person.phone}`.toLowerCase().includes(term),
        )
      : this.receptionists;
  }

  get filteredDepartments(): Department[] {
    const term = this.searchTerm.trim().toLowerCase();
    return term
      ? this.departments.filter((department) =>
          `${department.name} ${department.description ?? ''}`
            .toLowerCase()
            .includes(term),
        )
      : this.departments;
  }

  get sectionTitle(): string {
    return {
      overview: 'Overview',
      doctors: 'Doctors',
      departments: 'Departments',
      receptionists: 'Reception team',
      account: 'My account',
    }[this.activeSection];
  }

  get sectionDescription(): string {
    return {
      overview: 'A live snapshot of your clinic and care teams.',
      doctors: 'Create staff accounts, update assignments, or manage access.',
      departments: 'Organize care teams and move doctors between departments.',
      receptionists: 'Update staff details and manage account access.',
      account: 'Manage your administrator profile and password.',
    }[this.activeSection];
  }

  getDoctorCount(departmentId: number): number {
    return this.doctors.filter((doctor) => doctor.departmentId === departmentId)
      .length;
  }

  setSection(section: AdminSection): void {
    this.activeSection = section;
    this.searchTerm = '';
    this.actionError = '';
    this.notice = '';
  }

  loadOverview(): void {
    this.isLoading = true;
    this.loadError = '';
    forkJoin({
      doctors: this.api.getDoctors(),
      receptionists: this.api.getReceptionists(),
      departments: this.api.getDepartments(),
      currentUser: this.api.getCurrentUser(),
    }).subscribe({
      next: (data) => {
        this.doctors = data.doctors;
        this.receptionists = data.receptionists;
        this.departments = data.departments;
        this.currentUser = data.currentUser;
        if (data.currentUser.mustChangePassword) this.activeSection = 'account';
        this.isLoading = false;
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading = false;
        this.loadError = this.apiError(
          error,
          'We could not load the admin workspace.',
        );
      },
    });
  }

  openDoctorCreate(): void {
    this.editingDoctor = null;
    this.doctorCreateForm.reset({
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      gender: '',
      phone: '',
      address: '',
      email: '',
      departmentId: 0,
      specialization: '',
    });
    this.openModal('doctor-create');
  }

  openDoctorEdit(doctor: Doctor): void {
    this.api.getDoctor(doctor.id).subscribe({
      next: (details) => {
        this.editingDoctor = details;
        this.doctorEditForm.reset({
          departmentId: details.departmentId,
          specialization: details.specialization ?? '',
        });
        this.openModal('doctor-edit');
      },
      error: (error: HttpErrorResponse) =>
        (this.actionError = this.apiError(
          error,
          'Doctor details could not be loaded.',
        )),
    });
  }

  saveDoctor(): void {
    const form = this.editingDoctor
      ? this.doctorEditForm
      : this.doctorCreateForm;
    if (form.invalid) {
      form.markAllAsTouched();
      return;
    }
    this.isSaving = true;
    this.actionError = '';
    if (this.editingDoctor) {
      this.api
        .updateDoctor(this.editingDoctor.id, this.doctorEditForm.getRawValue())
        .subscribe({
          next: () => this.finishAction('Doctor details updated.'),
          error: (error: HttpErrorResponse) => this.failAction(error),
        });
      return;
    }

    const value = this.doctorCreateForm.getRawValue();
    this.api
      .createDoctor({
        firstName: value.firstName.trim(),
        lastName: value.lastName.trim(),
        dateOfBirth: value.dateOfBirth || null,
        gender: value.gender || null,
        phone: value.phone.trim(),
        address: value.address || null,
        email: value.email.trim(),
        departmentId: value.departmentId,
        specialization: value.specialization.trim() || null,
      })
      .subscribe({
        next: (created) => {
          this.isSaving = false;
          this.editingDoctor = null;
          this.createdAccount = created;
          this.activeModal = 'credentials';
          this.notice =
            'Doctor account created. Save the temporary password before closing this dialog.';
          this.loadOverview();
        },
        error: (error: HttpErrorResponse) => this.failAction(error),
      });
  }

  openReceptionistCreate(): void {
    this.editingReceptionist = null;
    this.receptionistCreateForm.reset({
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      gender: '',
      phone: '',
      address: '',
      email: '',
    });
    this.openModal('receptionist-create');
  }

  openReceptionistEdit(person: Receptionist): void {
    this.editingReceptionist = person;
    this.receptionistEditForm.reset({
      firstName: person.firstName,
      lastName: person.lastName,
      dateOfBirth: person.dateOfBirth ?? '',
      gender: person.gender ?? '',
      phone: person.phone,
      address: person.address ?? '',
    });
    this.openModal('receptionist-edit');
  }

  saveReceptionist(): void {
    const form = this.editingReceptionist
      ? this.receptionistEditForm
      : this.receptionistCreateForm;
    if (form.invalid) {
      form.markAllAsTouched();
      return;
    }
    this.isSaving = true;
    this.actionError = '';
    if (this.editingReceptionist) {
      const value = this.receptionistEditForm.getRawValue();
      this.api
        .updateReceptionist(this.editingReceptionist.id, {
          ...value,
          firstName: value.firstName.trim(),
          lastName: value.lastName.trim(),
          phone: value.phone.trim(),
          dateOfBirth: value.dateOfBirth || null,
          gender: value.gender || null,
          address: value.address || null,
        })
        .subscribe({
          next: () => this.finishAction('Receptionist details updated.'),
          error: (error: HttpErrorResponse) => this.failAction(error),
        });
      return;
    }

    const value = this.receptionistCreateForm.getRawValue();
    this.api
      .createReceptionist({
        firstName: value.firstName.trim(),
        lastName: value.lastName.trim(),
        dateOfBirth: value.dateOfBirth || null,
        gender: value.gender || null,
        phone: value.phone.trim(),
        address: value.address || null,
        email: value.email.trim(),
      })
      .subscribe({
        next: (created) => {
          this.isSaving = false;
          this.editingReceptionist = null;
          this.createdAccount = created;
          this.activeModal = 'credentials';
          this.notice =
            'Receptionist account created. Save the temporary password before closing this dialog.';
          this.loadOverview();
        },
        error: (error: HttpErrorResponse) => this.failAction(error),
      });
  }

  openDepartmentCreate(): void {
    this.editingDepartment = null;
    this.departmentForm.reset({ name: '', description: '' });
    this.openModal('department');
  }

  openDepartmentEdit(department: Department): void {
    this.editingDepartment = department;
    this.departmentForm.reset({
      name: department.name,
      description: department.description ?? '',
    });
    this.openModal('department');
  }

  saveDepartment(): void {
    if (this.departmentForm.invalid) {
      this.departmentForm.markAllAsTouched();
      return;
    }
    this.isSaving = true;
    this.actionError = '';
    const value = this.departmentForm.getRawValue();
    const payload = {
      name: value.name.trim(),
      description: value.description.trim() || null,
    };
    const request = this.editingDepartment
      ? this.api.updateDepartment(this.editingDepartment.id, payload)
      : this.api.createDepartment(payload);
    request.subscribe({
      next: () =>
        this.finishAction(
          this.editingDepartment
            ? 'Department updated.'
            : 'Department created.',
        ),
      error: (error: HttpErrorResponse) => this.failAction(error),
    });
  }

  openTransfer(department: Department): void {
    this.transferSource = department;
    this.transferForm.reset({ destinationDepartmentId: 0 });
    this.openModal('transfer');
  }

  transferDoctors(): void {
    if (!this.transferSource || this.transferForm.invalid) {
      this.transferForm.markAllAsTouched();
      return;
    }
    this.isSaving = true;
    this.actionError = '';
    this.api
      .transferDepartmentDoctors(
        this.transferSource.id,
        this.transferForm.controls.destinationDepartmentId.value,
      )
      .subscribe({
        next: () =>
          this.finishAction('Doctors transferred to the selected department.'),
        error: (error: HttpErrorResponse) => this.failAction(error),
      });
  }

  openDoctorMove(doctor: Doctor): void {
    this.movingDoctor = doctor;
    this.doctorMoveForm.reset({ destinationDepartmentId: 0 });
    this.openModal('doctor-move');
  }

  moveDoctor(): void {
    if (!this.movingDoctor || this.doctorMoveForm.invalid) {
      this.doctorMoveForm.markAllAsTouched();
      return;
    }
    this.isSaving = true;
    this.actionError = '';
    this.api
      .moveDoctor(
        this.movingDoctor.id,
        this.doctorMoveForm.controls.destinationDepartmentId.value,
      )
      .subscribe({
        next: () =>
          this.finishAction(
            `${this.movingDoctor?.fullName} moved to the selected department.`,
          ),
        error: (error: HttpErrorResponse) => this.failAction(error),
      });
  }

  setDoctorStatus(doctor: Doctor, isActive: boolean): void {
    if (
      !window.confirm(
        `${isActive ? 'Activate' : 'Deactivate'} ${doctor.fullName}'s account?`,
      )
    )
      return;
    this.api.setDoctorStatus(doctor.id, isActive).subscribe({
      next: () => {
        doctor.isActive = isActive;
        this.notice = `${doctor.fullName}'s account is now ${isActive ? 'active' : 'inactive'}.`;
        this.actionError = '';
      },
      error: (error: HttpErrorResponse) =>
        (this.actionError = this.apiError(
          error,
          'The doctor status could not be changed.',
        )),
    });
  }

  setReceptionistStatus(person: Receptionist, isActive: boolean): void {
    if (
      !window.confirm(
        `${isActive ? 'Activate' : 'Deactivate'} ${person.fullName}'s account?`,
      )
    )
      return;
    this.api.setReceptionistStatus(person.id, isActive).subscribe({
      next: () => {
        person.isActive = isActive;
        this.notice = `${person.fullName}'s account is now ${isActive ? 'active' : 'inactive'}.`;
        this.actionError = '';
      },
      error: (error: HttpErrorResponse) =>
        (this.actionError = this.apiError(
          error,
          'The receptionist status could not be changed.',
        )),
    });
  }

  deleteDepartment(department: Department): void {
    if (
      !window.confirm(
        `Delete ${department.name}? Departments with doctors cannot be deleted.`,
      )
    )
      return;
    this.api.deleteDepartment(department.id).subscribe({
      next: () => {
        this.notice = 'Department deleted.';
        this.actionError = '';
        this.loadOverview();
      },
      error: (error: HttpErrorResponse) =>
        (this.actionError = this.apiError(
          error,
          'The department could not be deleted. Transfer its doctors first.',
        )),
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
        if (this.currentUser)
          this.currentUser = { ...this.currentUser, mustChangePassword: false };
        this.notice = 'Your password was changed successfully.';
      },
      error: (error: HttpErrorResponse) => this.failAction(error),
    });
  }

  async copyTemporaryPassword(): Promise<void> {
    if (!this.createdAccount) return;
    await navigator.clipboard.writeText(this.createdAccount.temporaryPassword);
    this.notice = 'Temporary password copied to clipboard.';
  }

  closeModal(): void {
    if (this.isSaving) return;
    this.activeModal = null;
    this.actionError = '';
    this.createdAccount = null;
    this.movingDoctor = null;
  }

  signOut(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }

  private openModal(modal: AdminModal): void {
    this.actionError = '';
    this.notice = '';
    this.activeModal = modal;
  }

  private finishAction(message: string): void {
    this.isSaving = false;
    this.activeModal = null;
    this.actionError = '';
    this.notice = message;
    this.movingDoctor = null;
    this.loadOverview();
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
