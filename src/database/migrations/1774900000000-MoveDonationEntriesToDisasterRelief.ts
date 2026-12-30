import { MigrationInterface, QueryRunner } from 'typeorm';

export class MoveDonationEntriesToDisasterRelief1774900000000 implements MigrationInterface {
  name = 'MoveDonationEntriesToDisasterRelief1774900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "financial_entries"
       SET "homepage_card" = 'disaster-relief'
       WHERE "reference" LIKE 'DON-%'
         AND "type" = 'income'
         AND ("homepage_card" IS NULL OR "homepage_card" = 'none')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "financial_entries"
       SET "homepage_card" = 'none'
       WHERE "reference" LIKE 'DON-%'
         AND "type" = 'income'
         AND "homepage_card" = 'disaster-relief'`,
    );
  }
}
