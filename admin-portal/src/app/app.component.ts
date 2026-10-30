import { Component, inject, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from './core/auth/auth.service';
import { ThemeService } from './core/services/theme.service';
import { ToastComponent } from './shared/components/toast/toast.component';
import { IconComponent } from './shared/components/icon/icon.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule, ToastComponent, IconComponent],
  template: `
    <div class="shell-layout" [class.unauthenticated]="!auth.isAuthenticated()">
      <!-- Accessible Skip Navigation Link (WCAG 2.2 SC 2.4.1) -->
      <a href="#mainContent" class="skip-link">Skip to main content</a>

      <!-- Top Navigation & Utility Header (Glassmorphic & Circular Pill) -->
      <header *ngIf="auth.isAuthenticated()" class="topbar-container" role="banner">
        <nav class="topbar topbar-glass" aria-label="Quick Actions">
          <div class="topbar-left">
            <!-- SideNav Toggle -->
            <button
              class="btn-icon-pill"
              (click)="toggleNav()"
              [title]="isNavCollapsed() ? 'Expand sidebar' : 'Collapse sidebar'"
              [attr.aria-label]="isNavCollapsed() ? 'Expand navigation' : 'Collapse navigation'"
            >
              <app-icon name="menu" [size]="15"></app-icon>
            </button>

            <!-- Minimal Branding -->
            <div class="brand-group">
              <span class="brand-title">Command Console</span>
            </div>

            <!-- Campaign Selector (Minimal with Pin Icon) -->
            <div class="campaign-selector" title="Active Campaign">
              <app-icon name="pin" [size]="13" class="campaign-icon"></app-icon>
              <label for="campaignSelect" class="sr-only">Select Active Campaign</label>
              <select
                id="campaignSelect"
                class="campaign-select"
                [value]="activeCampaign()"
                (change)="onCampaignChange($event)"
              >
                <option value="">{{ activeCampaign() ? activeCampaign() : 'No Campaign Selected' }}</option>
              </select>
            </div>
          </div>

          <div class="topbar-right">
            <!-- Theme Toggle (Icon Only) -->
            <button
              class="btn-icon-pill"
              (click)="themeService.toggleTheme()"
              [title]="'Theme: ' + (themeService.theme() === 'dark' ? 'Dark' : 'Light')"
              [attr.aria-label]="'Toggle color theme, currently ' + themeService.theme()"
            >
              <app-icon [name]="themeService.theme() === 'dark' ? 'moon' : 'sun'" [size]="14"></app-icon>
            </button>

            <!-- Tenant Identifier Pill -->
            <span class="tenant-badge" [title]="'Tenant: ' + auth.tenantId()">
              <app-icon name="database" [size]="12"></app-icon>
              <span>{{ auth.tenantId() }}</span>
            </span>

            <!-- User Role Avatar (Minimal without long name) -->
            <div class="user-chip" [title]="(auth.currentUser()?.full_name || 'Admin') + ' (' + auth.userRole() + ')'">
              <span class="role-tag">{{ auth.userRole().toUpperCase() }}</span>
              <span class="user-avatar-circle">
                <app-icon name="user" [size]="13"></app-icon>
              </span>
            </div>

            <!-- Logout Button (Icon Only Circular Pill) -->
            <button
              class="btn-signout btn-signout-icon"
              (click)="auth.logout()"
              title="Sign out"
              aria-label="Sign out"
            >
              <app-icon name="log-out" [size]="14"></app-icon>
            </button>
          </div>
        </nav>
      </header>

      <!-- Idle Warning Alert Banner -->
      <div *ngIf="auth.isIdleWarning()" class="idle-banner" role="alert">
        <app-icon name="alert-triangle" [size]="14"></app-icon>
        <span>Inactivity Warning: Your session will be automatically terminated in 5 minutes. Move mouse or press any key to remain signed in.</span>
      </div>

      <!-- Main Body: Sidebar + Content Viewport -->
      <div class="workspace-container" [class.unauthenticated-workspace]="!auth.isAuthenticated()">
        <!-- Sidebar Navigation (Only visible when authenticated) -->
        <aside
          *ngIf="auth.isAuthenticated()"
          class="sidebar"
          [class.collapsed]="isNavCollapsed()"
          role="navigation"
          aria-label="Side Navigation"
        >
          <div class="sidebar-nav-container">
            <div class="nav-section">
              <span class="nav-heading" *ngIf="!isNavCollapsed()">FIELD & OVERSIGHT</span>
              <nav class="nav-menu">
                <a routerLink="/dashboard" routerLinkActive="active" class="nav-item" title="Executive Dashboard">
                  <span class="nav-icon" aria-hidden="true"><app-icon name="dashboard" [size]="16"></app-icon></span>
                  <span class="nav-text" *ngIf="!isNavCollapsed()">Dashboard</span>
                  <span class="nav-arrow" aria-hidden="true" *ngIf="!isNavCollapsed()"><app-icon name="arrow-right" [size]="12"></app-icon></span>
                </a>
                <a
                  *ngIf="auth.hasRole(['supervisor', 'admin'])"
                  routerLink="/surveys"
                  routerLinkActive="active"
                  class="nav-item"
                  title="Survey Explorer & Evidence Submissions"
                >
                  <span class="nav-icon" aria-hidden="true"><app-icon name="surveys" [size]="16"></app-icon></span>
                  <span class="nav-text" *ngIf="!isNavCollapsed()">Surveys</span>
                  <span class="nav-arrow" aria-hidden="true" *ngIf="!isNavCollapsed()"><app-icon name="arrow-right" [size]="12"></app-icon></span>
                </a>
                <a
                  *ngIf="auth.hasRole(['supervisor', 'admin'])"
                  routerLink="/review"
                  routerLinkActive="active"
                  class="nav-item"
                  title="Supervisor Review Queue"
                >
                  <span class="nav-icon" aria-hidden="true"><app-icon name="review" [size]="16"></app-icon></span>
                  <span class="nav-text" *ngIf="!isNavCollapsed()">Review Queue</span>
                  <span class="nav-arrow" aria-hidden="true" *ngIf="!isNavCollapsed()"><app-icon name="arrow-right" [size]="12"></app-icon></span>
                </a>
                <a
                  *ngIf="auth.hasRole(['supervisor', 'admin'])"
                  routerLink="/fraud"
                  routerLinkActive="active"
                  class="nav-item"
                  title="Fraud & Data Integrity Center"
                >
                  <span class="nav-icon" aria-hidden="true"><app-icon name="fraud" [size]="16"></app-icon></span>
                  <span class="nav-text" *ngIf="!isNavCollapsed()">Fraud Center</span>
                  <span class="nav-arrow" aria-hidden="true" *ngIf="!isNavCollapsed()"><app-icon name="arrow-right" [size]="12"></app-icon></span>
                </a>
                <a
                  *ngIf="auth.hasRole(['supervisor', 'admin'])"
                  routerLink="/callbacks"
                  routerLinkActive="active"
                  class="nav-item"
                  title="Respondent Verification Callbacks"
                >
                  <span class="nav-icon" aria-hidden="true"><app-icon name="callbacks" [size]="16"></app-icon></span>
                  <span class="nav-text" *ngIf="!isNavCollapsed()">Callbacks</span>
                  <span class="nav-arrow" aria-hidden="true" *ngIf="!isNavCollapsed()"><app-icon name="arrow-right" [size]="12"></app-icon></span>
                </a>
                <a
                  *ngIf="auth.hasRole(['supervisor', 'admin'])"
                  routerLink="/surveyors"
                  routerLinkActive="active"
                  class="nav-item"
                  title="Field Surveyor Roster & Team"
                >
                  <span class="nav-icon" aria-hidden="true"><app-icon name="surveyors" [size]="16"></app-icon></span>
                  <span class="nav-text" *ngIf="!isNavCollapsed()">Surveyors</span>
                  <span class="nav-arrow" aria-hidden="true" *ngIf="!isNavCollapsed()"><app-icon name="arrow-right" [size]="12"></app-icon></span>
                </a>
              </nav>
            </div>

            <div class="nav-section">
              <span class="nav-heading" *ngIf="!isNavCollapsed()">INSIGHTS & QUALITY</span>
              <nav class="nav-menu">
                <a
                  routerLink="/quality"
                  routerLinkActive="active"
                  class="nav-item"
                  title="ASR & NLU Quality Benchmarks"
                >
                  <span class="nav-icon" aria-hidden="true"><app-icon name="quality" [size]="16"></app-icon></span>
                  <span class="nav-text" *ngIf="!isNavCollapsed()">AI Quality</span>
                  <span class="nav-arrow" aria-hidden="true" *ngIf="!isNavCollapsed()"><app-icon name="arrow-right" [size]="12"></app-icon></span>
                </a>
                <a
                  routerLink="/methodology"
                  routerLinkActive="active"
                  class="nav-item"
                  title="Sampling Methodology & Quota Balances"
                >
                  <span class="nav-icon" aria-hidden="true"><app-icon name="methodology" [size]="16"></app-icon></span>
                  <span class="nav-text" *ngIf="!isNavCollapsed()">Methodology</span>
                  <span class="nav-arrow" aria-hidden="true" *ngIf="!isNavCollapsed()"><app-icon name="arrow-right" [size]="12"></app-icon></span>
                </a>
                <a
                  routerLink="/exports"
                  routerLinkActive="active"
                  class="nav-item"
                  title="Verified Multi-Format Export Center"
                >
                  <span class="nav-icon" aria-hidden="true"><app-icon name="exports" [size]="16"></app-icon></span>
                  <span class="nav-text" *ngIf="!isNavCollapsed()">Export Center</span>
                  <span class="nav-arrow" aria-hidden="true" *ngIf="!isNavCollapsed()"><app-icon name="arrow-right" [size]="12"></app-icon></span>
                </a>
              </nav>
            </div>

            <div class="nav-section">
              <span class="nav-heading" *ngIf="!isNavCollapsed()">GOVERNANCE & SETTINGS</span>
              <nav class="nav-menu">
                <a
                  *ngIf="auth.hasRole(['admin'])"
                  routerLink="/governance"
                  routerLinkActive="active"
                  class="nav-item"
                  title="Campaign Governance, Taxonomies & Silent Period"
                >
                  <span class="nav-icon" aria-hidden="true"><app-icon name="governance" [size]="16"></app-icon></span>
                  <span class="nav-text" *ngIf="!isNavCollapsed()">Governance</span>
                  <span class="nav-arrow" aria-hidden="true" *ngIf="!isNavCollapsed()"><app-icon name="arrow-right" [size]="12"></app-icon></span>
                </a>
                <a
                  *ngIf="auth.hasRole(['admin'])"
                  routerLink="/consent"
                  routerLinkActive="active"
                  class="nav-item"
                  title="DPDP Act 2023 Consent & Privacy Center"
                >
                  <span class="nav-icon" aria-hidden="true"><app-icon name="consent" [size]="16"></app-icon></span>
                  <span class="nav-text" *ngIf="!isNavCollapsed()">Consent & DPDP</span>
                  <span class="nav-arrow" aria-hidden="true" *ngIf="!isNavCollapsed()"><app-icon name="arrow-right" [size]="12"></app-icon></span>
                </a>
                <a
                  *ngIf="auth.hasRole(['admin'])"
                  routerLink="/audit"
                  routerLinkActive="active"
                  class="nav-item"
                  title="Immutable Supervisor Audit Log"
                >
                  <span class="nav-icon" aria-hidden="true"><app-icon name="audit" [size]="16"></app-icon></span>
                  <span class="nav-text" *ngIf="!isNavCollapsed()">Audit Log</span>
                  <span class="nav-arrow" aria-hidden="true" *ngIf="!isNavCollapsed()"><app-icon name="arrow-right" [size]="12"></app-icon></span>
                </a>
                <a
                  *ngIf="auth.hasRole(['admin'])"
                  routerLink="/campaigns"
                  routerLinkActive="active"
                  class="nav-item"
                  title="Campaigns & Geographic Area Clusters"
                >
                  <span class="nav-icon" aria-hidden="true"><app-icon name="campaigns" [size]="16"></app-icon></span>
                  <span class="nav-text" *ngIf="!isNavCollapsed()">Campaigns</span>
                  <span class="nav-arrow" aria-hidden="true" *ngIf="!isNavCollapsed()"><app-icon name="arrow-right" [size]="12"></app-icon></span>
                </a>
                <a
                  *ngIf="auth.hasRole(['admin'])"
                  routerLink="/health"
                  routerLinkActive="active"
                  class="nav-item"
                  title="System Health & Pipeline Observability"
                >
                  <span class="nav-icon" aria-hidden="true"><app-icon name="health" [size]="16"></app-icon></span>
                  <span class="nav-text" *ngIf="!isNavCollapsed()">System Health</span>
                  <span class="nav-arrow" aria-hidden="true" *ngIf="!isNavCollapsed()"><app-icon name="arrow-right" [size]="12"></app-icon></span>
                </a>
                <a
                  routerLink="/settings"
                  routerLinkActive="active"
                  class="nav-item"
                  title="Account Settings & Session Management"
                >
                  <span class="nav-icon" aria-hidden="true"><app-icon name="settings" [size]="16"></app-icon></span>
                  <span class="nav-text" *ngIf="!isNavCollapsed()">Settings</span>
                  <span class="nav-arrow" aria-hidden="true" *ngIf="!isNavCollapsed()"><app-icon name="arrow-right" [size]="12"></app-icon></span>
                </a>
              </nav>
            </div>
          </div>

          <div class="sidebar-footer" *ngIf="!isNavCollapsed()">
            <span class="system-tag">DPDP ACT 2023 & RPA 1951</span>
            <span class="ver-tag">Version 1.0.0</span>
          </div>
        </aside>

        <!-- Dynamic Content Area -->
        <main
          id="mainContent"
          class="main-viewport"
          [class.unauthenticated-viewport]="!auth.isAuthenticated()"
          role="main"
          tabindex="-1"
        >
          <router-outlet></router-outlet>
        </main>
      </div>

      <!-- Toast Viewport -->
      <app-toast-container></app-toast-container>
    </div>
  `,
  styles: [`
    .skip-link {
      position: absolute;
      top: -100px;
      left: 16px;
      background: var(--brand-primary);
      color: white;
      padding: 8px 16px;
      border-radius: var(--radius-md);
      z-index: 1000;
      font-weight: 700;
      font-size: 13px;
      text-decoration: none;
      transition: top var(--motion-fast);
    }
    .skip-link:focus {
      top: 12px;
      outline: 3px solid #facc15;
    }
    .shell-layout {
      display: flex;
      flex-direction: column;
      height: 100vh;
      max-height: 100vh;
      overflow: hidden;
      background:
        linear-gradient(180deg, rgba(247, 249, 248, 0.90) 0%, rgba(241, 245, 249, 0.95) 100%),
        url('/bg.jpg') center center / cover no-repeat fixed;
      color: var(--text-primary);
    }
    :host-context([data-theme="dark"]) .shell-layout,
    [data-theme="dark"] .shell-layout {
      background:
        linear-gradient(180deg, rgba(9, 17, 15, 0.80) 0%, rgba(7, 14, 13, 0.90) 100%),
        url('/bg.jpg') center center / cover no-repeat fixed;
    }
    .shell-layout.unauthenticated {
      background: #f8fafc;
    }
    .topbar-container {
      padding: 8px 16px 4px 16px;
      flex-shrink: 0;
      z-index: 100;
      background: transparent;
    }
    .topbar-glass {
      height: 48px;
      background: rgba(15, 23, 42, 0.72);
      backdrop-filter: blur(16px) saturate(180%);
      -webkit-backdrop-filter: blur(16px) saturate(180%);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: var(--radius-full, 9999px);
      box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.25), 0 2px 6px -1px rgba(0, 0, 0, 0.15);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 14px;
      color: #ffffff;
      transition: all var(--motion-base) var(--motion-ease);
    }
    :host-context([data-theme="light"]) .topbar-glass,
    [data-theme="light"] .topbar-glass {
      background: rgba(255, 255, 255, 0.82);
      backdrop-filter: blur(16px) saturate(180%);
      -webkit-backdrop-filter: blur(16px) saturate(180%);
      border: 1px solid rgba(0, 0, 0, 0.08);
      box-shadow: 0 4px 20px -2px rgba(15, 23, 42, 0.08), 0 2px 6px -1px rgba(15, 23, 42, 0.04);
      color: #0f172a;
    }
    .topbar-left, .topbar-right {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .btn-icon-pill {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.1);
      background: rgba(255, 255, 255, 0.05);
      color: #cbd5e1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      padding: 0;
    }
    :host-context([data-theme="light"]) .btn-icon-pill,
    [data-theme="light"] .btn-icon-pill {
      border-color: rgba(0, 0, 0, 0.08);
      background: rgba(0, 0, 0, 0.04);
      color: #475569;
    }
    .btn-icon-pill:hover {
      background: rgba(255, 255, 255, 0.15);
      color: #ffffff;
      transform: scale(1.08);
      border-color: rgba(255, 255, 255, 0.25);
    }
    :host-context([data-theme="light"]) .btn-icon-pill:hover,
    [data-theme="light"] .btn-icon-pill:hover {
      background: rgba(0, 0, 0, 0.08);
      color: #0f172a;
      border-color: rgba(0, 0, 0, 0.15);
    }
    .btn-icon-pill:active {
      transform: scale(0.92);
    }
    .brand-group {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-right: 4px;
    }
    .brand-title {
      font-size: 13px;
      font-weight: 700;
      color: #f8fafc;
      letter-spacing: -0.2px;
    }
    :host-context([data-theme="light"]) .brand-title,
    [data-theme="light"] .brand-title {
      color: #0f172a;
    }
    .campaign-selector {
      display: flex;
      align-items: center;
      gap: 6px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      padding: 4px 10px;
      border-radius: var(--radius-full, 9999px);
      color: #cbd5e1;
      transition: all 0.2s ease;
    }
    :host-context([data-theme="light"]) .campaign-selector,
    [data-theme="light"] .campaign-selector {
      background: rgba(0, 0, 0, 0.04);
      border-color: rgba(0, 0, 0, 0.08);
      color: #475569;
    }
    .campaign-selector:hover {
      border-color: rgba(255, 255, 255, 0.25);
      background: rgba(255, 255, 255, 0.1);
    }
    .campaign-icon {
      color: var(--brand-primary);
      display: flex;
      align-items: center;
    }
    .campaign-select {
      background: transparent;
      border: none;
      color: inherit;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      outline: none;
    }
    .campaign-select option {
      background: #0f172a;
      color: #ffffff;
    }
    [data-theme="light"] .campaign-select option {
      background: #ffffff;
      color: #0f172a;
    }
    .tenant-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #94a3b8;
      font-size: 11px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: var(--radius-full, 9999px);
      font-family: monospace;
    }
    :host-context([data-theme="light"]) .tenant-badge,
    [data-theme="light"] .tenant-badge {
      background: rgba(0, 0, 0, 0.04);
      border-color: rgba(0, 0, 0, 0.08);
      color: #64748b;
    }
    .user-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      padding: 3px 8px 3px 4px;
      border-radius: var(--radius-full, 9999px);
    }
    :host-context([data-theme="light"]) .user-chip,
    [data-theme="light"] .user-chip {
      background: rgba(0, 0, 0, 0.04);
      border-color: rgba(0, 0, 0, 0.08);
    }
    .role-tag {
      background: #10b981;
      color: #ffffff;
      font-size: 9px;
      font-weight: 800;
      padding: 2px 6px;
      border-radius: var(--radius-full, 9999px);
      letter-spacing: 0.5px;
    }
    .user-avatar-circle {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.12);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #e2e8f0;
    }
    :host-context([data-theme="light"]) .user-avatar-circle,
    [data-theme="light"] .user-avatar-circle {
      background: rgba(0, 0, 0, 0.08);
      color: #334155;
    }
    .btn-signout-icon {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      border: 1px solid rgba(239, 68, 68, 0.3);
      background: rgba(239, 68, 68, 0.1);
      color: #f87171;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      padding: 0;
    }
    .btn-signout-icon:hover {
      background: #dc2626;
      border-color: #dc2626;
      color: #ffffff;
      transform: scale(1.08);
      box-shadow: 0 0 12px rgba(220, 38, 38, 0.4);
    }
    .btn-signout-icon:active {
      transform: scale(0.92);
    }
    .idle-banner {
      flex-shrink: 0;
      background: var(--status-uncertain-bg);
      color: var(--status-uncertain);
      padding: 8px 16px;
      font-size: 12px;
      font-weight: 700;
      text-align: center;
      border-bottom: 1px solid var(--surface-border);
    }
    .workspace-container {
      display: flex;
      flex: 1;
      min-height: 0;
      height: calc(100vh - 60px);
      overflow: hidden;
      padding: 4px 16px 14px 16px;
      gap: 16px;
      box-sizing: border-box;
    }
    .workspace-container.unauthenticated-workspace {
      padding: 0;
      margin: 0;
      gap: 0;
      height: 100vh;
      max-height: 100vh;
      overflow: hidden;
    }
    .sidebar {
      width: 240px;
      min-width: 240px;
      max-width: 240px;
      flex-shrink: 0;
      height: 100%;
      background: rgba(15, 23, 42, 0.72);
      backdrop-filter: blur(16px) saturate(180%);
      -webkit-backdrop-filter: blur(16px) saturate(180%);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: var(--radius-xl, 20px);
      box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.25), 0 2px 6px -1px rgba(0, 0, 0, 0.15);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      transition: width var(--motion-base) var(--motion-ease),
                  background-color var(--motion-base) var(--motion-ease);
      overflow: hidden;
      z-index: 40;
    }
    :host-context([data-theme="light"]) .sidebar,
    [data-theme="light"] .sidebar {
      background: rgba(255, 255, 255, 0.82);
      backdrop-filter: blur(16px) saturate(180%);
      -webkit-backdrop-filter: blur(16px) saturate(180%);
      border: 1px solid rgba(0, 0, 0, 0.08);
      box-shadow: 0 4px 20px -2px rgba(15, 23, 42, 0.08), 0 2px 6px -1px rgba(15, 23, 42, 0.04);
    }
    .sidebar.collapsed {
      width: 68px;
      min-width: 68px;
      max-width: 68px;
    }
    .sidebar-nav-container {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      overflow-x: hidden;
      padding: var(--space-3) 0;
    }
    .sidebar-nav-container::-webkit-scrollbar {
      width: 4px;
    }
    .sidebar-nav-container::-webkit-scrollbar-thumb {
      background: var(--surface-border);
      border-radius: 4px;
    }
    .nav-section {
      margin-bottom: 18px;
    }
    .nav-heading {
      font-size: 11px;
      font-weight: 800;
      color: var(--text-muted);
      letter-spacing: 0.8px;
      padding: 0 16px;
      margin-bottom: 6px;
      display: block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .nav-menu {
      display: flex;
      flex-direction: column;
      gap: 3px;
      padding: 0 8px;
    }
    .sidebar.collapsed .nav-menu {
      padding: 0 4px;
    }
    .nav-item {
      position: relative;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 12px;
      color: var(--text-secondary);
      text-decoration: none;
      font-size: 13px;
      font-weight: 600;
      border-radius: var(--radius-card, 14px);
      transition: transform 260ms cubic-bezier(0.34, 1.25, 0.64, 1),
                  background-color 200ms ease,
                  color 200ms ease,
                  box-shadow 240ms ease;
      white-space: nowrap;
      overflow: hidden;
    }
    .sidebar.collapsed .nav-item {
      justify-content: center;
      padding: 9px 0;
      gap: 0;
    }
    .nav-item:hover {
      color: var(--text-primary);
      background: var(--surface-subtle);
      transform: translateX(3px);
    }
    .sidebar.collapsed .nav-item:hover {
      transform: scale(1.05);
    }
    .nav-item:active {
      transform: translateX(2px) scale(0.97);
    }
    .nav-item.active {
      color: var(--brand-primary);
      background: rgba(94, 234, 212, 0.14);
      font-weight: 700;
      transform: translateX(5px);
      box-shadow: 0 4px 14px -2px rgba(94, 234, 212, 0.22);
    }
    :root:not([data-theme="dark"]) .nav-item.active {
      background: rgba(15, 118, 110, 0.12);
      box-shadow: 0 4px 14px -2px rgba(15, 118, 110, 0.18);
    }
    .sidebar.collapsed .nav-item.active {
      transform: scale(1.08);
    }
    /* Animated vertical indicator notch inspired by reference video */
    .nav-item::before {
      content: '';
      position: absolute;
      left: 0;
      top: 50%;
      transform: translateY(-50%) scaleY(0);
      width: 4px;
      height: 18px;
      background: var(--brand-primary);
      border-radius: 0 4px 4px 0;
      transition: transform 280ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 200ms ease;
      opacity: 0;
    }
    .nav-item.active::before {
      transform: translateY(-50%) scaleY(1);
      opacity: 1;
    }
    .nav-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 18px;
      flex-shrink: 0;
      transition: transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .nav-item.active .nav-icon {
      transform: scale(1.18);
      color: var(--brand-primary);
    }
    .nav-text {
      flex: 1;
      transition: color 200ms ease;
    }
    /* Right indicator arrow sliding in on active tab */
    .nav-arrow {
      margin-left: auto;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--brand-primary);
      opacity: 0;
      transform: translateX(-10px);
      transition: opacity 220ms ease, transform 260ms cubic-bezier(0.34, 1.3, 0.64, 1);
    }
    .nav-item.active .nav-arrow {
      opacity: 1;
      transform: translateX(0);
    }
    .sidebar-footer {
      flex-shrink: 0;
      padding: 12px 16px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      background: transparent;
      display: flex;
      flex-direction: column;
      gap: 2px;
      font-size: 10px;
      color: var(--text-muted);
    }
    :host-context([data-theme="light"]) .sidebar-footer,
    [data-theme="light"] .sidebar-footer {
      border-top: 1px solid rgba(0, 0, 0, 0.06);
    }
    .system-tag { font-weight: 700; }
    .main-viewport {
      flex: 1;
      min-width: 0;
      min-height: 0;
      height: 100%;
      overflow-y: auto;
      overflow-x: hidden;
      background: transparent;
      border-radius: var(--radius-xl, 20px);
    }
    .main-viewport.unauthenticated-viewport {
      padding: 0;
      margin: 0;
      border-radius: 0;
      overflow: hidden;
      height: 100vh;
      max-height: 100vh;
    }
    .main-viewport::-webkit-scrollbar {
      width: 8px;
    }
    .main-viewport::-webkit-scrollbar-track {
      background: var(--surface-canvas);
    }
    .main-viewport::-webkit-scrollbar-thumb {
      background: var(--surface-border);
      border-radius: 4px;
    }
  `]
})
export class AppComponent {
  readonly auth = inject(AuthService);
  readonly themeService = inject(ThemeService);

  isNavCollapsed = signal(false);
  activeCampaign = signal('');

  toggleNav(): void {
    this.isNavCollapsed.update(v => !v);
  }

  onCampaignChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.activeCampaign.set(val);
  }
}
