import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Doctor } from '../../services/admin-api.service';

@Component({
  selector: 'app-admin-doctors-section',
  standalone: true,
  templateUrl: './admin-doctors-section.component.html',
})
export class AdminDoctorsSectionComponent {
  @Input() doctors: Doctor[] = [];
  @Input() departmentCount = 0;
  @Input() searchTerm = '';
  @Output() searchTermChange = new EventEmitter<string>();
  @Output() edit = new EventEmitter<Doctor>();
  @Output() move = new EventEmitter<Doctor>();
  @Output() statusChange = new EventEmitter<{ doctor: Doctor; isActive: boolean }>();
}
