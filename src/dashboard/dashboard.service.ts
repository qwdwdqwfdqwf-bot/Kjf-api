import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Activity } from '../activity/entities/activity.entity';
import { Advisor } from '../advisor/entities/advisor.entity';
import { AuditLog } from '../audit-log/entities/audit-log.entity';
import { BeneficiaryStory } from '../beneficiary-story/entities/beneficiary-story.entity';
import { CommitteeMember } from '../committee/entities/committee-member.entity';
import { formatMoney } from '../common/utils/decimal.util';
import { DonationFund } from '../donation-fund/entities/donation-fund.entity';
import { Donation, DonationStatus } from '../donation/entities/donation.entity';
import { Donor } from '../donor/entities/donor.entity';
import { FinancialEntry } from '../financial-report/entities/financial-entry.entity';
import { GalleryItem } from '../gallery/entities/gallery-item.entity';
import { Notice } from '../notice/entities/notice.entity';
import { PartnerOrganization } from '../partner-organization/entities/partner-organization.entity';
import { QardApplication } from '../qard-application/entities/qard-application.entity';
import { QardBeneficiary } from '../qard-beneficiary/entities/qard-beneficiary.entity';
import { VolunteerMember } from '../volunteer-member/entities/volunteer-member.entity';
import { DashboardSummaryResponseDto } from './dto/dashboard.dto';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Donation)
    private readonly donationRepo: Repository<Donation>,
    @InjectRepository(DonationFund)
    private readonly fundRepo: Repository<DonationFund>,
    @InjectRepository(Activity)
    private readonly activityRepo: Repository<Activity>,
    @InjectRepository(Advisor)
    private readonly advisorRepo: Repository<Advisor>,
    @InjectRepository(BeneficiaryStory)
    private readonly storyRepo: Repository<BeneficiaryStory>,
    @InjectRepository(QardApplication)
    private readonly qardRepo: Repository<QardApplication>,
    @InjectRepository(QardBeneficiary)
    private readonly qardBeneficiaryRepo: Repository<QardBeneficiary>,
    @InjectRepository(Donor)
    private readonly donorRepo: Repository<Donor>,
    @InjectRepository(CommitteeMember)
    private readonly committeeRepo: Repository<CommitteeMember>,
    @InjectRepository(VolunteerMember)
    private readonly volunteerRepo: Repository<VolunteerMember>,
    @InjectRepository(Notice)
    private readonly noticeRepo: Repository<Notice>,
    @InjectRepository(GalleryItem)
    private readonly galleryRepo: Repository<GalleryItem>,
    @InjectRepository(PartnerOrganization)
    private readonly partnerRepo: Repository<PartnerOrganization>,
    @InjectRepository(FinancialEntry)
    private readonly financialRepo: Repository<FinancialEntry>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepo: Repository<AuditLog>,
  ) {}

  async getSummary(): Promise<DashboardSummaryResponseDto> {
    const [
      totalDonationsSubmitted,
      totalApprovedDonations,
      totalPendingDonations,
      totalRejectedDonations,
      verifiedRow,
      pendingRow,
      totalDonationFunds,
      activeDonationFunds,
      totalActivities,
      totalAdvisors,
      totalBeneficiaryStories,
      totalQardApplications,
      pendingQardApplications,
      approvedQardApplications,
      rejectedQardApplications,
      approvedQardRow,
      totalDonors,
      publishedDonors,
      donorContributionRow,
      totalCommitteeMembers,
      totalVolunteerMembers,
      totalQardBeneficiaries,
      totalNotices,
      totalGalleryItems,
      totalPartners,
      financialIncomeRow,
      financialExpenseRow,
      recentLogs,
    ] = await Promise.all([
      this.donationRepo.count(),
      this.donationRepo.count({ where: { status: DonationStatus.APPROVED } }),
      this.donationRepo.count({ where: { status: DonationStatus.PENDING } }),
      this.donationRepo.count({ where: { status: DonationStatus.REJECTED } }),
      this.donationRepo
        .createQueryBuilder('d')
        .select('COALESCE(SUM(d.amount), 0)', 'total')
        .where('d.status = :status', { status: DonationStatus.APPROVED })
        .getRawOne<{ total: string }>(),
      this.donationRepo
        .createQueryBuilder('d')
        .select('COALESCE(SUM(d.amount), 0)', 'total')
        .where('d.status = :status', { status: DonationStatus.PENDING })
        .getRawOne<{ total: string }>(),
      this.fundRepo.count(),
      this.fundRepo.count({ where: { isActive: true } }),
      this.activityRepo.count(),
      this.advisorRepo.count(),
      this.storyRepo.count(),
      this.qardRepo.count(),
      this.qardRepo.count({ where: { status: 'PENDING' } }),
      this.qardRepo.count({ where: { status: 'APPROVED' } }),
      this.qardRepo.count({ where: { status: 'REJECTED' } }),
      this.qardRepo
        .createQueryBuilder('q')
        .select('COALESCE(SUM(q.approvedLoanAmount), 0)', 'total')
        .where('q.status = :status', { status: 'APPROVED' })
        .getRawOne<{ total: string }>(),
      this.donorRepo.count(),
      this.donorRepo.count({ where: { isPublished: true } }),
      this.donorRepo
        .createQueryBuilder('dn')
        .select('COALESCE(SUM(dn.contributionAmount), 0)', 'total')
        .where('dn.isPublished = :isPublished', { isPublished: true })
        .andWhere('dn.contributionAmount IS NOT NULL')
        .andWhere('dn.contributionAmount > 0')
        .getRawOne<{ total: string }>(),
      this.committeeRepo.count(),
      this.volunteerRepo.count(),
      this.qardBeneficiaryRepo.count(),
      this.noticeRepo.count(),
      this.galleryRepo.count(),
      this.partnerRepo.count(),
      this.financialRepo
        .createQueryBuilder('f')
        .select('COALESCE(SUM(f.amount), 0)', 'total')
        .where('f.type = :type', { type: 'income' })
        .andWhere('f.isPublished = :isPublished', { isPublished: true })
        .getRawOne<{ total: string }>(),
      this.financialRepo
        .createQueryBuilder('f')
        .select('COALESCE(SUM(f.amount), 0)', 'total')
        .where('f.type = :type', { type: 'expense' })
        .andWhere('f.isPublished = :isPublished', { isPublished: true })
        .getRawOne<{ total: string }>(),
      this.auditLogRepo.find({
        order: { createdAt: 'DESC' },
        take: 6,
      }),
    ]);

    const totalFinancialIncome = Number(financialIncomeRow?.total || '0');
    const totalFinancialExpense = Number(financialExpenseRow?.total || '0');

    return {
      totalDonationsSubmitted,
      totalApprovedDonations,
      totalPendingDonations,
      totalRejectedDonations,
      totalVerifiedDonationAmount: formatMoney(verifiedRow?.total || '0'),
      totalPendingDonationAmount: formatMoney(pendingRow?.total || '0'),
      totalDonationFunds,
      activeDonationFunds,
      totalActivities,
      totalAdvisors,
      totalBeneficiaryStories,
      totalQardApplications,
      pendingQardApplications,
      approvedQardApplications,
      rejectedQardApplications,
      totalApprovedQardLoanAmount: formatMoney(approvedQardRow?.total || '0'),
      totalDonors,
      publishedDonors,
      totalDonorContributionAmount: formatMoney(donorContributionRow?.total || '0'),
      totalCommitteeMembers,
      totalVolunteerMembers,
      totalQardBeneficiaries,
      totalNotices,
      totalGalleryItems,
      totalPartners,
      totalFinancialIncome: formatMoney(String(totalFinancialIncome)),
      totalFinancialExpense: formatMoney(String(totalFinancialExpense)),
      netFinancialBalance: formatMoney(String(totalFinancialIncome - totalFinancialExpense)),
      recentAuditLogs: recentLogs.map((log) => ({
        id: log.id,
        action: log.action,
        resourceType: log.resourceType,
        status: log.status,
        createdAt: log.createdAt,
      })),
    };
  }
}
