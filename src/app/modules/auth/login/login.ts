import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { NotificationService } from '../../../services/notificationService';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly rememberedUsernameKey = 'rememberedUsername';
  loginForm: FormGroup;
  statusError = '';

  showPassword: boolean = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private notificationService: NotificationService,
    private router: Router,
    private cdRef: ChangeDetectorRef
  ) {
    this.loginForm = this.fb.group({
      username: ['', [Validators.required]],
      password: ['', [Validators.required]],
      rememberMe: [false],
    });

    const rememberedUsername = localStorage.getItem(this.rememberedUsernameKey);
    if (rememberedUsername) {
      this.loginForm.patchValue({ username: rememberedUsername, rememberMe: true });
    }
  }

  onLoginSubmit(): void {
    if (this.loginForm.invalid) {
      this.statusError = 'Please fill out all dashboard access credentials.';
      return;
    }

    const { username, password, rememberMe } = this.loginForm.value;

    if (rememberMe) {
      localStorage.setItem(this.rememberedUsernameKey, username);
    } else {
      localStorage.removeItem(this.rememberedUsernameKey);
    }

    this.authService.login(username, password).subscribe({
      next: () => {
        // Absolute routing path
        this.router.navigate(['/dashboard/overview']);
      },
      error: (err) => {
        console.log(err);
        const backendMessage = typeof err.error === 'string'
          ? err.error
          : err.error?.message || err.error?.data || err.error?.error || '';
        if (err.status === 401 && /jwt.*(expired|invalid)|(expired|invalid).*jwt/i.test(backendMessage)) {
          this.authService.logout();
          this.statusError = 'Your session has expired or is invalid. Please log in again.';
        } else {
          this.statusError = backendMessage || 'Unable to connect to the server. Please try again.';
        }
        this.cdRef.detectChanges();
       // this.notificationService.show(this.statusError, 'error');
      },
    });
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }
}
