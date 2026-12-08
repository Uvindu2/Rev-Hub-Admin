import { ChangeDetectionStrategy, Component, OnDestroy, OnInit } from '@angular/core';
import { NgIf } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faBars, faBox, faCar, faChartLine, faChevronDown, faClipboardList,
  faFileLines, faGauge, faLock, faRightFromBracket, faUser, faUserGroup, faWrench, faXRay, faXmark
} from '@fortawesome/free-solid-svg-icons';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [FontAwesomeModule, RouterOutlet, RouterLinkActive, RouterLink, NgIf]
})
export class Dashboard implements OnInit, OnDestroy {
  faDashboard = faGauge;
  faXRay = faXRay;
  faFileLines = faFileLines;
  faUsers = faUserGroup;
  faWrench = faWrench;
  faCar = faCar;
  faReports = faChartLine;
  faChevronDown = faChevronDown;
  faUser = faUser;
  faProfileMenu = faUser;
  faPasswordMenu = faLock;
  faLogoutMenu = faRightFromBracket;
  faBars = faBars;
  faBox = faBox;
  faClipboardList = faClipboardList;
  faClose = faXmark;

  isSidebarCollapsed = typeof window !== 'undefined' && window.innerWidth <= 768;
  isDropdownOpen = false;
  selectedMenuItem = '';
  currentTitle = 'Dashboard';
  currentUsername = 'Admin';
  private routerSubscription?: Subscription;
  private dropdownCloseTimer?: ReturnType<typeof setTimeout>;

  pageTitles: Record<string, string> = {
    overview: 'Dashboard',
    'job-cards': 'JOB CARDS',
    invoices: 'INVOICES',
    customers: 'CUSTOMERS',
    technicians: 'TECHNICIANS',
    vehicles: 'VEHICLES',
    items: 'ITEMS',
    users: 'USERS',
    'labor-activities': 'LABOR ACTIVITIES',
    profile: 'MY PROFILE'
  };

  constructor(private authService: AuthService, private router: Router) {}

  ngOnInit(): void {
    this.currentUsername = this.authService.getCurrentUsername() || 'Admin';
    this.routerSubscription = this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd)
    ).subscribe(event => this.updatePageTitle(event.urlAfterRedirects));

    this.updatePageTitle(this.router.url);
  }

  private updatePageTitle(url: string): void {
    if (url.includes('/dashboard/job-cards/new')) {
      this.currentTitle = 'JOB CARDS';
      return;
    }

    if (url.includes('/dashboard/job-cards/edit/')) {
      this.currentTitle = 'JOB CARDS';
      return;
    }

    if (url.includes('/dashboard/items/new')) {
      this.currentTitle = 'ITEMS';
      return;
    }

    if (url.includes('/dashboard/labor-activities/new')) {
      this.currentTitle = 'LABOR ACTIVITIES';
      return;
    }

    if (url.includes('/dashboard/users/new')) {
      this.currentTitle = 'USERS';
      return;
    }
    if (url.includes('/dashboard/users/view/')) {
      this.currentTitle = 'USERS';
      return;
    }

    if (url.includes('/dashboard/users/edit/')) {
      this.currentTitle = 'USERS';
      return;
    }

    if (url.includes('/dashboard/invoices/new')) {
      this.currentTitle = 'INVOICES';
      return;
    }

    if (url.includes('/dashboard/invoices/edit/')) {
      this.currentTitle = 'INVOICES';
      return;
    }

    if (url.includes('/dashboard/customers/edit/')) {
      this.currentTitle = 'CUSTOMERS';
      return;
    }

    if (url.includes('/dashboard/customers/view/')) {
      this.currentTitle = 'CUSTOMERS';
      return;
    }

    if (url.includes('/dashboard/invoices/print')) {
      this.currentTitle = 'Invoice Print Preview';
      return;
    }

    if (url.includes('/dashboard/job-cards/print')) {
      this.currentTitle = 'Job Card Print Preview';
      return;
    }

    if (url.includes('/dashboard/pdf-preview')) {
      this.currentTitle = 'Print Preview';
      return;
    }

    const segments = url.split('/');
    const lastSegment = segments[segments.length - 1];
    this.currentTitle = this.pageTitles[lastSegment] || 'Dashboard';
  }

  get pageTitle(): string {
    return this.currentTitle;
  }

  toggleSidebar(): void {
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
  }

  closeSidebar(): void {
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      this.isSidebarCollapsed = true;
    }
  }

  toggleDropdown(): void {
    this.isDropdownOpen = !this.isDropdownOpen;
  }

  closeDropdown(): void {
    if (this.dropdownCloseTimer) {
      clearTimeout(this.dropdownCloseTimer);
      this.dropdownCloseTimer = undefined;
    }
    this.isDropdownOpen = false;
    this.selectedMenuItem = '';
  }

  selectDropdownItem(item: 'profile' | 'password'): void {
    this.selectedMenuItem = item;
    if (this.dropdownCloseTimer) clearTimeout(this.dropdownCloseTimer);
    this.dropdownCloseTimer = setTimeout(() => this.closeDropdown(), 220);
  }

  openProfile(): void {
    this.closeDropdown();
    this.router.navigate(['/dashboard/profile']);
  }

  logout(): void {
    this.selectedMenuItem = 'logout';
    if (this.dropdownCloseTimer) clearTimeout(this.dropdownCloseTimer);
    this.dropdownCloseTimer = setTimeout(() => {
      this.closeDropdown();
      this.authService.logout();
      this.router.navigate(['/login']);
    }, 180);
  }

  ngOnDestroy(): void {
    if (this.dropdownCloseTimer) clearTimeout(this.dropdownCloseTimer);
    this.routerSubscription?.unsubscribe();
  }
}
