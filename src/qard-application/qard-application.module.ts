import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { DataSource, In, Repository } from 'typeorm';
import { FinancialEntry } from '../financial-report/entities/financial-entry.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminRole } from '../common/constants/roles.constant';
import { Roles } from '../common/decorators/roles.decorator';
import { SkipCsrf } from '../common/decorators/skip-csrf.decorator';
import { QardApplication } from './entities/qard-application.entity';
import { QardRepayment } from './entities/qard-repayment.entity';
import { SiteSettings } from '../site-content/entities/site-content.entity';

export const DEFAULT_CASH_ACCOUNT = 'নগদ ক্যাশ কাউন্টার (Cash)';

export class DisburseQardDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  disbursementDate!: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  disbursedAmount?: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  disbursementReference?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  adminNotes?: string | null;
}

export class CreateQardRepaymentDto {
  @Transform(({ value }) => Number(String(value ?? '').replace(/,/g, '').trim()))
  @IsNumber()
  @Min(0.01)
  amount!: number;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  paymentDate!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  referenceNo?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  receivedBy?: string | null;
}

export type AdminQardApplicationResponse = QardApplication & {
  totalRepaid: string;
  remainingBalance: string;
  repaymentCount: number;
};

export class CreateQardApplicationDto {
  @IsString() @IsNotEmpty() @MaxLength(160) applicantName!: string;
  @IsString() @IsNotEmpty() @MaxLength(160) applicantFatherName!: string;
  @IsString() @IsNotEmpty() @MaxLength(30) applicantPhone!: string;
  @IsString() @IsNotEmpty() @MaxLength(30) applicantNid!: string;
  @IsOptional() @IsString() @MaxLength(160) occupation?: string | null;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) monthlyIncome?: number | null;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) familyMembers?: number | null;
  @IsString() @IsNotEmpty() @MaxLength(1000) presentAddress!: string;
  @IsOptional() @IsString() @MaxLength(1024) applicantPhoto?: string | null;
  @Transform(({ value }) => String(value ?? '').replace(/,/g, '').trim())
  @Matches(/^\d+(\.\d{1,2})?$/)
  requestedLoanAmount!: string;
  @IsString() @IsNotEmpty() @MaxLength(160) loanPurpose!: string;
  @IsIn(['৫-১০ দিন', '৫-১৫ দিন', '৫-৩০ দিন', '৩ মাস', '১০০ দিন', '৬ মাস']) repaymentDuration!: string;
  @IsOptional() @IsString() @MaxLength(2000) businessDescription?: string | null;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) disbursementDate?: string | null;
  @IsString() @IsNotEmpty() @MaxLength(160) guarantorName!: string;
  @IsString() @IsNotEmpty() @MaxLength(160) guarantorFatherName!: string;
  @IsString() @IsNotEmpty() @MaxLength(30) guarantorPhone!: string;
  @IsString() @IsNotEmpty() @MaxLength(30) guarantorNid!: string;
  @IsOptional() @IsString() @MaxLength(160) guarantorOccupation?: string | null;
  @IsString() @IsNotEmpty() @MaxLength(40) guarantorRelation!: string;
  @IsString() @IsNotEmpty() @MaxLength(1000) guarantorAddress!: string;
  @IsOptional() @IsString() @MaxLength(1024) guarantorPhoto?: string | null;
  @IsOptional() @IsString() @MaxLength(1000) loanTerms?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) specialConditions?: string | null;
  @IsBoolean() applicantConsent!: boolean;
  @IsBoolean() guarantorRepaymentConsent!: boolean;
  @IsBoolean() guarantorInformationConsent!: boolean;
  @IsBoolean() guarantorCooperationConsent!: boolean;
  @IsOptional() @IsString() @MaxLength(2000) declaration?: string | null;
  @IsOptional() @IsString() @MaxLength(1024) applicantSignature?: string | null;
  @IsOptional() @IsString() @MaxLength(1024) guarantorSignature?: string | null;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) signatureDate?: string | null;
}

export class CreateAdminQardApplicationDto extends CreateQardApplicationDto {
  @IsOptional()
  @IsIn(['pending', 'under_review', 'approved'])
  initialStatus?: 'pending' | 'under_review' | 'approved';

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  approvedLoanAmount?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  monthlyInstallment?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  adminNotes?: string | null;
}

export class UpdateQardStatusDto {
  @IsOptional() @IsIn(['PENDING', 'APPROVED', 'REJECTED']) status?: 'PENDING' | 'APPROVED' | 'REJECTED';
  @IsOptional() @IsIn(['pending', 'under_review', 'approved', 'rejected', 'disbursed', 'completed']) applicationStatus?: 'pending' | 'under_review' | 'approved' | 'rejected' | 'disbursed' | 'completed';
  @IsOptional() @IsString() @MaxLength(1000) adminNotes?: string | null;
  @IsOptional() @IsString() @MaxLength(160) verifiedBy?: string | null;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) verificationDate?: string | null;
  @IsOptional() @IsString() @MaxLength(160) approvedBy?: string | null;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) approvalDate?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) approvalRemarks?: string | null;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) approvedLoanAmount?: number | null;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) monthlyInstallment?: number | null;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) repaymentPeriod?: number | null;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) disbursementDate?: string | null;
  @IsOptional() @IsString() @MaxLength(1024) verifierSignature?: string | null;
  @IsOptional() @IsString() @MaxLength(1024) officerSignature?: string | null;
  @IsOptional() @IsString() @MaxLength(1024) approverSignature?: string | null;
  @IsOptional() @IsString() @MaxLength(1024) finalApprovalSignature?: string | null;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) signatureDate?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) specialConditions?: string | null;
}

@Injectable()
export class QardApplicationService {
  constructor(
    @InjectRepository(QardApplication)
    private readonly repo: Repository<QardApplication>,
    @InjectRepository(QardRepayment)
    private readonly repaymentRepo: Repository<QardRepayment>,
    private readonly dataSource: DataSource,
    @InjectRepository(SiteSettings)
    private readonly settingsRepo: Repository<SiteSettings>,
  ) {}

  private async enrichApplications(
    apps: QardApplication[],
  ): Promise<AdminQardApplicationResponse[]> {
    if (apps.length === 0) return [];
    const ids = apps.map((a) => a.id);
    const repayments = await this.repaymentRepo.find({
      where: { qardApplicationId: In(ids) },
    });
    const totals = new Map<string, { sum: number; count: number }>();
    for (const r of repayments) {
      const prev = totals.get(r.qardApplicationId) ?? { sum: 0, count: 0 };
      prev.sum += Number(r.amount) || 0;
      prev.count += 1;
      totals.set(r.qardApplicationId, prev);
    }
    return apps.map((app) => {
      const t = totals.get(app.id) ?? { sum: 0, count: 0 };
      const principal = Number(app.disbursedAmount ?? app.approvedLoanAmount ?? 0);
      const isDisbursedOrDone =
        app.applicationStatus === 'disbursed' || app.applicationStatus === 'completed';
      const remaining = isDisbursedOrDone ? Math.max(0, principal - t.sum) : 0;
      return {
        ...app,
        totalRepaid: t.sum.toFixed(2),
        remainingBalance: remaining.toFixed(2),
        repaymentCount: t.count,
      };
    });
  }

  async findAllAdmin(): Promise<AdminQardApplicationResponse[]> {
    const apps = await this.repo.find({ order: { createdAt: 'DESC' } });
    return this.enrichApplications(apps);
  }

  async create(dto: CreateQardApplicationDto): Promise<QardApplication> {
    if (
      !dto.applicantConsent ||
      !dto.guarantorRepaymentConsent ||
      !dto.guarantorInformationConsent ||
      !dto.guarantorCooperationConsent
    ) {
      throw new BadRequestException(
        'Applicant and guarantor consents are required',
      );
    }

    const today = new Date();
    const year = today.getUTCFullYear();
    const applicationNumber = `KJFR-QH-${year}-${Date.now().toString().slice(-6)}`;
    const referenceCode = `QH-${year}-${Date.now().toString(36).slice(-6).toUpperCase()}`;
    const applicationDate = today.toISOString().slice(0, 10);
    const settings = await this.settingsRepo.find({ take: 1 });
    const policy = settings[0];
    const entity = this.repo.create({
      referenceCode,
      applicationNumber,
      applicationDate,
      applicantName: dto.applicantName.trim(),
      applicantFatherName: dto.applicantFatherName.trim(),
      applicantPhone: dto.applicantPhone.trim(),
      applicantNid: dto.applicantNid.trim(),
      occupation: dto.occupation?.trim() || null,
      monthlyIncome: dto.monthlyIncome != null ? String(dto.monthlyIncome) : null,
      familyMembers: dto.familyMembers ?? null,
      presentAddress: dto.presentAddress.trim(),
      applicantPhoto: dto.applicantPhoto?.trim() || null,
      requestedLoanAmount: dto.requestedLoanAmount,
      loanPurpose: dto.loanPurpose.trim(),
      repaymentPeriod: null,
      repaymentDuration: dto.repaymentDuration,
      businessDescription: dto.businessDescription?.trim() || null,
      disbursementDate: dto.disbursementDate ?? null,
      nomineeName: dto.guarantorName.trim(),
      nomineePhone: dto.guarantorPhone.trim(),
      nomineeNid: dto.guarantorNid.trim(),
      nomineeOccupation: dto.guarantorOccupation?.trim() || null,
      nomineeRelation: dto.guarantorRelation.trim(),
      nomineeDateOfBirth: null,
      nomineeAddress: dto.guarantorAddress.trim(),
      nomineePhoto: dto.guarantorPhoto?.trim() || null,
      guarantorName: dto.guarantorName.trim(),
      guarantorFatherName: dto.guarantorFatherName.trim(),
      guarantorPhone: dto.guarantorPhone.trim(),
      guarantorNid: dto.guarantorNid.trim(),
      guarantorOccupation: dto.guarantorOccupation?.trim() || null,
      guarantorRelation: dto.guarantorRelation.trim(),
      guarantorAddress: dto.guarantorAddress.trim(),
      guarantorPhoto: dto.guarantorPhoto?.trim() || null,
      loanTerms: policy?.qardLoanTerms?.trim() || null,
      specialConditions: policy?.qardSpecialConditions?.trim() || null,
      applicantConsent: dto.applicantConsent,
      nomineeConsent: dto.guarantorRepaymentConsent,
      guarantorRepaymentConsent: dto.guarantorRepaymentConsent,
      guarantorInformationConsent: dto.guarantorInformationConsent,
      guarantorCooperationConsent: dto.guarantorCooperationConsent,
      declaration: policy?.qardDeclaration?.trim() || null,
      applicantSignature: dto.applicantSignature?.trim() || null,
      nomineeSignature: dto.guarantorSignature?.trim() || null,
      guarantorSignature: dto.guarantorSignature?.trim() || null,
      signatureDate: dto.signatureDate ?? null,
      applicationStatus: 'pending',
      status: 'PENDING',
    });
    return this.repo.save(entity);
  }

  async createAdmin(dto: CreateAdminQardApplicationDto): Promise<AdminQardApplicationResponse> {
    const created = await this.create(dto);
    const initial = dto.initialStatus ?? 'pending';
    if (initial === 'approved') {
      const approvedAmt = Number(dto.approvedLoanAmount ?? dto.requestedLoanAmount);
      if (!Number.isFinite(approvedAmt) || approvedAmt <= 0) {
        throw new BadRequestException('Enter a positive approved loan amount.');
      }
      created.status = 'APPROVED';
      created.applicationStatus = 'approved';
      created.approvedLoanAmount = approvedAmt.toFixed(2);
      created.approvalDate = new Date().toISOString().slice(0, 10);
    } else if (initial === 'under_review') {
      created.status = 'PENDING';
      created.applicationStatus = 'under_review';
    }
    if (dto.monthlyInstallment != null) {
      created.monthlyInstallment = String(dto.monthlyInstallment);
    }
    if (dto.adminNotes !== undefined) {
      created.adminNotes = dto.adminNotes?.trim() || null;
    }
    const saved = await this.repo.save(created);
    const [enriched] = await this.enrichApplications([saved]);
    return enriched;
  }

  async trackByCode(code: string) {
    const normalized = code.trim().toUpperCase();
    const item = await this.repo.findOne({
      where: { referenceCode: normalized },
    });
    if (!item) {
      throw new NotFoundException('Application tracking code not found');
    }
    return {
      referenceCode: item.referenceCode,
      purposeCategory: item.loanPurpose,
      requestedAmount: item.requestedLoanAmount,
      status: item.status,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  async updateStatus(id: string, dto: UpdateQardStatusDto): Promise<QardApplication> {
    return this.dataSource.transaction(async (manager) => {
      const applications = manager.getRepository(QardApplication);
      const entries = manager.getRepository(FinancialEntry);
      const existing = await applications.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!existing) throw new NotFoundException('Qard application not found');
      if (dto.status) existing.status = dto.status;
      if (dto.applicationStatus) {
        existing.applicationStatus = dto.applicationStatus;
        if (['approved', 'disbursed', 'completed'].includes(dto.applicationStatus)) {
          existing.status = 'APPROVED';
        } else if (dto.applicationStatus === 'rejected') {
          existing.status = 'REJECTED';
        } else {
          existing.status = 'PENDING';
        }
      }
      const nullableTextFields = [
        'adminNotes', 'verifiedBy', 'approvedBy', 'approvalRemarks',
        'verifierSignature', 'officerSignature', 'approverSignature',
        'finalApprovalSignature', 'specialConditions', 'disbursementDate',
        'verificationDate', 'approvalDate', 'signatureDate',
      ] as const;
      nullableTextFields.forEach((field) => {
        if (dto[field as keyof UpdateQardStatusDto] !== undefined) {
          (existing as unknown as Record<string, unknown>)[field] =
            dto[field as keyof UpdateQardStatusDto];
        }
      });
      if (dto.approvedLoanAmount !== undefined) {
        existing.approvedLoanAmount =
          dto.approvedLoanAmount == null ? null : String(dto.approvedLoanAmount);
      }
      if (dto.monthlyInstallment !== undefined) {
        existing.monthlyInstallment =
          dto.monthlyInstallment == null ? null : String(dto.monthlyInstallment);
      }
      if (dto.repaymentPeriod !== undefined) {
        existing.repaymentPeriod = dto.repaymentPeriod ?? null;
      }

      const saved = await applications.save(existing);
      const linkedEntry = await entries.findOne({
        where: { sourceQardApplicationId: saved.id },
      });
      const approvedAmount = Number(saved.approvedLoanAmount);
      if (saved.status === 'APPROVED') {
        if (!Number.isFinite(approvedAmount) || approvedAmount <= 0) {
          throw new BadRequestException(
            'Enter a positive approved loan amount before approving this application.',
          );
        }
        // Only post to the financial ledger once disbursed (or if an entry already exists).
        if (
          saved.applicationStatus === 'disbursed' ||
          saved.applicationStatus === 'completed' ||
          linkedEntry
        ) {
          const financialEntry = linkedEntry ?? entries.create();
          Object.assign(financialEntry, {
            date: saved.disbursementDate ?? saved.approvalDate ?? saved.applicationDate,
            type: 'expense' as const,
            category: 'কর্জে হাসানা ঋণ বিতরণ',
            title: `কর্জে হাসানা ঋণ বিতরণ — ${saved.applicantName}`,
            amount: String(saved.disbursedAmount ?? saved.approvedLoanAmount),
            fundName: 'কর্জে হাসানা তহবিল',
            homepageCard: 'qard-loan' as const,
            beneficiaryCount: 1,
            sourceQardApplicationId: saved.id,
            reference: saved.applicationNumber,
            isPublished: true,
          });
          await entries.save(financialEntry);
        }
      } else if (linkedEntry) {
        await entries.remove(linkedEntry);
      }
      return saved;
    });
  }

  async disburse(
    id: string,
    dto: DisburseQardDto,
  ): Promise<AdminQardApplicationResponse> {
    const saved = await this.dataSource.transaction(async (manager) => {
      const applications = manager.getRepository(QardApplication);
      const entries = manager.getRepository(FinancialEntry);
      const existing = await applications.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!existing) throw new NotFoundException('Qard application not found');
      if (existing.status === 'REJECTED') {
        throw new BadRequestException('Rejected applications cannot be disbursed.');
      }

      const amount = Number(dto.disbursedAmount ?? existing.approvedLoanAmount ?? 0);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new BadRequestException('Enter a positive loan amount before disbursement.');
      }

      existing.status = 'APPROVED';
      existing.applicationStatus = 'disbursed';
      existing.approvedLoanAmount = existing.approvedLoanAmount ?? amount.toFixed(2);
      existing.disbursedAmount = amount.toFixed(2);
      existing.disbursementDate = dto.disbursementDate;
      existing.disbursementAccount = DEFAULT_CASH_ACCOUNT;
      existing.disbursementReference = dto.disbursementReference?.trim() || null;
      if (dto.adminNotes !== undefined) {
        existing.adminNotes = dto.adminNotes?.trim() || null;
      }

      const updated = await applications.save(existing);

      const linkedEntry = await entries.findOne({
        where: { sourceQardApplicationId: updated.id },
      });
      const financialEntry = linkedEntry ?? entries.create();
      Object.assign(financialEntry, {
        date: updated.disbursementDate ?? updated.approvalDate ?? updated.applicationDate,
        type: 'expense' as const,
        category: 'কর্জে হাসানা ঋণ বিতরণ',
        title: `কর্জে হাসানা ঋণ বিতরণ — ${updated.applicantName}`,
        amount: amount.toFixed(2),
        fundName: 'কর্জে হাসানা তহবিল',
        homepageCard: 'qard-loan' as const,
        beneficiaryCount: 1,
        sourceQardApplicationId: updated.id,
        reference: updated.disbursementReference || updated.applicationNumber,
        isPublished: true,
      });
      await entries.save(financialEntry);

      return updated;
    });

    const [enriched] = await this.enrichApplications([saved]);
    return enriched;
  }

  async getAllRepayments() {
    const rows = await this.repaymentRepo.find({
      relations: { qardApplication: true },
      order: { paymentDate: 'DESC', createdAt: 'DESC' },
    });
    return rows.map((r) => ({
      id: r.id,
      qardApplicationId: r.qardApplicationId,
      amount: r.amount,
      paymentDate: r.paymentDate,
      paymentAccount: r.paymentAccount,
      referenceNo: r.referenceNo,
      notes: r.notes,
      receivedBy: r.receivedBy,
      financialEntryId: r.financialEntryId,
      createdAt: r.createdAt,
      applicantName: r.qardApplication?.applicantName ?? '—',
      applicantPhone: r.qardApplication?.applicantPhone ?? '—',
      referenceCode: r.qardApplication?.referenceCode ?? '—',
      applicationNumber: r.qardApplication?.applicationNumber ?? '—',
      applicationStatus: r.qardApplication?.applicationStatus ?? 'disbursed',
      principalAmount: String(
        r.qardApplication?.disbursedAmount ?? r.qardApplication?.approvedLoanAmount ?? '0',
      ),
    }));
  }

  async getRepayments(id: string): Promise<QardRepayment[]> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Qard application not found');
    return this.repaymentRepo.find({
      where: { qardApplicationId: id },
      order: { paymentDate: 'DESC', createdAt: 'DESC' },
    });
  }

  async addRepayment(
    id: string,
    dto: CreateQardRepaymentDto,
  ): Promise<{ repayment: QardRepayment; application: AdminQardApplicationResponse }> {
    const result = await this.dataSource.transaction(async (manager) => {
      const applications = manager.getRepository(QardApplication);
      const repayments = manager.getRepository(QardRepayment);
      const entries = manager.getRepository(FinancialEntry);

      const existing = await applications.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!existing) throw new NotFoundException('Qard application not found');
      if (
        existing.applicationStatus !== 'disbursed' &&
        existing.applicationStatus !== 'completed'
      ) {
        throw new BadRequestException(
          'Disburse the loan before collecting installments.',
        );
      }

      const principal = Number(existing.disbursedAmount ?? existing.approvedLoanAmount ?? 0);
      const pastRepayments = await repayments.find({ where: { qardApplicationId: id } });
      const alreadyPaid = pastRepayments.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
      const remainingBefore = Math.max(0, principal - alreadyPaid);

      const payAmount = Number(dto.amount);
      if (!Number.isFinite(payAmount) || payAmount <= 0) {
        throw new BadRequestException('Installment amount must be greater than zero.');
      }
      if (payAmount > remainingBefore + 0.01) {
        throw new BadRequestException(
          `Installment amount exceeds remaining balance (${remainingBefore.toFixed(2)}).`,
        );
      }

      const refNo =
        dto.referenceNo?.trim() ||
        `KST-${existing.referenceCode}-${pastRepayments.length + 1}`;

      const incomeEntry = entries.create({
        date: dto.paymentDate,
        type: 'income',
        category: 'কর্জে হাসানা ফেরত (কিস্তি)',
        title: `কিস্তি আদায় — ${existing.applicantName}`,
        amount: payAmount.toFixed(2),
        fundName: 'কর্জে হাসানা তহবিল',
        homepageCard: 'qard-loan',
        beneficiaryCount: 0,
        reference: refNo,
        isPublished: true,
      });
      const savedEntry = await entries.save(incomeEntry);

      const repayment = repayments.create({
        qardApplicationId: id,
        amount: payAmount.toFixed(2),
        paymentDate: dto.paymentDate,
        paymentAccount: DEFAULT_CASH_ACCOUNT,
        referenceNo: refNo,
        notes: dto.notes?.trim() || null,
        receivedBy: dto.receivedBy?.trim() || null,
        financialEntryId: savedEntry.id,
      });
      const savedRepayment = await repayments.save(repayment);

      const newRemaining = Math.max(0, principal - (alreadyPaid + payAmount));
      existing.applicationStatus = newRemaining <= 0.01 ? 'completed' : 'disbursed';
      const updatedApp = await applications.save(existing);

      return { savedRepayment, updatedApp };
    });

    const [enriched] = await this.enrichApplications([result.updatedApp]);
    return { repayment: result.savedRepayment, application: enriched };
  }

  async removeRepayment(
    id: string,
    repaymentId: string,
  ): Promise<AdminQardApplicationResponse> {
    const updatedApp = await this.dataSource.transaction(async (manager) => {
      const applications = manager.getRepository(QardApplication);
      const repayments = manager.getRepository(QardRepayment);
      const entries = manager.getRepository(FinancialEntry);

      const existing = await applications.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!existing) throw new NotFoundException('Qard application not found');

      const repayment = await repayments.findOne({
        where: { id: repaymentId, qardApplicationId: id },
      });
      if (!repayment) throw new NotFoundException('Repayment entry not found');

      if (repayment.financialEntryId) {
        const linked = await entries.findOne({ where: { id: repayment.financialEntryId } });
        if (linked) await entries.remove(linked);
      }
      await repayments.remove(repayment);

      const principal = Number(existing.disbursedAmount ?? existing.approvedLoanAmount ?? 0);
      const remainingRows = await repayments.find({ where: { qardApplicationId: id } });
      const totalPaid = remainingRows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
      existing.applicationStatus =
        principal > 0 && principal - totalPaid <= 0.01 ? 'completed' : 'disbursed';
      return applications.save(existing);
    });

    const [enriched] = await this.enrichApplications([updatedApp]);
    return enriched;
  }

  async remove(id: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const applications = manager.getRepository(QardApplication);
      const repayments = manager.getRepository(QardRepayment);
      const entries = manager.getRepository(FinancialEntry);

      const existing = await applications.findOne({ where: { id } });
      if (!existing) throw new NotFoundException('Qard application not found');

      const linkedExpense = await entries.findOne({
        where: { sourceQardApplicationId: id },
      });
      if (linkedExpense) await entries.remove(linkedExpense);

      const pastRepayments = await repayments.find({ where: { qardApplicationId: id } });
      const repaymentEntryIds = pastRepayments
        .map((r) => r.financialEntryId)
        .filter((entryId): entryId is string => Boolean(entryId));
      if (repaymentEntryIds.length > 0) {
        await entries.delete({ id: In(repaymentEntryIds) });
      }

      await applications.remove(existing);
    });
  }
}

@ApiTags('Public - Qard Applications')
@Controller('public/qard-applications')
export class PublicQardApplicationController {
  constructor(private readonly service: QardApplicationService) {}

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @SkipCsrf()
  async create(@Body() dto: CreateQardApplicationDto) {
    return {
      message: 'Qard application submitted successfully',
      data: await this.service.create(dto),
    };
  }

  @Get('track/:code')
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  async track(@Param('code') code: string) {
    return {
      message: 'Application tracking status retrieved successfully',
      data: await this.service.trackByCode(code),
    };
  }
}

@ApiTags('Admin - Qard Applications')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller('admin/qard-applications')
export class AdminQardApplicationController {
  constructor(private readonly service: QardApplicationService) {}

  @Get()
  async list() {
    return {
      message: 'Qard applications retrieved successfully',
      data: await this.service.findAllAdmin(),
    };
  }

  @Post()
  async createAdmin(@Body() dto: CreateAdminQardApplicationDto) {
    return {
      message: 'Qard application created successfully',
      data: await this.service.createAdmin(dto),
    };
  }

  @Patch(':id/status')
  async updateStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateQardStatusDto) {
    return {
      message: 'Qard application status updated successfully',
      data: await this.service.updateStatus(id, dto),
    };
  }

  @Post(':id/disburse')
  async disburse(@Param('id', ParseUUIDPipe) id: string, @Body() dto: DisburseQardDto) {
    return {
      message: 'Loan disbursed and posted to ledger successfully',
      data: await this.service.disburse(id, dto),
    };
  }

  @Get('repayments/all')
  async getAllRepayments() {
    return {
      message: 'All repayments retrieved successfully',
      data: await this.service.getAllRepayments(),
    };
  }

  @Get(':id/repayments')
  async getRepayments(@Param('id', ParseUUIDPipe) id: string) {
    return {
      message: 'Repayments retrieved successfully',
      data: await this.service.getRepayments(id),
    };
  }

  @Post(':id/repayments')
  async addRepayment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateQardRepaymentDto,
  ) {
    return {
      message: 'Installment collected successfully',
      data: await this.service.addRepayment(id, dto),
    };
  }

  @Delete(':id/repayments/:repaymentId')
  async removeRepayment(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('repaymentId', ParseUUIDPipe) repaymentId: string,
  ) {
    return {
      message: 'Repayment deleted successfully',
      data: await this.service.removeRepayment(id, repaymentId),
    };
  }

  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.remove(id);
    return {
      message: 'Qard application deleted permanently',
      data: null,
    };
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([QardApplication, QardRepayment, FinancialEntry, SiteSettings])],
  controllers: [PublicQardApplicationController, AdminQardApplicationController],
  providers: [QardApplicationService],
})
export class QardApplicationModule {}
