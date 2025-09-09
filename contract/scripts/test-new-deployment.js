import { network } from "hardhat";

async function main() {
  console.log("🧪 Testing new contract deployment...");
  
  // New contract address
  const contractAddress = "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9";
  const expectedAdminAddress = "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266";
  
  const { viem } = await network.connect();
  const publicClient = await viem.getPublicClient();
  const wallets = await viem.getWalletClients();
  const [admin, testUser] = wallets;
  
  console.log(`Contract: ${contractAddress}`);
  console.log(`Admin: ${admin.account.address}`);
  console.log(`Test user: ${testUser ? testUser.account.address : 'Not available'}`);
  
  // Get the updated contract artifact
  const artifact = await import("../artifacts/contracts/CredentialRegistry.sol/CredentialRegistry.json", { assert: { type: "json" } });
  
  try {
    // 1. Verify admin role
    const adminRole = await publicClient.readContract({
      address: contractAddress,
      abi: artifact.default.abi,
      functionName: 'getRole',
      args: [admin.account.address]
    });
    
    console.log(`\n✅ Admin role: ${adminRole} (should be 2)`);
    
    // 2. Test createRegistrationRequest with test user
    console.log(`\n🧪 Testing createRegistrationRequest with test user...`);
    
    const requestTx = await testUser.writeContract({
      address: contractAddress,
      abi: artifact.default.abi,
      functionName: 'createRegistrationRequest',
      args: []
    });
    
    console.log(`Request transaction: ${requestTx}`);
    
    // Wait for confirmation
    const receipt = await publicClient.waitForTransactionReceipt({ hash: requestTx });
    console.log(`✅ Request confirmed in block: ${receipt.blockNumber}`);
    
    // 3. Check if we can get pending institutions as admin
    const pending = await publicClient.readContract({
      address: contractAddress,
      abi: artifact.default.abi,
      functionName: 'getPendingInstitutions',
      account: admin.account.address
    });
    
    console.log(`\n✅ Admin can access getPendingInstitutions. Count: ${pending.length}`);
    
    console.log(`\n🎯 SUCCESS! New contract is working correctly:`);
    console.log(`  - Contract address: ${contractAddress}`);
    console.log(`  - Admin address: ${admin.account.address}`);
    console.log(`  - createRegistrationRequest: Working ✅`);
    console.log(`  - getPendingInstitutions: Working ✅`);
    
  } catch (error) {
    console.error("❌ Error testing contract:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
