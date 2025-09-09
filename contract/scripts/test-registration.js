import { network } from "hardhat";
import { keccak256, encodePacked } from "viem";

async function main() {
  console.log("🧪 Testing manual institution registration...");
  
  const { viem } = await network.connect();
  const wallets = await viem.getWalletClients();
  const [admin, testInstitution] = wallets;
  
  console.log("Admin address:", admin.account.address);
  console.log("Test institution address:", testInstitution.account.address);
  
  // Deploy contract with admin
  console.log("\n📋 Deploying Contract...");
  const credentialRegistry = await viem.deployContract("CredentialRegistry", [
    [admin.account.address],
  ]);
  console.log(`Contract deployed at: ${credentialRegistry.address}`);
  
  try {
    // Manually register an institution for testing
    console.log("\n🏫 Manually registering test institution...");
    
    // Step 1: Create registration request
    const requestHash = await credentialRegistry.write.createRegistrationRequest([], {
      account: testInstitution.account,
    });
    console.log("Registration request hash:", requestHash);
    
    // Wait for transaction
    const publicClient = await viem.getPublicClient();
    const receipt = await publicClient.waitForTransactionReceipt({ hash: requestHash });
    console.log("Request confirmed in block:", receipt.blockNumber);
    
    // Extract requestId from logs (this might fail if event is missing from ABI)
    let requestId;
    try {
      // For now, let's manually create a requestId similar to the contract
      const timestamp = BigInt(Math.floor(Date.now() / 1000));
      requestId = await credentialRegistry.read.createRegistrationRequest.staticCall([], {
        account: testInstitution.account,
      });
      console.log("Request ID would be:", requestId);
    } catch (error) {
      console.log("Could not get requestId from call, using manual generation...");
      // Manual requestId generation - this mimics the contract logic
      const abiCoder = await import("viem");
      requestId = abiCoder.keccak256(
        abiCoder.encodePacked(
          ["address", "uint256"],
          [testInstitution.account.address, BigInt(Math.floor(Date.now() / 1000))]
        )
      );
      console.log("Generated requestId:", requestId);
    }
    
    // Step 2: Fulfill registration with dummy CID
    console.log("\n📝 Fulfilling registration...");
    const testCid = "QmTestCidForDemoInstitution12345";
    
    const fulfillHash = await credentialRegistry.write.fulfillRegistration(
      [requestId, testCid],
      {
        account: testInstitution.account,
      }
    );
    console.log("Fulfill hash:", fulfillHash);
    
    const fulfillReceipt = await publicClient.waitForTransactionReceipt({ hash: fulfillHash });
    console.log("Fulfill confirmed in block:", fulfillReceipt.blockNumber);
    
    // Check if institution is now pending
    console.log("\n🔍 Checking pending institutions...");
    const pending = await credentialRegistry.read.getPendingInstitutions([], {
      account: admin.account,
    });
    
    console.log("Pending institutions count:", pending.length);
    if (pending.length > 0) {
      console.log("✅ Success! Pending institutions:");
      pending.forEach((inst, index) => {
        console.log(`  ${index + 1}. Address: ${inst.addr}, CID: ${inst.cid}, Role: ${inst.role}`);
      });
    } else {
      console.log("❌ No pending institutions found!");
    }
    
    console.log("\n🎯 Contract address for frontend:", credentialRegistry.address);
    console.log("🔑 Admin address:", admin.account.address);
    
  } catch (error) {
    console.error("❌ Error during manual registration:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
