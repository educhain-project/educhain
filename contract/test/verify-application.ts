import assert from "assert";
import { network } from "hardhat";
import { describe, it, beforeEach } from "node:test";
import type { PublicClient, WalletClient, Address } from "viem";

describe("Credential Verification Tests", function () {
  let credentialRegistry: any;
  let viem: any;
  let publicClient: PublicClient;
  let institution: WalletClient;
  let student: WalletClient;
  let admin: WalletClient;
  let unregistered: WalletClient;
  let other: WalletClient;
  let employer: WalletClient;
  let newWallet: WalletClient; // For generating a fresh wallet

  // Helper to extract the appId (bytes32) from ApplicationStatusUpdate event log data
  // Event signature: ApplicationStatusUpdate(address indexed applicant, address indexed institution, bytes32 appId, ApplicationStatus status)
  // Only the first two params are indexed; appId and status are in `data`.
  const getAppIdFromLog = (log: { data: Address }): string => {
    const data = log.data as string;
    // First 32 bytes (64 hex chars after 0x) correspond to appId
    return "0x" + data.slice(2, 66);
  };

  // Helper to extract the status (uint as enum) from event log data (second 32 bytes)
  const getStatusFromLog = (log: { data: Address }): number => {
    const data = log.data as string;
    const statusHex = "0x" + data.slice(66, 130);
    return Number(BigInt(statusHex));
  };

  beforeEach(async function () {
    const networkConnection = await network.connect();
    viem = networkConnection.viem;
    publicClient = await viem.getPublicClient();
    const wallets = await viem.getWalletClients();
    [institution, student, admin, unregistered, other, employer, newWallet] =
      wallets;

    // Deploy contract with admin
    credentialRegistry = await viem.deployContract("CredentialRegistry", [
      [admin.account!.address], // Array of admin addresses
    ]);

    // Set up institution - submit for verification and approve
    await credentialRegistry.write.submitInstitutionForVerification(
      ["QmInitInstitution"],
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

    // Register employer
    await credentialRegistry.write.registerEmployer(["QmInitEmployer"], {
      account: employer.account,
    });
  });

  describe("Application Submission and Verification", function () {
    let credentialHashes: string[] = [];

    beforeEach(async function () {
      // Issue some credentials to the student for testing
      const cids = ["QmCredential1", "QmCredential2", "QmCredential3"];
      credentialHashes = [];

      for (const cid of cids) {
        const txHash = await credentialRegistry.write.issueCredential(
          [student.account!.address, cid],
          {
            account: institution.account,
          }
        );

        const receipt = await publicClient.waitForTransactionReceipt({
          hash: txHash,
        });
        credentialHashes.push(receipt.logs[0].topics[1] as string);
      }
    });

    it("Should allow student to submit application successfully", async function () {
      const name = "John Doe Application";

      const txHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, name, credentialHashes, "QmApplicationCID"],
        {
          account: student.account,
        }
      );

      const receipt = await publicClient.waitForTransactionReceipt({
        hash: txHash,
      });

      // Verify event was emitted
      const logs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: receipt.blockNumber,
        toBlock: receipt.blockNumber,
      });

      assert(logs.length > 0, "Should emit ApplicationStatusUpdate event");
    });

    it("Should emit ApplicationStatusUpdate event with correct parameters", async function () {
      const name = "Test Application";

      const txHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, name, credentialHashes, "QmTestAppCID"],
        {
          account: student.account,
        }
      );

      const receipt = await publicClient.waitForTransactionReceipt({
        hash: txHash,
      });

      const logs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: receipt.blockNumber,
        toBlock: receipt.blockNumber,
      });

      assert(logs.length > 0, "Should emit ApplicationStatusUpdate event");

      console.log("test logs:", logs);

      // Check event topics (indexed parameters):
      const applicantTopic = (logs[0].topics[1] as string).toLowerCase();
      const employerTopic = (logs[0].topics[2] as string).toLowerCase();
      const appIdFromEvent = getAppIdFromLog(logs[0]);

      assert(
        applicantTopic.includes(
          student.account!.address.slice(2).toLowerCase()
        ),
        "Should have applicant in event"
      );
      assert(
        employerTopic.includes(
          employer.account!.address.slice(2).toLowerCase()
        ),
        "Should have employer in event"
      );
      assert(
        appIdFromEvent && appIdFromEvent.startsWith("0x"),
        "Should have application ID in event"
      );
    });

    it("Should reject application to non-institution", async function () {
      const name = "Invalid Application";

      try {
        await credentialRegistry.write.submitApplication(
          [
            institution.account!.address, // Institution is not an employer
            name,
            credentialHashes,
            "QmInvalidAppCID",
          ],
          {
            account: other.account,
          }
        );
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(
          error.message.includes("Target must be a verified Employer"),
          "Should reject application to non-employer"
        );
      }
    });

    it("Should allow application with empty credentials array", async function () {
      const name = "Application with no credentials";

      // This should succeed as some applications might not require credentials
      const txHash = await credentialRegistry.write.submitApplication(
        [
          employer.account!.address,
          name,
          [], // Empty credentials array
          "QmEmptyCredAppCID",
        ],
        {
          account: student.account,
        }
      );

      const receipt = await publicClient.waitForTransactionReceipt({
        hash: txHash,
      });

      assert.equal(receipt.status, "success", "Application should succeed");
    });

    it("Should allow employer to verify application with valid credentials", async function () {
      const name = "Valid Application";

      // Submit application
      const submitTxHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, name, credentialHashes, "QmValidAppCID"],
        {
          account: student.account,
        }
      );

      const submitReceipt = await publicClient.waitForTransactionReceipt({
        hash: submitTxHash,
      });

      // Get application ID from the event
      const submitLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: submitReceipt.blockNumber,
        toBlock: submitReceipt.blockNumber,
      });

      const appId = getAppIdFromLog(submitLogs[0]);

      // Verify application should succeed and set status to Verified (1)
      const verifyTxHash = await credentialRegistry.write.verifyApplication(
        [appId],
        {
          account: employer.account,
        }
      );
      const verifyReceipt = await publicClient.waitForTransactionReceipt({
        hash: verifyTxHash,
      });
      const verifyLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: verifyReceipt.blockNumber,
        toBlock: verifyReceipt.blockNumber,
      });
      assert(
        verifyLogs.length > 0,
        "Should emit ApplicationStatusUpdate event"
      );
      assert.equal(
        getStatusFromLog(verifyLogs[0]),
        1,
        "Status should be Verified"
      );
    });

    it("Should reject application verification by non-employer", async function () {
      const name = "Test Application";

      // Submit application
      const submitTxHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, name, credentialHashes, "QmAppCID"],
        {
          account: student.account,
        }
      );

      const submitReceipt = await publicClient.waitForTransactionReceipt({
        hash: submitTxHash,
      });

      const submitLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: submitReceipt.blockNumber,
        toBlock: submitReceipt.blockNumber,
      });

      const appId = getAppIdFromLog(submitLogs[0]);

      try {
        // Try to verify with non-employer account (student)
        await credentialRegistry.write.verifyApplication([appId], {
          account: student.account, // Student is not an employer
        });
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(
          error.message.includes("Only employers are authorized"),
          "Should reject verification by non-employer"
        );
      }
    });

    it("Should reject application verification by institution", async function () {
      const name = "Institution Verification Test";

      // Submit application
      const submitTxHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, name, credentialHashes, "QmAppCID"],
        {
          account: student.account,
        }
      );

      const submitReceipt = await publicClient.waitForTransactionReceipt({
        hash: submitTxHash,
      });

      const submitLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: submitReceipt.blockNumber,
        toBlock: submitReceipt.blockNumber,
      });

      const appId = getAppIdFromLog(submitLogs[0]);

      try {
        // Try to verify with institution account (should now be rejected)
        await credentialRegistry.write.verifyApplication([appId], {
          account: institution.account, // Institution should not be able to verify
        });
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(
          error.message.includes("Only employers are authorized"),
          "Should reject verification by institution"
        );
      }
    });

    it("Should refute application with invalid credentials", async function () {
      const name = "Application with Invalid Credentials";

      // Create some invalid credential hashes
      const invalidCredHashes = [
        "0x1234567890123456789012345678901234567890123456789012345678901234",
        "0xabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcd",
      ];

      // Submit application with invalid credentials
      const submitTxHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, name, invalidCredHashes, "QmInvalidAppCID"],
        {
          account: student.account,
        }
      );

      const submitReceipt = await publicClient.waitForTransactionReceipt({
        hash: submitTxHash,
      });

      const submitLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: submitReceipt.blockNumber,
        toBlock: submitReceipt.blockNumber,
      });

      const appId = getAppIdFromLog(submitLogs[0]);

      // Verify application should refute (2)
      const verifyTxHash2 = await credentialRegistry.write.verifyApplication(
        [appId],
        {
          account: employer.account,
        }
      );
      const verifyReceipt2 = await publicClient.waitForTransactionReceipt({
        hash: verifyTxHash2,
      });
      const verifyLogs2 = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: verifyReceipt2.blockNumber,
        toBlock: verifyReceipt2.blockNumber,
      });
      assert(
        verifyLogs2.length > 0,
        "Should emit ApplicationStatusUpdate event"
      );
      assert.equal(
        getStatusFromLog(verifyLogs2[0]),
        2,
        "Status should be Refuted"
      );
    });

    it("Should handle mixed valid and invalid credentials (refute application)", async function () {
      const name = "Mixed Credentials Application";

      // Mix valid and invalid credentials
      const mixedCredHashes = [
        credentialHashes[0], // Valid
        "0x1234567890123456789012345678901234567890123456789012345678901234", // Invalid
        credentialHashes[1], // Valid
      ];

      // Submit application
      const submitTxHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, name, mixedCredHashes, "QmMixedAppCID"],
        {
          account: student.account,
        }
      );

      const submitReceipt = await publicClient.waitForTransactionReceipt({
        hash: submitTxHash,
      });

      const submitLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: submitReceipt.blockNumber,
        toBlock: submitReceipt.blockNumber,
      });

      const appId = getAppIdFromLog(submitLogs[0]);

      // Verify application should refute (2)
      const verifyTxHash3 = await credentialRegistry.write.verifyApplication(
        [appId],
        {
          account: employer.account,
        }
      );
      const verifyReceipt3 = await publicClient.waitForTransactionReceipt({
        hash: verifyTxHash3,
      });
      const verifyLogs3 = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: verifyReceipt3.blockNumber,
        toBlock: verifyReceipt3.blockNumber,
      });
      assert(
        verifyLogs3.length > 0,
        "Should emit ApplicationStatusUpdate event"
      );
      assert.equal(
        getStatusFromLog(verifyLogs3[0]),
        2,
        "Status should be Refuted"
      );
    });

    it("Should fail to verify application twice", async function () {
      const name = "Double Verify Test";

      // Submit application
      const submitTxHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, name, credentialHashes, "QmAppCID"],
        {
          account: student.account,
        }
      );

      const submitReceipt = await publicClient.waitForTransactionReceipt({
        hash: submitTxHash,
      });

      const submitLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: submitReceipt.blockNumber,
        toBlock: submitReceipt.blockNumber,
      });

      const appId = getAppIdFromLog(submitLogs[0]);

      // First verification succeeds
      await credentialRegistry.write.verifyApplication([appId], {
        account: employer.account,
      });

      // Second verification attempt should revert
      try {
        await credentialRegistry.write.verifyApplication([appId], {
          account: employer.account,
        });
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(
          error.message.includes(
            "The application is already approved or rejected"
          ),
          "Should reject second verification attempt"
        );
      }
    });

    it("Should allow multiple students to submit applications to same institution", async function () {
      const name1 = "Student 1 Application";
      const name2 = "Student 2 Application";

      // Issue credentials to other student
      const otherStudentCredHashes: string[] = [];
      const cids = ["QmOtherCred1", "QmOtherCred2"];

      for (const cid of cids) {
        const txHash = await credentialRegistry.write.issueCredential(
          [other.account!.address, cid],
          {
            account: institution.account,
          }
        );

        const receipt = await publicClient.waitForTransactionReceipt({
          hash: txHash,
        });
        otherStudentCredHashes.push(receipt.logs[0].topics[1] as string);
      }

      // Student 1 submits application
      const submit1TxHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, name1, credentialHashes, "QmApp1CID"],
        {
          account: student.account,
        }
      );

      // Student 2 submits application
      const submit2TxHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, name2, otherStudentCredHashes, "QmApp2CID"],
        {
          account: other.account,
        }
      );

      const receipt1 = await publicClient.waitForTransactionReceipt({
        hash: submit1TxHash,
      });
      const receipt2 = await publicClient.waitForTransactionReceipt({
        hash: submit2TxHash,
      });

      assert.equal(
        receipt1.status,
        "success",
        "First application should succeed"
      );
      assert.equal(
        receipt2.status,
        "success",
        "Second application should succeed"
      );
    });

    it("Should generate unique application IDs for different applications", async function () {
      const name1 = "Application 1";
      const name2 = "Application 2";

      // Submit first application
      const submit1TxHash = await credentialRegistry.write.submitApplication(
        [
          employer.account!.address,
          name1,
          credentialHashes.slice(0, 2), // Use first 2 credentials
          "QmApp1CID",
        ],
        {
          account: student.account,
        }
      );

      const receipt1 = await publicClient.waitForTransactionReceipt({
        hash: submit1TxHash,
      });

      // Submit second application (different credentials)
      const submit2TxHash = await credentialRegistry.write.submitApplication(
        [
          employer.account!.address,
          name2,
          credentialHashes.slice(1, 3), // Use different credentials
          "QmApp2CID",
        ],
        {
          account: student.account,
        }
      );

      const receipt2 = await publicClient.waitForTransactionReceipt({
        hash: submit2TxHash,
      });

      // Get application IDs from events
      const logs1 = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: receipt1.blockNumber,
        toBlock: receipt1.blockNumber,
      });

      const logs2 = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: receipt2.blockNumber,
        toBlock: receipt2.blockNumber,
      });

      const appId1 = getAppIdFromLog(logs1[0]);
      const appId2 = getAppIdFromLog(logs2[0]);

      assert.notEqual(appId1, appId2, "Application IDs should be unique");
    });
  });

  describe("Application Edge Cases and Error Handling", function () {
    it("Should fail when employer has no applications to verify", async function () {
      // Create a fake application ID
      const fakeAppId =
        "0x1234567890123456789012345678901234567890123456789012345678901234";

      try {
        await credentialRegistry.write.verifyApplication([fakeAppId], {
          account: employer.account,
        });
        assert.fail("Expected transaction to revert");
      } catch (error) {
        assert(error instanceof Error);
        assert(
          error.message.includes("No applications found for this employer"),
          "Should reject when no applications exist"
        );
      }
    });

    it("Should handle application with revoked credentials", async function () {
      const name = "Application with Revoked Credential";

      // Issue a credential
      const txHash = await credentialRegistry.write.issueCredential(
        [student.account!.address, "QmRevokableCredential"],
        {
          account: institution.account,
        }
      );

      const receipt = await publicClient.waitForTransactionReceipt({
        hash: txHash,
      });
      const credentialHash = receipt.logs[0].topics[1] as string;

      // Revoke the credential
      await credentialRegistry.write.revokeCredential([credentialHash], {
        account: institution.account,
      });

      // Submit application with revoked credential
      const submitTxHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, name, [credentialHash], "QmRevokedAppCID"],
        {
          account: student.account,
        }
      );

      const submitReceipt = await publicClient.waitForTransactionReceipt({
        hash: submitTxHash,
      });

      const submitLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: submitReceipt.blockNumber,
        toBlock: submitReceipt.blockNumber,
      });

      const appId = getAppIdFromLog(submitLogs[0]);

      // Verify should refute due to revoked credential
      const verifyTxHash4 = await credentialRegistry.write.verifyApplication(
        [appId],
        {
          account: employer.account,
        }
      );
      const verifyReceipt4 = await publicClient.waitForTransactionReceipt({
        hash: verifyTxHash4,
      });
      const verifyLogs4 = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: verifyReceipt4.blockNumber,
        toBlock: verifyReceipt4.blockNumber,
      });
      assert(
        verifyLogs4.length > 0,
        "Should emit ApplicationStatusUpdate event"
      );
      assert.equal(
        getStatusFromLog(verifyLogs4[0]),
        2,
        "Status should be Refuted"
      );
    });

    it("Should verify application with empty credentials array successfully", async function () {
      const name = "No Credentials Application";

      // Submit application with no credentials
      const submitTxHash = await credentialRegistry.write.submitApplication(
        [employer.account!.address, name, [], "QmNoCredAppCID"],
        {
          account: student.account,
        }
      );

      const submitReceipt = await publicClient.waitForTransactionReceipt({
        hash: submitTxHash,
      });

      const submitLogs = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: submitReceipt.blockNumber,
        toBlock: submitReceipt.blockNumber,
      });

      const appId = getAppIdFromLog(submitLogs[0]);

      // Verify application (should succeed with empty credentials -> Verified)
      const verifyTxHash5 = await credentialRegistry.write.verifyApplication(
        [appId],
        {
          account: employer.account,
        }
      );
      const verifyReceipt5 = await publicClient.waitForTransactionReceipt({
        hash: verifyTxHash5,
      });
      const verifyLogs5 = await publicClient.getLogs({
        address: credentialRegistry.address as Address,
        fromBlock: verifyReceipt5.blockNumber,
        toBlock: verifyReceipt5.blockNumber,
      });
      assert(
        verifyLogs5.length > 0,
        "Should emit ApplicationStatusUpdate event"
      );
      assert.equal(
        getStatusFromLog(verifyLogs5[0]),
        1,
        "Empty credentials should result in Verified"
      );
    });
  });
});
