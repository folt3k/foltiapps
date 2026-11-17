import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { HomeBudgetCategory } from '@api';
import { HomeBudgetApiService } from './home-budget-api.service';

describe('HomeBudgetApiService', () => {
  let service: HomeBudgetApiService;
  let http: HttpTestingController;
  const dto = { name: 'Kawa', amount: 10, category: HomeBudgetCategory.ENTERTAINMENT };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(HomeBudgetApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('findPeriods i addPeriod używają adresu okresów', () => {
    service.findPeriods().subscribe();
    const get = http.expectOne('/home-budget/periods');
    expect(get.request.method).toBe('GET');
    get.flush([]);

    const periodDto = { startDate: '2026-10-13', endDate: '2026-11-14' };
    service.addPeriod(periodDto).subscribe();
    const post = http.expectOne('/home-budget/periods');
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual(periodDto);
    post.flush({ id: 1, ...periodDto });
  });

  it('findItems i addItem używają adresu wydatków okresu', () => {
    service.findItems(5).subscribe();
    const get = http.expectOne('/home-budget/periods/5/items');
    expect(get.request.method).toBe('GET');
    expect(get.request.params.keys()).toEqual([]);
    get.flush([]);

    service.addItem(5, dto).subscribe();
    const post = http.expectOne('/home-budget/periods/5/items');
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual(dto);
    post.flush({});
  });

  it('editItem i removeItem używają adresu wydatku', () => {
    service.editItem(3, dto).subscribe();
    const put = http.expectOne('/home-budget/items/3');
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual(dto);
    put.flush({});

    service.removeItem(3).subscribe();
    const del = http.expectOne('/home-budget/items/3');
    expect(del.request.method).toBe('DELETE');
    del.flush(null);
  });
});
