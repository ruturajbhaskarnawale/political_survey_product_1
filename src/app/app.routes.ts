import { Routes } from '@angular/router';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { ReviewQueueComponent } from './features/review/review-queue.component';
import { CallbacksComponent } from './features/callbacks/callbacks.component';
import { GovernanceComponent } from './features/governance/governance.component';
import { ExportCenterComponent } from './features/exports/export-center.component';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'review', component: ReviewQueueComponent },
  { path: 'callbacks', component: CallbacksComponent },
  { path: 'governance', component: GovernanceComponent },
  { path: 'exports', component: ExportCenterComponent }
];
