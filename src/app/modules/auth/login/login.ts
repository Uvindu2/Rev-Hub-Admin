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
        this.statusError = err.error?.message || err.error?.data || 'Connection refused by server engine.';
        this.cdRef.detectChanges();
       // this.notificationService.show(this.statusError, 'error');
      },
    });
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }
}
