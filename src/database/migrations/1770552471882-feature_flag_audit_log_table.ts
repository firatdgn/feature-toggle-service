import { MigrationInterface, QueryRunner } from "typeorm";

export class FeatureFlagAuditLogTable1770552471882 implements MigrationInterface {
    name = 'FeatureFlagAuditLogTable1770552471882'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."feature_flag_audit_log_action_enum" AS ENUM('create', 'update', 'delete')`);
        await queryRunner.query(`CREATE TYPE "public"."feature_flag_audit_log_actor_type_enum" AS ENUM('admin', 'tenant')`);
        await queryRunner.query(`CREATE TABLE "feature_flag_audit_log" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "action" "public"."feature_flag_audit_log_action_enum" NOT NULL, "actor_id" character varying NOT NULL, "actor_type" "public"."feature_flag_audit_log_actor_type_enum" NOT NULL, "before" jsonb, "after" jsonb, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "feature_flag_id" uuid, CONSTRAINT "PK_55e563eae2d79dbabf41343ad68" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "feature_flag_audit_log" ADD CONSTRAINT "FK_0340e8f9246ad46945670c53fd1" FOREIGN KEY ("feature_flag_id") REFERENCES "feature_flag"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "feature_flag_audit_log" DROP CONSTRAINT "FK_0340e8f9246ad46945670c53fd1"`);
        await queryRunner.query(`DROP TABLE "feature_flag_audit_log"`);
        await queryRunner.query(`DROP TYPE "public"."feature_flag_audit_log_actor_type_enum"`);
        await queryRunner.query(`DROP TYPE "public"."feature_flag_audit_log_action_enum"`);
    }

}
