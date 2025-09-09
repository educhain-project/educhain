import { network } from "hardhat";

async function main() {
  console.log("🔍 Verifying new contract deployment...");
  
  // New contract address from deployment
  const contractAddress = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";
  const expectedAdminAddress = "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266";
  
  const { viem } = await network.connect();
  const publicClient = await viem.getPublicClient();
  
  // Get the contract artifact
  const artifact = await import("../artifacts/contracts/CredentialRegistry.sol/CredentialRegistry.json", { assert: { type: "json" } });
  
  console.log(`Contract: ${contractAddress}`);
  console.log(`Expected admin: ${expectedAdminAddress}`);
  
  try {
    // Check admin role
    const role = await publicClient.readContract({
      address: contractAddress,
      abi: artifact.default.abi,
      functionName: 'getRole',
      args: [expectedAdminAddress]
    });
    
    console.log(`Admin role: ${role} (should be 2)`);
    
    if (role === 2) {
      console.log("✅ Admin role configured correctly!");
      
      // Test admin functions
      const pending = await publicClient.readContract({
        address: contractAddress,
        abi: artifact.default.abi,
        functionName: 'getPendingInstitutions',
        account: expectedAdminAddress
      });
      
      console.log(`✅ Admin can access functions. Pending institutions: ${pending.length}`);
      console.log("\n🎯 SUCCESS! Update your frontend:");
      console.log(`const contractAddress = '${contractAddress}';`);
      console.log(`\n🔑 Import this private key in MetaMask for admin access:`);
      console.log(`0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80`);
      console.log(`(This corresponds to address: ${expectedAdminAddress})`);
      
    } else {
      console.log("❌ Admin role NOT configured correctly!");
    }
    
  } catch (error) {
    console.error("❌ Error verifying contract:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
