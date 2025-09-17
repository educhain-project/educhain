import "dotenv/config";
import { network } from "hardhat";
import { isAddress } from "viem";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

function resolveDeployedAddress(): string | undefined {
  // Hardhat local chain id is usually 31337
  const base = join(process.cwd(), "ignition", "deployments", "chain-31337");
  // New Ignition layout: <ModuleName>/deployed_addresses.json
  const candidates = [
    join(base, "CredentialRegistryModule", "deployed_addresses.json"),
    // Older flat pattern (fallback)
    join(base, "deployed_addresses.json"),
  ];

  for (const file of candidates) {
    if (existsSync(file)) {
      try {
        const json = JSON.parse(readFileSync(file, "utf8"));
        // Key can be "CredentialRegistryModule#CredentialRegistry" or just "CredentialRegistry"
        const direct = json["CredentialRegistry"];
        const qualified = json["CredentialRegistryModule#CredentialRegistry"];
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
  const [
    admin,
    institution1,
    institution2,
    institution3,
    student1,
    student2,
    student3,
    employer1,
    employer2,
    employer3,
  ] = await viem.getWalletClients();

  const contractAddress = resolveDeployedAddress();

  if (!contractAddress || !isAddress(contractAddress)) {
    throw new Error(
      "Could not resolve CredentialRegistry address.\n" +
        "Options:\n" +
        "  b) Deploy with Ignition: npx hardhat ignition deploy ./ignition/modules/CredentialRegistry.ts --network localhost\n"
    );
  }

  // 1. Resolve contract address
  const credentialRegistry = await viem.getContractAt(
    "CredentialRegistry",
    contractAddress
  );

  console.log("Contract address from deployments:", credentialRegistry.address);

  if (!credentialRegistry.address || !isAddress(credentialRegistry.address)) {
    throw new Error(
      "Could not resolve CredentialRegistry address.\n" +
        "Options:\n" +
        "  b) Deploy with Ignition: npx hardhat ignition deploy ./ignition/modules/CredentialRegistry.ts --network localhost\n"
    );
  }

  // Add institution
  const institutionCids = [
    "bafkreibs7mjetotnoifuw3wumwmxafjukfvc3akgtyrugqjwbkz5vri7za",
    "bafkreiccduqgoermmmf3bf3bbexoyilqsezkzjfbhfsju7jyr5i3stbwji",
    "bafkreigbslhb3ednesyzum5hafmg4rumae3szne7zwjtnsvjdwpe5evaqe",
  ];

  const studentCids = [
    "bafkreifdtcujsitb5gy4hlqexfmhebuabexqqxkww5kziqdhtdfw5iein4",
    "bafkreiautnxmmgm5klus2ndyjm7bqimxjhbw74cxpa2nwx5gsyp27hfbre",
    "bafkreibzzmzzeajc2kg5lo3hauiwrgqh6q23uqhtojpl33t6gkyw25zlza",
  ];

  const employerCids = [
    "bafkreiccduqgoermmmf3bf3bbexoyilqsezkzjfbhfsju7jyr5i3stbwji",
    "bafkreibs7mjetotnoifuw3wumwmxafjukfvc3akgtyrugqjwbkz5vri7za",
    "bafkreidqrmsfmu7xxehhict72rshvp4kf7v5rf7bxgr2dgfwopz2busphq",
  ];

  const applicationCids = [
    "bafkreifl4qvyqn6sqqimxnxyj2p2lan76lcescm6t3ohxklaza44aq74di",
    "bafkreifl4qvyqn6sqqimxnxyj2p2lan76lcescm6t3ohxklaza44aq74di",
    "bafkreifl4qvyqn6sqqimxnxyj2p2lan76lcescm6t3ohxklaza44aq74di",
  ];

  // institution submit applications
  const registerInstitution1Tx =
    await credentialRegistry.write.submitInstitutionForVerification(
      [institutionCids[0]],
      { account: institution1.account }
    );

  const registerInstitution2Tx =
    await credentialRegistry.write.submitInstitutionForVerification(
      [institutionCids[1]],
      { account: institution2.account }
    );

  const registerInstitution3Tx =
    await credentialRegistry.write.submitInstitutionForVerification(
      [institutionCids[2]],
      { account: institution3.account }
    );

  await publicClient.waitForTransactionReceipt({
    hash: registerInstitution1Tx,
  });
  await publicClient.waitForTransactionReceipt({
    hash: registerInstitution2Tx,
  });
  await publicClient.waitForTransactionReceipt({
    hash: registerInstitution3Tx,
  });

  console.log(
    "Registered institutions:",
    institution1.account.address,
    institution2.account.address,
    institution3.account.address
  );

  // Approve institutions
  const approveInstitution1Tx =
    await credentialRegistry.write.approveInstitution(
      [institution1.account!.address],
      { account: admin.account }
    );

  const approveInstitution2Tx =
    await credentialRegistry.write.approveInstitution(
      [institution2.account!.address],
      { account: admin.account }
    );

  const approveInstitution3Tx =
    await credentialRegistry.write.approveInstitution(
      [institution3.account!.address],
      { account: admin.account }
    );

  await publicClient.waitForTransactionReceipt({ hash: approveInstitution1Tx });
  await publicClient.waitForTransactionReceipt({ hash: approveInstitution2Tx });
  await publicClient.waitForTransactionReceipt({ hash: approveInstitution3Tx });

  console.log(
    "Approved institutions:",
    institution1.account.address,
    institution2.account.address,
    institution3.account.address
  );

  const studentAddresses = [
    student1.account.address,
    student2.account.address,
    student3.account.address,
  ];

  for (const addr of studentAddresses) {
    if (!isAddress(addr)) {
      console.warn("Skipping invalid address:", addr);
      continue;
    }
    console.log("Fetching credentials for student:", addr);
    const tx1 = await credentialRegistry.write.issueCredential(
      [addr, studentCids[0]],
      { account: institution1.account }
    );

    const tx2 = await credentialRegistry.write.issueCredential(
      [addr, studentCids[1]],
      { account: institution2.account }
    );

    const tx3 = await credentialRegistry.write.issueCredential(
      [addr, studentCids[2]],
      { account: institution3.account }
    );

    await publicClient.waitForTransactionReceipt({ hash: tx1 });
    await publicClient.waitForTransactionReceipt({ hash: tx2 });
    await publicClient.waitForTransactionReceipt({ hash: tx3 });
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

  const employerRegisterTx3 = await credentialRegistry.write.registerEmployer(
    [employerCids[2]],
    { account: employer3.account }
  );

  await publicClient.waitForTransactionReceipt({ hash: employerRegisterTx });
  await publicClient.waitForTransactionReceipt({ hash: employerRegisterTx2 });
  await publicClient.waitForTransactionReceipt({ hash: employerRegisterTx3 });

  console.log(
    "Registered employers:",
    employer1.account.address,
    employer2.account.address,
    employer3.account.address
  );

  const studentWallets = [student1, student2, student3];
  const employerWallets = [employer1, employer2, employer3];

  // students submit applications
  for (let i = 0; i < studentAddresses.length; i++) {
    const addr = studentAddresses[i];
    const studentWallet = studentWallets[i];

    if (!isAddress(addr)) {
      console.warn("Skipping invalid address:", addr);
      continue;
    }

    // read student credentials id
    const studentCreds = await credentialRegistry.read.getStudentCredentials({
      account: studentWallet.account,
    });

    if (studentCreds.length === 0) {
      console.warn("No credentials found for student:", addr);
      continue;
    }

    // submit application to each employer
    for (let j = 0; j < employerWallets.length; j++) {
      const employerWallet = employerWallets[j];
      const employerAddr = employerWallet.account.address;
      
      const name = `Student${i + 1}`;
      const cId = applicationCids[j];

      const tx = await credentialRegistry.write.submitApplication(
        [employerAddr, name, studentCreds, cId],
        { account: studentWallet.account }
      );

      await publicClient.waitForTransactionReceipt({ hash: tx });
    }
  }

  console.log("Seeding complete.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
