import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ReceptionClient } from '../../receptionist-api.service';

@Component({
  selector: 'app-receptionist-patients-section',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './receptionist-patients-section.component.html',
})
export class ReceptionistPatientsSectionComponent {
  @Input() clients: ReceptionClient[] = [];
  @Input() searchTerm = '';
  @Input() codeLookup = '';
  @Input() codeLookupError = '';
  @Input() codeLookupClient: ReceptionClient | null = null;
  @Input() isSaving = false;
  @Output() searchTermChange = new EventEmitter<string>();
  @Output() codeLookupChange = new EventEmitter<string>();
  @Output() lookup = new EventEmitter<void>();
  @Output() edit = new EventEmitter<ReceptionClient>();
  @Output() resetPassword = new EventEmitter<ReceptionClient>();
}
