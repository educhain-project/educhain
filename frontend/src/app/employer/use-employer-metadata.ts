import { CREDENTIAL_REGISTRY_ADDRESS, IPFS_GATEWAY } from '@/constants';
import { StudentApplication, Credential } from '@/types';
import { useEffect, useState, useMemo } from 'react';
import { useAccount, useReadContract } from 'wagmi';
import { toast } from 'sonner';
import type { Address } from 'viem';
import { config } from '@/lib/wagmi'
import { readContract } from 'viem/actions';
import { getPublicClient } from '@wagmi/core';
import { CredentialRegistryABI } from '@/constants/abi';


type OnChainApplication = {
  appId: string;
  applicant: Address;
  name: string; // name of student
  employer: Address;
  cId: string; // cid of resume (note: capital 'I' to match smart contract)
  creds: string[]; // Array of credential hashes (bytes32[])
  status: number; // 0 = pending, 1 = verified, 2 = refuted
  appliedAt: bigint; // Timestamp
};

type OnChainCredential = {
  issuer: Address;
  recipient: Address;
  cid: string;
  issuedAt: bigint;
  isValid: boolean;
};

type CredentialMetadata = {
  attachedCredentialNames: string[];
  documentCid: string;
};

type ResumeMetadata = {
  resumeFileName: string;
  resumeUrl?: string;
};

export interface UseEmployerApplicationsResult {
  pendingApplications: StudentApplication[];
  completedApplications: StudentApplication[];
  refutedApplications: StudentApplication[];
  credentialDataById: Record<string, { credsMeta: CredentialMetadata[]; creds: Credential[] }>; // Raw credential data by app ID
  stats: {
    total: number;
    pending: number;
    completed: number;
    refuted: number;
  };
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export const mapToPendingApplication = (
  app: OnChainApplication,
  resumeMeta: ResumeMetadata,
  credsMeta: CredentialMetadata[],
  creds: Credential[]
): StudentApplication => {
  return {
    id: app.appId,
    studentAddress: app.applicant,
    studentName: app.name,
    employerAddress: app.employer,
    cid: app.cId, // Map from smart contract's cId to frontend's cid
    dateSent: new Date(Number(app.appliedAt) * 1000),
    attachedCredentialIds: app.creds,
    attachedCredentialNames: credsMeta.map(c => c.attachedCredentialNames).flat(),
    creds, // Include full credential objects
    resumeFileName: resumeMeta.resumeFileName,
    resumeUrl: resumeMeta.resumeUrl,
    status: 'pending',
  };
};

export const mapToVerifiedApplication = (
  app: OnChainApplication,
  resumeMeta: ResumeMetadata,
  credsMeta: CredentialMetadata[],
  creds: Credential[]
): StudentApplication => {
  return {
    id: app.appId,
    studentAddress: app.applicant,
    studentName: app.name,
    employerAddress: app.employer,
    cid: app.cId, // Map from smart contract's cId to frontend's cid
    dateSent: new Date(Number(app.appliedAt) * 1000),
    attachedCredentialIds: app.creds,
    attachedCredentialNames: credsMeta.map(c => c.attachedCredentialNames).flat(),
    creds, // Include full credential objects
    resumeFileName: resumeMeta.resumeFileName,
    resumeUrl: resumeMeta.resumeUrl,
    status: 'verified',
  };
};

export const mapToRefutedApplication = (
  app: OnChainApplication,
  resumeMeta: ResumeMetadata,
  credsMeta: CredentialMetadata[],
  creds: Credential[]
): StudentApplication => {
  return {
    id: app.appId,
    studentAddress: app.applicant,
    studentName: app.name,
    employerAddress: app.employer,
    cid: app.cId, // Map from smart contract's cId to frontend's cid
    dateSent: new Date(Number(app.appliedAt) * 1000),
    attachedCredentialIds: app.creds,
    attachedCredentialNames: credsMeta.map(c => c.attachedCredentialNames).flat(),
    creds, // Include full credential objects
    resumeFileName: resumeMeta.resumeFileName,
    resumeUrl: resumeMeta.resumeUrl,
    status: 'refuted',
  };
};

export function useEmployerApplications(): UseEmployerApplicationsResult {
  const { address, isConnected } = useAccount();
  const [pendingApplications, setPendingApplications] = useState<StudentApplication[]>([]);
  const [completedApplications, setCompletedApplications] = useState<StudentApplication[]>([]);
  const [refutedApplications, setRefutedApplications] = useState<StudentApplication[]>([]);
  const [credentialDataById, setCredentialDataById] = useState<Record<string, { credsMeta: CredentialMetadata[]; creds: Credential[] }>>({});
  const [isLoadingMeta, setIsLoadingMeta] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 1) Fetch pending applications
  const {
    data: pendingData,
    isLoading: isLoadingPending,
    refetch: refetchPending,
  } = useReadContract({
    address: CREDENTIAL_REGISTRY_ADDRESS,
    abi: CredentialRegistryABI,
    functionName: 'getPendingApplications',
    account: address,
    query: {
      enabled: Boolean(isConnected && address),
      refetchOnWindowFocus: false,
    },
  });

  // 2) Fetch completed (verified) applications
  const {
    data: completedData,
    isLoading: isLoadingCompleted,
    refetch: refetchCompleted,
  } = useReadContract({
    address: CREDENTIAL_REGISTRY_ADDRESS,
    abi: CredentialRegistryABI,
    functionName: 'getVerifiedApplications',
    account: address,
    query: {
      enabled: Boolean(isConnected && address),
      refetchOnWindowFocus: false,
    },
  });

  // 3) Fetch refuted applications
  const {
    data: refutedData,
    isLoading: isLoadingRefuted,
    refetch: refetchRefuted,
  } = useReadContract({
    address: CREDENTIAL_REGISTRY_ADDRESS,
    abi: CredentialRegistryABI,
    functionName: 'getRefutedApplications',
    account: address,
    query: {
      enabled: Boolean(isConnected && address),
      refetchOnWindowFocus: false,
    },
  });

  // Convert raw contract data to typed arrays
  const allRawApplications = useMemo(() => {
    const pending = Array.isArray(pendingData) ? (pendingData as OnChainApplication[]) : [];
    const completed = Array.isArray(completedData) ? (completedData as OnChainApplication[]) : [];
    const refuted = Array.isArray(refutedData) ? (refutedData as OnChainApplication[]) : [];
    return { pending, completed, refuted };
  }, [pendingData, completedData, refutedData]);

  // 4) Process applications and fetch metadata
  useEffect(() => {
    let cancelled = false;

    async function processApplications() {
      setError(null);

      const { pending, completed, refuted } = allRawApplications;
      const totalApps = pending.length + completed.length + refuted.length;

      if (totalApps === 0) {
        setPendingApplications([]);
        setCompletedApplications([]);
        setRefutedApplications([]);
        setCredentialDataById({});
        return;
      }

      setIsLoadingMeta(true);

      try {
        // Process each category separately
        const processCategory = async (
          apps: OnChainApplication[],
          isPending = false
        ): Promise<{ applications: StudentApplication[]; credentialData: Record<string, { credsMeta: CredentialMetadata[]; creds: Credential[] }> }> => {
          const applications: StudentApplication[] = [];
          const credentialData: Record<string, { credsMeta: CredentialMetadata[]; creds: Credential[] }> = {};
          
          await Promise.all(
            apps.map(async (app) => {
              // Fetch resume metadata
              const resumeMeta: ResumeMetadata = {
                resumeFileName: `${app.name}.pdf`,
              };

              // Fetch credential metadata and full Credential structs
              const credsMeta: CredentialMetadata[] = await Promise.all(
                app.creds.map(async (credId) => {
                  const client = getPublicClient(config)!;
                  const credential = await readContract(client, {
                    address: CREDENTIAL_REGISTRY_ADDRESS,
                    abi: CredentialRegistryABI,
                    functionName: 'getCredential',
                    args: [credId as `0x${string}`],
                  }) as OnChainCredential;
                  
                  // Try to get the actual credential name from IPFS using the credential's CID
                  let credentialName = `Credential ${credId.slice(0, 6)}...`; // Default
                  try {
                    if (credential.cid) {
                      const ipfsResponse = await fetch(`${IPFS_GATEWAY}${credential.cid}`);
                      if (ipfsResponse.ok) {
                        const credentialData = await ipfsResponse.json();
                        if (credentialData.credentialName || credentialData.name || credentialData.credentialSubject?.name) {
                          credentialName = credentialData.credentialName || credentialData.name || credentialData.credentialSubject?.name;
                        }
                      }
                    }
                  } catch {
                    // Keep placeholder if IPFS fetch fails
                  }
                  
                  return {
                    attachedCredentialNames: [credentialName],
                    documentCid: credential.cid, // Store the CID for document access
                  };
                })
              );

              // Fetch full Credential structs
              const creds: Credential[] = await Promise.all(
                app.creds.map(async (credId) => {
                  const client = getPublicClient(config)!;
                  const credential = await readContract(client, {
                    address: CREDENTIAL_REGISTRY_ADDRESS,
                    abi: CredentialRegistryABI,
                    functionName: 'getCredential',
                    args: [credId as `0x${string}`],
                  }) as OnChainCredential;

                  // Try to fetch the actual credential data from IPFS to get the real name
                  let credentialName = `Credential ${credId.slice(0, 6)}...`; // Default placeholder
                  let institutionName = `Institution ${credential.issuer.slice(0, 6)}...`; // Default placeholder
                  
                  try {
                    if (credential.cid) {
                      const ipfsResponse = await fetch(`${IPFS_GATEWAY}${credential.cid}`);
                      if (ipfsResponse.ok) {
                        const credentialData = await ipfsResponse.json();
                        
                        // Extract the actual credential name and institution from IPFS data
                        if (credentialData.credentialName || credentialData.name || credentialData.credentialSubject?.name) {
                          credentialName = credentialData.credentialName || credentialData.name || credentialData.credentialSubject?.name;
                        }
                        if (credentialData.issuer?.name || credentialData.issuerName) {
                          institutionName = credentialData.issuer?.name || credentialData.issuerName;
                        }
                      }
                    }
                  } catch {
                    // Keep the placeholder name if IPFS fetch fails
                  }

                  return {
                    id: credId, // Use the credential hash as the ID
                    credentialName, // Use the actual name from IPFS or placeholder
                    issueDate: new Date(Number(credential.issuedAt) * 1000),
                    cid: credential.cid, // Map the blockchain CID to the frontend cid field
                    studentAddress: credential.recipient,
                    institutionName, // Use the actual institution name from IPFS or placeholder
                  } as Credential;
                })
              );

              // Store credential data for this application
              credentialData[app.appId] = { credsMeta, creds };

              // Use appropriate mapping function
              let studentApp: StudentApplication;
              if (isPending) {
                studentApp = mapToPendingApplication(app, resumeMeta, credsMeta, creds);
              } else if (app.status === 1) {
                studentApp = mapToVerifiedApplication(app, resumeMeta, credsMeta, creds);
              } else {
                studentApp = mapToRefutedApplication(app, resumeMeta, credsMeta, creds);
              }
              
              applications.push(studentApp);
            })
          );
          
          return { applications, credentialData };
        };

        const [pendingResults, completedResults, refutedResults] = await Promise.all([
          processCategory(pending, true),
          processCategory(completed, false),
          processCategory(refuted, false),
        ]);

        if (!cancelled) {
          // Combine all credential data
          const allCredentialData = {
            ...pendingResults.credentialData,
            ...completedResults.credentialData,
            ...refutedResults.credentialData,
          };
          setCredentialDataById(allCredentialData);

          // Sort by date (newest first)
          setPendingApplications(pendingResults.applications.sort((a, b) => 
            b.dateSent.getTime() - a.dateSent.getTime()));
          setCompletedApplications(completedResults.applications.sort((a, b) => 
            b.dateSent.getTime() - a.dateSent.getTime()));
          setRefutedApplications(refutedResults.applications.sort((a, b) => 
            b.dateSent.getTime() - a.dateSent.getTime()));
        }
      } catch (e) {
        if (!cancelled) {
          const errorMsg = e instanceof Error ? e.message : 'Failed to load applications';
          setError(errorMsg);
          toast.error(errorMsg);
          setPendingApplications([]);
          setCompletedApplications([]);
          setRefutedApplications([]);
          setCredentialDataById({});
        }
      } finally {
        if (!cancelled) setIsLoadingMeta(false);
      }
    }

    processApplications();
    return () => {
      cancelled = true;
    };
  }, [allRawApplications]);

  const stats = useMemo(() => {
    const pending = pendingApplications.length;
    const completed = completedApplications.length;
    const refuted = refutedApplications.length;
    const total = pending + completed + refuted;
    return { total, pending, completed, refuted };
  }, [pendingApplications, completedApplications, refutedApplications]);

  const isLoading = isLoadingPending || isLoadingCompleted || isLoadingRefuted || isLoadingMeta;

  return {
    pendingApplications,
    completedApplications,
    refutedApplications,
    credentialDataById,
    stats,
    isLoading,
    error,
    refetch: async () => {
      await Promise.all([
        refetchPending(),
        refetchCompleted(),
        refetchRefuted(),
      ]);
    },
  };
}