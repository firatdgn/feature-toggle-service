import { MigrationInterface, QueryRunner } from "typeorm";

export class FeatureFlagAuditLogTableAddingFeatureIdColumn1770585902249 implements MigrationInterface {
    name = 'FeatureFlagAuditLogTableAddingFeatureIdColumn1770585902249'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "feature_flag_audit_log" ADD "feature_flag_id" character varying NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "feature_flag_audit_log" DROP COLUMN "feature_flag_id"`);
    }

}
