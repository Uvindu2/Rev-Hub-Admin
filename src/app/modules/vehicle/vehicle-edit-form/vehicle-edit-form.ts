import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';

import { AddCustomerForm } from '../../customer/add-customer-form/add-customer-form';
import { VehicleResponseProjection } from '../../../dto/response/VehicleResponseProjection';
import { CustomerResponseProjection } from '../../../dto/response/CustomerResponseProjection';
import { VehicleMakeResponseDTO } from '../../../dto/response/VehicleMakeResponseDTO';
import { VehicleModelResponseDTO } from '../../../dto/response/VehicleModelResponseDTO';
import { AdminService } from '../../../services/admin.service';
import { NotificationService } from '../../../services/notificationService';
import { SearchDropdown } from '../../../shared/components/search-dropdown/search-dropdown';
import { Dropdown } from '../../../shared/components/dropdown/dropdown';

@Component({
  selector: 'app-vehicle-edit-form',
  standalone: true,
  imports: [CommonModule, AddCustomerForm, ReactiveFormsModule, SearchDropdown, Dropdown],
  templateUrl: './vehicle-edit-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './vehicle-edit-form.css'
})
export class VehicleEditFormComponent implements OnInit {

  vehicleForm!: FormGroup;
  vehicle?: VehicleResponseProjection;

  currentCustomer: CustomerResponseProjection | null = null;

  makeList: VehicleMakeResponseDTO[] = [];
  modelList: VehicleModelResponseDTO[] = [];
  yearList: number[] = [];
  vehicleColourList: string[] = [
    'Black', 'White', 'Silver', 'Grey', 'Red', 'Blue', 'Green', 'Brown', 'Beige', 'Gold',
    'Orange', 'Yellow', 'Purple', 'Maroon', 'Other'
  ];

  showCustomerPopup = false;
  isSubmitting = false;
  isLoading = false;
  isEditMode = false;

  private makesLoaded = false;
  private suppressModelReset = false;

  constructor(
    private readonly fb: FormBuilder,
    private readonly cdr: ChangeDetectorRef,
    private readonly adminService: AdminService,
    private readonly notificationService: NotificationService,
    private readonly route: ActivatedRoute,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.generateVehicleYearOptions();
    this.setupFormListeners();

    const vehicleId = Number(this.route.snapshot.paramMap.get('id'));
    const mode = history.state?.['mode'];

    this.isEditMode = mode === 'edit';

    if (!vehicleId) {
      this.onBack();
      return;
    }

    this.loadVehicleMakeList();
    this.loadVehicle(vehicleId);
  }

  private initForm(): void {
    this.vehicleForm = this.fb.group({
      vehicleRegNo: [{ value: '', disabled: true }, Validators.required],
      vehicleVinNo: [{ value: 'N/A', disabled: true }],
      make: ['', Validators.required],
      model: ['', Validators.required],
      year: ['', Validators.required],
      colour: [''],
      customerId: [null]
    });

    this.updateFormMode();
  }

  private formatVehicleVinNo(vinNo?: string | null): string {
    const trimmed = vinNo?.trim();
    return trimmed ? trimmed : 'N/A';
  }

  private generateVehicleYearOptions(): void {
    const currentYear = new Date().getFullYear();
    this.yearList = Array.from({ length: currentYear - 1980 + 1 }, (_, index) => currentYear - index);
  }

  private setupFormListeners(): void {
    this.vehicleForm.get('make')?.valueChanges.subscribe(makeId => {
      if (this.suppressModelReset) {
        return;
      }

      this.modelList = [];
      this.vehicleForm.get('model')?.reset(null, { emitEvent: false });

      if (makeId) {
        this.loadVehicleModelsByMakeId(Number(makeId));
      }

      this.cdr.markForCheck();
    });
  }

  private loadVehicleMakeList(): void {
    this.adminService.getVehicleMakeList().subscribe({
      next: (res: any) => {
        this.makeList = res?.data || [];
        this.makesLoaded = true;

        if (this.makeList.length === 0) {
          this.notificationService.show('No vehicle makes found.', 'error');
        }

        if (this.vehicle) {
          this.patchVehicleDropdownValues();
        }

        this.cdr.markForCheck();
      },
      error: (err: any) => {
        console.error('Failed to load vehicle makes:', err);

        const serverErrorMessage =
          err.error?.response ||
          'Please try again later. If not, please contact System Administrator.';

        this.notificationService.show('Error: ' + serverErrorMessage, 'error');
        this.cdr.markForCheck();
      }
    });
  }

  private loadVehicleModelsByMakeId(
    makeId: number,
    selectedModelName?: string
  ): void {
    this.adminService.getVehicleModelListByMakeId(makeId).subscribe({
      next: (res: any) => {
        this.modelList = res?.data || [];

        if (this.modelList.length === 0) {
          this.notificationService.show('No vehicle models found for the selected make.', 'error');
        }

        // Bind model list to the dropdown first, then set the selected model id.
        this.cdr.detectChanges();

        if (selectedModelName) {
          const selectedModel = this.modelList.find(
            model => model.name?.toLowerCase() === selectedModelName.toLowerCase()
          );

          this.vehicleForm.patchValue({
            model: selectedModel?.id ?? null
          }, { emitEvent: false });
        }

        this.cdr.markForCheck();
      },
      error: (err: any) => {
        console.error('Failed to load vehicle models:', err);

        this.modelList = [];

        const serverErrorMessage =
          err.error?.response ||
          'Please try again later. If not, please contact System Administrator.';

        this.notificationService.show('Error: ' + serverErrorMessage, 'error');
        this.cdr.markForCheck();
      }
    });
  }

  private ensureColourInList(colour?: string | null): void {
    const trimmed = colour?.trim();
    if (!trimmed) {
      return;
    }

    const exists = this.vehicleColourList.some(
      item => item.toLowerCase() === trimmed.toLowerCase()
    );

    if (!exists) {
      this.vehicleColourList = [trimmed, ...this.vehicleColourList];
    }
  }

  private patchVehicleDropdownValues(): void {
    if (!this.vehicle || !this.makesLoaded) {
      return;
    }

    const vehicleMakeName = this.vehicle.vehicleMake || '';
    const vehicleModelName = this.vehicle.vehicleModel || '';
    const selectedMake = this.makeList.find(
      make => make.name?.toLowerCase() === vehicleMakeName.toLowerCase()
    );

    this.ensureColourInList(this.vehicle.colour);

    this.suppressModelReset = true;
    this.vehicleForm.patchValue({
      vehicleRegNo: this.vehicle.vehicleRegNo || '',
      vehicleVinNo: this.formatVehicleVinNo(this.vehicle.vehicleVinNo),
      make: selectedMake?.makeId || null,
      year: this.vehicle.vehicleYear ? Number(this.vehicle.vehicleYear) : '',
      colour: this.vehicle.colour || '',
      customerId: this.currentCustomer?.customerId || null,
      model: null
    }, { emitEvent: false });
    this.suppressModelReset = false;

    if (selectedMake?.makeId) {
      this.loadVehicleModelsByMakeId(selectedMake.makeId, vehicleModelName);
    } else {
      this.modelList = [];
    }

    this.updateFormMode();
    this.cdr.markForCheck();
  }

  private loadVehicle(vehicleId: number): void {
    this.isLoading = true;
    this.cdr.markForCheck();

    this.adminService.getVehicleById(vehicleId).pipe(
      finalize(() => {
        this.isLoading = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (response: any) => {
        this.vehicle = response?.data;

        if (!this.vehicle) {
          this.notificationService.show('Vehicle not found.', 'error');
          this.onBack();
          return;
        }

        this.currentCustomer = this.vehicle.customer || null;
        this.patchVehicleDropdownValues();
        this.cdr.markForCheck();
      },

      error: (err: any) => {
        console.error('Failed to load vehicle:', err);

        const errorMessage = err?.error?.message || err?.error?.data || 'Failed to load vehicle.';

        this.notificationService.show(errorMessage, 'error');
        this.onBack();
      }
    });
  }

  private updateFormMode(): void {
    if (!this.vehicleForm) return;

    if (this.isEditMode) {
      this.vehicleForm.get('make')?.enable({ emitEvent: false });
      this.vehicleForm.get('year')?.enable({ emitEvent: false });
      this.vehicleForm.get('model')?.enable({ emitEvent: false });
      this.vehicleForm.get('colour')?.enable({ emitEvent: false });
      this.vehicleForm.get('customerId')?.enable({ emitEvent: false });
      this.vehicleForm.get('vehicleRegNo')?.disable({ emitEvent: false });
      this.vehicleForm.get('vehicleVinNo')?.disable({ emitEvent: false });
    } else {
      this.vehicleForm.disable({ emitEvent: false });
    }
  }

  onCustomerSaved(customer: CustomerResponseProjection): void {
    this.currentCustomer = customer;
    this.vehicleForm.patchValue({ customerId: customer.customerId });
    this.showCustomerPopup = false;
    this.cdr.markForCheck();
  }

  removeCustomer(): void {
    if (!this.isEditMode) return;

    this.currentCustomer = null;
    this.vehicleForm.patchValue({ customerId: null });
    this.cdr.markForCheck();
  }

  isInvalid(controlName: string): boolean {
    const control = this.vehicleForm.get(controlName);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  submitForm(): void {
    if (this.isSubmitting || !this.isEditMode) return;

    if (this.vehicleForm.invalid) {
      this.vehicleForm.markAllAsTouched();
      this.notificationService.show('Please fill out all required fields.', 'error');
      return;
    }

    if (!this.currentCustomer) {
      this.notificationService.show('Please assign a customer.', 'error');
      return;
    }

    const formValue = this.vehicleForm.getRawValue();

    const vehicleMake = this.makeList.find(x => x.makeId === Number(formValue.make));
    if (!vehicleMake) {
      this.notificationService.show('Please select a valid vehicle make.', 'warning');
      return;
    }

    const vehicleModel = this.modelList.find(x => x.id === Number(formValue.model));
    if (!vehicleModel) {
      this.notificationService.show('Please select a valid vehicle model.', 'warning');
      return;
    }

    this.isSubmitting = true;

    const backendPayload = {
      vehicleRegNo: formValue.vehicleRegNo,
      vehicleVinNo: this.formatVehicleVinNo(formValue.vehicleVinNo),
      vehicleMake: vehicleMake.name,
      vehicleModel: vehicleModel.name,
      vehicleYear: formValue.year,
      vehicleMileage: formValue.vehicleMileage,
      colour: formValue.colour,
      otherSpecs: formValue.otherSpecs,
      customerId: this.currentCustomer.customerId || 0,
      customer: this.currentCustomer.customerId ? null : {
        customerName: this.currentCustomer.customerName,
        customerAddress: this.currentCustomer.customerAddress,
        contactNumbers: this.currentCustomer.contactNumber,
        email: this.currentCustomer.email,
        drivingLicenseNumber: this.currentCustomer.drivingLicenseNumber,
        active: true
      }
    };

    this.adminService.modifyVehicle(backendPayload).pipe(
      finalize(() => {
        this.isSubmitting = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: () => {
        this.notificationService.show('Vehicle modified successfully!', 'success');
        this.router.navigate(['/dashboard/vehicles']);
      },

      error: (err: any) => {
        const errorMsg = err?.error?.message || err?.error?.data || 'Failed to modify vehicle.';
        this.notificationService.show(errorMsg, 'error');
        this.cdr.markForCheck();
      }
    });
  }

  onCancelEdit(): void {
    if (!this.vehicle) {
      this.onBack();
      return;
    }

    this.currentCustomer = this.vehicle.customer || null;
    this.isEditMode = false;
    this.patchVehicleDropdownValues();
    this.cdr.markForCheck();
  }

  onBack(): void {
    this.router.navigate(['/dashboard/vehicles']);
  }
}
