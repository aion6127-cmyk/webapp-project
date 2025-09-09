-- CreateTable
CREATE TABLE "territories" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "geom" TEXT NOT NULL,
    "routes" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "territories_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "territories" ADD CONSTRAINT "territories_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
