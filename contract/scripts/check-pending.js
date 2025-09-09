import { network } from "hardhat";

async function main() {
  console.log("🔍 Checking pending institutions...");
  
  // Get the deployed contract
  const contractAddress = "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512";
  
  // Connect to network
  const { viem } = await network.connect();
  const publicClient = await viem.getPublicClient();
  const [deployer] = await viem.getWalletClients();
  
  console.log("Checking with deployer address:", deployer.account.address);
  
  try {
    // Get the contract artifact
    const artifact = await import("../artifacts/contracts/CredentialRegistry.sol/CredentialRegistry.json", { assert: { type: "json" } });
    
    // Check admin role
    const roleResult = await publicClient.readContract({
      address: contractAddress,
      abi: artifact.default.abi,
      functionName: 'getRole',
      args: [deployer.account.address]
    });
    console.log("Deployer role:", roleResult.toString());
    
    // Try to get pending institutions
    console.log("Calling getPendingInstitutions...");
    const pending = await publicClient.readContract({
      address: contractAddress,
      abi: artifact.default.abi,
      functionName: 'getPendingInstitutions',
      account: deployer.account.address
    });
    
    console.log("Pending institutions count:", pending.length);
    
    if (pending.length > 0) {
      console.log("Pending institutions:");
      pending.forEach((inst, index) => {
        console.log(`  ${index + 1}. Address: ${inst.addr}, CID: ${inst.cid}, Role: ${inst.role}`);
      });
    } else {
      console.log("❌ No pending institutions found!");
    }
    
    // Also check if there are any events
    console.log("\n🔍 Checking recent events...");
    const events = await publicClient.getLogs({
      address: contractAddress,
      fromBlock: 'earliest',
      toBlock: 'latest'
    });
    console.log("Total events found:", events.length);
    
  } catch (error) {
    console.error("❌ Error:", error.message);
    if (error.cause) {
      console.error("Cause:", error.cause);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
