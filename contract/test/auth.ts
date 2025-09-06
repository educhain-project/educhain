import assert from "assert";
import { network } from "hardhat";
import { describe, it, beforeEach } from "node:test";
import type { PublicClient, WalletClient, Address } from "viem";

describe("Auth Tests", function () {
  let credentialRegistry: any;
  let viem: any;
  let publicClient: PublicClient;
  let institution: WalletClient;
  let student: WalletClient;
  let admin: WalletClient;
  let unregistered: WalletClient;
  let other: WalletClient;
  let newWallet: WalletClient; // For generating a fresh wallet

  beforeEach(async function () {
    const networkConnection = await network.connect();
    viem = networkConnection.viem;
    publicClient = await viem.getPublicClient();
    const wallets = await viem.getWalletClients();
    [institution, student, admin, unregistered, other, newWallet] = wallets;

    // Deploy contract with admin
    credentialRegistry = await viem.deployContract("CredentialRegistry", [
      [admin.account!.address], // Array of admin addresses
    ]);
  });

  describe("Pending Institution Management", function () {
    it("Should submit institution for verification successfully", async function () {
      const testCid = "QmTestInstitutionData123";

      await credentialRegistry.write.submitInstitutionForVerification(
        [testCid],
        {
          account: institution.account,
        }
      );

      const role = await credentialRegistry.read.getRole([
        institution.account!.address,
      ]);
      assert.equal(role, 3); // Role.Pending = 3
    });

    it("Should emit InstitutionStatusUpdate event when submitting for verification", async function () {
      const testCid = "QmTestInstitutionData123";

      const hash =
        await credentialRegistry.write.submitInstitutionForVerification(
          [testCid],
          {
            account: institution.account,
          }
        );

      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      const logs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: receipt.blockNumber,
        toBlock: receipt.blockNumber,
      });

      assert(logs.length > 0, "No events emitted");
    });

    it("Should fail when submitting empty CID", async function () {
      try {
        await credentialRegistry.write.submitInstitutionForVerification([""], {
          account: institution.account,
        });
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("CID cannot be empty"));
      }
    });

    it("Should fail when already verified institution tries to submit again", async function () {
      try {
        await credentialRegistry.write.submitInstitutionForVerification(
          ["QmTest123"],
          {
            account: institution.account,
          }
        );
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("User is already an Institution"));
      }
    });

    it("Should fail when already pending institution tries to submit again", async function () {
      // First submission
      await credentialRegistry.write.submitInstitutionForVerification(
        ["QmTest123"],
        {
          account: institution.account,
        }
      );

      try {
        // Second submission
        await credentialRegistry.write.submitInstitutionForVerification(
          ["QmTest456"],
          {
            account: institution.account,
          }
        );
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("User is already pending verification"));
      }
    });

    it("Should approve pending institution successfully", async function () {
      // Submit institution for verification
      const testCid = "QmTestInstitutionData123";
      await credentialRegistry.write.submitInstitutionForVerification(
        [testCid],
        {
          account: institution.account?.address,
        }
      );

      // Admin approves institution
      await credentialRegistry.write.approveInstitution(
        [institution.account?.address],
        {
          account: admin.account?.address,
        }
      );

      const role = await credentialRegistry.read.getRole([
        institution.account?.address,
      ]);
      assert.equal(role, 1); // Role.Institution = 1
    });

    it("Should fail when non-admin tries to approve institution", async function () {
      // Submit institution for verification
      await credentialRegistry.write.submitInstitutionForVerification(
        ["QmTest123"],
        {
          account: institution.account,
        }
      );

      try {
        // Non-admin tries to approve
        await credentialRegistry.write.approveInstitution(
          [institution.account!.address],
          {
            account: student.account,
          }
        );
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("Only admins are authorized"));
      }
    });

    it("Should fail when approving non-pending institution", async function () {
      try {
        // Try to approve institution that never submitted
        await credentialRegistry.write.approveInstitution(
          [institution.account!.address],
          {
            account: admin.account,
          }
        );
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(
          error.message.includes("Institution is not pending verification")
        );
      }
    });

    it("Should reject pending institution successfully", async function () {
      // Submit institution for verification
      await credentialRegistry.write.submitInstitutionForVerification(
        ["QmTest123"],
        {
          account: institution.account,
        }
      );

      // Admin rejects institution
      await credentialRegistry.write.rejectInstitution(
        [institution.account!.address],
        {
          account: admin.account,
        }
      );

      const role = await credentialRegistry.read.getRole([
        institution.account!.address,
      ]);
      assert.equal(role, 0); // Role.None = 0
    });

    it("Should reject verified institution successfully", async function () {
      // Submit and approve institution
      await credentialRegistry.write.submitInstitutionForVerification(
        ["QmTest123"],
        {
          account: institution.account,
        }
      );
      await credentialRegistry.write.approveInstitution(
        [institution.account!.address],
        {
          account: admin.account,
        }
      );

      // Admin rejects institution
      await credentialRegistry.write.rejectInstitution(
        [institution.account!.address],
        {
          account: admin.account,
        }
      );

      const role = await credentialRegistry.read.getRole([
        institution.account!.address,
      ]);
      assert.equal(role, 0); // Role.None = 0
    });

    it("Should fail when non-admin tries to reject institution", async function () {
      // Submit institution for verification
      await credentialRegistry.write.submitInstitutionForVerification(
        ["QmTest123"],
        {
          account: institution.account,
        }
      );

      try {
        // Non-admin tries to reject
        await credentialRegistry.write.rejectInstitution(
          [institution.account!.address],
          {
            account: student.account,
          }
        );
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("Only admins are authorized"));
      }
    });

    it("Should get pending institutions list (admin only)", async function () {
      // Submit multiple institutions for verification
      const testCid1 = "QmTestInstitution1";
      const testCid2 = "QmTestInstitution2";

      await credentialRegistry.write.submitInstitutionForVerification(
        [testCid1],
        {
          account: institution.account,
        }
      );
      await credentialRegistry.write.submitInstitutionForVerification(
        [testCid2],
        {
          account: student.account,
        }
      );

      const pendingInstitutions =
        await credentialRegistry.read.getPendingInstitutions({
          account: admin.account,
        });

      assert.equal(pendingInstitutions.length, 2);
      assert.equal(pendingInstitutions[0].role, 3); // Role.Pending = 3
      assert.equal(pendingInstitutions[1].role, 3); // Role.Pending = 3
    });

    it("Should fail when non-admin tries to get pending institutions", async function () {
      try {
        await credentialRegistry.read.getPendingInstitutions({
          account: student.account,
        });
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("Only admins are authorized"));
      }
    });

    it("Should get verified institutions list (admin only)", async function () {
      // Submit and approve institution
      await credentialRegistry.write.submitInstitutionForVerification(
        ["QmTest123"],
        {
          account: institution.account,
        }
      );
      await credentialRegistry.write.approveInstitution(
        [institution.account!.address],
        {
          account: admin.account,
        }
      );

      const verifiedInstitutions =
        await credentialRegistry.read.getVerifiedInstitutions({
          account: admin.account,
        });

      assert.equal(verifiedInstitutions.length, 1);
      assert.equal(verifiedInstitutions[0].role, 1); // Role.Institution = 1
    });
  });

  describe("Employer Registration", function () {
    it("Should register as employer successfully", async function () {
      const testCid = "QmTestEmployerData123";
      // Register as employer
      await credentialRegistry.write.registerEmployer([testCid], {
        account: unregistered.account,
      });

      const role = await credentialRegistry.read.getRole([
        unregistered.account!.address,
      ]);
      assert.equal(role, 4); // Role.Employer = 4
    });

    it("Should emit RoleAssigned event when registering as employer", async function () {
      const testCid = "QmTestEmployerData123";
      const hash = await credentialRegistry.write.registerEmployer([testCid], {
        account: unregistered.account,
      });

      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      const logs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: receipt.blockNumber,
        toBlock: receipt.blockNumber,
      });

      assert(logs.length > 0, "No events emitted");
      // The event should contain the employer role (4) and the address
    });

    it("Should fail when user already has a role (institution)", async function () {
      // First submit and approve as institution
      await credentialRegistry.write.submitInstitutionForVerification(
        ["QmTest123"],
        {
          account: other.account,
        }
      );
      await credentialRegistry.write.approveInstitution(
        [other.account!.address],
        {
          account: admin.account,
        }
      );

      try {
        // Try to register as employer when already an institution
        await credentialRegistry.write.registerEmployer(
          ["QmTestInstitutionData123"],
          {
            account: other.account,
          }
        );
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("User already has a role"));
      }
    });

    it("Should fail when user already has a role (admin)", async function () {
      try {
        // Try to register as employer when already an admin
        await credentialRegistry.write.registerEmployer(
          ["QmTestAdminData123"],
          {
            account: admin.account,
          }
        );
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("User already has a role"));
      }
    });

    it("Should fail when user already has a role (pending)", async function () {
      // Submit for institution verification (becomes pending)
      await credentialRegistry.write.submitInstitutionForVerification(
        ["QmTest123"],
        {
          account: student.account,
        }
      );

      try {
        // Try to register as employer when already pending
        await credentialRegistry.write.registerEmployer(
          ["QmTestPendingData123"],
          {
            account: student.account,
          }
        );
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("User already has a role"));
      }
    });

    it("Should fail when employer tries to register again", async function () {
      // First registration
      await credentialRegistry.write.registerEmployer(
        ["QmTestInstitutionData123"],
        {
          account: newWallet.account,
        }
      );

      try {
        // Try to register again
        await credentialRegistry.write.registerEmployer(
          ["QmTestInstitutionData456"],
          {
            account: newWallet.account,
          }
        );
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("User already has a role"));
      }
    });
  });
});
