import {ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit} from '@angular/core';
import {FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators} from '@angular/forms';
import {CommonModule} from '@angular/common';
import {Router} from '@angular/router';
import {finalize} from 'rxjs';

import {AdminService} from '../../../services/admin.service';
import {NotificationService} from '../../../services/notificationService';
import {VehicleAndCustomerResponseDTO} from '../../../dto/response/VehicleAndCustomerResponseDTO';
import {CustomerResponseProjection} from '../../../dto/response/CustomerResponseProjection';
import {TechnicianNameResponseProjection} from '../../../dto/response/TechnicianNameResponseProjection';
import {LaborActivityNameResponseProjection} from '../../../dto/response/LaborActivityNameResponseProjection';
import {VehicleMakeResponseDTO} from '../../../dto/response/VehicleMakeResponseDTO';
import {VehicleModelResponseDTO} from '../../../dto/response/VehicleModelResponseDTO';

import {MultiSelectDropdown} from '../../../shared/components/multi-select-dropdown/multi-select-dropdown';
import {SearchDropdown} from '../../../shared/components/search-dropdown/search-dropdown';
import {Dropdown} from '../../../shared/components/dropdown/dropdown';
import {PdfPreviewResponse} from '../../../dto/response/PdfPreviewResponse';

@Component({
  selector: 'app-job-card-form',
  templateUrl: './job-card-form.html',
  styleUrls: ['./job-card-form.css'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [ReactiveFormsModule, FormsModule, CommonModule, MultiSelectDropdown, SearchDropdown, Dropdown],
})
export class JobCardForm implements OnInit {
  isLoading = true;
  private initialLoadsRemaining = 3;

  vehicleColourList: string[] = ['Black', 'White', 'Silver', 'Grey', 'Red', 'Blue', 'Green', 'Brown', 'Beige', 'Gold',
    'Orange', 'Yellow', 'Purple', 'Maroon', 'Other'];

  jobCardForm!: FormGroup;

  customer?: CustomerResponseProjection;
  vehicleAndCustomerDTO?: VehicleAndCustomerResponseDTO;

  makeList: VehicleMakeResponseDTO[] = [];
  modelList: VehicleModelResponseDTO[] = [];
  yearList: number[] = [];
  vehicleRegStatusOptions = [
    { value: 'registered', label: 'Registered Vehicle' },
    { value: 'unregistered', label: 'Unregistered Vehicle' },
    { value: 'unregVinUnknown', label: 'Unregistered Vehicle (VIN Unknown)' },
  ];
  countryDialCodeOptions = [
    { country: 'Australia', code: '+61' }, { country: 'United States', code: '+1' },
    { country: 'Canada', code: '+1' }, { country: 'United Kingdom', code: '+44' },
    { country: 'India', code: '+91' }, { country: 'Sri Lanka', code: '+94' },
    { country: 'New Zealand', code: '+64' }, { country: 'United Arab Emirates', code: '+971' },
    { country: 'Saudi Arabia', code: '+966' }, { country: 'Singapore', code: '+65' },
    { country: 'Malaysia', code: '+60' }, { country: 'Pakistan', code: '+92' },
    { country: 'Bangladesh', code: '+880' }, { country: 'South Africa', code: '+27' },
    { country: 'Germany', code: '+49' }, { country: 'France', code: '+33' },
    { country: 'Italy', code: '+39' }, { country: 'Spain', code: '+34' },
    { country: 'Netherlands', code: '+31' }, { country: 'Japan', code: '+81' },
    { country: 'China', code: '+86' }, { country: 'Philippines', code: '+63' },
    { country: 'Indonesia', code: '+62' }, { country: 'Thailand', code: '+66' },
    { country: 'Ireland', code: '+353' }, { country: 'Brazil', code: '+55' },
    { country: 'Mexico', code: '+52' }, { country: 'Turkey', code: '+90' },
    { country: 'Qatar', code: '+974' }, { country: 'Kuwait', code: '+965' },
  ];

  isExistingVehicle = true;
  isExistingCustomer = true;

  hasSearchedVehicle = false;
  hasSearchedCustomer = false;

  vehicleNotFound = false;
  vehicleFound = false;
  customerNotFound = false;
  customerFound = false;

  isSubmitting = false;
  isSearchingRegVehicle = false;
  isSearchingUnRegVehicle = false;
  isSearchingCustomer = false;

  technicianNameProjection: TechnicianNameResponseProjection[] = [];
  laborActivityNameProjection: LaborActivityNameResponseProjection[] = [];

  constructor(private readonly fb: FormBuilder, private readonly adminService: AdminService, private readonly notificationService: NotificationService, private readonly cdr: ChangeDetectorRef, private readonly router: Router) {
  }

  ngOnInit(): void {
    this.isLoading = true;
    this.initialLoadsRemaining = 3;

    this.initForm();
    this.updateVehicleDropdownState();
    this.updateCustomerState();
    this.generateVehicleYearOptions();
    this.setupFormListeners();

    this.loadItemNames();
    this.loadTechnicianNames();
    this.loadVehicleMakeList();
  }

  private finishInitialLoad(): void {
    this.initialLoadsRemaining--;

    if (this.initialLoadsRemaining <= 0) {
      this.isLoading = false;
    }

    this.cdr.markForCheck();
  }

  generateVehicleYearOptions(): void {
    const currentYear = new Date().getFullYear();
    this.yearList = Array.from({length: currentYear - 1980 + 1}, (_, index) => currentYear - index);
  }

  get isUnregistered(): boolean {
    return this.jobCardForm.get('vehicleRegStatus')?.value === 'unregistered';
  }

  get isRegistered(): boolean {
    return this.jobCardForm.get('vehicleRegStatus')?.value === 'registered';
  }

  get isUnregisteredVinUnknown(): boolean {
    return this.jobCardForm.get('vehicleRegStatus')?.value === 'unregVinUnknown';
  }

  get repairLaborActivitiesSelectedControl(): FormControl {
    return this.jobCardForm?.get('laborActivitiesSelected') as FormControl;
  }

  get assignedTechniciansSelectedControl(): FormControl {
    return this.jobCardForm?.get('assignedTechniciansSelected') as FormControl;
  }

  initForm(): void {
    this.jobCardForm = this.fb.group({
      vehicleRegStatus: ['registered'],
      vehicleSearch: ['', Validators.required],
      unRegVehicleSearch: [''],
      customerSearchCountry: ['Australia', Validators.required],
      customerSearch: ['', [Validators.required, Validators.pattern(/^[0-9]{4,14}$/)]],
      entryMode: ['new'],

      vehicleRegNo: ['N/A', Validators.required],
      vehicleVinNo: ['N/A', Validators.required],
      make: ['', Validators.required],
      model: ['', Validators.required],
      year: ['', Validators.required],
      colour: [''],
      otherSpecs: [''],

      customerName: ['', Validators.required],
      contactNumber: [{ value: '', disabled: true }, Validators.required],
      email: ['', [Validators.required, Validators.email]],
      drivingLicenseNumber: [''],
      vehicleBroughtBy:['', Validators.required],
      broughtByCountry: ['Australia', Validators.required],
      broughtByPhoneNumber: ['', [Validators.required, Validators.pattern(/^[0-9]{4,14}$/)]],
      laborActivitiesSelected: [[], Validators.required],
      assignedTechniciansSelected: [[], Validators.required],
      currentMileage: ['', [Validators.required, Validators.pattern(/^[0-9]+$/)]],
      complaint: ['', Validators.required],
    });
  }

  loadTechnicianNames(): void {
    this.adminService.getTechnicianNames()
      .pipe(
        finalize(() => this.finishInitialLoad())
      )
      .subscribe({
        next: (res: TechnicianNameResponseProjection[]) => {
          this.technicianNameProjection = res;
          this.cdr.markForCheck();
        },
        error: (err: any) => {
          console.error(err);
        },
      });
  }

  loadItemNames(): void {
    this.adminService.getLaborActivityNames()
      .pipe(
        finalize(() => this.finishInitialLoad())
      )
      .subscribe({
        next: (res: LaborActivityNameResponseProjection[]) => {
          this.laborActivityNameProjection = res;
          this.cdr.markForCheck();
        },
        error: (err: any) => {
          console.error('Failed to load labor activities', err);
        },
      });
  }

  loadVehicleMakeList(): void {
    this.adminService.getVehicleMakeList()
      .pipe(
        finalize(() => this.finishInitialLoad())
      )
      .subscribe({
        next: (res: any) => {
          this.makeList = res?.data || [];

          if (this.makeList.length === 0) {
            this.notificationService.show(
              'No vehicle makes found.',
              'error'
            );
          }

          this.cdr.markForCheck();
        },
        error: (err: any) => {
          console.error('Failed to load vehicle makes:', err);

          const serverErrorMessage =
            err.error?.response ||
            'Please try again later. If not, please contact System Administrator.';

          this.notificationService.show(
            'Error: ' + serverErrorMessage,
            'error'
          );

          this.cdr.markForCheck();
        },
      });
  }

  loadVehicleModelsByMakeId(makeId: number): void {
    this.adminService.getVehicleModelListByMakeId(makeId).subscribe({
      next: (res: any) => {
        this.modelList = res?.data || [];

        if (this.modelList.length === 0) {
          this.notificationService.show('No vehicle models found for the selected make.', 'error');
        }

        this.cdr.markForCheck();
      },
      error: (err: any) => {
        console.error('Failed to load vehicle models:', err);

        this.modelList = [];

        const serverErrorMessage = err.error?.response || 'Please try again later. If not, please contact System Administrator.';
        this.notificationService.show('Error: ' + serverErrorMessage, 'error');

        this.cdr.markForCheck();
      },
    });
  }

  onSubmit(): void {
    if (this.isSubmitting) return;

    if (!this.isUnregisteredVinUnknown && !this.hasSearchedVehicle) {
      this.notificationService.show('Please search and verify the vehicle number before submitting the job card.', 'warning');
      return;
    }

    const vehicleFields = ['vehicleRegNo', 'vehicleVinNo', 'make', 'model', 'year'];
    const isVehicleInvalid = vehicleFields.some(field => this.jobCardForm.get(field)?.invalid);

    if (isVehicleInvalid) {
      vehicleFields.forEach(field => this.jobCardForm.get(field)?.markAsTouched());
      this.notificationService.show('Please fill out all required vehicle specification fields.', 'warning');
      return;
    }

    if (!this.isExistingVehicle && !this.hasSearchedCustomer) {
      this.notificationService.show('Please search and verify the customer contact number before submitting the job card.', 'warning');
      return;
    }

    const customerAndJobCardFields = ['customerName', 'email', 'contactNumber', 'complaint', 'laborActivitiesSelected', 'currentMileage','vehicleBroughtBy','broughtByCountry','broughtByPhoneNumber', 'assignedTechniciansSelected'];
    const isCustomerAndJobCardInvalid = customerAndJobCardFields.some(field => this.jobCardForm.get(field)?.invalid);

    if (isCustomerAndJobCardInvalid) {
      customerAndJobCardFields.forEach(field => this.jobCardForm.get(field)?.markAsTouched());
      this.notificationService.show('Please fill out all required specification fields.', 'warning');
      return;
    }

    this.isSubmitting = true;

    const formValue = this.jobCardForm.getRawValue();

    const vehicleMake = this.makeList.find(x => x.makeId === Number(formValue.make));

    if (!vehicleMake) {
      this.notificationService.show('Please select a valid vehicle make.', 'warning');
      this.isSubmitting = false;
      return;
    }

    const vehicleModel = this.modelList.find(x => x.id === Number(formValue.model));

    if (!vehicleModel) {
      this.notificationService.show('Please select a valid vehicle model.', 'warning');
      this.isSubmitting = false;
      return;
    }

    const backendPayload = {
      dateAdded: new Date().toISOString(),
      estimatedCompletionTime: null,
      status: 'PENDING',
      customerComplaintText: formValue.complaint,
      currentMileage: formValue.currentMileage,
      vehicleBroughtBy:formValue.vehicleBroughtBy,
      broughtByContactNo: `${this.getSelectedCountryDialCode(formValue.broughtByCountry)}${formValue.broughtByPhoneNumber}`,
      existVehicle: formValue.entryMode === 'existing',

      customerSaveRequestDTO: {
        customerName: formValue.customerName,
        email: formValue.email,
        drivingLicenseNumber: formValue.drivingLicenseNumber,
        contactNumber: formValue.contactNumber
      },

      vehicleSaveRequestDTO: {
        vehicleRegNo: formValue.vehicleRegNo,
        vehicleVinNo: formValue.vehicleVinNo,
        vehicleMake: vehicleMake.name,
        vehicleModel: vehicleModel.name,
        vehicleYear: formValue.year,
        colour: formValue.colour,
        otherSpecs: formValue.otherSpecs
      },

      laborActivitiesSelected: formValue.laborActivitiesSelected || [],
      assignedTechniciansSelected: formValue.assignedTechniciansSelected || []
    };

    this.adminService.saveJobCardBlobVariant(backendPayload).pipe(
      finalize(() => {
        this.isSubmitting = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (res: any) => {
        this.notificationService.show('Job Card saved successfully!', 'success');

        if (!res?.data) {
          this.notificationService.show('Job card was saved, but PDF data was not returned.', 'error');
          return;
        }

        try {
          const pdfResponse: PdfPreviewResponse = res.data;
          this.router.navigate(['/dashboard/pdf-preview/job-card', pdfResponse.id]);

        } catch (error) {
          console.error('Failed to create Job Card PDF:', error);
          this.notificationService.show('Job card was saved, but the PDF could not be generated.', 'error');
        }
      },

      error: (err: any) => {
        console.error('Job Card submission error:', err);

        const serverErrorMessage = err?.error?.response || err?.error?.message || 'Database constraint violation encountered.';

        this.notificationService.show('Error: ' + serverErrorMessage, 'error');
        this.cdr.markForCheck();
      }
    });
  }

  onBack(): void {
    this.router.navigate(['/dashboard/job-cards']);
  }

  onCustomerSearchClick(): void {
    if (this.isSearchingCustomer) return;

    this.customerNotFound = false;
    this.customerFound = false;

    ['customerName', 'email', 'drivingLicenseNumber'].forEach(field => this.jobCardForm.get(field)?.reset());

    const number = this.jobCardForm.get('customerSearch')?.value?.trim();
    const country = this.jobCardForm.get('customerSearchCountry')?.value;

    if (!number) {
      this.notificationService.show('Please type a customer contact number first.', 'warning');
      return;
    }

    if (this.jobCardForm.get('customerSearch')?.invalid) {
      this.jobCardForm.get('customerSearch')?.markAsTouched();
      this.notificationService.show('Enter a phone number using 4 to 14 digits.', 'warning');
      return;
    }

    const value = `${this.getSelectedCountryDialCode(country)}${number}`;

    this.hasSearchedCustomer = true;
    this.isSearchingCustomer = true;

    this.adminService.getCustomerByContactNumber(value).pipe(
      finalize(() => {
        this.isSearchingCustomer = false;
        this.cdr.detectChanges();
      })
    ).subscribe({
      next: (res: any) => {
        this.customerFound = true;
        this.customer = res.data;
        this.isExistingCustomer = true;

        this.jobCardForm.patchValue({
          contactNumber: this.customer?.contactNumber || value,
          customerName: this.customer?.customerName || '',
          email: this.customer?.email || '',
          drivingLicenseNumber: this.customer?.drivingLicenseNumber || '',
        });

        // Existing customer: keep details disabled
        this.updateCustomerState();
      },
      error: () => {
        this.customerNotFound = true;
        this.isExistingCustomer = false;

        this.jobCardForm.patchValue({contactNumber: value});
      },
    });

    // New customer: enable details for data entry
    this.updateCustomerState();
  }

  onVehicleSearchClick(): void {
    if (this.isSearchingRegVehicle) return;

    this.vehicleFound = false;
    this.vehicleNotFound = false;

    const currentSearchValue = this.jobCardForm.get('vehicleSearch')?.value?.trim();

    if (!currentSearchValue) {
      this.notificationService.show('Please enter a vehicle registration number first.', 'warning');
      return;
    }

    this.hasSearchedVehicle = true;
    this.isSearchingRegVehicle = true;

    this.adminService.getVehicleAndCustomerByVehicleRegNumber(currentSearchValue).pipe(
        finalize(() => {
          this.isSearchingRegVehicle = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (res: any) => {
          this.vehicleFound = true;
          this.hasSearchedCustomer = true;

          this.handleVehicleLookupSuccess(res, currentSearchValue, 'registered');

          this.updateVehicleDropdownState();
        },
        error: (err) => {
          this.vehicleNotFound = true;
          console.error(err);

          this.handleVehicleLookupError(
            currentSearchValue,
            'registered'
          );

          this.updateVehicleDropdownState();
        }
      });
  }

  onUnRegVehicleSearchClick(): void {
    if (this.isSearchingUnRegVehicle) return;

    this.vehicleFound = false;
    this.vehicleNotFound = false;

    const currentSearchValue = this.jobCardForm.get('unRegVehicleSearch')?.value?.trim();

    if (!currentSearchValue) {
      this.notificationService.show('Please enter a vehicle VIN number first.', 'warning');
      return;
    }

    this.hasSearchedVehicle = true;
    this.isSearchingUnRegVehicle = true;

    this.adminService.getVehicleAndCustomerByVehicleVinNumber(currentSearchValue).pipe(
        finalize(() => {
          this.isSearchingUnRegVehicle = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (res: any) => {
          this.vehicleFound = true;
          this.hasSearchedCustomer = true;

          this.handleVehicleLookupSuccess(res, currentSearchValue, 'unregistered');

          this.updateVehicleDropdownState();
        },
        error: (err) => {
          this.vehicleNotFound = true;
          console.error(err);

          this.handleVehicleLookupError(currentSearchValue, 'unregistered');

          this.updateVehicleDropdownState();
        }
      });
  }

  isInvalid(controlName: string): boolean {
    const control = this.jobCardForm.get(controlName);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  private setupFormListeners(): void {
    this.jobCardForm.get('vehicleRegStatus')?.valueChanges.subscribe(status => {
      this.hasSearchedVehicle = false;

      const currentRegSearch = this.jobCardForm.get('vehicleSearch')?.value?.trim();
      const currentUnRegSearch = this.jobCardForm.get('unRegVehicleSearch')?.value?.trim();

      if (status === 'registered') {
        this.jobCardForm.patchValue({
          unRegVehicleSearch: '',
          vehicleRegNo: currentRegSearch || 'N/A',
          vehicleVinNo: 'N/A',
          entryMode: 'new',
        }, {emitEvent: false});
      } else {
        this.jobCardForm.patchValue({
          vehicleSearch: '',
          vehicleRegNo: 'N/A',
          vehicleVinNo: currentUnRegSearch || 'N/A',
          entryMode: 'new',
        }, {emitEvent: false});
      }

      this.isExistingVehicle = false;
      this.isExistingCustomer = false;
      this.updateVehicleDropdownState();
    });

    this.jobCardForm.get('make')?.valueChanges.subscribe(makeId => {
      this.modelList = [];
      this.jobCardForm.get('model')?.reset(null, {emitEvent: false});

      if (makeId) {
        this.loadVehicleModelsByMakeId(Number(makeId));
      }
    });
  }

  private handleVehicleLookupSuccess(res: any, searchValue: string, status: string): void {
    this.vehicleAndCustomerDTO = res.data;
    this.isExistingVehicle = true;
    this.isExistingCustomer = true;

    ['make', 'model', 'year', 'vehicleRegNo', 'vehicleVinNo'].forEach(field => {
      const control = this.jobCardForm.get(field);
      control?.clearValidators();
      control?.updateValueAndValidity();
    });

    const vehicleMakeName = this.vehicleAndCustomerDTO?.vehicleMake || '';
    const vehicleModelName = this.vehicleAndCustomerDTO?.vehicleModel || '';

    const selectedMake = this.makeList.find(make => make.name?.toLowerCase() === vehicleMakeName.toLowerCase());

    this.jobCardForm.patchValue({
      entryMode: 'existing',
      vehicleRegNo: status === 'registered' ? searchValue : this.vehicleAndCustomerDTO?.vehicleRegNo || 'N/A',
      vehicleVinNo: status === 'unregistered' ? searchValue : this.vehicleAndCustomerDTO?.vehicleVinNo || 'N/A',
      make: selectedMake?.makeId || null,
      year: this.vehicleAndCustomerDTO?.vehicleYear || '',
      colour: this.vehicleAndCustomerDTO?.colour || '',
      otherSpecs: this.vehicleAndCustomerDTO?.otherSpecs || '',
      contactNumber: this.vehicleAndCustomerDTO?.contactNumbers || '',
      customerName: this.vehicleAndCustomerDTO?.customerName || '',
      email: this.vehicleAndCustomerDTO?.email || '',
      drivingLicenseNumber: this.vehicleAndCustomerDTO?.drivingLicenseNumber || '',
    }, {emitEvent: false});

    if (selectedMake) {
      this.adminService.getVehicleModelListByMakeId(selectedMake.makeId).subscribe({
        next: (modelRes: any) => {
          this.modelList = modelRes?.data || [];

          const selectedModel = this.modelList.find(model => model.name?.toLowerCase() === vehicleModelName.toLowerCase());

          this.jobCardForm.patchValue({
            model: selectedModel?.id || null,
          }, {emitEvent: false});

          this.cdr.detectChanges();
        },
        error: () => {
          this.modelList = [];
          this.cdr.detectChanges();
        },
      });
    }
    this.cdr.detectChanges();
  }

  private handleVehicleLookupError(searchValue: string, status: string): void {
    this.isExistingVehicle = false;
    this.isExistingCustomer = false;

    this.jobCardForm.get('vehicleRegNo')?.setValidators([Validators.required]);
    this.jobCardForm.get('vehicleVinNo')?.setValidators([Validators.required]);
    this.jobCardForm.get('make')?.setValidators([Validators.required]);
    this.jobCardForm.get('model')?.setValidators([Validators.required]);
    this.jobCardForm.get('year')?.setValidators([Validators.required, Validators.pattern('^[0-9]{4}$')]);

    ['vehicleRegNo', 'vehicleVinNo', 'make', 'model', 'year'].forEach(field => this.jobCardForm.get(field)?.updateValueAndValidity());

    this.jobCardForm.patchValue({
      entryMode: 'new',
      vehicleRegNo: status === 'registered' ? searchValue : 'N/A',
      vehicleVinNo: status === 'unregistered' ? searchValue : 'N/A',
      make: '',
      model: '',
      year: '',
      colour: '',
      otherSpecs: '',
      contactNumber: '',
      customerName: '',
      email: '',
      drivingLicenseNumber: '',
    });

    this.cdr.detectChanges();
  }

  toUpperCase(controlName: string): void {
    const control = this.jobCardForm.get(controlName);
    const value = control?.value || '';
    control?.setValue(value.toUpperCase(), {emitEvent: false});
  }

  private updateVehicleDropdownState(): void {
    const makeControl = this.jobCardForm.get('make');
    const modelControl = this.jobCardForm.get('model');
    const yearControl = this.jobCardForm.get('year');
    const colourControl = this.jobCardForm.get('colour');

    if (!makeControl || !modelControl || !yearControl || !colourControl) {
      return;
    }

    const controls = [makeControl, modelControl, yearControl, colourControl];

    if (this.canEditVehicleDetails) {
      controls.forEach(control => control.enable({ emitEvent: false }));
    } else {
      controls.forEach(control => control.disable({ emitEvent: false }));
    }
  }

  private updateCustomerState(): void {
    const customerNameControl = this.jobCardForm.get('customerName');
    const contactNumberControl = this.jobCardForm.get('contactNumber');
    const emailControl = this.jobCardForm.get('email');
    const drivingLicenseNumberControl = this.jobCardForm.get('drivingLicenseNumber');

    if (!customerNameControl || !contactNumberControl || !emailControl || !drivingLicenseNumberControl) {
      return;
    }

    contactNumberControl.disable({ emitEvent: false });
    const controls = [customerNameControl, emailControl, drivingLicenseNumberControl];

    if (this.canEditCustomerDetails) {
      controls.forEach(control => control.enable({ emitEvent: false }));
    } else {
      controls.forEach(control => control.disable({ emitEvent: false }));
    }
  }

  getSelectedCountryDialCode(country: string): string {
    return this.countryDialCodeOptions.find(option => option.country === country)?.code ?? '';
  }

  get customerSearchDisplayNumber(): string {
    const country = this.jobCardForm.get('customerSearchCountry')?.value;
    const number = this.jobCardForm.get('customerSearch')?.value;
    return `${this.getSelectedCountryDialCode(country)}${number || ''}`;
  }

  get selectedBroughtByDialCode(): string {
    return this.getSelectedCountryDialCode(this.jobCardForm.get('broughtByCountry')?.value);
  }

  get canEditVehicleDetails(): boolean {
    return (this.hasSearchedVehicle && !this.isExistingVehicle) || this.isUnregisteredVinUnknown;
  }

  get canEditCustomerDetails(): boolean {
    return this.hasSearchedCustomer && !this.isExistingCustomer;
  }
}
