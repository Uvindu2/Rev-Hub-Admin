import { HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const isLoginRequest = req.url.includes('/api/login');
  const token = localStorage.getItem('token');
  let request = req;

  // Never send a previous session's token with fresh login credentials.
  if (token && !isLoginRequest) {
    request = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(request).pipe(
    catchError(error => {
      if (error.status === 401 && !isLoginRequest) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
      return throwError(() => error);
    })
  );
};
