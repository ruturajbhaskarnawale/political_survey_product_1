import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ConsentCenterComponent } from './consent-center.component';
import { ApiClientService } from '../../core/api/api-client.service';
import { of } from 'rxjs';

describe('ConsentCenterComponent', () => {
  let component: ConsentCenterComponent;
  let fixture: ComponentFixture<ConsentCenterComponent>;
  let apiService: jasmine.SpyObj<ApiClientService>;

  beforeEach(async () => {
    const apiSpy = jasmine.createSpyObj('ApiClientService', ['getConsentStats', 'getWithdrawals', 'executePurge']);
    apiSpy.getConsentStats.and.returnValue(of({
      total_approached: 100,
      consented_count: 85,
      refused_count: 15,
      recontact_consented_count: 50,
      consent_rate_percent: 85.0,
      active_withdrawals_count: 1,
      purged_count: 4
    }));
    apiSpy.getWithdrawals.and.returnValue(of([
      {
        withdrawal_id: 'wth-001',
        survey_id: 'srv-00999',
        requested_at: new Date().toISOString(),
        status: 'pending_purge'
      }
    ]));
    apiSpy.executePurge.and.returnValue(of({
      status: 'purged',
      purge_hash: 'a1b2c3d4e5f6'
    }));

    await TestBed.configureTestingModule({
      imports: [ConsentCenterComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ApiClientService, useValue: apiSpy }
      ]
    }).compileComponents();

    apiService = TestBed.inject(ApiClientService) as jasmine.SpyObj<ApiClientService>;
    fixture = TestBed.createComponent(ConsentCenterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should initialize consent stats and withdrawal requests', () => {
    expect(component).toBeTruthy();
    expect(apiService.getConsentStats).toHaveBeenCalled();
    expect(component.stats()?.consent_rate_percent).toBe(85.0);
    expect(component.withdrawals().length).toBe(1);
  });

  it('should open confirmation dialog and execute purge', () => {
    const item = component.withdrawals()[0];
    component.confirmPurge(item);
    expect(component.isPurgeDialogOpen).toBeTrue();
    expect(component.pendingWithdrawal).toBe(item);

    component.executeConfirmedPurge();
    expect(apiService.executePurge).toHaveBeenCalledWith('wth-001');
    expect(component.isPurgeDialogOpen).toBeFalse();
  });
});

