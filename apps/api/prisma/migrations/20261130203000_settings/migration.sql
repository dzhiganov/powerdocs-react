-- AlterTable
ALTER TABLE "User" ADD COLUMN     "avatar" TEXT NOT NULL DEFAULT '🙂',
ADD COLUMN     "commentColor" TEXT NOT NULL DEFAULT 'yellow',
ADD COLUMN     "theme" TEXT NOT NULL DEFAULT 'light';

