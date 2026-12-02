import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Doctor {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  departmentId: number;
  departmentName: string;
  specialization: string | null;
  isActive: boolean | null;
}

export interface Receptionist {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string | null;
  gender: string | null;
  address: string | null;
  isActive: boolean | null;
}

export interface Department {
  id: number;
  name: string;
  description: string | null;
}

export interface CurrentUser {
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  mustChangePassword: boolean;
}

export interface StaffAccountCreated {
  id: number;
  email: string;
  temporaryPassword: string;
}

export interface StaffProfile {
  firstName: string;
  lastName: string;
  dateOfBirth: string | null;
  gender: string | null;
  phone: string;
  address: string | null;
  email: string;
}

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl;

  getCurrentUser(): Observable<CurrentUser> {
    return this.http.get<CurrentUser>(`${this.api}/api/auth/me`);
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

  getDoctors(): Observable<Doctor[]> {
    return this.http.get<Doctor[]>(`${this.api}/api/doctors`);
  }

  getDoctor(id: number): Observable<Doctor> {
    return this.http.get<Doctor>(`${this.api}/api/doctors/${id}`);
  }

  createDoctor(
    payload: StaffProfile & {
      departmentId: number;
      specialization: string | null;
    },
  ): Observable<StaffAccountCreated> {
    return this.http.post<StaffAccountCreated>(
      `${this.api}/api/doctors`,
      payload,
    );
  }

  updateDoctor(
    id: number,
    payload: { departmentId: number; specialization: string | null },
  ): Observable<void> {
    return this.http.put<void>(`${this.api}/api/doctors/${id}`, payload);
  }

  moveDoctor(id: number, departmentId: number): Observable<void> {
    return this.http.put<void>(`${this.api}/api/doctors/${id}/department`, {
      departmentId,
    });
  }

  setDoctorStatus(id: number, isActive: boolean): Observable<void> {
    return this.http.patch<void>(`${this.api}/api/doctors/${id}/status`, {
      isActive,
    });
  }

  getReceptionists(): Observable<Receptionist[]> {
    return this.http.get<Receptionist[]>(`${this.api}/api/receptionists`);
  }

  createReceptionist(payload: StaffProfile): Observable<StaffAccountCreated> {
    return this.http.post<StaffAccountCreated>(
      `${this.api}/api/receptionists`,
      payload,
    );
  }

  updateReceptionist(
    id: number,
    payload: Omit<StaffProfile, 'email'>,
  ): Observable<void> {
    return this.http.put<void>(`${this.api}/api/receptionists/${id}`, payload);
  }

  setReceptionistStatus(id: number, isActive: boolean): Observable<void> {
    return this.http.patch<void>(`${this.api}/api/receptionists/${id}/status`, {
      isActive,
    });
  }

  getDepartments(): Observable<Department[]> {
    return this.http.get<Department[]>(`${this.api}/api/departments`);
  }

  createDepartment(payload: {
    name: string;
    description: string | null;
  }): Observable<void> {
    return this.http.post<void>(`${this.api}/api/departments`, payload);
  }

  updateDepartment(
    id: number,
    payload: { name: string; description: string | null },
  ): Observable<void> {
    return this.http.put<void>(`${this.api}/api/departments/${id}`, payload);
  }

  deleteDepartment(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/api/departments/${id}`);
  }

  transferDepartmentDoctors(
    sourceId: number,
    destinationId: number,
  ): Observable<void> {
    return this.http.post<void>(
      `${this.api}/api/departments/${sourceId}/transfer-doctors`,
      { departmentId: destinationId },
    );
  }
}
