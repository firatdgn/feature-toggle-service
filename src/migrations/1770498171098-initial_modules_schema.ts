import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialModulesSchema1770498171098 implements MigrationInterface {
    name = 'InitialModulesSchema1770498171098'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "feature" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_03930932f909ca4be8e33d16a2d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."feature_flag_env_enum" AS ENUM('dev', 'staging', 'production')`);
        await queryRunner.query(`CREATE TABLE "feature_flag" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "env" "public"."feature_flag_env_enum" NOT NULL, "enabled" boolean NOT NULL, "limit" jsonb, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "tenant_id" uuid, "feature_id" uuid, CONSTRAINT "PK_f390205410d884907604a90c0f4" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_113bb073fa176e855ad8af1495" ON "feature_flag" ("tenant_id", "env") `);
        await queryRunner.query(`CREATE TABLE "tenant" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_da8c6efd67bb301e810e56ac139" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "tenant_user" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "email" character varying NOT NULL, "password" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "tenant_id" uuid, CONSTRAINT "UQ_80e5f0171fb2f6ac7196005f30b" UNIQUE ("email"), CONSTRAINT "PK_e3e19758bdf4e2c62318a629929" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "admin_user" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "email" character varying NOT NULL, "password" character varying, "isAdmin" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_840ac5cd67be99efa5cd989bf9f" UNIQUE ("email"), CONSTRAINT "PK_a28028ba709cd7e5053a86857b4" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "feature_flag" ADD CONSTRAINT "FK_6e8f8fb0ba64a4ccecfef908a06" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "feature_flag" ADD CONSTRAINT "FK_82ed2986817a9ca931de7bdd498" FOREIGN KEY ("feature_id") REFERENCES "feature"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "tenant_user" ADD CONSTRAINT "FK_3fcaa9dbb974f9b1fdccc196926" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "tenant_user" DROP CONSTRAINT "FK_3fcaa9dbb974f9b1fdccc196926"`);
        await queryRunner.query(`ALTER TABLE "feature_flag" DROP CONSTRAINT "FK_82ed2986817a9ca931de7bdd498"`);
        await queryRunner.query(`ALTER TABLE "feature_flag" DROP CONSTRAINT "FK_6e8f8fb0ba64a4ccecfef908a06"`);
        await queryRunner.query(`DROP TABLE "admin_user"`);
        await queryRunner.query(`DROP TABLE "tenant_user"`);
        await queryRunner.query(`DROP TABLE "tenant"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_113bb073fa176e855ad8af1495"`);
        await queryRunner.query(`DROP TABLE "feature_flag"`);
        await queryRunner.query(`DROP TYPE "public"."feature_flag_env_enum"`);
        await queryRunner.query(`DROP TABLE "feature"`);
    }

}
