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

  describe("Credential Management", function () {
    beforeEach(async function () {
      // Setup verified institution for credential tests
      await credentialRegistry.write.submitInstitutionForVerification(
        ["QmTestInstitution"],
        { account: institution.account }
      );
      await credentialRegistry.write.approveInstitution(
        [institution.account!.address],
        { account: admin.account }
      );
    });

    it("Should issue credential successfully", async function () {
      const testCid = "QmTestCredential123";
      
      const hash = await credentialRegistry.write.issueCredential(
        [student.account!.address, testCid],
        { account: institution.account }
      );

      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      const logs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: receipt.blockNumber,
        toBlock: receipt.blockNumber,
      });

      assert(logs.length > 0, "CredentialIssued event should be emitted");

      // Check student role was assigned
      const studentRole = await credentialRegistry.read.getRole([
        student.account!.address
      ]);
      assert.equal(studentRole, 5); // Role.Student = 5
    });

    it("Should fail when non-institution tries to issue credential", async function () {
      try {
        await credentialRegistry.write.issueCredential(
          [student.account!.address, "QmTest123"],
          { account: student.account }
        );
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("Issuer must be an Institution"));
      }
    });

    it("Should batch issue credentials successfully", async function () {
      const recipients = [student.account!.address, other.account!.address];
      const cids = ["QmCred1", "QmCred2"];

      const hash = await credentialRegistry.write.batchIssueCredentials(
        [recipients, cids],
        { account: institution.account }
      );

      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      const logs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: receipt.blockNumber,
        toBlock: receipt.blockNumber,
      });

      assert.equal(logs.length, 2, "Should emit 2 CredentialIssued events");
    });

    it("Should fail batch issue with mismatched arrays", async function () {
      const recipients = [student.account!.address];
      const cids = ["QmCred1", "QmCred2"]; // Different length

      try {
        await credentialRegistry.write.batchIssueCredentials(
          [recipients, cids],
          { account: institution.account }
        );
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("Recipients and CIDs length mismatch"));
      }
    });

    it("Should fail batch issue with empty arrays", async function () {
      try {
        await credentialRegistry.write.batchIssueCredentials(
          [[], []],
          { account: institution.account }
        );
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("Empty batch not allowed"));
      }
    });

    it("Should revoke credential successfully", async function () {
      // Issue credential first
      const hash = await credentialRegistry.write.issueCredential(
        [student.account!.address, "QmTestCredential"],
        { account: institution.account }
      );

      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      const logs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: receipt.blockNumber,
        toBlock: receipt.blockNumber,
      });

      // Extract credential hash from event (simplified)
      const credHash = logs[0].topics[1] as Address;

      // Revoke the credential
      const revokeHash = await credentialRegistry.write.revokeCredential(
        [credHash],
        { account: institution.account }
      );

      const revokeReceipt = await publicClient.waitForTransactionReceipt({ 
        hash: revokeHash 
      });
      const revokeLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: revokeReceipt.blockNumber,
        toBlock: revokeReceipt.blockNumber,
      });

      assert(revokeLogs.length > 0, "CredentialRevoked event should be emitted");
    });

    it("Should fail when non-issuer tries to revoke credential", async function () {
      // Issue credential first
      const hash = await credentialRegistry.write.issueCredential(
        [student.account!.address, "QmTestCredential"],
        { account: institution.account }
      );

      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      const logs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: receipt.blockNumber,
        toBlock: receipt.blockNumber,
      });

      const credHash = logs[0].topics[1] as Address;

      try {
        await credentialRegistry.write.revokeCredential(
          [credHash],
          { account: student.account } // Non-issuer trying to revoke
        );
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("Only issuer can revoke credential"));
      }
    });

    it("Should get student credentials", async function () {
      // Issue credential first
      await credentialRegistry.write.issueCredential(
        [student.account!.address, "QmTestCredential"],
        { account: institution.account }
      );

      const credentials = await credentialRegistry.read.getStudentCredentials({
        account: student.account
      });

      assert.equal(credentials.length, 1);
    });

    it("Should get institution credentials", async function () {
      // Issue credential first
      await credentialRegistry.write.issueCredential(
        [student.account!.address, "QmTestCredential"],
        { account: institution.account }
      );

      const credentials = await credentialRegistry.read.getInstitutionCredentials({
        account: institution.account
      });

      assert.equal(credentials.length, 1);
    });

    it("Should fail when non-institution tries to get institution credentials", async function () {
      try {
        await credentialRegistry.read.getInstitutionCredentials({
          account: student.account
        });
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("Only institutions can access this function"));
      }
    });
  });

  describe("Application Management", function () {
    let employerAccount: WalletClient;

    beforeEach(async function () {
      // Setup verified institution
      await credentialRegistry.write.submitInstitutionForVerification(
        ["QmTestInstitution"],
        { account: institution.account }
      );
      await credentialRegistry.write.approveInstitution(
        [institution.account!.address],
        { account: admin.account }
      );

      // Setup employer
      employerAccount = unregistered;
      await credentialRegistry.write.registerEmployer(
        ["QmTestEmployer"],
        { account: employerAccount.account }
      );

      // Issue credential to student
      await credentialRegistry.write.issueCredential(
        [student.account!.address, "QmTestCredential"],
        { account: institution.account }
      );
    });

    it("Should submit application successfully", async function () {
      const studentCreds = await credentialRegistry.read.getStudentCredentials({
        account: student.account
      });

      const hash = await credentialRegistry.write.submitApplication(
        [employerAccount.account!.address, "Test Application", studentCreds, "QmApplicationData"],
        { account: student.account }
      );

      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      const logs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: receipt.blockNumber,
        toBlock: receipt.blockNumber,
      });

      assert(logs.length > 0, "ApplicationStatusUpdate event should be emitted");
    });

    it("Should fail when submitting application to non-employer", async function () {
      const studentCreds = await credentialRegistry.read.getStudentCredentials({
        account: student.account
      });

      try {
        await credentialRegistry.write.submitApplication(
          [student.account!.address, "Test Application", studentCreds, "QmApplicationData"],
          { account: student.account }
        );
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("Target must be a verified Employer"));
      }
    });

    it("Should fail when submitting application with empty name", async function () {
      try {
        await credentialRegistry.write.submitApplication(
          [employerAccount.account!.address, "", [], "QmApplicationData"],
          { account: student.account }
        );
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("Name cannot be empty"));
      }
    });

    it("Should fail when submitting application with empty CID", async function () {
      try {
        await credentialRegistry.write.submitApplication(
          [employerAccount.account!.address, "Test Application", [], ""],
          { account: student.account }
        );
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("CID cannot be empty"));
      }
    });

    it("Should verify application successfully", async function () {
      const studentCreds = await credentialRegistry.read.getStudentCredentials({
        account: student.account
      });

      // Submit application
      const submitHash = await credentialRegistry.write.submitApplication(
        [employerAccount.account!.address, "Test Application", studentCreds, "QmApplicationData"],
        { account: student.account }
      );

      const submitReceipt = await publicClient.waitForTransactionReceipt({ 
        hash: submitHash 
      });
      const submitLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: submitReceipt.blockNumber,
        toBlock: submitReceipt.blockNumber,
      });

      // Extract appId from event data - take first 32 bytes (66 chars including 0x)
      const appId = submitLogs[0].data.slice(0, 66) as Address;

      // Verify application
      const verifyHash = await credentialRegistry.write.verifyApplication(
        [appId],
        { account: employerAccount.account }
      );

      const verifyReceipt = await publicClient.waitForTransactionReceipt({ 
        hash: verifyHash 
      });
      const verifyLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: verifyReceipt.blockNumber,
        toBlock: verifyReceipt.blockNumber,
      });

      assert(verifyLogs.length > 0, "ApplicationStatusUpdate event should be emitted");
    });

    it("Should fail when non-employer tries to verify application", async function () {
      const studentCreds = await credentialRegistry.read.getStudentCredentials({
        account: student.account
      });

      // Submit application
      const submitHash = await credentialRegistry.write.submitApplication(
        [employerAccount.account!.address, "Test Application", studentCreds, "QmApplicationData"],
        { account: student.account }
      );

      const submitReceipt = await publicClient.waitForTransactionReceipt({ 
        hash: submitHash 
      });
      const submitLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: submitReceipt.blockNumber,
        toBlock: submitReceipt.blockNumber,
      });

      const appId = submitLogs[0].data.slice(0, 66) as Address;

      try {
        await credentialRegistry.write.verifyApplication(
          [appId],
          { account: student.account } // Non-employer trying to verify
        );
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("Only employers are authorized"));
      }
    });

    it("Should get pending applications", async function () {
      const studentCreds = await credentialRegistry.read.getStudentCredentials({
        account: student.account
      });

      // Submit application
      await credentialRegistry.write.submitApplication(
        [employerAccount.account!.address, "Test Application", studentCreds, "QmApplicationData"],
        { account: student.account }
      );

      const pendingApps = await credentialRegistry.read.getPendingApplications({
        account: employerAccount.account
      });

      assert.equal(pendingApps.length, 1);
      assert.equal(pendingApps[0].status, 0); // ApplicationStatus.Pending = 0
    });

    it("Should get student applications", async function () {
      const studentCreds = await credentialRegistry.read.getStudentCredentials({
        account: student.account
      });

      // Submit application
      await credentialRegistry.write.submitApplication(
        [employerAccount.account!.address, "Test Application", studentCreds, "QmApplicationData"],
        { account: student.account }
      );

      const studentApps = await credentialRegistry.read.getStudentApplications({
        account: student.account
      });

      assert.equal(studentApps.length, 1);
    });

    it("Should get employer info", async function () {
      const employerInfo = await credentialRegistry.read.getEmployerInfo([
        employerAccount.account!.address
      ]);

      assert.equal(employerInfo, "QmTestEmployer");
    });

    it("Should fail when getting employer info for non-employer", async function () {
      try {
        await credentialRegistry.read.getEmployerInfo([
          student.account!.address
        ]);
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("The address is not a Employer"));
      }
    });

    it("Should get verified applications", async function () {
      const verifiedApps = await credentialRegistry.read.getVerifiedApplications({
        account: employerAccount.account
      });

      // Should be empty initially
      assert.equal(verifiedApps.length, 0);
    });

    it("Should get refuted applications", async function () {
      const refutedApps = await credentialRegistry.read.getRefutedApplications({
        account: employerAccount.account
      });

      // Should be empty initially
      assert.equal(refutedApps.length, 0);
    });

    it("Should fail when non-employer tries to get applications", async function () {
      try {
        await credentialRegistry.read.getPendingApplications({
          account: student.account
        });
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("Only employers are authorized"));
      }
    });
  });

  describe("View Functions", function () {
    beforeEach(async function () {
      // Setup verified institution
      await credentialRegistry.write.submitInstitutionForVerification(
        ["QmTestInstitution"],
        { account: institution.account }
      );
      await credentialRegistry.write.approveInstitution(
        [institution.account!.address],
        { account: admin.account }
      );

      // Issue credential
      await credentialRegistry.write.issueCredential(
        [student.account!.address, "QmTestCredential"],
        { account: institution.account }
      );
    });

    it("Should verify credential successfully", async function () {
      const studentCreds = await credentialRegistry.read.getStudentCredentials({
        account: student.account
      });

      const isValid = await credentialRegistry.read.verifyCredential([
        studentCreds[0]
      ]);

      assert.equal(isValid, true);
    });

    it("Should return false for invalid credential", async function () {
      const invalidCredHash = "0x" + "0".repeat(64);
      
      const isValid = await credentialRegistry.read.verifyCredential([
        invalidCredHash as Address
      ]);

      assert.equal(isValid, false);
    });

    it("Should batch verify credentials", async function () {
      const studentCreds = await credentialRegistry.read.getStudentCredentials({
        account: student.account
      });

      const results = await credentialRegistry.read.batchVerifyCredentials([
        studentCreds
      ]);

      assert.equal(results.length, 1);
      assert.equal(results[0], true);
    });

    it("Should return empty array for empty batch verification", async function () {
      const results = await credentialRegistry.read.batchVerifyCredentials([
        []
      ]);

      assert.equal(results.length, 0);
    });

    it("Should get credential details", async function () {
      const studentCreds = await credentialRegistry.read.getStudentCredentials({
        account: student.account
      });

      const credential = await credentialRegistry.read.getCredential([
        studentCreds[0]
      ]);

      assert.equal(credential.issuer.toLowerCase(), institution.account!.address.toLowerCase());
      assert.equal(credential.recipient.toLowerCase(), student.account!.address.toLowerCase());
      assert.equal(credential.cid, "QmTestCredential");
      assert.equal(credential.isValid, true);
    });

    it("Should get user role", async function () {
      const adminRole = await credentialRegistry.read.getRole([
        admin.account!.address
      ]);
      const institutionRole = await credentialRegistry.read.getRole([
        institution.account!.address
      ]);
      const studentRole = await credentialRegistry.read.getRole([
        student.account!.address
      ]);

      assert.equal(adminRole, 2); // Role.Admin = 2
      assert.equal(institutionRole, 1); // Role.Institution = 1
      assert.equal(studentRole, 5); // Role.Student = 5
    });

    it("Should get employers list", async function () {
      // Register an employer first
      await credentialRegistry.write.registerEmployer(
        ["QmTestEmployer"],
        { account: other.account }
      );

      const employers = await credentialRegistry.read.getEmployers();

      assert.equal(employers.length, 1);
      assert.equal(employers[0].role, 4); // Role.Employer = 4
    });
  });
});
