import fs from 'fs';
import path from 'path';

// Read the compiled artifact
const artifactPath = path.join(process.cwd(), 'artifacts/contracts/CredentialRegistry.sol/CredentialRegistry.json');
const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));

// Extract just the ABI and format it as a TypeScript export
const abiExport = `export const CredentialRegistryABI = ${JSON.stringify(artifact.abi, null, 2)} as const;`;

// Write to frontend ABI file
const frontendAbiPath = path.join(process.cwd(), '../frontend/src/abis/CredentialRegistry.ts');
fs.writeFileSync(frontendAbiPath, abiExport);

console.log('✅ ABI updated successfully!');
console.log(`Frontend ABI file: ${frontendAbiPath}`);
console.log(`Functions found: ${artifact.abi.filter(item => item.type === 'function').length}`);
console.log(`Events found: ${artifact.abi.filter(item => item.type === 'event').length}`);

// Check for specific functions
const hasCreateRequest = artifact.abi.some(item => item.name === 'createRegistrationRequest');
const hasFulfillRequest = artifact.abi.some(item => item.name === 'fulfillRegistration');
const hasRegistrationEvent = artifact.abi.some(item => item.name === 'RegistrationRequestCreated');

console.log(`\n🔍 Registration functions check:`);
console.log(`  createRegistrationRequest: ${hasCreateRequest ? '✅' : '❌'}`);
console.log(`  fulfillRegistration: ${hasFulfillRequest ? '✅' : '❌'}`);
console.log(`  RegistrationRequestCreated event: ${hasRegistrationEvent ? '✅' : '❌'}`);
