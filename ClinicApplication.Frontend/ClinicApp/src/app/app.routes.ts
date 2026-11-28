import { Routes } from '@angular/router';
import { AdminDashboardComponent } from './admin/admin-dashboard.component';
import { authGuard } from './core/auth.guard';
import { LoginComponent } from './login.component';
import { ClientDashboardComponent } from './client/client-dashboard.component';
import { DoctorDashboardComponent } from './doctor/doctor-dashboard.component';
import { ReceptionistDashboardComponent } from './reception/receptionist-dashboard.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: 'admin',
    component: AdminDashboardComponent,
    canActivate: [authGuard],
    data: { role: 'Admin' },
  },
  {
    path: 'doctor',
    component: DoctorDashboardComponent,
    canActivate: [authGuard],
    data: { role: 'Doctor' },
  },
  {
    path: 'client',
    component: ClientDashboardComponent,
    canActivate: [authGuard],
    data: { role: 'Client' },
  },
  {
    path: 'reception',
    component: ReceptionistDashboardComponent,
    canActivate: [authGuard],
    data: { role: 'Receptionist' },
  },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: '**', redirectTo: 'login' },
];
