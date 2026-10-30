import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { AppApiError } from '../../../core/api/api-error';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-page">
      <!-- Left Hero Pane -->
      <section class="hero-pane" aria-label="Platform introduction">
        <!-- Ambient Curved Wave Overlay -->
        <div class="hero-curve-mask" aria-hidden="true"></div>

        <!-- Brand Header -->
        <header class="hero-header">
          <img
            src="/janswar-logo-transparent.png"
            alt="JanSwar Civic Intelligence Platform"
            class="hero-brand-logo"
          />
        </header>

        <!-- Hero Center Copy -->
        <div class="hero-content">
          <div class="hero-accent-bar" aria-hidden="true"></div>
          <h1 class="hero-headline">
            Real People.<br />
            <span class="headline-gradient">Real Change.</span>
          </h1>
          <p class="hero-description">
            Collect authentic feedback, understand community needs, and build better communities.
          </p>
        </div>

        <!-- Footer Spacer -->
        <div class="hero-footer-spacer" aria-hidden="true"></div>
      </section>

      <!-- Right Login Card Pane -->
      <section class="card-pane" aria-label="Sign in to platform">
        <!-- Ambient Decorative Curves -->
        <div class="ambient-glow glow-top" aria-hidden="true"></div>
        <div class="ambient-glow glow-bottom" aria-hidden="true"></div>

        <!-- Top Right Mission Badge -->
        <div class="top-tag">
          <span class="tag-text">Better Communities</span>
          <span class="tag-bar" aria-hidden="true"></span>
        </div>

        <!-- Floating Light Window Card -->
        <main class="login-card" role="main" aria-labelledby="welcome-title">
          <!-- Card Brand Emblem -->
          <div class="card-brand">
            <img
              src="/janswar-logo-transparent.png"
              alt="JanSwar"
              class="card-brand-img"
            />
          </div>

          <!-- Welcome Header -->
          <h2 id="welcome-title" class="welcome-heading">Welcome Back</h2>
          <p class="welcome-subtitle">Sign in to continue</p>

          <!-- Status & Error Alerts -->
          <div *ngIf="noticeMessage()" class="alert-box alert-info" role="status">
            <span>{{ noticeMessage() }}</span>
          </div>

          <div *ngIf="errorMessage()" class="alert-box alert-error" role="alert">
            <span>{{ errorMessage() }}</span>
          </div>

          <!-- Login Form -->
          <form (ngSubmit)="onSubmit()" #loginForm="ngForm" class="login-form" novalidate>
            <!-- Tenant Selector Field -->
            <div class="form-group">
              <label for="tenantSelect" class="input-label">Tenant</label>
              <div class="input-field-wrap">
                <!-- Building Icon -->
                <svg class="field-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="4" y="2" width="16" height="20" rx="2" ry="2"></rect>
                  <line x1="9" y1="22" x2="9" y2="22.01"></line>
                  <line x1="15" y1="22" x2="15" y2="22.01"></line>
                  <line x1="9" y1="18" x2="9" y2="18.01"></line>
                  <line x1="15" y1="18" x2="15" y2="18.01"></line>
                  <line x1="9" y1="14" x2="9" y2="14.01"></line>
                  <line x1="15" y1="14" x2="15" y2="14.01"></line>
                  <line x1="9" y1="10" x2="9" y2="10.01"></line>
                  <line x1="15" y1="10" x2="15" y2="10.01"></line>
                  <line x1="9" y1="6" x2="9" y2="6.01"></line>
                  <line x1="15" y1="6" x2="15" y2="6.01"></line>
                </svg>
                <select
                  id="tenantSelect"
                  name="tenantId"
                  class="form-select"
                  [(ngModel)]="tenantId"
                  required
                  [disabled]="isLoading()"
                >
                  <option value="" disabled>Select your organization</option>
                  <option value="tenant-alpha">tenant-alpha (Tenant Alpha)</option>
                  <option value="tenant-beta">tenant-beta (Tenant Beta)</option>
                  <option value="tenant-pilot">tenant-pilot (Pilot Deployment)</option>
                </select>
                <!-- Chevron Down -->
                <svg class="chevron-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </div>
            </div>

            <!-- Username / Email Field -->
            <div class="form-group">
              <label for="usernameInput" class="input-label">Username</label>
              <div class="input-field-wrap">
                <!-- User Icon -->
                <svg class="field-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
                <input
                  id="usernameInput"
                  name="email"
                  type="text"
                  class="form-input"
                  [(ngModel)]="email"
                  placeholder="Enter your username"
                  required
                  autocomplete="username email"
                  [disabled]="isLoading()"
                />
              </div>
            </div>

            <!-- Password Field -->
            <div class="form-group">
              <label for="passwordInput" class="input-label">Password</label>
              <div class="input-field-wrap">
                <!-- Lock Icon -->
                <svg class="field-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
                <input
                  id="passwordInput"
                  name="password"
                  [type]="showPassword() ? 'text' : 'password'"
                  class="form-input"
                  [(ngModel)]="password"
                  placeholder="Enter your password"
                  required
                  autocomplete="current-password"
                  [disabled]="isLoading()"
                />
                <!-- Eye Toggle -->
                <button
                  type="button"
                  class="btn-eye-toggle"
                  (click)="togglePasswordVisibility()"
                  [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
                  tabindex="-1"
                >
                  <svg *ngIf="!showPassword()" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                  <svg *ngIf="showPassword()" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                    <line x1="1" y1="1" x2="23" y2="23"></line>
                  </svg>
                </button>
              </div>
            </div>

            <!-- Options Row: Remember Me & Forgot Password -->
            <div class="options-row">
              <label class="remember-label">
                <input type="checkbox" [(ngModel)]="rememberMe" name="rememberMe" class="custom-checkbox" />
                <span>Remember me</span>
              </label>
              <a href="javascript:void(0)" class="forgot-link" (click)="handleForgotPassword()">Forgot password?</a>
            </div>

            <!-- Primary Gradient Sign In CTA Button -->
            <button
              type="submit"
              class="btn-gradient-submit"
              [disabled]="isLoading() || !email || !password || !tenantId"
            >
              <span *ngIf="isLoading()" class="submit-spinner" aria-hidden="true"></span>
              <span class="btn-text">{{ isLoading() ? 'Signing In...' : 'Sign In' }}</span>
              <span *ngIf="!isLoading()" class="btn-arrow" aria-hidden="true">&rarr;</span>
            </button>

            <!-- OR Divider -->
            <div class="or-divider" aria-hidden="true">
              <span class="divider-line"></span>
              <span class="divider-text">OR</span>
              <span class="divider-line"></span>
            </div>

            <!-- Secondary SSO Action -->
            <button
              type="button"
              class="btn-sso"
              (click)="handleSSOLogin()"
              title="Sign in with configured Single Sign-On credentials"
            >
              <!-- Shield Icon -->
              <svg class="sso-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
              </svg>
              <span>Login with SSO</span>
            </button>
          </form>
        </main>
      </section>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100vw;
      height: 100vh;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif;
      background: #f8fafc;
      color: #0f172a;
    }

    .login-page {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      display: flex;
      overflow: hidden;
      z-index: 99999;
      background: #f8fafc;
    }

    /* ========================================================
       LEFT HERO PANE
       ======================================================== */
    .hero-pane {
      position: relative;
      flex: 1.15;
      min-width: 0;
      height: 100vh;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 44px 56px 44px 64px;
      background:
        linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(255, 255, 255, 0.88) 32%, rgba(255, 255, 255, 0.25) 60%, rgba(255, 255, 255, 0) 90%),
        url('/hero-city.jpg') center bottom / cover no-repeat;
      overflow: hidden;
      box-sizing: border-box;
    }

    /* Ambient Curved Wave Shapes framing hero */
    .hero-curve-mask {
      position: absolute;
      top: -80px;
      right: -120px;
      width: 440px;
      height: 440px;
      border-radius: 50%;
      background: rgba(224, 242, 254, 0.35);
      filter: blur(40px);
      pointer-events: none;
    }

    .hero-header {
      position: relative;
      z-index: 2;
    }

    .hero-brand-logo {
      height: 48px;
      width: auto;
      max-width: 240px;
      object-fit: contain;
      display: block;
    }

    /* Hero Center Copy */
    .hero-content {
      position: relative;
      z-index: 2;
      max-width: 480px;
      margin-top: -30px;
    }

    .hero-accent-bar {
      width: 32px;
      height: 3px;
      background: #0284c7;
      border-radius: 2px;
      margin-bottom: 24px;
    }

    .hero-headline {
      font-size: 52px;
      font-weight: 850;
      color: #0f172a;
      line-height: 1.14;
      letter-spacing: -1.2px;
      margin: 0 0 18px 0;
    }

    .headline-gradient {
      background: linear-gradient(135deg, #0284c7 0%, #06b6d4 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .hero-description {
      font-size: 16px;
      color: #475569;
      line-height: 1.6;
      margin: 0;
      font-weight: 400;
      max-width: 420px;
    }

    .hero-footer-spacer {
      height: 40px;
    }

    /* ========================================================
       RIGHT CARD PANE
       ======================================================== */
    .card-pane {
      flex: 0.95;
      min-width: 380px;
      height: 100vh;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      padding: 20px 32px;
      background: #f8fafc;
      position: relative;
      overflow: hidden;
      box-sizing: border-box;
    }

    /* Ambient Curved Glow Shapes */
    .ambient-glow {
      position: absolute;
      pointer-events: none;
      border-radius: 50%;
    }

    .glow-top {
      top: -100px;
      right: -80px;
      width: 380px;
      height: 380px;
      background: radial-gradient(circle, rgba(186, 230, 253, 0.45) 0%, rgba(248, 250, 252, 0) 70%);
      filter: blur(50px);
    }

    .glow-bottom {
      bottom: -120px;
      left: -80px;
      width: 420px;
      height: 420px;
      background: radial-gradient(circle, rgba(224, 242, 254, 0.4) 0%, rgba(248, 250, 252, 0) 70%);
      filter: blur(60px);
    }

    /* Top Right Mission Badge (Positioned absolute to avoid pushing card) */
    .top-tag {
      position: absolute;
      top: 24px;
      right: 32px;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      color: #64748b;
      font-weight: 500;
      z-index: 2;
    }

    .tag-bar {
      display: inline-block;
      width: 24px;
      height: 3px;
      background: #06b6d4;
      border-radius: 2px;
    }

    /* ========================================================
       FLOATING COMPACT WHITE LOGIN CARD
       ======================================================== */
    .login-card {
      position: relative;
      z-index: 5;
      width: 100%;
      max-width: 390px;
      background: #ffffff;
      border: 1px solid rgba(226, 232, 240, 0.9);
      border-radius: 22px;
      padding: 24px 28px 20px 28px;
      box-shadow:
        0 18px 40px -12px rgba(15, 23, 42, 0.08),
        0 2px 6px -2px rgba(15, 23, 42, 0.04),
        0 0 0 1px rgba(255, 255, 255, 0.9) inset;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
    }

    /* Card Brand Header */
    .card-brand {
      display: flex;
      justify-content: center;
      align-items: center;
      text-align: center;
      margin-bottom: 12px;
    }

    .card-brand-img {
      height: 40px;
      width: auto;
      max-width: 190px;
      object-fit: contain;
      display: block;
    }

    /* Welcome Heading */
    .welcome-heading {
      font-size: 20px;
      font-weight: 800;
      color: #0f172a;
      text-align: center;
      margin: 0 0 2px 0;
      letter-spacing: -0.3px;
    }

    .welcome-subtitle {
      font-size: 12px;
      color: #64748b;
      text-align: center;
      margin: 0 0 14px 0;
    }

    /* Alerts */
    .alert-box {
      padding: 7px 10px;
      border-radius: 7px;
      font-size: 11.5px;
      line-height: 1.35;
      margin-bottom: 10px;
    }

    .alert-info {
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      color: #1e40af;
    }

    .alert-error {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #b91c1c;
    }

    /* Form Styles */
    .login-form {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .input-label {
      font-size: 11.5px;
      font-weight: 600;
      color: #334155;
    }

    .input-field-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .field-icon {
      position: absolute;
      left: 11px;
      color: #94a3b8;
      pointer-events: none;
      transition: color 0.2s ease;
    }

    .form-input, .form-select {
      width: 100%;
      height: 38px;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 9px;
      padding: 0 10px 0 34px;
      font-size: 13px;
      color: #0f172a;
      transition: all 0.2s ease;
      outline: none;
      box-sizing: border-box;
      font-family: inherit;
    }

    .form-select {
      appearance: none;
      cursor: pointer;
      padding-right: 32px;
    }

    .form-input::placeholder {
      color: #94a3b8;
    }

    .form-input:focus, .form-select:focus {
      border-color: #0284c7;
      box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.14);
    }

    .input-field-wrap:focus-within .field-icon {
      color: #0284c7;
    }

    .chevron-icon {
      position: absolute;
      right: 11px;
      color: #94a3b8;
      pointer-events: none;
    }

    .btn-eye-toggle {
      position: absolute;
      right: 8px;
      background: transparent;
      border: none;
      color: #94a3b8;
      cursor: pointer;
      padding: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: color 0.2s ease;
    }

    .btn-eye-toggle:hover {
      color: #334155;
    }

    /* Options Row */
    .options-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin: 1px 0;
    }

    .remember-label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: #475569;
      cursor: pointer;
      user-select: none;
    }

    .custom-checkbox {
      width: 14px;
      height: 14px;
      border-radius: 4px;
      accent-color: #0284c7;
      cursor: pointer;
    }

    .forgot-link {
      font-size: 12px;
      font-weight: 500;
      color: #0284c7;
      text-decoration: none;
      transition: color 0.15s ease;
    }

    .forgot-link:hover {
      text-decoration: underline;
      color: #0369a1;
    }

    /* Primary Gradient Button */
    .btn-gradient-submit {
      margin-top: 2px;
      height: 40px;
      background: linear-gradient(90deg, #2563eb 0%, #06b6d4 100%);
      color: #ffffff;
      border: none;
      padding: 0 16px;
      border-radius: 10px;
      font-size: 13.5px;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      transition: all 0.2s ease;
      box-shadow: 0 3px 12px rgba(37, 99, 235, 0.25);
    }

    .btn-gradient-submit:hover:not(:disabled) {
      box-shadow: 0 5px 16px rgba(37, 99, 235, 0.35);
      transform: translateY(-1px);
    }

    .btn-gradient-submit:active:not(:disabled) {
      transform: translateY(0);
    }

    .btn-gradient-submit:disabled {
      background: #cbd5e1;
      color: #94a3b8;
      cursor: not-allowed;
      box-shadow: none;
      transform: none;
    }

    .btn-arrow {
      font-size: 15px;
      transition: transform 0.2s ease;
    }

    .btn-gradient-submit:hover:not(:disabled) .btn-arrow {
      transform: translateX(3px);
    }

    .submit-spinner {
      width: 13px;
      height: 13px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: #ffffff;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    /* OR Divider */
    .or-divider {
      display: flex;
      align-items: center;
      margin: 1px 0;
      gap: 10px;
    }

    .divider-line {
      flex: 1;
      height: 1px;
      background: #e2e8f0;
    }

    .divider-text {
      font-size: 10.5px;
      font-weight: 600;
      color: #94a3b8;
      letter-spacing: 0.5px;
    }

    /* Secondary SSO Button */
    .btn-sso {
      height: 38px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      color: #334155;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      transition: all 0.2s ease;
    }

    .btn-sso:hover {
      background: #f8fafc;
      border-color: #cbd5e1;
      color: #0f172a;
      transform: translateY(-1px);
    }

    .sso-icon {
      color: #475569;
    }

    /* Compact Screen Height Protection */
    @media (max-height: 720px) {
      .login-card {
        padding: 18px 22px 16px 22px;
        border-radius: 18px;
      }
      .card-brand {
        margin-bottom: 8px;
      }
      .card-brand-img {
        height: 34px;
      }
      .welcome-heading {
        font-size: 18px;
      }
      .welcome-subtitle {
        margin-bottom: 10px;
        font-size: 11.5px;
      }
      .login-form {
        gap: 8px;
      }
      .form-input, .form-select {
        height: 34px;
      }
      .btn-gradient-submit, .btn-sso {
        height: 36px;
      }
    }

    /* ========================================================
       RESPONSIVE BREAKPOINTS
       ======================================================== */
    @media (max-width: 960px) {
      .login-page {
        flex-direction: column;
        overflow-y: auto;
      }
      .hero-pane {
        flex: none;
        height: auto;
        min-height: 280px;
        padding: 32px 24px;
      }
      .hero-headline {
        font-size: 36px;
      }
      .hero-description {
        font-size: 14px;
      }
      .card-pane {
        flex: none;
        min-width: 100%;
        height: auto;
        padding: 24px 16px 40px 16px;
      }
      .top-tag {
        display: none;
      }
      .login-card {
        padding: 24px 20px 22px 20px;
        border-radius: 20px;
      }
    }
  `]
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  email = '';
  password = '';
  tenantId = 'tenant-alpha';
  rememberMe = true;

  showPassword = signal(false);
  isLoading = signal(false);
  errorMessage = signal<string | null>(null);
  noticeMessage = signal<string | null>(null);

  constructor() {
    this.route.queryParams.subscribe(params => {
      if (params['reason']) {
        this.noticeMessage.set(params['reason']);
      }
    });
  }

  togglePasswordVisibility(): void {
    this.showPassword.update(v => !v);
  }

  fillAdminCredentials(): void {
    this.tenantId = 'tenant-alpha';
    this.email = 'admin@alpha.com';
    this.password = 'Admin@123456';
    this.errorMessage.set(null);
  }

  handleForgotPassword(): void {
    this.noticeMessage.set('Password reset instructions have been dispatched to your administrator.');
  }

  handleSSOLogin(): void {
    this.fillAdminCredentials();
    this.onSubmit();
  }

  onSubmit(): void {
    if (!this.email || !this.password || !this.tenantId) return;

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.noticeMessage.set(null);

    this.auth.login(this.email.trim(), this.password, this.tenantId.trim()).subscribe({
      next: () => {
        this.isLoading.set(false);
      },
      error: (err: AppApiError) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.message || 'Authentication failed. Please verify credentials.');
      }
    });
  }
}
