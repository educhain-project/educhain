import assert from 'assert';
import { network } from 'hardhat';
import { describe, it, beforeEach } from 'node:test';
import type { PublicClient, WalletClient, Address } from 'viem';

describe("Credential Issuance Tests", function () {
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

    describe('Institution Credential Issuance', function () {
        it('Should successfully issue credential when institution issues to student', async function () {
            // Register institution and student
            await credentialRegistry.write.registerRole([1], { account: institution.account });
            await credentialRegistry.write.registerRole([2], { account: student.account });

            const cid = 'QmTestCredentialHash123';

            // Issue credential
            const txHash = await credentialRegistry.write.IssueCredential(
                [institution.account!.address, student.account!.address, cid]
            );

            // Get credential hash from transaction receipt
            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
            const credentialHash = receipt.logs[0].topics[1];

            // Verify credential was stored correctly
            const credential = await credentialRegistry.read.credentials([credentialHash]);
            
            assert.equal(credential[0].toLowerCase(), institution.account!.address.toLowerCase(), 'Issuer should match');
            assert.equal(credential[1].toLowerCase(), student.account!.address.toLowerCase(), 'Recipient should match');
            assert.equal(credential[2], cid, 'CID should match');
            assert.equal(credential[4], true, 'Credential should be valid');
            assert(credential[3] > 0, 'IssuedAt should be set');
        });

        it('Should emit CredentialIssued event with correct parameters', async function () {
            // Register roles
            await credentialRegistry.write.registerRole([1], { account: institution.account });
            await credentialRegistry.write.registerRole([2], { account: student.account });

            const cid = 'QmEventTestCredential';

            // Issue credential
            const txHash = await credentialRegistry.write.IssueCredential(
                [institution.account!.address, student.account!.address, cid]
            );

            // Check event emission
            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
            const logs = await publicClient.getLogs({
                address: credentialRegistry.address as Address,
                fromBlock: receipt.blockNumber,
                toBlock: receipt.blockNumber,
            });

            assert(logs.length > 0, 'Should emit CredentialIssued event');
            
            // Verify event has correct topics (indexed parameters)
            const credentialHash = logs[0].topics[1]; // credHash
            const issuerFromEvent = logs[0].topics[2]; // issuer
            const recipientFromEvent = logs[0].topics[3]; // recipient

            assert(credentialHash, 'Should have credential hash in event');
            assert(issuerFromEvent && issuerFromEvent.toLowerCase().includes(institution.account!.address.slice(2).toLowerCase()), 'Event should include issuer');
            assert(recipientFromEvent && recipientFromEvent.toLowerCase().includes(student.account!.address.slice(2).toLowerCase()), 'Event should include recipient');

        });

        it('Should add credential to student credentials mapping', async function () {
            // Register roles
            await credentialRegistry.write.registerRole([1], { account: institution.account });
            await credentialRegistry.write.registerRole([2], { account: student.account });

            const cid = 'QmStudentMappingTest';

            // Issue credential
            const txHash = await credentialRegistry.write.IssueCredential(
                [institution.account!.address, student.account!.address, cid]
            );

            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
            const credentialHash = receipt.logs[0].topics[1];

            // Check student credentials mapping
            const studentCreds = await credentialRegistry.read.getStudentCredentials({
                account: student.account,
            }) as unknown[];

            assert(studentCreds.length > 0, 'Student should have credentials');
            assert(studentCreds.includes(credentialHash), 'Student should have this specific credential');

        });

        it('Should add credential to institution credentials mapping', async function () {
            // Register roles
            await credentialRegistry.write.registerRole([1], { account: institution.account });
            await credentialRegistry.write.registerRole([2], { account: student.account });

            const cid = 'QmInstitutionMappingTest';

            // Issue credential
            const txHash = await credentialRegistry.write.IssueCredential(
                [institution.account!.address, student.account!.address, cid]
            );

            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
            const credentialHash = receipt.logs[0].topics[1];

            // Check institution credentials mapping
            const institutionCreds = await credentialRegistry.read.getInstitutionCredentials({
                account: institution.account,
            }) as unknown[];

            assert(institutionCreds.length > 0, 'Institution should have issued credentials');
            assert(institutionCreds.includes(credentialHash), 'Institution should have this specific credential');

        });

        it('Should allow institution to issue multiple credentials to same student', async function () {
            // Register roles
            await credentialRegistry.write.registerRole([1], { account: institution.account });
            await credentialRegistry.write.registerRole([2], { account: student.account });

            const credentials = [
                'QmDegreeCredential',
                'QmCertificateCredential', 
                'QmDiplomaCredential'
            ];

            const issuedHashes: string[] = [];

            // Issue multiple credentials
            for (const cid of credentials) {
                const txHash = await credentialRegistry.write.IssueCredential(
                    [institution.account!.address, student.account!.address, cid]
                );
                const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
                const credentialHash = receipt.logs[0].topics[1];
                if (credentialHash) {
                    issuedHashes.push(credentialHash);
                }

                // Small delay to ensure different timestamps
                await new Promise(resolve => setTimeout(resolve, 100));
            }

            // Verify all credentials were issued
            const studentCreds = await credentialRegistry.read.getStudentCredentials({
                account: student.account,
            }) as unknown[];

            assert.equal(studentCreds.length, credentials.length, 'Should have all issued credentials');
            
            // Verify each credential exists and is valid
            for (const hash of issuedHashes) {
                const credential = await credentialRegistry.read.credentials([hash]);
                assert.equal(credential[4], true, 'All credentials should be valid');
            }


        });

        it('Should allow multiple institutions to issue to same student', async function () {
            // Register roles
            const institution2 = other; // Use 'other' as second institution
            await credentialRegistry.write.registerRole([1], { account: institution.account });
            await credentialRegistry.write.registerRole([1], { account: institution2.account });
            await credentialRegistry.write.registerRole([2], { account: student.account });

            const cid1 = 'QmInstitution1Credential';
            const cid2 = 'QmInstitution2Credential';

            // First institution issues credential
            const txHash1 = await credentialRegistry.write.IssueCredential(
                [institution.account!.address, student.account!.address, cid1]
            );
            const receipt1 = await publicClient.waitForTransactionReceipt({ hash: txHash1 });
            const credentialHash1 = receipt1.logs[0].topics[1];

            // Second institution issues credential
            const txHash2 = await credentialRegistry.write.IssueCredential(
                [institution2.account!.address, student.account!.address, cid2]
            );
            const receipt2 = await publicClient.waitForTransactionReceipt({ hash: txHash2 });
            const credentialHash2 = receipt2.logs[0].topics[1];

            // Verify both credentials exist
            const credential1 = await credentialRegistry.read.credentials([credentialHash1]);
            const credential2 = await credentialRegistry.read.credentials([credentialHash2]);

            assert.equal(credential1[0].toLowerCase(), institution.account!.address.toLowerCase(), 'First credential from institution 1');
            assert.equal(credential2[0].toLowerCase(), institution2.account!.address.toLowerCase(), 'Second credential from institution 2');
            assert.equal(credential1[1].toLowerCase(), student.account!.address.toLowerCase(), 'Both credentials to same student');
            assert.equal(credential2[1].toLowerCase(), student.account!.address.toLowerCase(), 'Both credentials to same student');

            // Verify student has both credentials
            const studentCreds = await credentialRegistry.read.getStudentCredentials({
                account: student.account,
            }) as unknown[];

            assert.equal(studentCreds.length, 2, 'Student should have 2 credentials');

        });

        it('Should return valid credential hash that can be used for verification', async function () {
            // Register roles
            await credentialRegistry.write.registerRole([1], { account: institution.account });
            await credentialRegistry.write.registerRole([2], { account: student.account });

            const cid = 'QmVerificationTest';

            // Issue credential
            const txHash = await credentialRegistry.write.IssueCredential(
                [institution.account!.address, student.account!.address, cid]
            );

            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
          const credentialHash = receipt.logs[0].topics[1];
 

            // Verify the credential using the hash
            const isValid = await credentialRegistry.read.verifyCredential([credentialHash]);
            assert.equal(isValid, true, 'Credential should be valid');

            // Get full credential details
          const credential = await credentialRegistry.read.getCredential([credentialHash]);

            assert.equal(credential.issuer.toLowerCase(), institution.account!.address.toLowerCase(), 'Should return correct issuer');
            assert.equal(credential.recipient.toLowerCase(), student.account!.address.toLowerCase(), 'Should return correct recipient');
            assert.equal(credential.cid, cid, 'Should return correct CID');
            assert.equal(credential.isValid, true, 'Should return valid status');

        });

    });

    describe('Batch Credential Issuance', function () {
        it('Should successfully batch issue credentials to multiple students', async function () {
            // Register institution and multiple students
            await credentialRegistry.write.registerRole([1], { account: institution.account });
            await credentialRegistry.write.registerRole([2], { account: student.account });
            await credentialRegistry.write.registerRole([2], { account: other.account });
            await credentialRegistry.write.registerRole([2], { account: unregistered.account });

            const recipients = [
                student.account!.address,
                other.account!.address,
                unregistered.account!.address
            ];
            const cids = [
                'QmBatchCredential1',
                'QmBatchCredential2',
                'QmBatchCredential3'
            ];

            // Batch issue credentials
            const txHash = await credentialRegistry.write.batchIssueCredentials(
                [institution.account!.address, recipients, cids],
                { account: institution.account }
            );

            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
            
            // Should have multiple CredentialIssued events
            const logs = await publicClient.getLogs({
                address: credentialRegistry.address as Address,
                fromBlock: receipt.blockNumber,
                toBlock: receipt.blockNumber,
            });

            assert(logs.length >= 3, 'Should emit multiple CredentialIssued events');

            // Verify each student received their credential
            for (let i = 0; i < recipients.length; i++) {
                const credentialHash = logs[i].topics[1];
                const credential = await credentialRegistry.read.credentials([credentialHash]);
                
                assert.equal(credential[0].toLowerCase(), institution.account!.address.toLowerCase(), 'Issuer should match');
                assert.equal(credential[1].toLowerCase(), recipients[i].toLowerCase(), 'Recipient should match');
                assert.equal(credential[2], cids[i], 'CID should match');
                assert.equal(credential[4], true, 'Credential should be valid');
            }
        });

        it('Should reject batch issuance from non-institution', async function () {
            // Register students but not institution role for the issuer
            await credentialRegistry.write.registerRole([2], { account: student.account });
            await credentialRegistry.write.registerRole([2], { account: other.account });

            const recipients = [student.account!.address, other.account!.address];
            const cids = ['QmBatchTest1', 'QmBatchTest2'];

            // Try batch issuance from non-institution (student)
            try {
                await credentialRegistry.write.batchIssueCredentials(
                    [student.account!.address, recipients, cids],
                    { account: student.account }
                );
                assert.fail('Expected transaction to revert');
            } catch (error) {
                assert(error instanceof Error);
                assert(error.message.includes('Only institutions are authorized'), 'Should reject non-institution batch issuer');
            }

            console.log('✅ Non-institution batch issuer rejected');
        });

        it('Should reject batch issuance with mismatched array lengths', async function () {
            // Register institution and student
            await credentialRegistry.write.registerRole([1], { account: institution.account });
            await credentialRegistry.write.registerRole([2], { account: student.account });

            const recipients = [student.account!.address];
            const cids = ['QmBatchTest1', 'QmBatchTest2']; // More CIDs than recipients

            // Try batch issuance with mismatched arrays
            try {
                await credentialRegistry.write.batchIssueCredentials(
                    [institution.account!.address, recipients, cids],
                    { account: institution.account }
                );
                assert.fail('Expected transaction to revert');
            } catch (error) {
                assert(error instanceof Error);
                assert(error.message.includes('Recipients and CIDs length mismatch'), 'Should reject mismatched array lengths');
            }

            console.log('✅ Mismatched array lengths rejected');
        });

        it('Should handle empty batch issuance', async function () {
            // Register institution
            await credentialRegistry.write.registerRole([1], { account: institution.account });

            const recipients: string[] = [];
            const cids: string[] = [];

            // Issue empty batch
            const txHash = await credentialRegistry.write.batchIssueCredentials(
                [institution.account!.address, recipients, cids],
                { account: institution.account }
            );

            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
            
            // Should complete successfully with no events
            const logs = await publicClient.getLogs({
                address: credentialRegistry.address as Address,
                fromBlock: receipt.blockNumber,
                toBlock: receipt.blockNumber,
            });

            // Should have no CredentialIssued events (only the transaction receipt)
            assert.equal(logs.length, 0, 'Should emit no CredentialIssued events for empty batch');

            console.log('✅ Empty batch handled correctly');
        });

        it('Should update all student and institution mappings correctly', async function () {
            // Register institution and students
            await credentialRegistry.write.registerRole([1], { account: institution.account });
            await credentialRegistry.write.registerRole([2], { account: student.account });
            await credentialRegistry.write.registerRole([2], { account: other.account });

            const recipients = [student.account!.address, other.account!.address];
            const cids = ['QmMappingTest1', 'QmMappingTest2'];

            // Get initial credential counts
            const initialStudentCreds = await credentialRegistry.read.getStudentCredentials({
                account: student.account,
            }) as unknown[];
            const initialOtherCreds = await credentialRegistry.read.getStudentCredentials({
                account: other.account,
            }) as unknown[];
            const initialInstitutionCreds = await credentialRegistry.read.getInstitutionCredentials({
                account: institution.account,
            }) as unknown[];

            // Batch issue credentials
            await credentialRegistry.write.batchIssueCredentials(
                [institution.account!.address, recipients, cids],
                { account: institution.account }
            );

            // Check updated mappings
            const finalStudentCreds = await credentialRegistry.read.getStudentCredentials({
                account: student.account,
            }) as unknown[];
            const finalOtherCreds = await credentialRegistry.read.getStudentCredentials({
                account: other.account,
            }) as unknown[];
            const finalInstitutionCreds = await credentialRegistry.read.getInstitutionCredentials({
                account: institution.account,
            }) as unknown[];

            // Verify mapping updates
            assert.equal(finalStudentCreds.length, initialStudentCreds.length + 1, 'Student should have one more credential');
            assert.equal(finalOtherCreds.length, initialOtherCreds.length + 1, 'Other should have one more credential');
            assert.equal(finalInstitutionCreds.length, initialInstitutionCreds.length + 2, 'Institution should have two more credentials');

            console.log('✅ All mappings updated correctly');
            console.log('Final student credentials:', finalStudentCreds.length);
            console.log('Final other credentials:', finalOtherCreds.length);
            console.log('Final institution credentials:', finalInstitutionCreds.length);
        });

        it('Should handle large batch issuance efficiently', async function () {
            // Register institution and multiple students
            await credentialRegistry.write.registerRole([1], { account: institution.account });
            await credentialRegistry.write.registerRole([2], { account: student.account });
            await credentialRegistry.write.registerRole([2], { account: other.account });
            await credentialRegistry.write.registerRole([2], { account: unregistered.account });

            // Create larger batch
            const batchSize = 20;
            const recipients: string[] = [];
            const cids: string[] = [];

            // Reuse students for larger batch
            for (let i = 0; i < batchSize; i++) {
                const studentIndex = i % 3;
                const students = [student.account!.address, other.account!.address, unregistered.account!.address];
                recipients.push(students[studentIndex]);
                cids.push(`QmLargeBatch${i}`);
            }

            // Batch issue credentials
            const txHash = await credentialRegistry.write.batchIssueCredentials(
                [institution.account!.address, recipients, cids],
                { account: institution.account }
            );

            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
            const logs = await publicClient.getLogs({
                address: credentialRegistry.address as Address,
                fromBlock: receipt.blockNumber,
                toBlock: receipt.blockNumber,
            });

            // Verify all credentials were issued
            assert.equal(logs.length, batchSize, 'Should emit event for each credential');

            // Verify gas usage is reasonable (transaction succeeded)
            assert(receipt.gasUsed > 0, 'Transaction should use gas');
            assert(receipt.status === 'success', 'Transaction should succeed');

            console.log('✅ Large batch processed efficiently');
            console.log('Batch size:', batchSize);
            console.log('Gas used:', receipt.gasUsed.toString());
        });

        it('Should maintain issuer consistency across all batch credentials', async function () {
            // Register institution and students
            await credentialRegistry.write.registerRole([1], { account: institution.account });
            await credentialRegistry.write.registerRole([2], { account: student.account });
            await credentialRegistry.write.registerRole([2], { account: other.account });

            const recipients = [student.account!.address, other.account!.address];
            const cids = ['QmIssuerTest1', 'QmIssuerTest2'];

            // Batch issue credentials
            const txHash = await credentialRegistry.write.batchIssueCredentials(
                [institution.account!.address, recipients, cids],
                { account: institution.account }
            );

            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
            const logs = await publicClient.getLogs({
                address: credentialRegistry.address as Address,
                fromBlock: receipt.blockNumber,
                toBlock: receipt.blockNumber,
            });

            // Verify issuer consistency
            for (let i = 0; i < logs.length; i++) {
                const credentialHash = logs[i].topics[1];
                const credential = await credentialRegistry.read.credentials([credentialHash]);
                
                assert.equal(credential[0].toLowerCase(), institution.account!.address.toLowerCase(), 
                    `Credential ${i} should have correct issuer`);
                assert.equal(credential[1].toLowerCase(), recipients[i].toLowerCase(), 
                    `Credential ${i} should have correct recipient`);
                assert.equal(credential[2], cids[i], 
                    `Credential ${i} should have correct CID`);
                assert(credential[3] > 0, 
                    `Credential ${i} should have valid issuedAt timestamp`);
                assert.equal(credential[4], true, 
                    `Credential ${i} should be valid`);
            }

            console.log('✅ Issuer consistency maintained across batch');
        });
    });

    describe('Credential Issuance Authorization', function () {
        it('Should reject credential issuance from non-institution', async function () {
            // Register student only (not institution)
            await credentialRegistry.write.registerRole([2], { account: student.account });
            await credentialRegistry.write.registerRole([2], { account: other.account }); // other as student

            const cid = 'QmUnauthorizedTest';

            // Try to issue credential from student (not institution)
            try {
                await credentialRegistry.write.IssueCredential(
                    [student.account!.address, other.account!.address, cid]
                );
                assert.fail('Expected transaction to revert');
            } catch (error) {
                assert(error instanceof Error);
                assert(error.message.includes('Issuer must be an Institution'), 'Should reject non-institution issuer');
            }

        });

        it('Should reject credential issuance to non-student', async function () {
            // Register institution only
            await credentialRegistry.write.registerRole([1], { account: institution.account });
            // Don't register student role for 'other'

            const cid = 'QmNonStudentTest';

            // Try to issue credential to non-student
            try {
                await credentialRegistry.write.IssueCredential(
                    [institution.account!.address, other.account!.address, cid]
                );
                assert.fail('Expected transaction to revert');
            } catch (error) {
                assert(error instanceof Error);
                assert(error.message.includes('Recipient must be a Student'), 'Should reject non-student recipient');
            }

        });

        it('Should reject when neither issuer nor recipient have proper roles', async function () {
            // Don't register any roles
            const cid = 'QmNoRolesTest';

            // Try to issue credential
            try {
                await credentialRegistry.write.IssueCredential(
                    [unregistered.account!.address, other.account!.address, cid]
                );
                assert.fail('Expected transaction to revert');
            } catch (error) {
                assert(error instanceof Error);
                assert(error.message.includes('Issuer must be an Institution'), 'Should reject when no roles assigned');
            }
        });

    });
});
