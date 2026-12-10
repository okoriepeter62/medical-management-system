-- CreateEnum
CREATE TYPE "BloodGroup" AS ENUM ('A_POSITIVE', 'A_NEGATIVE', 'B_POSITIVE', 'B_NEGATIVE', 'AB_POSITIVE', 'AB_NEGATIVE', 'O_POSITIVE', 'O_NEGATIVE');

-- CreateEnum
CREATE TYPE "PatientStatus" AS ENUM ('WAITING', 'IN_TRIAGE', 'WITH_DOCTOR', 'ADMITTED', 'DISCHARGED');

-- AlterTable
ALTER TABLE "patient_profiles" ADD COLUMN     "allergies" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "bloodGroup" "BloodGroup",
ADD COLUMN     "status" "PatientStatus" NOT NULL DEFAULT 'WAITING';
