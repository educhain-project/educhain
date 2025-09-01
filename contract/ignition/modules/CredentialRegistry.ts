import { buildModule } from '@nomicfoundation/hardhat-ignition/modules';

export default buildModule('CredentialRegistryModule', (m) => {
	const adminAddressesString = process.env.ADMIN_ADDRESSES || '';

	const adminAddresses = adminAddressesString
		.split(',')
		.map((addr) => addr.trim())
		.filter((addr) => addr !== '');
	const credentialRegistry = m.contract('CredentialRegistry', [adminAddresses]);

	return { credentialRegistry };
});
