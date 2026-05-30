import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Repara BDs creadas sin `updated_at` (DDL manual o migración incompleta en Supabase).
 */
export class RepairMissingUpdatedAt1778341464266 implements MigrationInterface {
  name = "RepairMissingUpdatedAt1778341464266";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "meetings"
      ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now();
    `);
    await queryRunner.query(`
      ALTER TABLE "minutes"
      ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now();
    `);
    await queryRunner.query(`
      ALTER TABLE "commitments"
      ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now();
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "commitments" DROP COLUMN IF EXISTS "updated_at";`);
    await queryRunner.query(`ALTER TABLE "minutes" DROP COLUMN IF EXISTS "updated_at";`);
    await queryRunner.query(`ALTER TABLE "meetings" DROP COLUMN IF EXISTS "updated_at";`);
  }
}
