import assert from "assert";
import { network } from "hardhat";
import { describe, it, beforeEach } from "node:test";
import type { PublicClient, WalletClient, Address } from "viem";

describe("Application Retrieval Tests", function () {
  let credentialRegistry: any;
  let viem: any;
  let publicClient: PublicClient;
  let admin: WalletClient;
  let institution: WalletClient;
  let student1: WalletClient;
  let student2: WalletClient;
  let student3: WalletClient;
  let employer: WalletClient;
  let employer2: WalletClient;

  beforeEach(async function () {
    const networkConnection = await network.connect();
    viem = networkConnection.viem;
    publicClient = await viem.getPublicClient();
    const wallets = await viem.getWalletClients();
    [admin, institution, student1, student2, student3, employer, employer2] = wallets;

    // Deploy contract with admin
    credentialRegistry = await viem.deployContract("CredentialRegistry", [
      [admin.account!.address],
    ]);

    // Setup verified institution
    await credentialRegistry.write.submitInstitutionForVerification(
      ["QmInstitutionCID123"],
      { account: institution.account }
    );
    await credentialRegistry.write.approveInstitution(
      [institution.account!.address],
      { account: admin.account }
    );

    // Register employers
    await credentialRegistry.write.registerEmployer(
      ["QmEmployer1CID"],
      { account: employer.account }
    );
    await credentialRegistry.write.registerEmployer(
      ["QmEmployer2CID"],
      { account: employer2.account }
    );

    // Issue credentials to students
    await credentialRegistry.write.issueCredential(
      [student1.account!.address, "QmStudent1Credential"],
      { account: institution.account }
    );
    await credentialRegistry.write.issueCredential(
      [student2.account!.address, "QmStudent2Credential"],
      { account: institution.account }
    );
    await credentialRegistry.write.issueCredential(
      [student3.account!.address, "QmStudent3Credential"],
      { account: institution.account }
    );
  });

  describe("getPendingApplications", function () {
    it("Should return empty array when no applications exist", async function () {
      const pendingApps = await credentialRegistry.read.getPendingApplications({
        account: employer.account,
      });

      assert.equal(pendingApps.length, 0);
    });

    it("Should return all pending applications for an employer", async function () {
      const student1Creds = await credentialRegistry.read.getStudentCredentials({
        account: student1.account,
      });
      const student2Creds = await credentialRegistry.read.getStudentCredentials({
        account: student2.account,
      });

      // Submit two applications
      await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Application 1", student1Creds, "QmApp1CID"],
        { account: student1.account }
      );
      await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Application 2", student2Creds, "QmApp2CID"],
        { account: student2.account }
      );

      const pendingApps = await credentialRegistry.read.getPendingApplications({
        account: employer.account,
      });

      assert.equal(pendingApps.length, 2);
      assert.equal(pendingApps[0].status, 0); // ApplicationStatus.Pending = 0
      assert.equal(pendingApps[1].status, 0);
      assert.equal(pendingApps[0].name, "Application 1");
      assert.equal(pendingApps[1].name, "Application 2");
    });

    it("Should only return applications for the calling employer", async function () {
      const student1Creds = await credentialRegistry.read.getStudentCredentials({
        account: student1.account,
      });
      const student2Creds = await credentialRegistry.read.getStudentCredentials({
        account: student2.account,
      });

      // Submit applications to different employers
      await credentialRegistry.write.submitApplication(
        [employer.account!.address, "App for Employer 1", student1Creds, "QmApp1CID"],
        { account: student1.account }
      );
      await credentialRegistry.write.submitApplication(
        [employer2.account!.address, "App for Employer 2", student2Creds, "QmApp2CID"],
        { account: student2.account }
      );

      const employer1Apps = await credentialRegistry.read.getPendingApplications({
        account: employer.account,
      });
      const employer2Apps = await credentialRegistry.read.getPendingApplications({
        account: employer2.account,
      });

      assert.equal(employer1Apps.length, 1);
      assert.equal(employer2Apps.length, 1);
      assert.equal(employer1Apps[0].name, "App for Employer 1");
      assert.equal(employer2Apps[0].name, "App for Employer 2");
    });

    it("Should not return verified or refuted applications", async function () {
      const student1Creds = await credentialRegistry.read.getStudentCredentials({
        account: student1.account,
      });

      // Submit application
      const submitHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Test Application", student1Creds, "QmAppCID"],
        { account: student1.account }
      );

      // Get appId from event - extract the first 32 bytes (appId) from the event data
      const submitReceipt = await publicClient.waitForTransactionReceipt({ 
        hash: submitHash 
      });
      const submitLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: submitReceipt.blockNumber,
        toBlock: submitReceipt.blockNumber,
      });
      // Extract first 32 bytes (66 chars including 0x) for appId
      const appId = submitLogs[0].data.slice(0, 66) as Address;

      // Verify the application (changes status to Verified)
      await credentialRegistry.write.verifyApplication(
        [appId],
        { account: employer.account }
      );

      const pendingApps = await credentialRegistry.read.getPendingApplications({
        account: employer.account,
      });

      assert.equal(pendingApps.length, 0); // Should be empty as application is now verified
    });

    it("Should fail when non-employer tries to get pending applications", async function () {
      try {
        await credentialRegistry.read.getPendingApplications({
          account: student1.account, // Student trying to access employer function
        });
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("Only employers are authorized"));
      }
    });

    it("Should handle multiple pending applications correctly", async function () {
      const student1Creds = await credentialRegistry.read.getStudentCredentials({
        account: student1.account,
      });
      const student2Creds = await credentialRegistry.read.getStudentCredentials({
        account: student2.account,
      });
      const student3Creds = await credentialRegistry.read.getStudentCredentials({
        account: student3.account,
      });

      // Submit multiple applications
      await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Application 1", student1Creds, "QmApp1CID"],
        { account: student1.account }
      );
      await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Application 2", student2Creds, "QmApp2CID"],
        { account: student2.account }
      );
      await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Application 3", student3Creds, "QmApp3CID"],
        { account: student3.account }
      );

      const pendingApps = await credentialRegistry.read.getPendingApplications({
        account: employer.account,
      });

      assert.equal(pendingApps.length, 3);
      
      // Verify all applications have correct data
      const appNames = pendingApps.map((app: any) => app.name);
      assert(appNames.includes("Application 1"));
      assert(appNames.includes("Application 2"));
      assert(appNames.includes("Application 3"));

      // Verify all are pending
      pendingApps.forEach((app: any) => {
        assert.equal(app.status, 0); // ApplicationStatus.Pending = 0
        assert.equal(app.employer.toLowerCase(), employer.account!.address.toLowerCase());
      });
    });
  });

  describe("getVerifiedApplications", function () {
    it("Should return empty array when no verified applications exist", async function () {
      const verifiedApps = await credentialRegistry.read.getVerifiedApplications({
        account: employer.account,
      });

      assert.equal(verifiedApps.length, 0);
    });

    it("Should return all verified applications for an employer", async function () {
      const student1Creds = await credentialRegistry.read.getStudentCredentials({
        account: student1.account,
      });
      const student2Creds = await credentialRegistry.read.getStudentCredentials({
        account: student2.account,
      });

      // Submit applications
      const submit1Hash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Verified App 1", student1Creds, "QmApp1CID"],
        { account: student1.account }
      );
      const submit2Hash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Verified App 2", student2Creds, "QmApp2CID"],
        { account: student2.account }
      );

      // Get appIds and verify applications
      const submit1Receipt = await publicClient.waitForTransactionReceipt({ 
        hash: submit1Hash 
      });
      const submit1Logs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: submit1Receipt.blockNumber,
        toBlock: submit1Receipt.blockNumber,
      });
      const appId1 = submit1Logs[0].data.slice(0, 66) as Address;

      const submit2Receipt = await publicClient.waitForTransactionReceipt({ 
        hash: submit2Hash 
      });
      const submit2Logs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: submit2Receipt.blockNumber,
        toBlock: submit2Receipt.blockNumber,
      });
      const appId2 = submit2Logs[0].data.slice(0, 66) as Address;

      // Verify both applications
      await credentialRegistry.write.verifyApplication(
        [appId1],
        { account: employer.account }
      );
      await credentialRegistry.write.verifyApplication(
        [appId2],
        { account: employer.account }
      );

      const verifiedApps = await credentialRegistry.read.getVerifiedApplications({
        account: employer.account,
      });

      assert.equal(verifiedApps.length, 2);
      assert.equal(verifiedApps[0].status, 1); // ApplicationStatus.Verified = 1
      assert.equal(verifiedApps[1].status, 1);
      assert.equal(verifiedApps[0].name, "Verified App 1");
      assert.equal(verifiedApps[1].name, "Verified App 2");
    });

    it("Should only return verified applications, not pending or refuted", async function () {
      const student1Creds = await credentialRegistry.read.getStudentCredentials({
        account: student1.account,
      });

      // Create invalid credential for refuted application
      const invalidCredHash = "0x" + "1".repeat(64);

      // Submit one valid application and one with invalid credential
      const validAppHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Valid App", student1Creds, "QmValidCID"],
        { account: student1.account }
      );
      const invalidAppHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Invalid App", [invalidCredHash as Address], "QmInvalidCID"],
        { account: student2.account }
      );

      // Get appIds
      const validReceipt = await publicClient.waitForTransactionReceipt({ 
        hash: validAppHash 
      });
      const validLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: validReceipt.blockNumber,
        toBlock: validReceipt.blockNumber,
      });
      const validAppId = validLogs[0].data.slice(0, 66) as Address;

      const invalidReceipt = await publicClient.waitForTransactionReceipt({ 
        hash: invalidAppHash 
      });
      const invalidLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: invalidReceipt.blockNumber,
        toBlock: invalidReceipt.blockNumber,
      });
      const invalidAppId = invalidLogs[0].data.slice(0, 66) as Address;

      // Verify both applications (one will be verified, one refuted)
      await credentialRegistry.write.verifyApplication(
        [validAppId],
        { account: employer.account }
      );
      await credentialRegistry.write.verifyApplication(
        [invalidAppId],
        { account: employer.account }
      );

      const verifiedApps = await credentialRegistry.read.getVerifiedApplications({
        account: employer.account,
      });

      assert.equal(verifiedApps.length, 1); // Only the valid one should be verified
      assert.equal(verifiedApps[0].name, "Valid App");
      assert.equal(verifiedApps[0].status, 1); // ApplicationStatus.Verified = 1
    });

    it("Should fail when non-employer tries to get verified applications", async function () {
      try {
        await credentialRegistry.read.getVerifiedApplications({
          account: student1.account,
        });
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("Only employers are authorized"));
      }
    });
  });

  describe("getRefutedApplications", function () {
    it("Should return empty array when no refuted applications exist", async function () {
      const refutedApps = await credentialRegistry.read.getRefutedApplications({
        account: employer.account,
      });

      assert.equal(refutedApps.length, 0);
    });

    it("Should return all refuted applications for an employer", async function () {
      // Create invalid credential hashes for refuted applications
      const invalidCredHash1 = "0x" + "1".repeat(64);
      const invalidCredHash2 = "0x" + "2".repeat(64);

      // Submit applications with invalid credentials
      const app1Hash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Refuted App 1", [invalidCredHash1 as Address], "QmApp1CID"],
        { account: student1.account }
      );
      const app2Hash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Refuted App 2", [invalidCredHash2 as Address], "QmApp2CID"],
        { account: student2.account }
      );

      // Get appIds
      const app1Receipt = await publicClient.waitForTransactionReceipt({ 
        hash: app1Hash 
      });
      const app1Logs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: app1Receipt.blockNumber,
        toBlock: app1Receipt.blockNumber,
      });
      const appId1 = app1Logs[0].data.slice(0, 66) as Address;

      const app2Receipt = await publicClient.waitForTransactionReceipt({ 
        hash: app2Hash 
      });
      const app2Logs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: app2Receipt.blockNumber,
        toBlock: app2Receipt.blockNumber,
      });
      const appId2 = app2Logs[0].data.slice(0, 66) as Address;

      // Verify applications (should be refuted due to invalid credentials)
      await credentialRegistry.write.verifyApplication(
        [appId1],
        { account: employer.account }
      );
      await credentialRegistry.write.verifyApplication(
        [appId2],
        { account: employer.account }
      );

      const refutedApps = await credentialRegistry.read.getRefutedApplications({
        account: employer.account,
      });

      assert.equal(refutedApps.length, 2);
      assert.equal(refutedApps[0].status, 2); // ApplicationStatus.Refuted = 2
      assert.equal(refutedApps[1].status, 2);
      assert.equal(refutedApps[0].name, "Refuted App 1");
      assert.equal(refutedApps[1].name, "Refuted App 2");
    });

    it("Should only return refuted applications, not pending or verified", async function () {
      const student1Creds = await credentialRegistry.read.getStudentCredentials({
        account: student1.account,
      });
      const invalidCredHash = "0x" + "1".repeat(64);

      // Submit mixed applications
      const validAppHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Valid App", student1Creds, "QmValidCID"],
        { account: student1.account }
      );
      const invalidAppHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Invalid App", [invalidCredHash as Address], "QmInvalidCID"],
        { account: student2.account }
      );
      const pendingAppHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Pending App", student1Creds, "QmPendingCID"],
        { account: student3.account }
      );

      // Get appIds for the first two
      const validReceipt = await publicClient.waitForTransactionReceipt({ 
        hash: validAppHash 
      });
      const validLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: validReceipt.blockNumber,
        toBlock: validReceipt.blockNumber,
      });
      const validAppId = validLogs[0].data.slice(0, 66) as Address;

      const invalidReceipt = await publicClient.waitForTransactionReceipt({ 
        hash: invalidAppHash 
      });
      const invalidLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: invalidReceipt.blockNumber,
        toBlock: invalidReceipt.blockNumber,
      });
      const invalidAppId = invalidLogs[0].data.slice(0, 66) as Address;

      // Verify only the first two applications (leave one pending)
      await credentialRegistry.write.verifyApplication(
        [validAppId],
        { account: employer.account }
      );
      await credentialRegistry.write.verifyApplication(
        [invalidAppId],
        { account: employer.account }
      );

      const refutedApps = await credentialRegistry.read.getRefutedApplications({
        account: employer.account,
      });

      assert.equal(refutedApps.length, 1); // Only the invalid one should be refuted
      assert.equal(refutedApps[0].name, "Invalid App");
      assert.equal(refutedApps[0].status, 2); // ApplicationStatus.Refuted = 2
    });

    it("Should fail when non-employer tries to get refuted applications", async function () {
      try {
        await credentialRegistry.read.getRefutedApplications({
          account: student1.account,
        });
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("Only employers are authorized"));
      }
    });
  });

  describe("Mixed Application States", function () {
    it("Should properly segregate applications across all three functions", async function () {
      const student1Creds = await credentialRegistry.read.getStudentCredentials({
        account: student1.account,
      });
      const invalidCredHash = "0x" + "1".repeat(64);

      // Submit three applications: valid, invalid, and one to leave pending
      const validAppHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Valid App", student1Creds, "QmValidCID"],
        { account: student1.account }
      );
      const invalidAppHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Invalid App", [invalidCredHash as Address], "QmInvalidCID"],
        { account: student2.account }
      );
      const pendingAppHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Pending App", student1Creds, "QmPendingCID"],
        { account: student3.account }
      );

      // Get appIds for verification
      const validReceipt = await publicClient.waitForTransactionReceipt({ 
        hash: validAppHash 
      });
      const validLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: validReceipt.blockNumber,
        toBlock: validReceipt.blockNumber,
      });
      const validAppId = validLogs[0].data.slice(0, 66) as Address;

      const invalidReceipt = await publicClient.waitForTransactionReceipt({ 
        hash: invalidAppHash 
      });
      const invalidLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: invalidReceipt.blockNumber,
        toBlock: invalidReceipt.blockNumber,
      });
      const invalidAppId = invalidLogs[0].data.slice(0, 66) as Address;

      // Verify first two applications (leave third pending)
      await credentialRegistry.write.verifyApplication(
        [validAppId],
        { account: employer.account }
      );
      await credentialRegistry.write.verifyApplication(
        [invalidAppId],
        { account: employer.account }
      );

      // Check all three application lists
      const pendingApps = await credentialRegistry.read.getPendingApplications({
        account: employer.account,
      });
      const verifiedApps = await credentialRegistry.read.getVerifiedApplications({
        account: employer.account,
      });
      const refutedApps = await credentialRegistry.read.getRefutedApplications({
        account: employer.account,
      });

      // Verify counts
      assert.equal(pendingApps.length, 1, "Should have 1 pending application");
      assert.equal(verifiedApps.length, 1, "Should have 1 verified application");
      assert.equal(refutedApps.length, 1, "Should have 1 refuted application");

      // Verify correct applications in each list
      assert.equal(pendingApps[0].name, "Pending App");
      assert.equal(pendingApps[0].status, 0); // ApplicationStatus.Pending = 0

      assert.equal(verifiedApps[0].name, "Valid App");
      assert.equal(verifiedApps[0].status, 1); // ApplicationStatus.Verified = 1

      assert.equal(refutedApps[0].name, "Invalid App");
      assert.equal(refutedApps[0].status, 2); // ApplicationStatus.Refuted = 2
    });

    it("Should maintain application count consistency", async function () {
      const student1Creds = await credentialRegistry.read.getStudentCredentials({
        account: student1.account,
      });

      // Submit 5 applications
      const appHashes = [];
      for (let i = 1; i <= 5; i++) {
        const hash = await credentialRegistry.write.submitApplication(
          [employer.account!.address, `Application ${i}`, student1Creds, `QmApp${i}CID`],
          { account: student1.account }
        );
        appHashes.push(hash);
      }

      // Initially all should be pending
      let pendingApps = await credentialRegistry.read.getPendingApplications({
        account: employer.account,
      });
      assert.equal(pendingApps.length, 5);

      // Verify 3 applications
      for (let i = 0; i < 3; i++) {
        const receipt = await publicClient.waitForTransactionReceipt({ 
          hash: appHashes[i] 
        });
        const logs = await publicClient.getLogs({
          address: credentialRegistry.address as Address,
          fromBlock: receipt.blockNumber,
          toBlock: receipt.blockNumber,
        });
        const appId = logs[0].data.slice(0, 66) as Address;

        await credentialRegistry.write.verifyApplication(
          [appId],
          { account: employer.account }
        );
      }

      // Check final counts
      pendingApps = await credentialRegistry.read.getPendingApplications({
        account: employer.account,
      });
      const verifiedApps = await credentialRegistry.read.getVerifiedApplications({
        account: employer.account,
      });
      const refutedApps = await credentialRegistry.read.getRefutedApplications({
        account: employer.account,
      });

      assert.equal(pendingApps.length, 2, "Should have 2 pending applications");
      assert.equal(verifiedApps.length, 3, "Should have 3 verified applications");
      assert.equal(refutedApps.length, 0, "Should have 0 refuted applications");

      // Total should still be 5
      const totalApps = pendingApps.length + verifiedApps.length + refutedApps.length;
      assert.equal(totalApps, 5, "Total applications should remain 5");
    });
  });

  describe("getEmployerInfo", function () {
    it("Should return correct employer CID", async function () {
      const employerInfo = await credentialRegistry.read.getEmployerInfo([
        employer.account!.address,
      ]);

      assert.equal(employerInfo, "QmEmployer1CID");
    });

    it("Should fail when querying non-employer address", async function () {
      try {
        await credentialRegistry.read.getEmployerInfo([
          student1.account!.address,
        ]);
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(error.message.includes("The address is not a Employer"));
      }
    });
  });

  describe("getStudentApplications", function () {
    it("Should return student's own applications", async function () {
      const student1Creds = await credentialRegistry.read.getStudentCredentials({
        account: student1.account,
      });

      // Submit applications from student1
      await credentialRegistry.write.submitApplication(
        [employer.account!.address, "Student1 App 1", student1Creds, "QmApp1CID"],
        { account: student1.account }
      );
      await credentialRegistry.write.submitApplication(
        [employer2.account!.address, "Student1 App 2", student1Creds, "QmApp2CID"],
        { account: student1.account }
      );

      const studentApps = await credentialRegistry.read.getStudentApplications({
        account: student1.account,
      });

      assert.equal(studentApps.length, 2);
      assert.equal(studentApps[0].applicant.toLowerCase(), student1.account!.address.toLowerCase());
      assert.equal(studentApps[1].applicant.toLowerCase(), student1.account!.address.toLowerCase());
      assert.equal(studentApps[0].name, "Student1 App 1");
      assert.equal(studentApps[1].name, "Student1 App 2");
    });

    it("Should return empty array for student with no applications", async function () {
      const studentApps = await credentialRegistry.read.getStudentApplications({
        account: student2.account,
      });

      assert.equal(studentApps.length, 0);
    });
  });
});
