import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Receptionist } from '../../services/admin-api.service';

@Component({
  selector: 'app-admin-receptionists-section',
  standalone: true,
  templateUrl: './admin-receptionists-section.component.html',
})
export class AdminReceptionistsSectionComponent {
  @Input() receptionists: Receptionist[] = [];
  @Input() searchTerm = '';
  @Output() searchTermChange = new EventEmitter<string>();
  @Output() edit = new EventEmitter<Receptionist>();
  @Output() statusChange = new EventEmitter<{ person: Receptionist; isActive: boolean }>();
}
