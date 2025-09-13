import { buildModule } from '@nomicfoundation/hardhat-ignition/modules';

export default buildModule('CredentialRegistryModule', (m) => {
	const defaultAdminAddresses = [
		'0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266', 
	];

	const adminAddressesString = process.env.ADMIN_ADDRESSES || '';
	const adminAddresses = adminAddressesString 
		? adminAddressesString.split(',').map((addr) => addr.trim()).filter((addr) => addr !== '')
		: defaultAdminAddresses;	
	const credentialRegistry = m.contract('CredentialRegistry', [adminAddresses]);

	return { credentialRegistry };
});
