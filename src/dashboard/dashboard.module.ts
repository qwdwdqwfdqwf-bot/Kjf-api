import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Activity } from '../activity/entities/activity.entity';
import { Advisor } from '../advisor/entities/advisor.entity';
import { AuditLog } from '../audit-log/entities/audit-log.entity';
import { BeneficiaryStory } from '../beneficiary-story/entities/beneficiary-story.entity';
import { CommitteeMember } from '../committee/entities/committee-member.entity';
import { DonationFund } from '../donation-fund/entities/donation-fund.entity';
import { Donation } from '../donation/entities/donation.entity';
import { Donor } from '../donor/entities/donor.entity';
import { FinancialEntry } from '../financial-report/entities/financial-entry.entity';
import { GalleryItem } from '../gallery/entities/gallery-item.entity';
import { Notice } from '../notice/entities/notice.entity';
import { PartnerOrganization } from '../partner-organization/entities/partner-organization.entity';
import { QardApplication } from '../qard-application/entities/qard-application.entity';
import { QardBeneficiary } from '../qard-beneficiary/entities/qard-beneficiary.entity';
import { VolunteerMember } from '../volunteer-member/entities/volunteer-member.entity';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Donation,
      DonationFund,
      Activity,
      Advisor,
      BeneficiaryStory,
      QardApplication,
      QardBeneficiary,
      Donor,
      CommitteeMember,
      VolunteerMember,
      Notice,
      GalleryItem,
      PartnerOrganization,
      FinancialEntry,
      AuditLog,
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
