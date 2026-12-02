import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DoctorAppointment } from '../../doctor-api.service';

@Component({
  selector: 'app-doctor-schedule-section',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './doctor-schedule-section.component.html',
})
export class DoctorScheduleSectionComponent {
  @Input() appointments: DoctorAppointment[] = [];
  @Input() selectedDate = '';
  @Input() statusFilter = 'all';
  @Input() searchTerm = '';
  @Input() isSaving = false;
  @Output() selectedDateChange = new EventEmitter<string>();
  @Output() statusFilterChange = new EventEmitter<string>();
  @Output() searchTermChange = new EventEmitter<string>();
  @Output() open = new EventEmitter<DoctorAppointment>();
  @Output() complete = new EventEmitter<DoctorAppointment>();

  statusLabel(status: number): string {
    return ['Scheduled', 'Postponed', 'Cancelled', 'Completed'][status] ?? 'Unknown';
  }

  statusClass(status: number): string {
    return ['dc-status-scheduled', 'dc-status-postponed', 'dc-status-cancelled', 'dc-status-completed'][status] ?? '';
  }
}
