import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddQardDisbursementAndRepayments1774800000000 implements MigrationInterface {
  name = 'AddQardDisbursementAndRepayments1774800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "qard_applications"
       ADD COLUMN IF NOT EXISTS "disbursed_amount" numeric(14,2),
       ADD COLUMN IF NOT EXISTS "disbursement_account" varchar(120),
       ADD COLUMN IF NOT EXISTS "disbursement_reference" varchar(120)`,
    );

    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS "qard_repayments" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "qard_application_id" uuid NOT NULL REFERENCES "qard_applications"("id") ON DELETE CASCADE,
        "amount" numeric(14,2) NOT NULL,
        "payment_date" date NOT NULL,
        "payment_account" varchar(120) NOT NULL DEFAULT '১০১০: নগদ ক্যাশ কাউন্টার (Cash)',
        "reference_no" varchar(120),
        "notes" text,
        "received_by" varchar(160),
        "financial_entry_id" uuid,
        "created_at" timestamptz NOT NULL DEFAULT now()
      )`,
    );

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_qard_repayments_application_date"
       ON "qard_repayments" ("qard_application_id", "payment_date")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_qard_repayments_application_date"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "qard_repayments"`);
    await queryRunner.query(
      `ALTER TABLE "qard_applications"
       DROP COLUMN IF EXISTS "disbursement_reference",
       DROP COLUMN IF EXISTS "disbursement_account",
       DROP COLUMN IF EXISTS "disbursed_amount"`,
    );
  }
}
