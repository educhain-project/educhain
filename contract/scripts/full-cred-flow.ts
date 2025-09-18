import { network } from "hardhat";
import type { Address } from "viem";

async function main() {
  console.log("🔍 Credential Registry Gas Analysis");
  console.log("=".repeat(50));

  const { viem } = await network.connect();
  const publicClient = await viem.getPublicClient();
  const [admin, institution, student1, student2, student3, employer] =
    await viem.getWalletClients();

  // Deploy contract with fixed admin
  console.log("\n📋 Deploying Contract...");
  const credentialRegistry = await viem.deployContract("CredentialRegistry", [
    [admin.account!.address], // Deploy with admin address array
  ]);
  console.log(`Contract deployed at: ${credentialRegistry.address}`);
  console.log(`Admin address: ${admin.account!.address}`);

  // Gas price for calculations (simulating mainnet conditions)
  const gasPrice = await publicClient.getGasPrice();
  const ethPrice = 2000; // USD per ETH (approximate)

  console.log(
    `\n⛽ Current Gas Price: ${gasPrice} wei (${Number(gasPrice) / 1e9} gwei)`
  );

  function calculateCost(gasUsed: bigint): { eth: string; usd: string } {
    const costWei = gasUsed * gasPrice;
    const costEth = Number(costWei) / 1e18;
    const costUsd = costEth * ethPrice;
    return {
      eth: costEth.toFixed(8),
      usd: costUsd.toFixed(4),
    };
  }

  const gasResults: {
    [key: string]: { gas: bigint; cost: { eth: string; usd: string } };
  } = {};

  // Helpers to parse ApplicationStatusUpdate event data
  // data layout: [appId (32 bytes)] [status (32 bytes)]
  const getAppIdFromLog = (data: Address) =>
    ("0x" + data.slice(2, 66)) as Address;
  const getStatusFromLog = (data: Address) =>
    Number(BigInt("0x" + data.slice(66, 130)));

  // Institution submits for verification with single submitInstitutionForVerification call
  const registerInstitutionTx =
    await credentialRegistry.write.submitInstitutionForVerification(
      ["QmInstitutionVerification123"],
      { account: institution.account }
    );
  const registerInstitutionReceipt =
    await publicClient.waitForTransactionReceipt({
      hash: registerInstitutionTx,
    });

  gasResults["submitInstitution"] = {
    gas: registerInstitutionReceipt.gasUsed,
    cost: calculateCost(registerInstitutionReceipt.gasUsed),
  };

  // Admin approves institution
  const approveInstitutionTx =
    await credentialRegistry.write.approveInstitution(
      [institution.account!.address],
      { account: admin.account }
    );
  const approveInstitutionReceipt =
    await publicClient.waitForTransactionReceipt({
      hash: approveInstitutionTx,
    });
  gasResults["approveInstitution"] = {
    gas: approveInstitutionReceipt.gasUsed,
    cost: calculateCost(approveInstitutionReceipt.gasUsed),
  };

  console.log(
    `Institution submission: ${gasResults.submitInstitution.gas} gas (${gasResults.submitInstitution.cost.eth} ETH, $${gasResults.submitInstitution.cost.usd})`
  );
  console.log(
    `Institution approval: ${gasResults.approveInstitution.gas} gas (${gasResults.approveInstitution.cost.eth} ETH, $${gasResults.approveInstitution.cost.usd})`
  );

  // Employer registration is required before they can receive applications
  console.log("\n🧑‍💼 Registering Employer...");
  const registerEmployerTx = await credentialRegistry.write.registerEmployer(
    ["QmEmployerProfileCID123"],
    { account: employer.account }
  );
  const registerEmployerReceipt = await publicClient.waitForTransactionReceipt({
    hash: registerEmployerTx,
  });
  gasResults["registerEmployer"] = {
    gas: registerEmployerReceipt.gasUsed,
    cost: calculateCost(registerEmployerReceipt.gasUsed),
  };

  // 2. SINGLE CREDENTIAL ISSUANCE
  console.log("\n📜 2. SINGLE CREDENTIAL ISSUANCE");
  console.log("-".repeat(35));

  const singleIssueTx = await credentialRegistry.write.issueCredential(
    [student1.account!.address, "QmSingleCredentialTest123"],
    { account: institution.account }
  );
  const singleIssueReceipt = await publicClient.waitForTransactionReceipt({
    hash: singleIssueTx,
  });
  gasResults["singleIssue"] = {
    gas: singleIssueReceipt.gasUsed,
    cost: calculateCost(singleIssueReceipt.gasUsed),
  };

  console.log(
    `Single credential issue: ${gasResults.singleIssue.gas} gas (${gasResults.singleIssue.cost.eth} ETH, $${gasResults.singleIssue.cost.usd})`
  );

  // 3. BATCH CREDENTIAL ISSUANCE
  console.log("\n📚 3. BATCH CREDENTIAL ISSUANCE");
  console.log("-".repeat(35));

  // Test different batch sizes
  const batchSizes = [2, 5, 10];

  for (const batchSize of batchSizes) {
    const recipients: Address[] = [];
    const cids: string[] = [];

    // Create batch arrays (reuse students for larger batches)
    const students = [
      student1.account!.address,
      student2.account!.address,
      student3.account!.address,
    ];
    for (let i = 0; i < batchSize; i++) {
      recipients.push(students[i % students.length]);
      cids.push(`QmBatchCredential${i}`);
    }

    const batchTx = await credentialRegistry.write.batchIssueCredentials(
      [recipients, cids],
      { account: institution.account }
    );

    const batchReceipt = await publicClient.waitForTransactionReceipt({
      hash: batchTx,
    });
    const gasPerCredential = Number(batchReceipt.gasUsed) / batchSize;
    gasResults[`batch${batchSize}`] = {
      gas: batchReceipt.gasUsed,
      cost: calculateCost(batchReceipt.gasUsed),
    };

    console.log(
      `Batch ${batchSize} credentials: ${
        gasResults[`batch${batchSize}`].gas
      } gas (${gasPerCredential.toFixed(0)} per cred) (${
        gasResults[`batch${batchSize}`].cost.eth
      } ETH, $${gasResults[`batch${batchSize}`].cost.usd})`
    );
  }

  // 4. READING CREDENTIALS
  console.log("\n📖 4. READING CREDENTIALS (View Functions - No Gas Cost)");
  console.log("-".repeat(50));

  // Get student credentials
  const studentCreds = await credentialRegistry.read.getStudentCredentials({
    account: student1.account,
  });
  console.log(
    `Student has ${studentCreds.length} credentials (View function - no gas cost)`
  );

  // Get institution credentials
  const institutionCreds =
    await credentialRegistry.read.getInstitutionCredentials({
      account: institution.account,
    });
  console.log(
    `Institution issued ${institutionCreds.length} credentials (View function - no gas cost)`
  );

  // 4b. APPLICATION SUBMISSION & VERIFICATION
  console.log("\n📝 4b. APPLICATION SUBMISSION & VERIFICATION");
  console.log("-".repeat(45));

  // Use student1's first credential to submit an application to the employer
  const appName = "Student1 Job Application";
  const applicationCreds = studentCreds.length > 0 ? [studentCreds[0]] : [];

  const submitAppTx = await credentialRegistry.write.submitApplication(
    [employer.account!.address, appName, applicationCreds],
    { account: student1.account }
  );
  const submitAppReceipt = await publicClient.waitForTransactionReceipt({
    hash: submitAppTx,
  });
  gasResults["submitApplication"] = {
    gas: submitAppReceipt.gasUsed,
    cost: calculateCost(submitAppReceipt.gasUsed),
  };

  // Extract appId from the emitted event
  const submitAppLogs = await publicClient.getLogs({
    address: credentialRegistry.address,
    fromBlock: submitAppReceipt.blockNumber,
    toBlock: submitAppReceipt.blockNumber,
  });
  const appId = getAppIdFromLog(submitAppLogs[0].data as Address);

  // Employer verifies the application (should be Verified unless creds invalid)
  const verifyAppTx = await credentialRegistry.write.verifyApplication(
    [appId],
    { account: employer.account }
  );
  const verifyAppReceipt = await publicClient.waitForTransactionReceipt({
    hash: verifyAppTx,
  });
  gasResults["verifyApplication"] = {
    gas: verifyAppReceipt.gasUsed,
    cost: calculateCost(verifyAppReceipt.gasUsed),
  };
  const verifyLogs = await publicClient.getLogs({
    address: credentialRegistry.address,
    fromBlock: verifyAppReceipt.blockNumber,
    toBlock: verifyAppReceipt.blockNumber,
  });
  const status = getStatusFromLog(verifyLogs[0].data as Address);
  console.log(
    `Application verified with status: ${
      status === 1 ? "Verified" : status === 2 ? "Refuted" : "Pending"
    }`
  );

  // 5. SINGLE CREDENTIAL VERIFICATION
  console.log(
    "\n✅ 5. SINGLE CREDENTIAL VERIFICATION (View Functions - No Gas Cost)"
  );
  console.log("-".repeat(60));

  const credentialToVerify = studentCreds[0];
  const isValid = await credentialRegistry.read.verifyCredential([
    credentialToVerify,
  ]);
  console.log(
    `Credential verification result: ${isValid} (View function - no gas cost)`
  );

  const credentialDetails = await credentialRegistry.read.getCredential([
    credentialToVerify,
  ]);
  console.log(`Retrieved credential details (View function - no gas cost)`);

  // 6. BATCH VERIFICATION
  console.log("\n🔍 6. BATCH VERIFICATION (View Functions - No Gas Cost)");
  console.log("-".repeat(50));

  // Test batch verification with different sizes
  const verificationSizes = [2, 5, Math.min(10, institutionCreds.length)];

  for (const size of verificationSizes) {
    if (size <= institutionCreds.length) {
      const hashesToVerify = institutionCreds.slice(0, size);
      const verificationResults =
        await credentialRegistry.read.batchVerifyCredentials([hashesToVerify]);
      const validCount = verificationResults.filter(
        (r: boolean) => r === true
      ).length;
      console.log(
        `Batch verify ${size} credentials: ${validCount}/${size} valid (View function - no gas cost)`
      );
    }
  }

  // 7. CREDENTIAL REVOCATION
  console.log("\n❌ 7. CREDENTIAL REVOCATION");
  console.log("-".repeat(30));

  const revokeCredentialHash = institutionCreds[0];
  const revokeTx = await credentialRegistry.write.revokeCredential(
    [revokeCredentialHash],
    {
      account: institution.account,
    }
  );
  const revokeReceipt = await publicClient.waitForTransactionReceipt({
    hash: revokeTx,
  });
  gasResults["revoke"] = {
    gas: revokeReceipt.gasUsed,
    cost: calculateCost(revokeReceipt.gasUsed),
  };

  console.log(
    `Credential revocation: ${gasResults.revoke.gas} gas (${gasResults.revoke.cost.eth} ETH, $${gasResults.revoke.cost.usd})`
  );
// Get all employers, pending institutions
const allEmployers = await credentialRegistry.read.getEmployers();
const pendingInstitutions = await credentialRegistry.read.getPendingInstitutions({
  account: admin.account
});
const verifiedInstitutions = await credentialRegistry.read.getVerifiedInstitutions({
  account: admin.account
});

console.log(`Total employers: ${allEmployers.length}`);
console.log(`Pending institutions: ${pendingInstitutions.length}`);
console.log(`Verified institutions: ${verifiedInstitutions.length}`);

// Missing: Reading different application states
const pendingApps = await credentialRegistry.read.getPendingApplications({
  account: employer.account
});
console.log(`Pending applications for employer: ${pendingApps.length}`);
const verifiedApps = await credentialRegistry.read.getVerifiedApplications({
  account: employer.account  
});
console.log(`Verified applications for employer: ${verifiedApps.length}`);
const refutedApps = await credentialRegistry.read.getRefutedApplications({
  account: employer.account
});
console.log(`Refuted applications for employer: ${refutedApps.length}`);
// Missing: Student application history
const studentApps = await credentialRegistry.read.getStudentApplications({
  account: student1.account
});
console.log(`Student applications submitted: ${studentApps.length}`);
// 8. FULL WORKFLOW ANALYSIS
console.log("\n🔄 8. FULL WORKFLOW COST ANALYSIS");
  console.log("=".repeat(40));

  const workflows = {
    "Institution Submission": {
      operations: ["submitInstitution"],
      description: "Register institution with IPFS CID",
    },
    "Institution Approval": {
      operations: ["approveInstitution"],
      description: "Admin approves pending institution",
    },
    "Issue Single Credential": {
      operations: ["singleIssue"],
      description: "Issue one credential",
    },
    "Issue 5 Credentials (Batch)": {
      operations: ["batch5"],
      description: "Issue 5 credentials in one batch",
    },
    "Issue 10 Credentials (Batch)": {
      operations: ["batch10"],
      description: "Issue 10 credentials in one batch",
    },
    "Revoke Credential": {
      operations: ["revoke"],
      description: "Revoke one credential",
    },
    "Complete Institution Onboarding": {
      operations: ["submitInstitution", "approveInstitution", "singleIssue"],
      description: "Register + approve institution + issue first credential",
    },
    "Graduate 10 Students (Batch)": {
      operations: ["batch10"],
      description: "Batch issue 10 graduation certificates",
    },
  };

  console.log("\n📊 WORKFLOW COST BREAKDOWN:");
  console.log("-".repeat(60));

  for (const [workflowName, workflow] of Object.entries(workflows)) {
    let totalGas = BigInt(0);
    let totalEthCost = 0;
    let totalUsdCost = 0;

    for (const operation of workflow.operations) {
      if (gasResults[operation]) {
        totalGas += gasResults[operation].gas;
        totalEthCost += parseFloat(gasResults[operation].cost.eth);
        totalUsdCost += parseFloat(gasResults[operation].cost.usd);
      }
    }

    console.log(`\n${workflowName}:`);
    console.log(`  Description: ${workflow.description}`);
    console.log(`  Total Gas: ${totalGas}`);
    console.log(
      `  Total Cost: ${totalEthCost.toFixed(8)} ETH ($${totalUsdCost.toFixed(
        4
      )})`
    );
  }

  // 9. INSTITUTION WORKFLOW & BATCH EFFICIENCY ANALYSIS
  console.log("\n📈 9. INSTITUTION WORKFLOW & BATCH EFFICIENCY ANALYSIS");
  console.log("=".repeat(55));

  console.log("\nInstitution Onboarding Costs:");
  if (gasResults["submitInstitution"] && gasResults["approveInstitution"]) {
    const submitGas = Number(gasResults["submitInstitution"].gas);
    const approveGas = Number(gasResults["approveInstitution"].gas);
    const totalOnboardingGas = submitGas + approveGas;

    console.log(`  Register institution: ${submitGas} gas`);
    console.log(`  Admin approval: ${approveGas} gas`);
    console.log(`  Total onboarding cost: ${totalOnboardingGas} gas`);
  }

  console.log("\nCredential Issuance Efficiency:");
  if (
    gasResults["singleIssue"] &&
    gasResults["batch5"] &&
    gasResults["batch10"]
  ) {
    const singleGas = Number(gasResults["singleIssue"].gas);
    const batch5Gas = Number(gasResults["batch5"].gas);
    const batch10Gas = Number(gasResults["batch10"].gas);

    const batch5PerCred = batch5Gas / 5;
    const batch10PerCred = batch10Gas / 10;

    const savings5 = ((singleGas - batch5PerCred) / singleGas) * 100;
    const savings10 = ((singleGas - batch10PerCred) / singleGas) * 100;

    console.log(`  Single credential: ${singleGas} gas`);
    console.log(
      `  Batch 5 per credential: ${batch5PerCred.toFixed(
        0
      )} gas (${savings5.toFixed(1)}% savings)`
    );
    console.log(
      `  Batch 10 per credential: ${batch10PerCred.toFixed(
        0
      )} gas (${savings10.toFixed(1)}% savings)`
    );
  }

  // 10. SUMMARY TABLE
  console.log("\n📋 10. COMPLETE COST SUMMARY");
  console.log("=".repeat(50));

  console.log("\n| Operation | Gas Used | ETH Cost | USD Cost |");
  console.log("|-----------|----------|----------|----------|");

  for (const [operation, data] of Object.entries(gasResults)) {
    const opName = operation.padEnd(15);
    const gas = data.gas.toString().padStart(8);
    const eth = data.cost.eth.padStart(10);
    const usd = ("$" + data.cost.usd).padStart(8);
    console.log(`| ${opName} | ${gas} | ${eth} | ${usd} |`);
  }

  console.log("\n💡 KEY INSIGHTS:");
  console.log("-".repeat(20));
  console.log("• View functions (verify, read) have no gas cost");
  console.log("• Batch operations provide significant gas savings");
  console.log(
    "• Institution registration is now single-step process (register + approve)"
  );
  console.log(
    "• Students and employers can interact directly (no registration needed)"
  );
  console.log("• Credential issuance is main operational cost");
  console.log("• Revocation is relatively inexpensive");

  console.log(
    `\n🏁 Analysis complete! Contract: ${credentialRegistry.address}`
  );
}

main().catch(console.error);
