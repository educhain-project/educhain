import assert from 'assert';
import { network } from 'hardhat';
import { describe, it, beforeEach } from 'node:test';
import type { PublicClient, WalletClient, Address } from 'viem';

describe('Auth Tests', function () {
	let credentialRegistry: any;
	let viem: any;
	let publicClient: PublicClient;
	let institution: WalletClient;
	let student: WalletClient;
	let employer: WalletClient;
	let unregistered: WalletClient;
	let other: WalletClient;
	let newWallet: WalletClient; // For generating a fresh wallet

	beforeEach(async function () {
		const networkConnection = await network.connect();
		viem = networkConnection.viem;
		publicClient = await viem.getPublicClient();
		const wallets = await viem.getWalletClients();
		[institution, student, employer, unregistered, other, newWallet] = wallets;
		credentialRegistry = await viem.deployContract('CredentialRegistry');
	});

	describe('Role Registration', function () {
		it('Should register Institution role successfully', async function () {
			await credentialRegistry.write.registerRole([1], {
				account: institution.account,
			});

			const role = await credentialRegistry.read.getRole([
				institution.account!.address,
			]);
			assert.equal(role, 1); // Role.Institution = 1
		});

		it('Should register Student role successfully', async function () {
			await credentialRegistry.write.registerRole([2], {
				account: student.account,
			});

			const role = await credentialRegistry.read.getRole([
				student.account!.address,
			]);
			assert.equal(role, 2); // Role.Student = 2
		});

		it('Should register Employer role successfully', async function () {
			await credentialRegistry.write.registerRole([3], {
				account: employer.account,
			});

			const role = await credentialRegistry.read.getRole([
				employer.account!.address,
			]);
			assert.equal(role, 3); // Role.Employer = 3
		});

		it('Should emit RoleAssigned event when registering role', async function () {
			const hash = await credentialRegistry.write.registerRole([1], {
				account: other.account,
			});

			const receipt = await publicClient.waitForTransactionReceipt({ hash });
			const logs = await publicClient.getLogs({
				address: credentialRegistry.address as Address,
				fromBlock: receipt.blockNumber,
				toBlock: receipt.blockNumber,
			});

			assert(logs.length > 0, 'No events emitted');
		});

		it('Should fail when trying to register role twice', async function () {
			// First registration should succeed
			await credentialRegistry.write.registerRole([1], {
				account: unregistered.account,
			});

			// Second registration should fail
			try {
				await credentialRegistry.write.registerRole([2], {
					account: unregistered.account,
				});
				assert.fail('Expected transaction to revert');
			} catch (error) {
				assert(error instanceof Error);
				assert(error.message.includes('Role already assigned'));
			}
		});

		it('Should return Role.None for unregistered addresses', async function () {
			// Generate a fresh wallet that hasn't been used
			const role = await credentialRegistry.read.getRole([
				newWallet.account!.address,
			]);

			assert.equal(role, 0); // Role.None = 0
		});
	});
});
