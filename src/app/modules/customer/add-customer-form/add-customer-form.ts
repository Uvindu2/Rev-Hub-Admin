import {ChangeDetectorRef, Component, EventEmitter, HostListener, OnDestroy, OnInit, Output} from '@angular/core';
import {FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators} from '@angular/forms';
import {CommonModule} from '@angular/common';
import {AdminService} from '../../../services/admin.service';
import {NotificationService} from '../../../services/notificationService';

@Component({
  selector: 'app-add-customer-form',
  templateUrl: './add-customer-form.html',
  styleUrls: ['./add-customer-form.css'],
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, CommonModule],
})
export class AddCustomerForm implements OnInit, OnDestroy {

  @Output() close = new EventEmitter();
  @Output() customerSaved = new EventEmitter();

  customerAddForm!: FormGroup;
  searchContactNumber: string = '';
  customer: any = null;

  private previousBodyOverflow = '';

  constructor(
    private fb: FormBuilder,
    private adminService: AdminService,
    private readonly cdr: ChangeDetectorRef,
    private readonly notificationService: NotificationService,
  ) {
  }

  ngOnInit(): void {
    this.initForm();
    this.lockBodyScroll();
  }

  ngOnDestroy(): void {
    this.unlockBodyScroll();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.closePopup();
  }

  initForm(): void {
    this.customerAddForm = this.fb.group({
      customerName: [{value: '', disabled: true}, Validators.required],
      contactNumber: [{value: '', disabled: true}, Validators.required],
      email: [{value: '', disabled: true}, [Validators.required, Validators.email]],
      customerAddress: [{value: '', disabled: true}],
    });
  }

  onSearchInput(event: Event): void {
    this.searchContactNumber = (event.target as HTMLInputElement).value;
  }

  onOverlayClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closePopup();
    }
  }

  searchCustomer(): void {
    if (!this.searchContactNumber) {
      this.notificationService.show('Please enter a contact number to search.', 'warning');
      return;
    }

    this.adminService.getCustomerByContactNumber(this.searchContactNumber).subscribe({
      next: (response: any) => {
        if (response && response.data) {
          this.customer = response.data;

          this.customerAddForm.disable();

          this.customerAddForm.patchValue({
            customerName: response.data.customerName,
            contactNumber: response.data.contactNumber,
            email: response.data.email,
            customerAddress: response.data.customerAddress
          });
          this.cdr.markForCheck();
        } else {
          this.handleCustomerNotFound();
        }
      },
      error: (err) => {
        console.error('Customer not found or error occurred:', err);
        const serverErrorMessage =
          err.error?.data || 'Customer not found with this contact number.';
        this.notificationService.show('Error: ' + serverErrorMessage, 'error');
        this.handleCustomerNotFound();
      },
    });
  }

  private handleCustomerNotFound(): void {
    this.customer = null;
    this.customerAddForm.reset();

    this.customerAddForm.enable();

    this.customerAddForm.patchValue({
      contactNumber: this.searchContactNumber
    });
    this.customerAddForm.get('contactNumber')?.disable();

    this.cdr.markForCheck();
  }

  saveCustomer(): void {
    this.customerAddForm.enable();
    if (this.customerAddForm.valid) {
      const payload = {
        customerId: this.customer ? this.customer.customerId : null,
        ...this.customerAddForm.getRawValue()
      };
      this.customerAddForm.disable();
      this.customerSaved.emit(payload);
      this.closePopup();
    } else {
      this.notificationService.show(
        'Please fill out all required customer specification fields.',
        'warning',
      );
      this.customerAddForm.markAllAsTouched();
    }
  }

  closePopup(): void {
    this.unlockBodyScroll();
    this.close.emit();
  }

  isInvalid(controlName: string): boolean {
    const control = this.customerAddForm.get(controlName);
    return !!(control && control.invalid && control.touched);
  }

  private lockBodyScroll(): void {
    this.previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }

  private unlockBodyScroll(): void {
    document.body.style.overflow = this.previousBodyOverflow || '';
  }
}
