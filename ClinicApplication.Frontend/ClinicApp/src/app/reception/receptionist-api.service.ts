import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ReceptionistUser {
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  mustChangePassword: boolean;
}

export interface ReceptionClient {
  id: number;
  clientCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  dateOfBirth: string | null;
  gender: string | null;
  phone: string;
  address: string | null;
  email: string | null;
}

export interface ReceptionAppointment {
  id: number;
  clientId: number;
  clientName: string;
  clientCode: string;
  doctorId: number;
  doctorName: string;
  appointmentDatetime: string;
  status: number;
  postponeReason: string | null;
}

export interface ReceptionPayment {
  id: number;
  appointmentId: number;
  amount: number;
  paymentMethod: string;
  paymentDate: string;
  notes: string | null;
}

export interface ReceptionDoctor {
  id: number;
  fullName: string;
  departmentName: string;
  isActive: boolean | null;
}

export interface ReceptionDepartment {
  id: number;
  name: string;
}

export interface CreatedClientAccount {
  clientCode: string;
  email: string;
  temporaryPassword: string;
}

export interface ResetClientPassword {
  temporaryPassword: string;
}

@Injectable({ providedIn: 'root' })
export class ReceptionistApiService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl;

  getCurrentUser(): Observable<ReceptionistUser> {
    return this.http.get<ReceptionistUser>(`${this.api}/api/auth/me`);
  }

  changePassword(
    currentPassword: string,
    newPassword: string,
  ): Observable<void> {
    return this.http.post<void>(`${this.api}/api/auth/change-password`, {
      currentPassword,
      newPassword,
    });
  }

  getClients(): Observable<ReceptionClient[]> {
    return this.http.get<ReceptionClient[]>(`${this.api}/api/clients`);
  }

  getClient(id: number): Observable<ReceptionClient> {
    return this.http.get<ReceptionClient>(`${this.api}/api/clients/${id}`);
  }

  getClientByCode(code: string): Observable<ReceptionClient> {
    return this.http.get<ReceptionClient>(
      `${this.api}/api/clients/by-code/${encodeURIComponent(code)}`,
    );
  }

  createClient(payload: {
    firstName: string;
    lastName: string;
    dateOfBirth: string | null;
    gender: string | null;
    phone: string;
    address: string | null;
    email: string;
  }): Observable<CreatedClientAccount> {
    return this.http.post<CreatedClientAccount>(
      `${this.api}/api/clients`,
      payload,
    );
  }

  updateClient(
    id: number,
    payload: {
      firstName: string;
      lastName: string;
      dateOfBirth: string | null;
      gender: string | null;
      phone: string;
      address: string | null;
    },
  ): Observable<void> {
    return this.http.put<void>(`${this.api}/api/clients/${id}`, payload);
  }

  resetClientPassword(id: number): Observable<ResetClientPassword> {
    return this.http.post<ResetClientPassword>(
      `${this.api}/api/clients/${id}/reset-password`,
      {},
    );
  }

  getAppointments(): Observable<ReceptionAppointment[]> {
    return this.http.get<ReceptionAppointment[]>(
      `${this.api}/api/appointments`,
    );
  }

  getAppointment(id: number): Observable<ReceptionAppointment> {
    return this.http.get<ReceptionAppointment>(
      `${this.api}/api/appointments/${id}`,
    );
  }

  createAppointment(payload: {
    clientId: number;
    doctorId: number;
    appointmentDatetime: string;
  }): Observable<void> {
    return this.http.post<void>(`${this.api}/api/appointments`, payload);
  }

  postponeAppointment(
    id: number,
    appointmentDatetime: string,
    postponeReason: string | null,
  ): Observable<void> {
    return this.http.put<void>(`${this.api}/api/appointments/${id}/postpone`, {
      appointmentDatetime,
      postponeReason,
    });
  }

  cancelAppointment(id: number): Observable<void> {
    return this.http.put<void>(`${this.api}/api/appointments/${id}/cancel`, {});
  }

  getPayments(): Observable<ReceptionPayment[]> {
    return this.http.get<ReceptionPayment[]>(`${this.api}/api/payments`);
  }

  getPaymentsForAppointment(
    appointmentId: number,
  ): Observable<ReceptionPayment[]> {
    return this.http.get<ReceptionPayment[]>(
      `${this.api}/api/appointments/${appointmentId}/payments`,
    );
  }

  createPayment(
    appointmentId: number,
    payload: { amount: number; paymentMethod: string; notes: string | null },
  ): Observable<void> {
    return this.http.post<void>(
      `${this.api}/api/appointments/${appointmentId}/payments`,
      payload,
    );
  }

  getDoctors(): Observable<ReceptionDoctor[]> {
    return this.http.get<ReceptionDoctor[]>(`${this.api}/api/doctors`);
  }

  getDepartments(): Observable<ReceptionDepartment[]> {
    return this.http.get<ReceptionDepartment[]>(`${this.api}/api/departments`);
  }
}
