import { MigrationInterface, QueryRunner } from "typeorm";

export class FeatureFlagAuditLogTableRemoveFk1770585574523 implements MigrationInterface {
    name = 'FeatureFlagAuditLogTableRemoveFk1770585574523'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "feature_flag_audit_log" DROP CONSTRAINT "FK_0340e8f9246ad46945670c53fd1"`);
        await queryRunner.query(`ALTER TABLE "feature_flag_audit_log" DROP COLUMN "feature_flag_id"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "feature_flag_audit_log" ADD "feature_flag_id" uuid`);
        await queryRunner.query(`ALTER TABLE "feature_flag_audit_log" ADD CONSTRAINT "FK_0340e8f9246ad46945670c53fd1" FOREIGN KEY ("feature_flag_id") REFERENCES "feature_flag"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

}
