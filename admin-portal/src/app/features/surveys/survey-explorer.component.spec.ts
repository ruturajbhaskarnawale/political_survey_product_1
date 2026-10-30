import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { SurveyExplorerComponent } from './survey-explorer.component';
import { ApiClientService } from '../../core/api/api-client.service';
import { of } from 'rxjs';

describe('SurveyExplorerComponent', () => {
  let component: SurveyExplorerComponent;
  let fixture: ComponentFixture<SurveyExplorerComponent>;
  let apiService: jasmine.SpyObj<ApiClientService>;

  beforeEach(async () => {
    const apiSpy = jasmine.createSpyObj('ApiClientService', ['getSurveys', 'getSurveyDetail']);
    apiSpy.getSurveys.and.returnValue(of({
      items: [
        {
          survey_id: 'srv-00918',
          campaign_id: 'camp-alpha-1',
          surveyor_id: 'usr-012',
          surveyor_name: 'Ramesh Patil',
          booth_id: 'Booth 101',
          created_at: new Date().toISOString(),
          duration_seconds: 142,
          language: 'mr',
          topics: ['Water Supply'],
          sentiment: 'negative',
          relevance: 'political',
          confidence: 0.88,
          fraud_risk: 'low',
          review_status: 'verified',
          has_consent: true
        }
      ],
      total: 1,
      page: 1,
      page_size: 25,
      total_pages: 1
    }));

    await TestBed.configureTestingModule({
      imports: [SurveyExplorerComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ApiClientService, useValue: apiSpy }
      ]
    }).compileComponents();

    apiService = TestBed.inject(ApiClientService) as jasmine.SpyObj<ApiClientService>;
    fixture = TestBed.createComponent(SurveyExplorerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load surveys into table', () => {
    expect(component).toBeTruthy();
    expect(apiService.getSurveys).toHaveBeenCalled();
    expect(component.surveys().length).toBe(1);
    expect(component.surveys()[0].survey_id).toBe('srv-00918');
  });

  it('should filter surveys when filter is applied', () => {
    component.filterBooth = 'Booth 101';
    component.applyFilters();
    expect(apiService.getSurveys).toHaveBeenCalledWith('camp-alpha-1', 1, 25, jasmine.objectContaining({
      booth: 'Booth 101'
    }));
  });
});

