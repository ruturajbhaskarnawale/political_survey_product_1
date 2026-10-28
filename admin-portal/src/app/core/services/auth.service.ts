import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { LoginResponse } from '../models/models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://127.0.0.1:8000/api/v1';
  
  readonly currentUser = signal<LoginResponse | null>(this.getStoredUser());
  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  readonly userRole = computed(() => this.currentUser()?.role || 'surveyor');
  readonly tenantId = computed(() => this.currentUser()?.tenant_id || 'tenant-alpha');

  constructor(private http: HttpClient) {}

  login(email: string, password: string, tenantId: string = 'tenant-alpha'): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/auth/login`, {
      email,
      password,
      tenant_id: tenantId
    }).pipe(
      tap(res => {
        sessionStorage.setItem('auth_token', res.access_token);
        sessionStorage.setItem('auth_user', JSON.stringify(res));
        this.currentUser.set(res);
      })
    );
  }

  logout(): void {
    sessionStorage.removeItem('auth_token');
    sessionStorage.removeItem('auth_user');
    this.currentUser.set(null);
  }

  getToken(): string | null {
    return sessionStorage.getItem('auth_token');
  }

  private getStoredUser(): LoginResponse | null {
    const raw = sessionStorage.getItem('auth_user');
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
}

