import { Injectable, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';

/** Builds the admin dashboard's forms, keeping validation setup out of the UI component. */
@Injectable({ providedIn: 'root' })
export class AdminFormsFactory {
  private readonly fb = inject(FormBuilder);

  create() {
    return {
      doctorCreateForm: this.fb.nonNullable.group({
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
      }),
      doctorEditForm: this.fb.nonNullable.group({
        departmentId: [0, [Validators.required, Validators.min(1)]],
        specialization: ['', Validators.maxLength(100)],
      }),
      doctorMoveForm: this.fb.nonNullable.group({
        destinationDepartmentId: [0, [Validators.required, Validators.min(1)]],
      }),
      receptionistCreateForm: this.fb.nonNullable.group({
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
      }),
      receptionistEditForm: this.fb.nonNullable.group({
        firstName: ['', [Validators.required, Validators.maxLength(100)]],
        lastName: ['', [Validators.required, Validators.maxLength(100)]],
        dateOfBirth: [''],
        gender: [''],
        phone: ['', [Validators.required, Validators.maxLength(20)]],
        address: ['', Validators.maxLength(200)],
      }),
      departmentForm: this.fb.nonNullable.group({
        name: ['', [Validators.required, Validators.maxLength(100)]],
        description: ['', Validators.maxLength(300)],
      }),
      transferForm: this.fb.nonNullable.group({
        destinationDepartmentId: [0, [Validators.required, Validators.min(1)]],
      }),
      passwordForm: this.fb.nonNullable.group({
        currentPassword: ['', Validators.required],
        newPassword: ['', [Validators.required, Validators.minLength(8)]],
        confirmPassword: ['', Validators.required],
      }),
    };
  }
}
