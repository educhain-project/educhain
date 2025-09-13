import 'dotenv/config';
import { network } from 'hardhat';
import { isAddress } from 'viem';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

function resolveDeployedAddress(): string | undefined {
	// Hardhat local chain id is usually 31337
	const base = join(process.cwd(), 'ignition', 'deployments', 'chain-31337');
	// New Ignition layout: <ModuleName>/deployed_addresses.json
	const candidates = [
		join(base, 'CredentialRegistryModule', 'deployed_addresses.json'),
		// Older flat pattern (fallback)
		join(base, 'deployed_addresses.json'),
	];

	for (const file of candidates) {
		if (existsSync(file)) {
			try {
				const json = JSON.parse(readFileSync(file, 'utf8'));
				// Key can be "CredentialRegistryModule#CredentialRegistry" or just "CredentialRegistry"
				const direct = json['CredentialRegistry'];
				const qualified = json['CredentialRegistryModule#CredentialRegistry'];
				const addr = direct || qualified;
				if (addr && isAddress(addr)) return addr;
			} catch {
				/* ignore */
			}
		}
	}
	return undefined;
}


async function main() {
  const { viem } = await network.connect();
  const publicClient = await viem.getPublicClient();
  const [admin, institution1, institution2, employer1, employer2] = await viem.getWalletClients();

  const contractAddress = resolveDeployedAddress();

  if (!contractAddress || !isAddress(contractAddress)) {
		throw new Error(
			'Could not resolve CredentialRegistry address.\n' +
				'Options:\n' +
				'  b) Deploy with Ignition: npx hardhat ignition deploy ./ignition/modules/CredentialRegistry.ts --network localhost\n'
		);
	}

  // 1. Resolve contract address
  const credentialRegistry = await viem.getContractAt(
    'CredentialRegistry',
    contractAddress,
  );
    
  console.log('Contract address from deployments:', credentialRegistry.address);

  if (!credentialRegistry.address || !isAddress(credentialRegistry.address)) {
    throw new Error(
      'Could not resolve CredentialRegistry address.\n' +
      'Options:\n' +
      '  b) Deploy with Ignition: npx hardhat ignition deploy ./ignition/modules/CredentialRegistry.ts --network localhost\n'
    );
  }

  // Add institution
  const institutionCids = [
    "bafkreibs7mjetotnoifuw3wumwmxafjukfvc3akgtyrugqjwbkz5vri7za",
    "bafkreiccduqgoermmmf3bf3bbexoyilqsezkzjfbhfsju7jyr5i3stbwji"
  ];

  const studentCids = [
    'bafkreifdtcujsitb5gy4hlqexfmhebuabexqqxkww5kziqdhtdfw5iein4',
    'bafkreiautnxmmgm5klus2ndyjm7bqimxjhbw74cxpa2nwx5gsyp27hfbre',
  ];

  const employerCids = [
    "bafkreiccduqgoermmmf3bf3bbexoyilqsezkzjfbhfsju7jyr5i3stbwji",
    "bafkreibs7mjetotnoifuw3wumwmxafjukfvc3akgtyrugqjwbkz5vri7za"
  ];
  const studentAddresses = process.env.STUDENT_ADDRESSES
    ? process.env.STUDENT_ADDRESSES.split(',').map(a => a.trim()).filter(a => a)
    : [];
  
  
  // // institution submit applications
  // const registerInstitution1Tx =
	// 	await credentialRegistry.write.submitInstitutionForVerification(
	// 		[institutionCids[0]],
	// 		{ account: institution1.account }
	// 	);
  
  // const registerInstitution2Tx =
	// 	await credentialRegistry.write.submitInstitutionForVerification(
	// 		[institutionCids[1]],
	// 		{ account: institution2.account }
  //   );
  
  // await publicClient.waitForTransactionReceipt({ hash: registerInstitution1Tx });
  // await publicClient.waitForTransactionReceipt({ hash: registerInstitution2Tx });

  // console.log('Registered institutions:', institution1.account.address, institution2.account.address);

  // // Approve institutions
  // const approveInstitution1Tx =
	// 	await credentialRegistry.write.approveInstitution(
	// 		[institution1.account!.address],
	// 		{ account: admin.account}
  //   );
  
  // const approveInstitution2Tx =
  //   await credentialRegistry.write.approveInstitution(
  //     [institution2.account!.address],
  //     { account: admin.account }
  //   );
  // await publicClient.waitForTransactionReceipt({ hash: approveInstitution1Tx });
  // await publicClient.waitForTransactionReceipt({ hash: approveInstitution2Tx });

  // console.log('Approved institutions:', institution1.account.address, institution2.account.address);

  
  for (const addr of studentAddresses) {

    if (!isAddress(addr)) {
      console.warn('Skipping invalid address:', addr);
      continue;
    }
    console.log('Fetching credentials for student:', addr);
    const tx1 = await credentialRegistry.write.issueCredential(
      [addr, studentCids[0]],
      { account: institution1.account }
    );

    const tx2 = await credentialRegistry.write.issueCredential(
      [addr, studentCids[1]],
      { account: institution2.account }
    );

    await publicClient.waitForTransactionReceipt({ hash: tx1 });
    await publicClient.waitForTransactionReceipt({ hash: tx2 });
  }

  // set up employer
  const employerRegisterTx = await credentialRegistry.write.registerEmployer(
    [employerCids[0]],
    { account: employer1.account }
  );

  const employerRegisterTx2 = await credentialRegistry.write.registerEmployer(
    [employerCids[1]],
    { account: employer2.account }
  );

  await publicClient.waitForTransactionReceipt({ hash: employerRegisterTx });
  await publicClient.waitForTransactionReceipt({ hash: employerRegisterTx2 });

  console.log('Registered employers:', employer1.account.address, employer2.account.address);

  

  console.log('Seeding complete.');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});