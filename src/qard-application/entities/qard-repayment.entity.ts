import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { QardApplication } from './qard-application.entity';

@Entity({ name: 'qard_repayments' })
@Index('idx_qard_repayments_application_date', ['qardApplicationId', 'paymentDate'])
export class QardRepayment {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'qard_application_id', type: 'uuid' })
  qardApplicationId!: string;

  @ManyToOne(() => QardApplication, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'qard_application_id' })
  qardApplication!: QardApplication;

  @Column({ type: 'numeric', precision: 14, scale: 2 })
  amount!: string;

  @Column({ name: 'payment_date', type: 'date' })
  paymentDate!: string;

  @Column({
    name: 'payment_account',
    type: 'varchar',
    length: 120,
    default: '১০১০: নগদ ক্যাশ কাউন্টার (Cash)',
  })
  paymentAccount!: string;

  @Column({ name: 'reference_no', type: 'varchar', length: 120, nullable: true })
  referenceNo!: string | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({ name: 'received_by', type: 'varchar', length: 160, nullable: true })
  receivedBy!: string | null;

  @Column({ name: 'financial_entry_id', type: 'uuid', nullable: true })
  financialEntryId!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
