ALTER TABLE "User"
ADD COLUMN "authUserId" TEXT;

ALTER TABLE "Customer"
ADD COLUMN "authUserId" TEXT;

CREATE UNIQUE INDEX "User_authUserId_key" ON "User"("authUserId");
CREATE UNIQUE INDEX "Customer_authUserId_key" ON "Customer"("authUserId");
