import { MigrationInterface, QueryRunner } from "typeorm";

export class AddingEnvColumnToFeatureFlagAuditLogTable1770603037645 implements MigrationInterface {
    name = 'AddingEnvColumnToFeatureFlagAuditLogTable1770603037645'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."feature_flag_audit_log_env_enum" AS ENUM('dev', 'staging', 'production')`);
        await queryRunner.query(`ALTER TABLE "feature_flag_audit_log" ADD "env" "public"."feature_flag_audit_log_env_enum" NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "feature_flag_audit_log" DROP COLUMN "env"`);
        await queryRunner.query(`DROP TYPE "public"."feature_flag_audit_log_env_enum"`);
    }

}
