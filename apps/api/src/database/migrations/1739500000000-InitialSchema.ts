import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1739500000000 implements MigrationInterface {
  name = 'InitialSchema1739500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."wallets_current_risk_category_enum" AS ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."risk_scores_category_enum" AS ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."risk_labels_label_enum" AS ENUM('SCAM', 'HACK', 'SANCTIONED', 'MIXER', 'DARKNET', 'EXCHANGE')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."alerts_severity_enum" AS ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."ingestion_jobs_status_enum" AS ENUM('PENDING', 'RUNNING', 'COMPLETED', 'FAILED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "email" character varying NOT NULL,
        "password_hash" character varying NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "PK_users" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "wallets" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "address" character varying NOT NULL,
        "balance" numeric(36,18) NOT NULL DEFAULT '0',
        "first_seen" TIMESTAMP WITH TIME ZONE,
        "last_seen" TIMESTAMP WITH TIME ZONE,
        "total_tx_count" integer NOT NULL DEFAULT 0,
        "total_received" numeric(36,18) NOT NULL DEFAULT '0',
        "total_sent" numeric(36,18) NOT NULL DEFAULT '0',
        "counterparty_count" integer NOT NULL DEFAULT 0,
        "current_risk_score" integer NOT NULL DEFAULT 0,
        "current_risk_category" "public"."wallets_current_risk_category_enum" NOT NULL DEFAULT 'LOW',
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_wallets_address" UNIQUE ("address"),
        CONSTRAINT "PK_wallets" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_wallets_address" ON "wallets" ("address")`);
    await queryRunner.query(
      `CREATE INDEX "IDX_wallets_current_risk_category" ON "wallets" ("current_risk_category")`,
    );

    await queryRunner.query(`
      CREATE TABLE "transactions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "hash" character varying NOT NULL,
        "from_address" character varying NOT NULL,
        "to_address" character varying NOT NULL,
        "value" numeric(36,18) NOT NULL,
        "timestamp" TIMESTAMP WITH TIME ZONE NOT NULL,
        "block_number" bigint NOT NULL,
        "wallet_id" uuid,
        CONSTRAINT "UQ_transactions_hash" UNIQUE ("hash"),
        CONSTRAINT "PK_transactions" PRIMARY KEY ("id"),
        CONSTRAINT "FK_transactions_wallet" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE SET NULL
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_transactions_hash" ON "transactions" ("hash")`);
    await queryRunner.query(`CREATE INDEX "IDX_transactions_from_address" ON "transactions" ("from_address")`);
    await queryRunner.query(`CREATE INDEX "IDX_transactions_to_address" ON "transactions" ("to_address")`);
    await queryRunner.query(`CREATE INDEX "IDX_transactions_timestamp" ON "transactions" ("timestamp")`);

    await queryRunner.query(`
      CREATE TABLE "risk_scores" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "wallet_id" uuid NOT NULL,
        "score" integer NOT NULL,
        "category" "public"."risk_scores_category_enum" NOT NULL,
        "factors" jsonb NOT NULL,
        "computed_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        CONSTRAINT "PK_risk_scores" PRIMARY KEY ("id"),
        CONSTRAINT "FK_risk_scores_wallet" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_risk_scores_computed_at" ON "risk_scores" ("computed_at")`);

    await queryRunner.query(`
      CREATE TABLE "risk_labels" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "wallet_address" character varying NOT NULL,
        "label" "public"."risk_labels_label_enum" NOT NULL,
        "source" character varying NOT NULL DEFAULT 'seed',
        "notes" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_risk_labels" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_risk_labels_wallet_address" ON "risk_labels" ("wallet_address")`);

    await queryRunner.query(`
      CREATE TABLE "alerts" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "wallet_address" character varying NOT NULL,
        "tx_hash" character varying,
        "severity" "public"."alerts_severity_enum" NOT NULL,
        "reason" text NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_alerts" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_alerts_wallet_address" ON "alerts" ("wallet_address")`);
    await queryRunner.query(`CREATE INDEX "IDX_alerts_created_at" ON "alerts" ("created_at")`);

    await queryRunner.query(`
      CREATE TABLE "ingestion_jobs" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "wallet_address" character varying NOT NULL,
        "status" "public"."ingestion_jobs_status_enum" NOT NULL DEFAULT 'PENDING',
        "progress" integer NOT NULL DEFAULT 0,
        "error" text,
        "warning" text,
        "started_at" TIMESTAMP WITH TIME ZONE,
        "completed_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_ingestion_jobs" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_ingestion_jobs_wallet_address" ON "ingestion_jobs" ("wallet_address")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "ingestion_jobs"`);
    await queryRunner.query(`DROP TABLE "alerts"`);
    await queryRunner.query(`DROP TABLE "risk_labels"`);
    await queryRunner.query(`DROP TABLE "risk_scores"`);
    await queryRunner.query(`DROP TABLE "transactions"`);
    await queryRunner.query(`DROP TABLE "wallets"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."ingestion_jobs_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."alerts_severity_enum"`);
    await queryRunner.query(`DROP TYPE "public"."risk_labels_label_enum"`);
    await queryRunner.query(`DROP TYPE "public"."risk_scores_category_enum"`);
    await queryRunner.query(`DROP TYPE "public"."wallets_current_risk_category_enum"`);
  }
}
