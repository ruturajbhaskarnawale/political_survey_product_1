import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/auth/auth.guard';
import { LoginComponent } from './features/auth/login/login.component';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginComponent
  },
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full'
  },
  // Field & Oversight
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [authGuard]
  },
  {
    path: 'surveys',
    loadComponent: () => import('./features/surveys/survey-explorer.component').then(m => m.SurveyExplorerComponent),
    canActivate: [authGuard, roleGuard(['supervisor', 'admin'])]
  },
  {
    path: 'review',
    loadComponent: () => import('./features/review/review-queue.component').then(m => m.ReviewQueueComponent),
    canActivate: [authGuard, roleGuard(['supervisor', 'admin'])]
  },
  {
    path: 'fraud',
    loadComponent: () => import('./features/fraud/fraud-center.component').then(m => m.FraudCenterComponent),
    canActivate: [authGuard, roleGuard(['supervisor', 'admin'])]
  },
  {
    path: 'callbacks',
    loadComponent: () => import('./features/callbacks/callbacks.component').then(m => m.CallbacksComponent),
    canActivate: [authGuard, roleGuard(['supervisor', 'admin'])]
  },
  {
    path: 'surveyors',
    loadComponent: () => import('./features/surveyors/surveyors-center.component').then(m => m.SurveyorsCenterComponent),
    canActivate: [authGuard, roleGuard(['supervisor', 'admin'])]
  },

  // Insights & Quality
  {
    path: 'quality',
    loadComponent: () => import('./features/quality/quality-center.component').then(m => m.QualityCenterComponent),
    canActivate: [authGuard]
  },
  {
    path: 'methodology',
    loadComponent: () => import('./features/methodology/methodology-center.component').then(m => m.MethodologyCenterComponent),
    canActivate: [authGuard]
  },
  {
    path: 'exports',
    loadComponent: () => import('./features/exports/export-center.component').then(m => m.ExportCenterComponent),
    canActivate: [authGuard]
  },

  // Governance & Settings
  {
    path: 'governance',
    loadComponent: () => import('./features/governance/governance.component').then(m => m.GovernanceComponent),
    canActivate: [authGuard, roleGuard(['admin'])]
  },
  {
    path: 'consent',
    loadComponent: () => import('./features/consent/consent-center.component').then(m => m.ConsentCenterComponent),
    canActivate: [authGuard, roleGuard(['admin'])]
  },
  {
    path: 'audit',
    loadComponent: () => import('./features/audit/audit-log.component').then(m => m.AuditLogComponent),
    canActivate: [authGuard, roleGuard(['admin'])]
  },
  {
    path: 'campaigns',
    loadComponent: () => import('./features/campaigns/campaigns-center.component').then(m => m.CampaignsCenterComponent),
    canActivate: [authGuard, roleGuard(['admin'])]
  },
  {
    path: 'health',
    loadComponent: () => import('./features/health/system-health.component').then(m => m.SystemHealthComponent),
    canActivate: [authGuard, roleGuard(['admin'])]
  },
  {
    path: 'settings',
    loadComponent: () => import('./features/settings/settings.component').then(m => m.SettingsComponent),
    canActivate: [authGuard]
  },

  {
    path: '**',
    redirectTo: 'dashboard'
  }
];
