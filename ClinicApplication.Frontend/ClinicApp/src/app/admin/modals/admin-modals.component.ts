import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  Department,
  Doctor,
  Receptionist,
  StaffAccountCreated,
} from '../services/admin-api.service';

@Component({
  selector: 'app-admin-modals',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './admin-modals.component.html',
})
export class AdminModalsComponent {
  @Input() activeModal: string | null = null;
  @Input() isSaving = false;
  @Input() actionError = '';
  @Input() departments: Department[] = [];
  @Input() doctors: Doctor[] = [];
  @Input() doctorCreateForm!: FormGroup;
  @Input() doctorEditForm!: FormGroup;
  @Input() doctorMoveForm!: FormGroup;
  @Input() receptionistCreateForm!: FormGroup;
  @Input() receptionistEditForm!: FormGroup;
  @Input() departmentForm!: FormGroup;
  @Input() transferForm!: FormGroup;
  @Input() editingDepartment: Department | null = null;
  @Input() editingDoctor: Doctor | null = null;
  @Input() editingReceptionist: Receptionist | null = null;
  @Input() movingDoctor: Doctor | null = null;
  @Input() transferSource: Department | null = null;
  @Input() createdAccount: StaffAccountCreated | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() saveDoctor = new EventEmitter<void>();
  @Output() moveDoctor = new EventEmitter<void>();
  @Output() saveReceptionist = new EventEmitter<void>();
  @Output() saveDepartment = new EventEmitter<void>();
  @Output() transferDoctors = new EventEmitter<void>();
  @Output() copyTemporaryPassword = new EventEmitter<void>();

  getDoctorCount(departmentId: number): number {
    return this.doctors.filter((doctor) => doctor.departmentId === departmentId).length;
  }
}
