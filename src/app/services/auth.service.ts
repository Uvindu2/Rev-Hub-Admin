import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private loginUrl = `${environment.apiUrl}/api/login`;

  constructor(private http: HttpClient) {}

  login(username: string, password: string) {
    return this.http.post<any>(this.loginUrl, { username, password }).pipe(
      tap(response => {
        if (response && response.token) {
          localStorage.setItem('token', response.token);
          localStorage.setItem('user', JSON.stringify(response));
        }
      })
    );
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  getToken(): string | null {
    const token = localStorage.getItem('token');
    if (!token) return null;

    // JWTs carry their expiry in the payload. Remove an expired session before
    // the router or HTTP interceptor can keep reusing it.
    const payload = token.split('.')[1];
    if (payload) {
      try {
        const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
        const claims = JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')));
        if (typeof claims.exp === 'number' && claims.exp * 1000 <= Date.now()) {
          this.logout();
          return null;
        }
      } catch {
        // Opaque or non-standard tokens are validated by the API (401).
      }
    }

    return token;
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  getCurrentUsername(): string {
    const userJson = localStorage.getItem('user');
    if (!userJson) {
      return '';
    }
    try {
      const user = JSON.parse(userJson);
      // Adjust 'username' if your backend returns a different property name (e.g., userName, email)
      return user.username || '';
    } catch (error) {
      console.error('Failed to parse user data from localStorage', error);
      return '';
    }
  }

  getCurrentUser(): any | null {
    const userJson = localStorage.getItem('user');
    if (!userJson) {
      return null;
    }
    try {
      const user = JSON.parse(userJson);
      // Adjust 'username' if your backend returns a different property name (e.g., userName, email)
      return user;
    } catch (error) {
      console.error('Failed to parse user data from localStorage', error);
      return null;
    }
  }
}
