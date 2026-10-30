import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { AppComponent } from './app.component';
import { AuthService } from './core/auth/auth.service';
import { ThemeService } from './core/services/theme.service';

describe('AppComponent', () => {
  let authService: AuthService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        ThemeService
      ]
    }).compileComponents();

    authService = TestBed.inject(AuthService);
  });

  it('should create the AppComponent', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should not display topbar when unauthenticated', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.topbar')).toBeNull();
  });

  it('should display topbar and brand when authenticated', () => {
    authService.currentUser.set({
      access_token: 'fake-token',
      refresh_token: 'fake-refresh',
      token_type: 'bearer',
      user_id: 'usr-1',
      tenant_id: 'tenant-test',
      role: 'supervisor',
      full_name: 'Test Supervisor'
    });
    sessionStorage.setItem('auth_token', 'fake-token');

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('.topbar')).toBeTruthy();
    expect(compiled.querySelector('.brand-title')?.textContent).toContain('Command Console');
    expect(compiled.querySelector('.tenant-badge')?.textContent).toContain('tenant-test');
    expect(compiled.querySelector('.role-tag')?.textContent).toContain('SUPERVISOR');
  });

  it('should trigger logout when Sign Out button is clicked', () => {
    spyOn(authService, 'logout');
    authService.currentUser.set({
      access_token: 'fake-token',
      refresh_token: 'fake-refresh',
      token_type: 'bearer',
      user_id: 'usr-1',
      tenant_id: 'tenant-test',
      role: 'admin',
      full_name: 'Test Admin'
    });
    sessionStorage.setItem('auth_token', 'fake-token');

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const logoutBtn = fixture.nativeElement.querySelector('.btn-signout') as HTMLButtonElement;
    expect(logoutBtn).toBeTruthy();
    logoutBtn.click();
    expect(authService.logout).toHaveBeenCalled();
  });
});
