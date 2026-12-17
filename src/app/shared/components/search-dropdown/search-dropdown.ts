import {
  CommonModule
} from '@angular/common';

import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  Input,
  OnChanges,
  OnInit,
  Optional,
  Self,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import { CdkConnectedOverlay, CdkOverlayOrigin, Overlay, ScrollStrategy } from '@angular/cdk/overlay';

import {
  ControlValueAccessor,
  FormsModule,
  NgControl
} from '@angular/forms';

@Component({
  selector: 'app-search-dropdown',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CdkConnectedOverlay,
    CdkOverlayOrigin
  ],
  templateUrl: './search-dropdown.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './search-dropdown.css',
})
export class SearchDropdown implements ControlValueAccessor, OnInit, OnChanges {

  @Input() label = '';

  @Input() data: any[] = [];

  @Input() bindLabel: string = '';

  @Input() bindValue: string = '';

  @Input() allValue!: null;

  @Input() errorMessage: string =
    'This field is required.';

  @Input() showAllOption: boolean = false;

  @Input() allLabel: string = 'All';
  @Input() overlayMode = false;


  @ViewChild('searchInput')
  searchInput?: ElementRef<HTMLInputElement>;

  @ViewChild('dropdownTrigger')
  dropdownTrigger?: ElementRef<HTMLElement>;

  overlayWidth = 0;
  isSmallScreen = typeof window !== 'undefined' && window.innerWidth <= 992;
  readonly overlayPositions = [
    { originX: 'start' as const, originY: 'bottom' as const, overlayX: 'start' as const, overlayY: 'top' as const, offsetY: 4 },
    { originX: 'start' as const, originY: 'top' as const, overlayX: 'start' as const, overlayY: 'bottom' as const, offsetY: -4 }
  ];
  readonly repositionScrollStrategy: ScrollStrategy;

  get useViewportOverlay(): boolean {
    return this.overlayMode && this.isSmallScreen;
  }

  disabled = false;

  isOpen = false;

  searchText = '';

  value: any = null;

  selectedDisplayLabel = '';


  onChange = (value: any) => {};

  onTouched = () => {};


  constructor(
    @Self()
    @Optional()
    public ngControl: NgControl,
    private elementRef: ElementRef,
    overlay: Overlay
  ) {
    this.repositionScrollStrategy = overlay.scrollStrategies.reposition();

    if (this.ngControl) {
      this.ngControl.valueAccessor = this;
    }

  }


  ngOnInit(): void {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data'] || changes['bindLabel'] || changes['bindValue']) {
      this.updateDisplayLabel();
    }
  }


  // =========================================
  // VALIDATION
  // =========================================

  get isInvalid(): boolean {

    return !!(
      this.ngControl &&
      this.ngControl.invalid &&
      (
        this.ngControl.touched ||
        this.ngControl.dirty
      )
    );

  }


  // =========================================
  // CONTROL VALUE ACCESSOR
  // =========================================

  writeValue(value: any): void {

    this.value = value ?? null;

    this.updateDisplayLabel();

  }


  registerOnChange(fn: any): void {

    this.onChange = fn;

  }


  registerOnTouched(fn: any): void {

    this.onTouched = fn;

  }


  // =========================================
  // DROPDOWN OPEN / CLOSE
  // =========================================

  toggleDropdown(): void {
    if (this.disabled) {
      return;
    }

    this.isOpen = !this.isOpen;

    if (this.isOpen) {
      this.searchText = '';
      this.updateOverlayWidth();

      setTimeout(() => {
        this.searchInput?.nativeElement.focus();
      });
    } else {
      this.onTouched();
    }
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    this.isSmallScreen = window.innerWidth <= 992;
    this.updateOverlayWidth();
  }

  private updateOverlayWidth(): void {
    if (!this.isOpen || !this.useViewportOverlay || !this.dropdownTrigger) {
      return;
    }

    const triggerRect = this.dropdownTrigger.nativeElement.getBoundingClientRect();
    this.overlayWidth = Math.min(triggerRect.width, window.innerWidth - 16);
  }


  // =========================================
  // CLOSE WHEN CLICKING OUTSIDE
  // =========================================

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {

    const clickedInside =
      this.elementRef.nativeElement.contains(
        event.target
      );

    if (!clickedInside && this.isOpen) {

      this.isOpen = false;

      this.searchText = '';

      this.onTouched();

    }

  }


  // =========================================
  // VALUE
  // =========================================

  private getItemValue(item: any): any {

    return this.bindValue
      ? item[this.bindValue]
      : item;

  }


  // =========================================
  // LABEL
  // =========================================

  getItemLabel(item: any): string {

    if (
      item === null ||
      item === undefined
    ) {
      return '';
    }


    if (typeof item !== 'object') {

      if (
        this.bindValue &&
        this.data
      ) {

        const matchingObject =
          this.data.find(
            x =>
              x[this.bindValue] == item
          );


        return matchingObject && this.bindLabel
          ? matchingObject[this.bindLabel]
          : item.toString();

      }


      return item.toString();

    }


    return this.bindLabel
      ? item[this.bindLabel]
      : item.toString();

  }


  // =========================================
  // DISPLAY SELECTED LABEL
  // =========================================

  updateDisplayLabel(): void {

    // NULL = ALL
    if (this.value === null) {

      this.selectedDisplayLabel =
        this.showAllOption
          ? this.allLabel
          : '';

      return;

    }


    if (
      this.value === undefined ||
      this.value === ''
    ) {

      this.selectedDisplayLabel = '';

      return;

    }


    if (
      this.bindValue &&
      this.data
    ) {

      const found =
        this.data.find(
          x =>
            x[this.bindValue] == this.value
        );


      this.selectedDisplayLabel =found? found[this.bindLabel]: (this.value ?? '');

    } else {

      this.selectedDisplayLabel =
        this.getItemLabel(this.value);

    }

  }


  // =========================================
  // SELECTED
  // =========================================

  isSelected(item: any): boolean {

    return (
      this.getItemValue(item) ===
      this.value
    );

  }


  // =========================================
  // SELECT ITEM
  // =========================================

  selectItem(item: any): void {
    if (this.disabled) {
      return;
    }

    const targetValue = this.getItemValue(item);

    this.value = targetValue;
    this.selectedDisplayLabel = this.getItemLabel(item);
    this.searchText = '';
    this.isOpen = false;

    this.onChange(this.value);
    this.onTouched();
  }


  // =========================================
  // SELECT ALL
  // =========================================

  selectAll(): void {
    if (this.disabled) {
      return;
    }

    this.value = null;
    this.selectedDisplayLabel = this.allLabel;
    this.searchText = '';
    this.isOpen = false;

    this.onChange(null);
    this.onTouched();
  }


  // =========================================
  // FILTER
  // =========================================

  get filteredItems(): any[] {

    if (!this.searchText) {

      return this.data;

    }


    const cleanedSearchText =
      this.searchText
        .replace(/\s+/g, '')
        .toLowerCase();


    return this.data.filter(item => {

      const cleanedLabel =
        this.getItemLabel(item)
          .replace(/\s+/g, '')
          .toLowerCase();


      return cleanedLabel.includes(
        cleanedSearchText
      );

    });

  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;

    if (isDisabled) {
      this.isOpen = false;
      this.searchText = '';
    }
  }

}
