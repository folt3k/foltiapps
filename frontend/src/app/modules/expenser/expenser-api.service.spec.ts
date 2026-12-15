import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ExpenserApiService } from './expenser-api.service';

describe('ExpenserApiService', () => {
  let service: ExpenserApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ExpenserApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('removeAllItems sends DELETE to the items url', () => {
    const next = vi.fn();
    service.removeAllItems().subscribe(next);
    const req = http.expectOne('/expenser/items');
    expect(req.request.method).toBe('DELETE');
    expect(req.request.body).toBeNull();
    req.flush(null);
    expect(next).toHaveBeenCalledTimes(1);
  });
});
