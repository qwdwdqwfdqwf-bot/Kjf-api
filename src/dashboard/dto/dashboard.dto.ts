import { ApiProperty } from '@nestjs/swagger';

export class DashboardRecentAuditLogDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  action!: string;

  @ApiProperty({ nullable: true })
  resourceType!: string | null;

  @ApiProperty()
  status!: string;

  @ApiProperty()
  createdAt!: Date;
}

export class DashboardSummaryResponseDto {
  @ApiProperty()
  totalDonationsSubmitted!: number;

  @ApiProperty()
  totalApprovedDonations!: number;

  @ApiProperty()
  totalPendingDonations!: number;

  @ApiProperty()
  totalRejectedDonations!: number;

  @ApiProperty({ example: '0.00' })
  totalVerifiedDonationAmount!: string;

  @ApiProperty({ example: '0.00' })
  totalPendingDonationAmount!: string;

  @ApiProperty()
  totalDonationFunds!: number;

  @ApiProperty()
  activeDonationFunds!: number;

  @ApiProperty()
  totalActivities!: number;

  @ApiProperty()
  totalAdvisors!: number;

  @ApiProperty()
  totalBeneficiaryStories!: number;

  @ApiProperty()
  totalQardApplications!: number;

  @ApiProperty()
  pendingQardApplications!: number;

  @ApiProperty()
  approvedQardApplications!: number;

  @ApiProperty()
  rejectedQardApplications!: number;

  @ApiProperty({ example: '0.00' })
  totalApprovedQardLoanAmount!: string;

  @ApiProperty()
  totalDonors!: number;

  @ApiProperty()
  publishedDonors!: number;

  @ApiProperty({ example: '0.00' })
  totalDonorContributionAmount!: string;

  @ApiProperty()
  totalCommitteeMembers!: number;

  @ApiProperty()
  totalVolunteerMembers!: number;

  @ApiProperty()
  totalQardBeneficiaries!: number;

  @ApiProperty()
  totalNotices!: number;

  @ApiProperty()
  totalGalleryItems!: number;

  @ApiProperty()
  totalPartners!: number;

  @ApiProperty({ example: '0.00' })
  totalFinancialIncome!: string;

  @ApiProperty({ example: '0.00' })
  totalFinancialExpense!: string;

  @ApiProperty({ example: '0.00' })
  netFinancialBalance!: string;

  @ApiProperty({ type: [DashboardRecentAuditLogDto] })
  recentAuditLogs!: DashboardRecentAuditLogDto[];
}
