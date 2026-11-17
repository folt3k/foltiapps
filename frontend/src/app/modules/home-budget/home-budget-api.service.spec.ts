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

  it('findItems wysyła rok i miesiąc w parametrach', () => {
    service.findItems(2026, 11).subscribe();
    const req = http.expectOne((r) => r.url === '/home-budget/items');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('year')).toBe('2026');
    expect(req.request.params.get('month')).toBe('11');
    req.flush([]);
  });

  it('addItem, editItem i removeItem używają poprawnych metod i adresów', () => {
    service.addItem(dto).subscribe();
    const post = http.expectOne('/home-budget/items');
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual(dto);
    post.flush({});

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
