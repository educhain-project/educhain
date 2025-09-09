// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "hardhat/console.sol";

contract CredentialRegistry {
    enum Role { None, Institution, Admin, Pending, Employer }
    enum ApplicationStatus { Pending, Verified, Refuted }

    constructor(address[] memory admins) {
        for (uint i = 0; i < admins.length; i++) {
            users[admins[i]].role = Role.Admin;
            emit RoleAssigned(admins[i], Role.Admin);
        }
    }

    struct Credential {
        address issuer;
        address recipient;
        string cid; // Content Identifier (e.g., IPFS hash)
        uint256 issuedAt;
        bool isValid;
    }

    struct Application {
        bytes32 appId;
        address applicant;
        string name;
        address employer;
        bytes32[] creds; // list of credential hashes
        ApplicationStatus status;
        uint256 appliedAt;
    }

    struct User {
        Role role;
        string cid;
    }

    struct InstitutionInfo {
        address addr;
        string cid;
        Role role;
    }
    struct RegistrationRequest {
        address applicant;
        uint256 requestTime;
        bool fulfilled;
    }

    address[] private pendingInstitutionList;
    address[] private institutionList;

    mapping (address => User) public users;

    mapping (address => Application[]) public studentApplications;
    mapping (address => Application[]) public employerApplications;

    mapping (bytes32 => Credential) public credentials;
    mapping (address => bytes32[]) public studentCredentials;
    mapping (address => bytes32[]) public institutionCredentials;
    mapping(bytes32 => RegistrationRequest) public registrationRequests;

    event RoleAssigned(address indexed user, Role role);
    event ApplicationStatusUpdate(address indexed applicant, address indexed institution, bytes32 appId, ApplicationStatus status);
    event CredentialIssued(bytes32 indexed credHash, address indexed issuer, address indexed recipient, string cid);
    event CredentialRevoked(bytes32 indexed credHash);
    event InstitutionStatusUpdate(address indexed institution, string cid, Role role);
    event RegistrationRequestCreated(bytes32 indexed requestId, address indexed applicant);
    modifier onlyInstitution() {
        require(users[msg.sender].role == Role.Institution, "Only institutions are authorized");
        _;
    }

    modifier onlyAdmin() {
        require(users[msg.sender].role == Role.Admin, "Only admins are authorized");
        _;
    }

    modifier onlyEmployer() {
        require(users[msg.sender].role == Role.Employer, "Only employers are authorized");
        _;
    }

    // get pending institutions
    function getPendingInstitutions() external view onlyAdmin returns (InstitutionInfo[] memory) {
        InstitutionInfo[] memory _pendingInstitutions = new InstitutionInfo[](pendingInstitutionList.length);
        for (uint i = 0; i < pendingInstitutionList.length; i++) {
            address pendingAddr = pendingInstitutionList[i];
            User storage pendingUser = users[pendingAddr];
            _pendingInstitutions[i] = InstitutionInfo(pendingAddr, pendingUser.cid, pendingUser.role);
        }
        return _pendingInstitutions;
    }

    // get verified institutions
    function getVerifiedInstitutions() external view onlyAdmin returns (InstitutionInfo[] memory) {
        InstitutionInfo[] memory _verifiedInstitutions = new InstitutionInfo[](institutionList.length);
        for (uint i = 0; i < institutionList.length; i++) {
            address verifiedAddr = institutionList[i];
            User storage verifiedUser = users[verifiedAddr];
            _verifiedInstitutions[i] = InstitutionInfo(verifiedAddr, verifiedUser.cid, verifiedUser.role);
        }
        return _verifiedInstitutions;
    }

    // Submit institution for verification
    /**
     * @notice Step 1: User signals intent to register by creating a request.
     * @return requestId A unique ID for this registration attempt.
     */
    function createRegistrationRequest() external returns (bytes32 requestId) {
        require(users[msg.sender].role == Role.None, "User already has a role");
        
        requestId = keccak256(abi.encodePacked(msg.sender, block.timestamp));
        
        registrationRequests[requestId] = RegistrationRequest({
            applicant: msg.sender,
            requestTime: block.timestamp,
            fulfilled: false
        });
        // Optional: emit an event here
          emit RegistrationRequestCreated(requestId, msg.sender);
    }

    /**
     * @notice Step 2: User provides the CID to fulfill their registration request.
     * @param requestId The ID from the initial request.
     * @param cid The IPFS CID of the uploaded document.
     */
    function fulfillRegistration(bytes32 requestId, string calldata cid) external {
        RegistrationRequest storage request = registrationRequests[requestId];
        
        require(request.applicant == msg.sender, "Caller is not the applicant");
        require(!request.fulfilled, "Request already fulfilled");
        require(bytes(cid).length > 0, "CID cannot be empty");

        // Mark the request as fulfilled to prevent re-use
        request.fulfilled = true;

        // Now, perform the original registration logic
        users[msg.sender].role = Role.Pending;
        users[msg.sender].cid = cid;
        pendingInstitutionList.push(msg.sender);

        emit InstitutionStatusUpdate(msg.sender, cid, Role.Pending);
    }

    // Verify institution (admin approves pending institution)
    function approveInstitution(address institution) external onlyAdmin {
        require(users[institution].role == Role.Pending, "Institution is not pending verification");
        require(bytes(users[institution].cid).length > 0, "Institution has no submitted data");

        users[institution].role = Role.Institution;
        institutionList.push(institution);
        emit InstitutionStatusUpdate(institution, users[institution].cid, Role.Institution);
    }

    // Reject institution application
    function rejectInstitution(address institution) external onlyAdmin {
        require(users[institution].role == Role.Pending || users[institution].role == Role.Institution, "Institution is not pending or verified");

        delete users[institution];
        // if the institution was verified, also remove from institutions list
        if (users[institution].role == Role.Institution) {
            for (uint i = 0; i < institutionList.length; i++) {
                if (institutionList[i] == institution) {
                    institutionList[i] = institutionList[institutionList.length - 1];
                    institutionList.pop();
                    break;
                }
            }
        }

        // also remove from pendingInstitutionList if it was pending
        for (uint i = 0; i < pendingInstitutionList.length; i++) {
            if (pendingInstitutionList[i] == institution) {
                pendingInstitutionList[i] = pendingInstitutionList[pendingInstitutionList.length - 1];
                pendingInstitutionList.pop();
                break;
            }
        }

        emit InstitutionStatusUpdate(institution, "", Role.None);
    }

    function verifyCredential(bytes32 credHash) external view returns (bool) {
        return credentials[credHash].issuedAt > 0 && credentials[credHash].isValid;
    }

    function batchVerifyCredentials(bytes32[] calldata credHashes) external view returns (bool[] memory results) {
        // if an empty array is passed, return true
        if (credHashes.length == 0) {
            results = new bool[](0);
        } else {
            results = new bool[](credHashes.length);
            for (uint256 i = 0; i < credHashes.length; i++) {
                results[i] = credentials[credHashes[i]].issuedAt > 0 && credentials[credHashes[i]].isValid;
            }
        }
    }

    function getCredential(bytes32 credHash) external view returns (Credential memory) {
        return credentials[credHash];
    }

    function getRole(address user) external view returns (Role) {
        return users[user].role;
    }

    function issueCredential(address recipient, string calldata cid) external returns (bytes32 credHash) {
        require(users[msg.sender].role == Role.Institution, "Issuer must be an Institution");

        credHash = keccak256(abi.encodePacked(recipient, cid, block.timestamp));

        // Store the credential
        credentials[credHash] = Credential({
            issuer: msg.sender,
            recipient: recipient,
            cid: cid,
            issuedAt: block.timestamp,
            isValid: true
        });

        // Map credential to student and institution
        studentCredentials[recipient].push(credHash);
        institutionCredentials[msg.sender].push(credHash);

        // Emit event
        emit CredentialIssued(credHash, msg.sender, recipient, cid);
    }

    function batchIssueCredentials(address[] calldata recipients, string[] calldata cids) external returns (bytes32[] memory credHashes) {
        require(recipients.length == cids.length, "Recipients and CIDs length mismatch");
        require(recipients.length > 0, "Empty batch not allowed");
        require(users[msg.sender].role == Role.Institution, "Issuer must be an Institution");

        credHashes = new bytes32[](recipients.length);

        for (uint256 i = 0; i < recipients.length; i++) {
            
            credHashes[i] = keccak256(abi.encodePacked(recipients[i], cids[i], block.timestamp));
            
            credentials[credHashes[i]] = Credential({
                issuer: msg.sender,
                recipient: recipients[i],
                cid: cids[i],
                issuedAt: block.timestamp,
                isValid: true
            });
            
            studentCredentials[recipients[i]].push(credHashes[i]);
            institutionCredentials[msg.sender].push(credHashes[i]);

            emit CredentialIssued(credHashes[i], msg.sender, recipients[i], cids[i]);
        }
    }

    function revokeCredential(bytes32 credHash) external {
        require(credentials[credHash].issuer == msg.sender, "Only issuer can revoke credential");
        require(users[msg.sender].role == Role.Institution, "Only institutions can revoke credentials");
        require(credentials[credHash].issuedAt > 0, "Credential does not exist");
        
        credentials[credHash].isValid = false;
        emit CredentialRevoked(credHash);
    }

    function getStudentCredentials() external view returns (bytes32[] memory) {
        return studentCredentials[msg.sender];
    }   

    function getInstitutionCredentials() external view returns (bytes32[] memory) {
        require(users[msg.sender].role == Role.Institution, "Only institutions can access this function");
        return institutionCredentials[msg.sender];
    } 

    function registerEmployer(string calldata cid) external {
        require(users[msg.sender].role == Role.None, "User already has a role");
        
        users[msg.sender].role = Role.Employer;
        users[msg.sender].cid = cid;

        emit RoleAssigned(msg.sender, Role.Employer);
    }

    function submitApplication(address employer, string calldata name, bytes32[] calldata credIds) external {
        require(users[employer].role == Role.Employer, "Target must be a verified Employer");
        require(bytes(name).length > 0, "Name cannot be empty");

        bytes32 appId = keccak256(abi.encodePacked(msg.sender, employer, credIds, block.timestamp));

        Application memory newApp = Application({
            appId: appId,
            applicant: msg.sender,
            name: name,
            employer: employer,
            creds: credIds,
            status: ApplicationStatus.Pending,
            appliedAt: block.timestamp
        });

        studentApplications[msg.sender].push(newApp);
        employerApplications[employer].push(newApp);

        emit ApplicationStatusUpdate(msg.sender, employer, appId, ApplicationStatus.Pending);
    }

    function verifyApplication(bytes32 appId) external onlyEmployer {
        Application storage app;

        require(employerApplications[msg.sender].length > 0, "No applications found for this employer");

        app = employerApplications[msg.sender][0];
        require(app.status == ApplicationStatus.Pending, "The application is already approved or rejected");

        address applicant = app.applicant;

        require(studentApplications[applicant].length > 0, "No applications found for this applicant");

        Application storage studentApp = studentApplications[applicant][0];

        bool[] memory results = this.batchVerifyCredentials(app.creds);

        if (results.length != 0) {
            for (uint256 i = 0; i < results.length; i++) {
                if (!results[i]) {
                    app.status = ApplicationStatus.Refuted;
                    studentApp.status = ApplicationStatus.Refuted;
                    emit ApplicationStatusUpdate(applicant, msg.sender, appId, ApplicationStatus.Refuted);
                    return;
                }
            }
        }

        app.status = ApplicationStatus.Verified;
        studentApp.status = ApplicationStatus.Verified;

        emit ApplicationStatusUpdate(applicant, msg.sender, appId, ApplicationStatus.Verified);
    }
}