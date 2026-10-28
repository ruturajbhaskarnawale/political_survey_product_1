import { Component, signal, OnInit } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule],
  template: `
    <div class="app-layout">
      <!-- Top Navigation Bar -->
      <header class="navbar">
        <div class="brand">
          <div class="brand-badge">EVIDENCE-FIRST</div>
          <span class="brand-title">AI Political Survey Command Portal</span>
          <span class="tenant-pill">{{ auth.tenantId() }}</span>
        </div>

        <nav class="nav-links">
          <a routerLink="/dashboard" routerLinkActive="active">Executive Dashboard</a>
          <a routerLink="/review" routerLinkActive="active">Supervisor Review</a>
          <a routerLink="/callbacks" routerLinkActive="active">Callbacks Hub</a>
          <a routerLink="/governance" routerLinkActive="active">Governance & Blackout</a>
          <a routerLink="/exports" routerLinkActive="active">Exports Center</a>
        </nav>

        <div class="user-panel">
          <span class="role-badge">{{ auth.userRole().toUpperCase() }}</span>
          <span class="user-name">{{ auth.currentUser()?.full_name || 'Supervisor Alpha' }}</span>
        </div>
      </header>

      <!-- Main Workspace -->
      <main class="content-area">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [`
    .app-layout { display: flex; flex-direction: column; min-height: 100vh; background: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .navbar { background: #0f172a; color: white; display: flex; align-items: center; justify-content: space-between; padding: 0 24px; height: 60px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand-badge { background: #3b82f6; font-size: 10px; font-weight: 800; padding: 2px 6px; border-radius: 4px; letter-spacing: 0.5px; }
    .brand-title { font-size: 16px; font-weight: 700; }
    .tenant-pill { background: #334155; font-size: 11px; padding: 2px 8px; border-radius: 12px; color: #94a3b8; }
    .nav-links { display: flex; gap: 4px; }
    .nav-links a { color: #94a3b8; text-decoration: none; padding: 8px 14px; border-radius: 6px; font-size: 13px; font-weight: 600; transition: all 0.2s; }
    .nav-links a:hover { color: white; background: #1e293b; }
    .nav-links a.active { color: white; background: #2563eb; }
    .user-panel { display: flex; align-items: center; gap: 10px; }
    .role-badge { background: #10b981; color: white; font-size: 10px; font-weight: 800; padding: 2px 6px; border-radius: 4px; }
    .user-name { font-size: 13px; font-weight: 600; }
    .content-area { flex: 1; }
  `]
})
export class AppComponent implements OnInit {
  constructor(public auth: AuthService) {}

  ngOnInit(): void {
    // If no token exists, log in automatically with pre-seeded supervisor account
    if (!this.auth.getToken()) {
      this.auth.login('supervisor@alpha.com', 'Password123!', 'tenant-alpha').subscribe({
        error: () => console.log('Backend not connected or offline demo mode.')
      });
    }
  }
}
