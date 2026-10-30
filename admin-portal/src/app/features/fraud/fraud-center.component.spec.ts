import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { FraudCenterComponent } from './fraud-center.component';
import { ApiClientService } from '../../core/api/api-client.service';
import { of } from 'rxjs';

describe('FraudCenterComponent', () => {
  let component: FraudCenterComponent;
  let fixture: ComponentFixture<FraudCenterComponent>;
  let apiService: jasmine.SpyObj<ApiClientService>;

  beforeEach(async () => {
    const apiSpy = jasmine.createSpyObj('ApiClientService', ['getFraudAnomalyClusters']);
    apiSpy.getFraudAnomalyClusters.and.returnValue(of([
      {
        cluster_id: 'clust-01',
        reason: 'Duplicate acoustic pattern',
        surveys: [
          {
            survey_id: 'srv-00918',
            surveyor_name: 'Ramesh Patil',
            created_at: new Date().toISOString(),
            audio_fingerprint_match: 0.94,
            audio_src: 'mock-audio.mp3'
          }
        ]
      }
    ]));

    await TestBed.configureTestingModule({
      imports: [FraudCenterComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ApiClientService, useValue: apiSpy }
      ]
    }).compileComponents();

    apiService = TestBed.inject(ApiClientService) as jasmine.SpyObj<ApiClientService>;
    fixture = TestBed.createComponent(FraudCenterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should initialize and load duplicate audio clusters', () => {
    expect(component).toBeTruthy();
    expect(apiService.getFraudAnomalyClusters).toHaveBeenCalled();
    expect(component.clusters().length).toBe(1);
  });

  it('should allow adjudicating an anomaly', () => {
    component.flaggedItems = [
      {
        id: 'ano-test',
        surveyId: 'srv-00712',
        surveyorName: 'Test Surveyor',
        anomalyType: 'Sensor Spoofing',
        riskLevel: 'high',
        humanReason: 'Test reason',
        evidenceTelemetry: 'GPS Test',
        timestamp: new Date().toISOString()
      }
    ];
    const initialCount = component.flaggedItems.length;
    component.adjudicateSurvey('srv-00712', 'approved');
    expect(component.flaggedItems.length).toBe(initialCount - 1);
  });
});

