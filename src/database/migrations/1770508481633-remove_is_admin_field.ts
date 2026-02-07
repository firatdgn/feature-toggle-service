import { MigrationInterface, QueryRunner } from "typeorm";

export class RemoveIsAdminField1770508481633 implements MigrationInterface {
    name = 'RemoveIsAdminField1770508481633'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "admin_user" DROP COLUMN "isAdmin"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "admin_user" ADD "isAdmin" boolean NOT NULL DEFAULT false`);
    }

}
