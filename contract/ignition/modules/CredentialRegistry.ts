import { buildModule } from '@nomicfoundation/hardhat-ignition/modules';

export default buildModule('CredentialRegistryModule', (m) => {
	// Default admin addresses for local development
	const defaultAdminAddresses = [
		'0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266', // First Hardhat account
		'0x70997970C51812dc3A010C7d01b50e0d17dc79C8', // Second Hardhat account
		'0xC04381fE668CD1a70e57Dd2E3EB09a10FC4251e8'  // Third Hardhat account
	];

	// Use environment variable if provided, otherwise use defaults
	const adminAddressesString = process.env.ADMIN_ADDRESSES || '';
	const adminAddresses = adminAddressesString 
		? adminAddressesString.split(',').map((addr) => addr.trim()).filter((addr) => addr !== '')
		: defaultAdminAddresses;	
	const credentialRegistry = m.contract('CredentialRegistry', [adminAddresses]);

	return { credentialRegistry };
});
