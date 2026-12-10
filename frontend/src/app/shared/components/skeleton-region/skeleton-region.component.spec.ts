import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SkeletonRegionComponent } from './skeleton-region.component';

@Component({
  imports: [SkeletonRegionComponent],
  template: `<fa-skeleton-region label="Loading data"><div class="drawing"></div></fa-skeleton-region>`,
})
class TestHostComponent {}

describe('SkeletonRegionComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    await fixture.whenStable();
    host = fixture.nativeElement.querySelector('fa-skeleton-region');
  });

  it('exposes a live status region on the host', () => {
    expect(host.getAttribute('role')).toBe('status');
    expect(host.hasAttribute('aria-busy')).toBe(false);
    expect(host.getAttribute('aria-live')).toBe('polite');
    expect(host.classList).toContain('skeleton-appear');
    expect(host.classList).toContain('block');
  });

  it('renders the label for screen readers only', () => {
    const label = host.querySelector('.sr-only');
    expect(label?.textContent?.trim()).toBe('Loading data');
    expect(label?.closest('[aria-hidden="true"]')).toBeNull();
  });

  it('projects the drawing into an aria-hidden container', () => {
    const drawing = host.querySelector('.drawing');
    expect(drawing).not.toBeNull();
    expect(drawing?.parentElement?.getAttribute('aria-hidden')).toBe('true');
  });
});
