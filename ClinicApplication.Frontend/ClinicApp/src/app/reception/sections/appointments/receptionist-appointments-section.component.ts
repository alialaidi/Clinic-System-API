import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ReceptionAppointment } from '../../receptionist-api.service';

@Component({
  selector: 'app-receptionist-appointments-section',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './receptionist-appointments-section.component.html',
})
export class ReceptionistAppointmentsSectionComponent {
  @Input() appointments: ReceptionAppointment[] = [];
  @Input() searchTerm = '';
  @Input() statusFilter = 'all';
  @Output() searchTermChange = new EventEmitter<string>();
  @Output() statusFilterChange = new EventEmitter<string>();
  @Output() details = new EventEmitter<ReceptionAppointment>();
  @Output() postpone = new EventEmitter<ReceptionAppointment>();
  @Output() cancel = new EventEmitter<ReceptionAppointment>();

  statusLabel(status: number): string {
    return ['Scheduled', 'Postponed', 'Cancelled', 'Completed'][status] ?? 'Unknown';
  }

  statusClass(status: number): string {
    return ['rp-status-scheduled', 'rp-status-postponed', 'rp-status-cancelled', 'rp-status-completed'][status] ?? '';
  }
}
