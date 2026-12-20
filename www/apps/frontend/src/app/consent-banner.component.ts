import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
} from '@angular/core';
import { AnalyticsService } from './analytics.service';

@Component({
  selector: 'casper-consent-banner',
  standalone: true,
  templateUrl: './consent-banner.component.html',
  styleUrls: ['./consent-banner.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsentBannerComponent implements OnInit {
  visible = false;

  constructor(
    private readonly analytics: AnalyticsService,
    private readonly changeDetectorRef: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.visible = this.analytics.needsBanner();
  }

  accept(): void {
    this.analytics.grantAnalytics();
    this.visible = false;
    this.changeDetectorRef.markForCheck();
  }

  reject(): void {
    this.analytics.denyAnalytics();
    this.visible = false;
    this.changeDetectorRef.markForCheck();
  }
}
