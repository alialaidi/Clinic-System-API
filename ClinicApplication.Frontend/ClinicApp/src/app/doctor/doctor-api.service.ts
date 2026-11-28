import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface DoctorUser {
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  mustChangePassword: boolean;
}

export interface DoctorAppointment {
  id: number;
  appointmentDatetime: string;
  status: number;
  clientName: string;
  clientCode: string;
}

export interface DoctorAppointmentDetails extends DoctorAppointment {
  clientId: number;
  doctorId: number;
  doctorName: string;
  postponeReason: string | null;
}

export interface PrescriptionItem {
  medicationName: string;
  dosage: string;
  frequency: string;
  startDate: string;
  endDate: string | null;
  specialInstructions: string | null;
}

export interface PrescriptionHistory {
  createdAt: string;
  items: PrescriptionItem[];
}

export interface MedicalRecordHistory {
  id: number;
  createdAt: string;
  visitDescription: string | null;
  diagnosis: string | null;
  notes: string | null;
  patientInstructions: string | null;
  prescriptions: PrescriptionHistory[];
}

export interface DoctorVisitHistory {
  appointmentId: number;
  appointmentDatetime: string;
  status: number;
  postponeReason: string | null;
  doctorName: string;
  medicalRecord: MedicalRecordHistory | null;
}

export interface PatientMedicalHistory {
  clientCode: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string | null;
  gender: string | null;
  visits: DoctorVisitHistory[];
}

export interface CreatedMedicalRecord {
  id: number;
}

export interface MedicalRecordPayload {
  visitDescription: string | null;
  diagnosis: string | null;
  notes: string | null;
  patientInstructions: string | null;
}

@Injectable({ providedIn: 'root' })
export class DoctorApiService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl;

  getCurrentUser(): Observable<DoctorUser> {
    return this.http.get<DoctorUser>(`${this.api}/api/auth/me`);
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

  getAppointments(
    date?: string,
    status?: number | null,
  ): Observable<DoctorAppointment[]> {
    let params = new HttpParams();
    if (date) params = params.set('date', date);
    if (status !== null && status !== undefined)
      params = params.set('status', status);
    return this.http.get<DoctorAppointment[]>(
      `${this.api}/api/doctors/me/appointments`,
      { params },
    );
  }

  getAppointment(id: number): Observable<DoctorAppointmentDetails> {
    return this.http.get<DoctorAppointmentDetails>(
      `${this.api}/api/appointments/${id}`,
    );
  }

  completeAppointment(id: number): Observable<void> {
    return this.http.put<void>(
      `${this.api}/api/appointments/${id}/complete`,
      {},
    );
  }

  getPatientHistory(clientId: number): Observable<PatientMedicalHistory> {
    return this.http.get<PatientMedicalHistory>(
      `${this.api}/api/clients/${clientId}/history`,
    );
  }

  createMedicalRecord(
    appointmentId: number,
    payload: MedicalRecordPayload,
  ): Observable<CreatedMedicalRecord> {
    return this.http.post<CreatedMedicalRecord>(
      `${this.api}/api/appointments/${appointmentId}/medical-record`,
      payload,
    );
  }

  updateMedicalRecord(
    id: number,
    payload: MedicalRecordPayload,
  ): Observable<void> {
    return this.http.put<void>(
      `${this.api}/api/medical-records/${id}`,
      payload,
    );
  }

  addPrescription(
    id: number,
    items: PrescriptionItem[],
  ): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(
      `${this.api}/api/medical-records/${id}/prescriptions`,
      { items },
    );
  }
}
