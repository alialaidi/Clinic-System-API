import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { forkJoin } from 'rxjs';
import {
  AdminApiService,
  StaffProfile,
} from './admin-api.service';

@Injectable({ providedIn: 'root' })
export class AdminWorkspaceService {
  private readonly api = inject(AdminApiService);

  loadOverview() {
    return forkJoin({
      doctors: this.api.getDoctors(),
      receptionists: this.api.getReceptionists(),
      departments: this.api.getDepartments(),
      currentUser: this.api.getCurrentUser(),
    });
  }

  getDoctor(id: number) { return this.api.getDoctor(id); }
  createDoctor(payload: StaffProfile & { departmentId: number; specialization: string | null }) {
    return this.api.createDoctor(payload);
  }
  updateDoctor(id: number, payload: { departmentId: number; specialization: string | null }) {
    return this.api.updateDoctor(id, payload);
  }
  moveDoctor(id: number, departmentId: number) { return this.api.moveDoctor(id, departmentId); }
  setDoctorStatus(id: number, isActive: boolean) { return this.api.setDoctorStatus(id, isActive); }
  createReceptionist(payload: StaffProfile) { return this.api.createReceptionist(payload); }
  updateReceptionist(id: number, payload: Omit<StaffProfile, 'email'>) {
    return this.api.updateReceptionist(id, payload);
  }
  setReceptionistStatus(id: number, isActive: boolean) {
    return this.api.setReceptionistStatus(id, isActive);
  }
  createDepartment(payload: { name: string; description: string | null }) {
    return this.api.createDepartment(payload);
  }
  updateDepartment(id: number, payload: { name: string; description: string | null }) {
    return this.api.updateDepartment(id, payload);
  }
  deleteDepartment(id: number) { return this.api.deleteDepartment(id); }
  transferDepartmentDoctors(sourceId: number, destinationId: number) {
    return this.api.transferDepartmentDoctors(sourceId, destinationId);
  }
  changePassword(currentPassword: string, newPassword: string) {
    return this.api.changePassword(currentPassword, newPassword);
  }

  errorMessage(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 0)
      return 'Cannot reach the API. Check the API process, CORS, and HTTPS certificate.';
    if (error.status === 401) return 'Your session expired. Sign in again.';
    return error.error?.detail ?? error.error?.title ?? fallback;
  }
}
