import { network } from "hardhat";

async function main() {
  console.log("🚀 Redeploying CredentialRegistry with proper admin setup...");
  
  const { viem } = await network.connect();
  const [deployer] = await viem.getWalletClients();
  
  console.log("Deploying with admin address:", deployer.account.address);
  
  // Deploy contract with correct admin setup
  const credentialRegistry = await viem.deployContract("CredentialRegistry", [
    [deployer.account.address], // Pass admin address in array
  ]);
  
  console.log(`✅ Contract deployed at: ${credentialRegistry.address}`);
  
  // Verify admin role was set correctly
  const adminRole = await credentialRegistry.read.getRole([deployer.account.address]);
  console.log(`Admin role verification: ${adminRole} (should be 2)`);
  
  if (adminRole === 2) {
    console.log("✅ Admin role configured correctly!");
    
    // Test admin functions
    try {
      const pending = await credentialRegistry.read.getPendingInstitutions([], {
        account: deployer.account.address
      });
      console.log(`✅ Admin can access functions. Pending institutions: ${pending.length}`);
    } catch (error) {
      console.log("❌ Error testing admin functions:", error.message);
    }
  } else {
    console.log("❌ Admin role NOT configured correctly!");
  }
  
  console.log("\n📋 Update your frontend with this new contract address:");
  console.log(`const contractAddress = '${credentialRegistry.address}';`);
  console.log("\n🔑 Use this admin address in your wallet:");
  console.log(deployer.account.address);
  
  return credentialRegistry.address;
}

main()
  .then((address) => {
    console.log(`\n🎯 New contract address: ${address}`);
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
