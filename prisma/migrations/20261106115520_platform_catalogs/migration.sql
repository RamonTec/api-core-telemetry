-- CreateTable
CREATE TABLE `state` (
    `id` INTEGER NOT NULL,
    `iso_code` CHAR(4) NOT NULL,
    `name` VARCHAR(80) NOT NULL,

    UNIQUE INDEX `state_iso_code_key`(`iso_code`),
    UNIQUE INDEX `state_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `municipality` (
    `id` INTEGER NOT NULL,
    `state_id` INTEGER NOT NULL,
    `name` VARCHAR(80) NOT NULL,

    UNIQUE INDEX `municipality_state_id_name_key`(`state_id`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `parish` (
    `id` INTEGER NOT NULL,
    `municipality_id` INTEGER NOT NULL,
    `name` VARCHAR(80) NOT NULL,

    UNIQUE INDEX `parish_municipality_id_name_key`(`municipality_id`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `industry` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(20) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `industry_code_key`(`code`),
    UNIQUE INDEX `industry_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `terms_version` (
    `id` CHAR(36) NOT NULL,
    `version` VARCHAR(20) NOT NULL,
    `document_url` VARCHAR(500) NOT NULL,
    `content_hash` CHAR(64) NOT NULL,
    `published_at` DATETIME(3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `terms_version_version_key`(`version`),
    INDEX `terms_version_published_at_idx`(`published_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `municipality` ADD CONSTRAINT `municipality_state_id_fkey` FOREIGN KEY (`state_id`) REFERENCES `state`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `parish` ADD CONSTRAINT `parish_municipality_id_fkey` FOREIGN KEY (`municipality_id`) REFERENCES `municipality`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
