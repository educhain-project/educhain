import assert from "assert";
import { network } from "hardhat";
import { describe, it } from "node:test";

describe("CredentialRegistry", async function () {
    const { viem } = await network.connect();

    const publicClient = await viem.getPublicClient();

    it("should register a role", async function () {
      const registry = await viem.deployContract("CredentialRegistry");
      
      const [account1] = await viem.getWalletClients();

      const txHash = await registry.write.registerRole([1], { account: account1.account });

      await publicClient.waitForTransactionReceipt({ hash: txHash });

      const role = await registry.read.getRole([account1.account.address]);

      assert.equal(role, 1);
    });
})