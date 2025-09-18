import assert from "assert";
import { network } from "hardhat";
import { describe, it, beforeEach } from "node:test";
import type { PublicClient, WalletClient, Address } from "viem";

describe("Student Role Assignment", function () {
  let credentialRegistry: any;
  let viem: any;
  let publicClient: PublicClient;
  let institution: WalletClient;
  let student: WalletClient;
  let admin: WalletClient;
  let unregistered: WalletClient;
  let other: WalletClient;
  let newWallet: WalletClient; // Fresh wallet to ensure Role.None recipient

  const asAddr = (w: WalletClient) => w.account!.address as Address;

  beforeEach(async function () {
    const networkConnection = await network.connect();
    viem = networkConnection.viem;
    publicClient = await viem.getPublicClient();
    const wallets = await viem.getWalletClients();
    [institution, student, admin, unregistered, other, newWallet] = wallets;

    // Deploy contract with admin
    credentialRegistry = await viem.deployContract("CredentialRegistry", [
      [asAddr(admin)],
    ]);

    // Set up institution - submit for verification and approve
    await credentialRegistry.write.submitInstitutionForVerification(
      ["QmInitInstitutionStudentRole"],
      { account: institution.account }
    );
    await credentialRegistry.write.approveInstitution([asAddr(institution)], {
      account: admin.account,
    });
  });

  it("assigns Student role (5) to recipient with Role.None (0) upon first credential issuance", async function () {
    const recipient = asAddr(newWallet);
    const cid = "QmAssignStudentRole";

    // Pre-condition: recipient has Role.None (0)
    const preRole = await credentialRegistry.read.getRole([recipient]);
    assert.equal(preRole, 0, "Precondition failed: expected Role.None (0)");

    // Issue credential from verified institution
    await credentialRegistry.write.issueCredential([recipient, cid], {
      account: institution.account,
    });

    // Student role should be assigned
    const postRole = await credentialRegistry.read.getRole([recipient]);
    assert.equal(postRole, 5, "Recipient should be assigned Role.Student (5)");
  });

  it("keeps Student role (5) on subsequent issuances to the same recipient", async function () {
    const recipient = asAddr(unregistered);
    const cid1 = "QmFirstCred";
    const cid2 = "QmSecondCred";

    // Ensure recipient starts with None
    const preRole = await credentialRegistry.read.getRole([recipient]);
    assert.equal(preRole, 0, "Precondition failed: expected Role.None (0)");

    // First issuance -> assigns Student
    await credentialRegistry.write.issueCredential([recipient, cid1], {
      account: institution.account,
    });
    const roleAfterFirst = await credentialRegistry.read.getRole([recipient]);
    assert.equal(roleAfterFirst, 5, "Expected Role.Student (5) after first issuance");

    // Second issuance -> remains Student
    await credentialRegistry.write.issueCredential([recipient, cid2], {
      account: institution.account,
    });
    const roleAfterSecond = await credentialRegistry.read.getRole([recipient]);
    assert.equal(roleAfterSecond, 5, "Role should remain Student (5) after subsequent issuance");
  });
});