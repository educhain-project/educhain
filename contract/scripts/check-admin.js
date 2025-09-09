import { network } from "hardhat";

async function main() {
  console.log("🔍 Checking admin configuration...");
  
  // Get the deployed contract
  const contractAddress = "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512";
  
  const { viem } = await network.connect();
  const publicClient = await viem.getPublicClient();
  const wallets = await viem.getWalletClients();
  
  console.log("Available wallet addresses:");
  wallets.forEach((wallet, index) => {
    console.log(`  ${index}: ${wallet.account.address}`);
  });
  
  // Get the contract artifact
  const artifact = await import("../artifacts/contracts/CredentialRegistry.sol/CredentialRegistry.json", { assert: { type: "json" } });
  
  console.log(`\n🔍 Checking roles for contract: ${contractAddress}`);
  
  // Check role for each wallet
  for (let i = 0; i < Math.min(wallets.length, 5); i++) {
    try {
      const role = await publicClient.readContract({
        address: contractAddress,
        abi: artifact.default.abi,
        functionName: 'getRole',
        args: [wallets[i].account.address]
      });
      
      const roleNames = {
        0: "None",
        1: "Institution", 
        2: "Admin",
        3: "Pending",
        4: "Employer"
      };
      
      console.log(`Address ${wallets[i].account.address}: Role ${role} (${roleNames[role] || 'Unknown'})`);
      
      if (role === 2) {
        console.log(`✅ Found admin wallet at index ${i}!`);
      }
    } catch (error) {
      console.log(`❌ Error checking role for wallet ${i}:`, error.message);
    }
  }
  
  // Also check if we can call admin functions with wallet 0 (usually the deployer)
  try {
    console.log(`\n🧪 Testing admin access with wallet 0...`);
    const pending = await publicClient.readContract({
      address: contractAddress,
      abi: artifact.default.abi,
      functionName: 'getPendingInstitutions',
      account: wallets[0].account.address
    });
    console.log(`✅ Wallet 0 can access admin functions. Pending count: ${pending.length}`);
  } catch (error) {
    console.log(`❌ Wallet 0 cannot access admin functions:`, error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
