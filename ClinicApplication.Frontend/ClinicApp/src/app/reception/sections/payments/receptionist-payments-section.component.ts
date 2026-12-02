import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import {
  ReceptionAppointment,
  ReceptionPayment,
} from '../../receptionist-api.service';

@Component({
  selector: 'app-receptionist-payments-section',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './receptionist-payments-section.component.html',
})
export class ReceptionistPaymentsSectionComponent {
  @Input() payments: ReceptionPayment[] = [];
  @Input() allPayments: ReceptionPayment[] = [];
  @Input() appointments: ReceptionAppointment[] = [];
  @Input() totalPayments = 0;
  @Input() searchTerm = '';
  @Output() searchTermChange = new EventEmitter<string>();
  @Output() openPayment = new EventEmitter<ReceptionPayment>();

  appointmentForPayment(payment: ReceptionPayment): ReceptionAppointment | undefined {
    return this.appointments.find((appointment) => appointment.id === payment.appointmentId);
  }
}
