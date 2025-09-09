import { network } from "hardhat";

async function main() {
  console.log("🔍 Testing contract function availability...");
  
  // Get the contract factory and check available functions
  const { viem } = await network.connect();
  
  // Get contract factory from artifacts
  const artifact = await import("../artifacts/contracts/CredentialRegistry.sol/CredentialRegistry.json", { assert: { type: "json" } });
  
  console.log("Available functions in ABI:");
  const functions = artifact.default.abi.filter(item => item.type === 'function');
  functions.forEach((func, index) => {
    console.log(`  ${index + 1}. ${func.name}(${func.inputs.map(input => `${input.type} ${input.name}`).join(', ')})`);
  });
  
  console.log("\nLooking for registration functions:");
  const registrationFunctions = functions.filter(func => 
    func.name.toLowerCase().includes('registration') || 
    func.name.toLowerCase().includes('request')
  );
  
  if (registrationFunctions.length > 0) {
    console.log("Found registration functions:");
    registrationFunctions.forEach(func => {
      console.log(`  ✅ ${func.name}`);
    });
  } else {
    console.log("❌ No registration functions found in ABI!");
  }
  
  console.log("\nLooking for events:");
  const events = artifact.default.abi.filter(item => item.type === 'event');
  events.forEach((event, index) => {
    console.log(`  ${index + 1}. ${event.name}`);
  });
  
  const registrationEvents = events.filter(event => 
    event.name.toLowerCase().includes('registration')
  );
  
  if (registrationEvents.length > 0) {
    console.log("Found registration events:");
    registrationEvents.forEach(event => {
      console.log(`  ✅ ${event.name}`);
    });
  } else {
    console.log("❌ No registration events found in ABI!");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
