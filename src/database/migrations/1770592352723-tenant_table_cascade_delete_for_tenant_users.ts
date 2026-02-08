import { MigrationInterface, QueryRunner } from "typeorm";

export class TenantTableCascadeDeleteForTenantUsers1770592352723 implements MigrationInterface {
    name = 'TenantTableCascadeDeleteForTenantUsers1770592352723'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "feature_flag" DROP CONSTRAINT "FK_6e8f8fb0ba64a4ccecfef908a06"`);
        await queryRunner.query(`ALTER TABLE "feature_flag" DROP CONSTRAINT "FK_82ed2986817a9ca931de7bdd498"`);
        await queryRunner.query(`ALTER TABLE "tenant_user" DROP CONSTRAINT "FK_3fcaa9dbb974f9b1fdccc196926"`);
        await queryRunner.query(`ALTER TABLE "feature_flag" ADD CONSTRAINT "FK_6e8f8fb0ba64a4ccecfef908a06" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "feature_flag" ADD CONSTRAINT "FK_82ed2986817a9ca931de7bdd498" FOREIGN KEY ("feature_id") REFERENCES "feature"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "tenant_user" ADD CONSTRAINT "FK_3fcaa9dbb974f9b1fdccc196926" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "tenant_user" DROP CONSTRAINT "FK_3fcaa9dbb974f9b1fdccc196926"`);
        await queryRunner.query(`ALTER TABLE "feature_flag" DROP CONSTRAINT "FK_82ed2986817a9ca931de7bdd498"`);
        await queryRunner.query(`ALTER TABLE "feature_flag" DROP CONSTRAINT "FK_6e8f8fb0ba64a4ccecfef908a06"`);
        await queryRunner.query(`ALTER TABLE "tenant_user" ADD CONSTRAINT "FK_3fcaa9dbb974f9b1fdccc196926" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "feature_flag" ADD CONSTRAINT "FK_82ed2986817a9ca931de7bdd498" FOREIGN KEY ("feature_id") REFERENCES "feature"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "feature_flag" ADD CONSTRAINT "FK_6e8f8fb0ba64a4ccecfef908a06" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
