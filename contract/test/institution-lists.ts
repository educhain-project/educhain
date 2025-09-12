import assert from "assert";
import { network } from "hardhat";
import { describe, it, beforeEach } from "node:test";
import type { PublicClient, WalletClient, Address } from "viem";

describe("Institution Lists Sync", function () {
  let credentialRegistry: any;
  let viem: any;
  let publicClient: PublicClient;
  let institution: WalletClient;
  let admin: WalletClient;
  let other: WalletClient;

  const asAddr = (w: WalletClient) => w.account!.address as Address;

  beforeEach(async function () {
    const networkConnection = await network.connect();
    viem = networkConnection.viem;
    publicClient = await viem.getPublicClient();
    const wallets = await viem.getWalletClients();
    [institution, , admin, , other] = wallets;

    // Deploy contract with admin
    credentialRegistry = await viem.deployContract("CredentialRegistry", [
      [asAddr(admin)],
    ]);
  });

  it("Approve moves from pending -> verified and removes from pending list", async function () {
    const cid = "QmInstitutionCID1";

    await credentialRegistry.write.submitInstitutionForVerification([cid], {
      account: institution.account,
    });

    // Pre-check: pending list contains the institution
    const pendingBefore = await credentialRegistry.read.getPendingInstitutions({
      account: admin.account,
    });
    assert.equal(pendingBefore.length, 1);
    assert.equal(
      pendingBefore[0].addr.toLowerCase(),
      asAddr(institution).toLowerCase()
    );

    // Approve
    await credentialRegistry.write.approveInstitution([asAddr(institution)], {
      account: admin.account,
    });

    // Role should be Institution (1)
    const role = await credentialRegistry.read.getRole([asAddr(institution)]);
    assert.equal(role, 1);

    // Pending list should be empty
    const pendingAfter = await credentialRegistry.read.getPendingInstitutions({
      account: admin.account,
    });
    assert.equal(pendingAfter.length, 0);

    // Verified list should include the institution
    const verified = await credentialRegistry.read.getVerifiedInstitutions({
      account: admin.account,
    });
    assert.equal(verified.length, 1);
    assert.equal(
      verified[0].addr.toLowerCase(),
      asAddr(institution).toLowerCase()
    );
  });

  it("Reject removes from both lists and clears role (pending case)", async function () {
    const cid = "QmInstitutionCID2";
    await credentialRegistry.write.submitInstitutionForVerification([cid], {
      account: institution.account,
    });

    // Reject while pending
    await credentialRegistry.write.rejectInstitution([asAddr(institution)], {
      account: admin.account,
    });

    // Role should be None (0)
    const role = await credentialRegistry.read.getRole([asAddr(institution)]);
    assert.equal(role, 0);

    // Pending list should be empty
    const pending = await credentialRegistry.read.getPendingInstitutions({
      account: admin.account,
    });
    assert.equal(pending.length, 0);

    // Verified list should be empty
    const verified = await credentialRegistry.read.getVerifiedInstitutions({
      account: admin.account,
    });
    assert.equal(verified.length, 0);
  });

  it("Reject removes from verified list if previously approved", async function () {
    const cid = "QmInstitutionCID3";
    await credentialRegistry.write.submitInstitutionForVerification([cid], {
      account: institution.account,
    });
    await credentialRegistry.write.approveInstitution([asAddr(institution)], {
      account: admin.account,
    });

    // Verified list should have 1
    const verifiedBefore =
      await credentialRegistry.read.getVerifiedInstitutions({
        account: admin.account,
      });
    assert.equal(verifiedBefore.length, 1);

    // Reject now
    await credentialRegistry.write.rejectInstitution([asAddr(institution)], {
      account: admin.account,
    });

    // Role should be None (0)
    const role = await credentialRegistry.read.getRole([asAddr(institution)]);
    assert.equal(role, 0);

    // Verified list should be empty
    const verifiedAfter = await credentialRegistry.read.getVerifiedInstitutions(
      {
        account: admin.account,
      }
    );
    assert.equal(verifiedAfter.length, 0);

    // Pending list should be empty
    const pendingAfter = await credentialRegistry.read.getPendingInstitutions({
      account: admin.account,
    });
    assert.equal(pendingAfter.length, 0);
  });
});
