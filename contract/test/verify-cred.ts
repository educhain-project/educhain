import assert from 'assert';
import { network } from 'hardhat';
import { describe, it, beforeEach } from 'node:test';
import type { PublicClient, WalletClient, Address } from 'viem';

describe("Credential Verification Tests", function () {
    let credentialRegistry: any;
    let viem: any;
    let publicClient: PublicClient;
    let institution: WalletClient;
    let student: WalletClient;
    let employer: WalletClient;
    let unregistered: WalletClient;
    let other: WalletClient;

    beforeEach(async function () {
        const networkConnection = await network.connect();
        viem = networkConnection.viem;
        publicClient = await viem.getPublicClient();
        const wallets = await viem.getWalletClients();
        [institution, student, employer, unregistered, other] = wallets;
        credentialRegistry = await viem.deployContract('CredentialRegistry');
    });

    describe('Basic Credential Verification', function () {
        it('Should verify valid credential returns true', async function () {
            // Register roles and issue credential
            await credentialRegistry.write.registerRole([1], { account: institution.account });
            await credentialRegistry.write.registerRole([2], { account: student.account });

            const cid = 'QmValidCredentialTest';

            // Issue credential
            const txHash = await credentialRegistry.write.IssueCredential(
                [institution.account!.address, student.account!.address, cid]
            );

            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
            const credentialHash = receipt.logs[0].topics[1];

            // Verify credential
            const isValid = await credentialRegistry.read.verifyCredential([credentialHash]);
            
            assert.equal(isValid, true, 'Valid credential should return true');

            console.log('✅ Valid credential verified successfully');
            console.log('Credential Hash:', credentialHash);
            console.log('Verification Result:', isValid);
        });

        it('Should verify invalid/non-existent credential returns false', async function () {
            // Create fake credential hash
            const fakeHash = '0x1234567890123456789012345678901234567890123456789012345678901234';

            // Verify non-existent credential
            const isValid = await credentialRegistry.read.verifyCredential([fakeHash]);
            
            assert.equal(isValid, false, 'Non-existent credential should return false');

            console.log('✅ Non-existent credential correctly returns false');
            console.log('Fake Hash:', fakeHash);
            console.log('Verification Result:', isValid);
        });

        it('Should verify revoked credential returns false', async function () {
            // Register roles and issue credential
            await credentialRegistry.write.registerRole([1], { account: institution.account });
            await credentialRegistry.write.registerRole([2], { account: student.account });

            const cid = 'QmRevokedCredentialTest';

            // Issue credential
            const txHash = await credentialRegistry.write.IssueCredential(
                [institution.account!.address, student.account!.address, cid]
            );

            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
            const credentialHash = receipt.logs[0].topics[1];

            // Verify credential is initially valid
            const isValidBefore = await credentialRegistry.read.verifyCredential([credentialHash]);
            assert.equal(isValidBefore, true, 'Credential should be valid before revocation');

            // Revoke credential
            await credentialRegistry.write.revokeCredential([credentialHash], {
                account: institution.account
            });

            // Verify credential is now invalid
            const isValidAfter = await credentialRegistry.read.verifyCredential([credentialHash]);
            assert.equal(isValidAfter, false, 'Revoked credential should return false');

            console.log('✅ Revoked credential correctly returns false');
            console.log('Valid before revocation:', isValidBefore);
            console.log('Valid after revocation:', isValidAfter);
        });

        it('Should allow anyone to verify credentials (public function)', async function () {
            // Register roles and issue credential
            await credentialRegistry.write.registerRole([1], { account: institution.account });
            await credentialRegistry.write.registerRole([2], { account: student.account });

            const cid = 'QmPublicVerificationTest';

            // Issue credential
            const txHash = await credentialRegistry.write.IssueCredential(
                [institution.account!.address, student.account!.address, cid]
            );

            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
            const credentialHash = receipt.logs[0].topics[1];

            // Verify from different account types
            const verifyByInstitution = await credentialRegistry.read.verifyCredential([credentialHash], {
                account: institution.account
            });
            const verifyByStudent = await credentialRegistry.read.verifyCredential([credentialHash], {
                account: student.account
            });
            const verifyByEmployer = await credentialRegistry.read.verifyCredential([credentialHash], {
                account: employer.account
            });
            const verifyByUnregistered = await credentialRegistry.read.verifyCredential([credentialHash], {
                account: unregistered.account
            });

            // All should return true
            assert.equal(verifyByInstitution, true, 'Institution should be able to verify');
            assert.equal(verifyByStudent, true, 'Student should be able to verify');
            assert.equal(verifyByEmployer, true, 'Employer should be able to verify');
            assert.equal(verifyByUnregistered, true, 'Unregistered user should be able to verify');

            console.log('✅ All account types can verify credentials');
            console.log('Verification results - Institution:', verifyByInstitution, 
                       'Student:', verifyByStudent, 
                       'Employer:', verifyByEmployer, 
                       'Unregistered:', verifyByUnregistered);
        });
    });

    describe('Credential Details Verification', function () {
        it('Should retrieve complete credential details via getCredential', async function () {
            // Register roles and issue credential
            await credentialRegistry.write.registerRole([1], { account: institution.account });
            await credentialRegistry.write.registerRole([2], { account: student.account });

            const cid = 'QmDetailedCredentialTest';

            // Issue credential
            const txHash = await credentialRegistry.write.IssueCredential(
                [institution.account!.address, student.account!.address, cid]
            );

            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
            const credentialHash = receipt.logs[0].topics[1];

            // Get detailed credential information
            const credential = await credentialRegistry.read.getCredential([credentialHash]);

            // Verify all credential details
            assert.equal(credential.issuer.toLowerCase(), institution.account!.address.toLowerCase(), 'Issuer should match');
            assert.equal(credential.recipient.toLowerCase(), student.account!.address.toLowerCase(), 'Recipient should match');
            assert.equal(credential.cid, cid, 'CID should match');
            assert(credential.issuedAt > 0, 'IssuedAt should be set');
            assert.equal(credential.isValid, true, 'Credential should be valid');

            console.log('✅ Complete credential details retrieved');
            console.log('Credential Details:', {
                issuer: credential.issuer,
                recipient: credential.recipient,
                cid: credential.cid,
                issuedAt: credential.issuedAt.toString(),
                isValid: credential.isValid
            });
        });

        it('Should retrieve empty credential details for non-existent hash', async function () {
            const fakeHash = '0x9876543210987654321098765432109876543210987654321098765432109876';

            // Get credential details for non-existent hash
            const credential = await credentialRegistry.read.getCredential([fakeHash]);

            // Should return empty/default values
            assert.equal(credential.issuer, '0x0000000000000000000000000000000000000000', 'Issuer should be zero address');
            assert.equal(credential.recipient, '0x0000000000000000000000000000000000000000', 'Recipient should be zero address');
            assert.equal(credential.cid, '', 'CID should be empty');
            assert.equal(credential.issuedAt, 0n, 'IssuedAt should be zero');
            assert.equal(credential.isValid, false, 'Should not be valid');

            console.log('✅ Non-existent credential returns empty details');
        });

        it('Should show updated validity after revocation in getCredential', async function () {
            // Register roles and issue credential
            await credentialRegistry.write.registerRole([1], { account: institution.account });
            await credentialRegistry.write.registerRole([2], { account: student.account });

            const cid = 'QmRevocationDetailsTest';

            // Issue credential
            const txHash = await credentialRegistry.write.IssueCredential(
                [institution.account!.address, student.account!.address, cid]
            );

            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
            const credentialHash = receipt.logs[0].topics[1];

            // Get initial credential details
            const credentialBefore = await credentialRegistry.read.getCredential([credentialHash]);
            assert.equal(credentialBefore.isValid, true, 'Should be valid initially');

            // Revoke credential
            await credentialRegistry.write.revokeCredential([credentialHash], {
                account: institution.account
            });

            // Get updated credential details
            const credentialAfter = await credentialRegistry.read.getCredential([credentialHash]);
            
            // Other details should remain the same, only validity should change
            assert.equal(credentialAfter.issuer.toLowerCase(), institution.account!.address.toLowerCase(), 'Issuer should remain same');
            assert.equal(credentialAfter.recipient.toLowerCase(), student.account!.address.toLowerCase(), 'Recipient should remain same');
            assert.equal(credentialAfter.cid, cid, 'CID should remain same');
            assert.equal(credentialAfter.issuedAt, credentialBefore.issuedAt, 'IssuedAt should remain same');
            assert.equal(credentialAfter.isValid, false, 'Should be invalid after revocation');

            console.log('✅ Credential details updated after revocation');
            console.log('Before revocation - Valid:', credentialBefore.isValid);
            console.log('After revocation - Valid:', credentialAfter.isValid);
        });
    });


});
