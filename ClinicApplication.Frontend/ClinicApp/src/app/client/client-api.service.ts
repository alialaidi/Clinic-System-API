import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ClientUser {
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  mustChangePassword: boolean;
}

export interface ClientProfile {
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

export interface ClientAppointment {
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

export interface ClientMedicalRecord {
  id: number;
  appointmentId: number;
  createdAt: string;
  appointmentDatetime: string;
  visitDescription: string | null;
  diagnosis: string | null;
  patientInstructions: string | null;
  doctorName: string;
  departmentName: string;
}

export interface ClientPrescriptionItem {
  medicationName: string;
  dosage: string;
  frequency: string;
  startDate: string;
  endDate: string | null;
  specialInstructions: string | null;
}

export interface ClientPrescription {
  createdAt: string;
  items: ClientPrescriptionItem[];
}

@Injectable({ providedIn: 'root' })
export class ClientApiService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl;

  getCurrentUser(): Observable<ClientUser> {
    return this.http.get<ClientUser>(`${this.api}/api/auth/me`);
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

  getMyProfile(): Observable<ClientProfile> {
    return this.http.get<ClientProfile>(`${this.api}/api/me/profile`);
  }

  getMyAppointments(): Observable<ClientAppointment[]> {
    return this.http.get<ClientAppointment[]>(
      `${this.api}/api/me/appointments`,
    );
  }

  getMyAppointment(id: number): Observable<ClientAppointment> {
    return this.http.get<ClientAppointment>(
      `${this.api}/api/me/appointments/${id}`,
    );
  }

  getMyMedicalRecords(): Observable<ClientMedicalRecord[]> {
    return this.http.get<ClientMedicalRecord[]>(
      `${this.api}/api/me/medical-records`,
    );
  }

  getMyPrescriptions(): Observable<ClientPrescription[]> {
    return this.http.get<ClientPrescription[]>(
      `${this.api}/api/me/prescriptions`,
    );
  }
}
