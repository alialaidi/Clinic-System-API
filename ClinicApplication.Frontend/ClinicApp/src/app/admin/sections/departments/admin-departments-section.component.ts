import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Department, Doctor } from '../../services/admin-api.service';

@Component({
  selector: 'app-admin-departments-section',
  standalone: true,
  templateUrl: './admin-departments-section.component.html',
})
export class AdminDepartmentsSectionComponent {
  @Input() departments: Department[] = [];
  @Input() departmentCount = 0;
  @Input() doctors: Doctor[] = [];
  @Input() searchTerm = '';
  @Output() searchTermChange = new EventEmitter<string>();
  @Output() edit = new EventEmitter<Department>();
  @Output() transfer = new EventEmitter<Department>();
  @Output() remove = new EventEmitter<Department>();

  getDoctorCount(departmentId: number): number {
    return this.doctors.filter((doctor) => doctor.departmentId === departmentId).length;
  }
}
