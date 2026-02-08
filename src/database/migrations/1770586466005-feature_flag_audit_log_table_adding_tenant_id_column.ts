import { MigrationInterface, QueryRunner } from "typeorm";

export class FeatureFlagAuditLogTableAddingTenantIdColumn1770586466005 implements MigrationInterface {
    name = 'FeatureFlagAuditLogTableAddingTenantIdColumn1770586466005'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "feature_flag_audit_log" ADD "tenant_id" character varying NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "feature_flag_audit_log" DROP COLUMN "tenant_id"`);
    }

}
