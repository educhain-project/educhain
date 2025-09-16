// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "hardhat/console.sol";

contract CredentialRegistry {
    enum Role {
        None,
        Institution,
        Admin,
        Pending,
        Employer
    }
    enum ApplicationStatus {
        Pending,
        Verified,
        Refuted
    }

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
        string name;// name of student
        address employer;
        string cId;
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

    address[] private pendingInstitutionList;
    address[] private institutionList;
    address[] private employerList;

    mapping(address => User) public users;

    mapping(address => Application[]) public studentApplications;
    mapping(address => Application[]) public employerApplications;

    mapping(bytes32 => Credential) public credentials;
    mapping(address => bytes32[]) public studentCredentials;
    mapping(address => bytes32[]) public institutionCredentials;

    event RoleAssigned(address indexed user, Role role);
    event ApplicationStatusUpdate(
        address indexed applicant,
        address indexed institution,
        bytes32 appId,
        ApplicationStatus status
    );
    event CredentialIssued(
        bytes32 indexed credHash,
        address indexed issuer,
        address indexed recipient,
        string cid
    );
    event CredentialRevoked(bytes32 indexed credHash);
    event InstitutionStatusUpdate(
        address indexed institution,
        string cid,
        Role role
    );

    modifier onlyInstitution() {
        require(
            users[msg.sender].role == Role.Institution,
            "Only institutions are authorized"
        );
        _;
    }

    modifier onlyAdmin() {
        require(
            users[msg.sender].role == Role.Admin,
            "Only admins are authorized"
        );
        _;
    }

    modifier onlyEmployer() {
        require(
            users[msg.sender].role == Role.Employer,
            "Only employers are authorized"
        );
        _;
    }

    // get pending institutions
    function getPendingInstitutions()
        external
        view
        onlyAdmin
        returns (InstitutionInfo[] memory)
    {
        InstitutionInfo[] memory _pendingInstitutions = new InstitutionInfo[](
            pendingInstitutionList.length
        );
        for (uint i = 0; i < pendingInstitutionList.length; i++) {
            address pendingAddr = pendingInstitutionList[i];
            User storage pendingUser = users[pendingAddr];
            _pendingInstitutions[i] = InstitutionInfo(
                pendingAddr,
                pendingUser.cid,
                pendingUser.role
            );
        }
        return _pendingInstitutions;
    }

    // get verified institutions
    function getVerifiedInstitutions()
        external
        view
        onlyAdmin
        returns (InstitutionInfo[] memory)
    {
        InstitutionInfo[] memory _verifiedInstitutions = new InstitutionInfo[](
            institutionList.length
        );
        for (uint i = 0; i < institutionList.length; i++) {
            address verifiedAddr = institutionList[i];
            User storage verifiedUser = users[verifiedAddr];
            _verifiedInstitutions[i] = InstitutionInfo(
                verifiedAddr,
                verifiedUser.cid,
                verifiedUser.role
            );
        }
        return _verifiedInstitutions;
    }

    // get registered employers
    function getEmployers()
        external
        view
        onlyAdmin
        returns (InstitutionInfo[] memory)
    {
        InstitutionInfo[] memory _employers = new InstitutionInfo[](
            employerList.length
        );
        for (uint i = 0; i < employerList.length; i++) {
            address employerAddr = employerList[i];
            User storage employerUser = users[employerAddr];
            _employers[i] = InstitutionInfo(
                employerAddr,
                employerUser.cid,
                employerUser.role
            );
        }
        return _employers;
    }

    function submitInstitutionForVerification(string calldata cid) external {
        require(bytes(cid).length > 0, "CID cannot be empty");
        require(
            users[msg.sender].role != Role.Pending,
            "User is already pending verification"
        );
        require(
            users[msg.sender].role != Role.Institution,
            "User is already an Institution"
        );
        require(users[msg.sender].role == Role.None, "User already has a role");
        // Now, perform the original registration logic
        users[msg.sender].role = Role.Pending;
        users[msg.sender].cid = cid;
        pendingInstitutionList.push(msg.sender);

        emit InstitutionStatusUpdate(msg.sender, cid, Role.Pending);
    }

    // Verify institution (admin approves pending institution)
    function approveInstitution(address institution) external onlyAdmin {
        require(
            users[institution].role == Role.Pending,
            "Institution is not pending verification"
        );
        require(
            bytes(users[institution].cid).length > 0,
            "Institution has no submitted data"
        );

        users[institution].role = Role.Institution;
        institutionList.push(institution);
        // remove from pending list if present
        for (uint i = 0; i < pendingInstitutionList.length; i++) {
            if (pendingInstitutionList[i] == institution) {
                pendingInstitutionList[i] = pendingInstitutionList[
                    pendingInstitutionList.length - 1
                ];
                pendingInstitutionList.pop();
                break;
            }
        }
        emit InstitutionStatusUpdate(
            institution,
            users[institution].cid,
            Role.Institution
        );
    }

    // Reject institution application
    function rejectInstitution(address institution) external onlyAdmin {
        Role prevRole = users[institution].role;
        require(
            prevRole == Role.Pending || prevRole == Role.Institution,
            "Institution is not pending or verified"
        );

        // remove from verified institutions list if present
        for (uint i = 0; i < institutionList.length; i++) {
            if (institutionList[i] == institution) {
                institutionList[i] = institutionList[
                    institutionList.length - 1
                ];
                institutionList.pop();
                break;
            }
        }

        // remove from pending institutions list if present
        for (uint i = 0; i < pendingInstitutionList.length; i++) {
            if (pendingInstitutionList[i] == institution) {
                pendingInstitutionList[i] = pendingInstitutionList[
                    pendingInstitutionList.length - 1
                ];
                pendingInstitutionList.pop();
                break;
            }
        }

        delete users[institution];

        emit InstitutionStatusUpdate(institution, "", Role.None);
    }

    function verifyCredential(bytes32 credHash) external view returns (bool) {
        return
            credentials[credHash].issuedAt > 0 && credentials[credHash].isValid;
    }

    function batchVerifyCredentials(
        bytes32[] calldata credHashes
    ) external view returns (bool[] memory results) {
        // if an empty array is passed, return true
        if (credHashes.length == 0) {
            results = new bool[](0);
        } else {
            results = new bool[](credHashes.length);
            for (uint256 i = 0; i < credHashes.length; i++) {
                results[i] =
                    credentials[credHashes[i]].issuedAt > 0 &&
                    credentials[credHashes[i]].isValid;
            }
        }
    }

    function getCredential(
        bytes32 credHash
    ) external view returns (Credential memory) {
        return credentials[credHash];
    }

    function getRole(address user) external view returns (Role) {
        return users[user].role;
    }

    function issueCredential(
        address recipient,
        string calldata cid
    ) external returns (bytes32 credHash) {
        require(
            users[msg.sender].role == Role.Institution,
            "Issuer must be an Institution"
        );

        credHash = keccak256(abi.encodePacked(recipient, cid));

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

    function batchIssueCredentials(
        address[] calldata recipients,
        string[] calldata cids
    ) external returns (bytes32[] memory credHashes) {
        require(
            recipients.length == cids.length,
            "Recipients and CIDs length mismatch"
        );
        require(recipients.length > 0, "Empty batch not allowed");
        require(
            users[msg.sender].role == Role.Institution,
            "Issuer must be an Institution"
        );

        credHashes = new bytes32[](recipients.length);

        for (uint256 i = 0; i < recipients.length; i++) {
            credHashes[i] = keccak256(
                abi.encodePacked(recipients[i], cids[i])
            );

            credentials[credHashes[i]] = Credential({
                issuer: msg.sender,
                recipient: recipients[i],
                cid: cids[i],
                issuedAt: block.timestamp,
                isValid: true
            });

            studentCredentials[recipients[i]].push(credHashes[i]);
            institutionCredentials[msg.sender].push(credHashes[i]);

            emit CredentialIssued(
                credHashes[i],
                msg.sender,
                recipients[i],
                cids[i]
            );
        }
    }

    function revokeCredential(bytes32 credHash) external {
        require(
            credentials[credHash].issuer == msg.sender,
            "Only issuer can revoke credential"
        );
        require(
            users[msg.sender].role == Role.Institution,
            "Only institutions can revoke credentials"
        );
        require(
            credentials[credHash].issuedAt > 0,
            "Credential does not exist"
        );

        credentials[credHash].isValid = false;
        emit CredentialRevoked(credHash);
    }

    function getStudentCredentials() external view returns (bytes32[] memory) {
        return studentCredentials[msg.sender];
    }

    function getInstitutionCredentials()
        external
        view
        returns (bytes32[] memory)
    {
        require(
            users[msg.sender].role == Role.Institution,
            "Only institutions can access this function"
        );
        return institutionCredentials[msg.sender];
    }

    function registerEmployer(string calldata cid) external {
        require(users[msg.sender].role == Role.None, "User already has a role");

        users[msg.sender].role = Role.Employer;
        users[msg.sender].cid = cid;
        employerList.push(msg.sender);

        emit RoleAssigned(msg.sender, Role.Employer);
    }

    function submitApplication(address employer, string calldata name, bytes32[] calldata credIds, string calldata cId) external {
        require(users[employer].role == Role.Employer, "Target must be a verified Employer");
        require(bytes(name).length > 0, "Name cannot be empty");
        require(bytes(cId).length > 0, "CID cannot be empty");

        bytes32 appId = keccak256(abi.encodePacked(msg.sender, employer, credIds, cId, block.timestamp));

        Application memory newApp = Application({
            appId: appId,
            applicant: msg.sender,
            name: name,
            employer: employer,
            cId: cId,
            creds: credIds,
            status: ApplicationStatus.Pending,
            appliedAt: block.timestamp
        });

        studentApplications[msg.sender].push(newApp);
        employerApplications[employer].push(newApp);

        emit ApplicationStatusUpdate(
            msg.sender,
            employer,
            appId,
            ApplicationStatus.Pending
        );
    }

function verifyApplication(address applicant) external onlyEmployer {
    require(
        employerApplications[msg.sender].length > 0,
        "No applications found for this employer"
    );

    // Find the application by applicant address in the employer's list
    Application storage app;
    bool found = false;
    uint256 appIndex;
    for (uint256 i = 0; i < employerApplications[msg.sender].length; i++) {
        if (employerApplications[msg.sender][i].applicant == applicant) {
            appIndex = i;
            found = true;
            break;
        }
    }
    require(found, "Application not found for this employer");

    app = employerApplications[msg.sender][appIndex];
    require(
        app.status == ApplicationStatus.Pending,
        "The application is already approved or rejected"
    );

    // Remove redundant variable declaration - use the parameter 'applicant'
    require(
        studentApplications[applicant].length > 0,
        "No applications found for this applicant"
    );

    // Find the corresponding application in the student's list using appId
    Application storage studentApp;
    found = false;
    uint256 studentAppIndex;
    for (uint256 i = 0; i < studentApplications[applicant].length; i++) {
        if (studentApplications[applicant][i].appId == app.appId) { 
            studentAppIndex = i;
            found = true;
            break;
        }
    }
    require(found, "Application not found for this applicant");

    studentApp = studentApplications[applicant][studentAppIndex];

    bool[] memory results = this.batchVerifyCredentials(app.creds);

    if (results.length != 0) {
        for (uint256 i = 0; i < results.length; i++) {
            if (!results[i]) {
                app.status = ApplicationStatus.Refuted;
                studentApp.status = ApplicationStatus.Refuted;
                emit ApplicationStatusUpdate(
                    applicant,
                    msg.sender,
                    app.appId, 
                    ApplicationStatus.Refuted
                );
                return;
            }
        }
    }

    app.status = ApplicationStatus.Verified;
    studentApp.status = ApplicationStatus.Verified;

    emit ApplicationStatusUpdate(
        applicant,
        msg.sender,
        app.appId, 
        ApplicationStatus.Verified
    );
}

// Refuse/reject application function
function rejectApplication(address studentAddress) external onlyEmployer {
    require(employerApplications[msg.sender].length > 0, "No applications found for this employer");
    
    // Find and update application in employer's list
    Application storage employerApp;
    bool found = false;
    uint256 employerAppIndex;
    
    for (uint256 i = 0; i < employerApplications[msg.sender].length; i++) {
        if (employerApplications[msg.sender][i].applicant == studentAddress) {
            employerAppIndex = i;
            found = true;
            break;
        }
    }
    require(found, "Application not found for this employer");
    
    employerApp = employerApplications[msg.sender][employerAppIndex];
    require(employerApp.status == ApplicationStatus.Pending, "Application is not pending");
    
    // Remove redundant variable declaration - use the parameter 'studentAddress'
    
    // Find and update corresponding application in student's list
    Application storage studentApp;
    uint256 studentAppIndex;
    found = false;
    
    for (uint256 i = 0; i < studentApplications[studentAddress].length; i++) { // Fix: use studentAddress
        if (studentApplications[studentAddress][i].appId == employerApp.appId) {
            studentAppIndex = i;
            found = true;
            break;
        }
    }
    require(found, "Application not found for this applicant");
    
    studentApp = studentApplications[studentAddress][studentAppIndex];
    
    // Update status to refuted
    employerApp.status = ApplicationStatus.Refuted;
    studentApp.status = ApplicationStatus.Refuted;

    emit ApplicationStatusUpdate(studentAddress, msg.sender, studentApp.appId, ApplicationStatus.Refuted);
}

    function getPendingApplications()
        external
        view
        onlyEmployer
        returns (Application[] memory)
    {
        uint256 pendingCount = 0;

        // First, count pending applications
        for (uint256 i = 0; i < employerApplications[msg.sender].length; i++) {
            if (
                employerApplications[msg.sender][i].status ==
                ApplicationStatus.Pending
            ) {
                pendingCount++;
            }
        }

        // Create array with exact size needed
        Application[] memory pendingApps = new Application[](pendingCount);
        uint256 currentIndex = 0;

        // Fill the array with pending applications
        for (uint256 i = 0; i < employerApplications[msg.sender].length; i++) {
            if (
                employerApplications[msg.sender][i].status ==
                ApplicationStatus.Pending
            ) {
                pendingApps[currentIndex] = employerApplications[msg.sender][i];
                currentIndex++;
            }
        }

        return pendingApps;
    }

    function getEmployerInfo(address employerAddress) external view returns (string memory) {
        require(users[employerAddress].role == Role.Employer, "The address is not a Employer");

        return users[employerAddress].cid;
    }

    function getStudentApplications() external view returns (Application[] memory) {
        return studentApplications[msg.sender];
    }

    // Fetch all verified/completed applications for the employer (caller)
    function getVerifiedApplications()
        external
        view
        onlyEmployer
        returns (Application[] memory)
    {
        uint256 verifiedCount = 0;

        // First, count verified applications
        for (uint256 i = 0; i < employerApplications[msg.sender].length; i++) {
            if (
                employerApplications[msg.sender][i].status ==
                ApplicationStatus.Verified
            ) {
                verifiedCount++;
            }
        }

        // Create array with exact size needed
        Application[] memory verifiedApps = new Application[](verifiedCount);
        uint256 currentIndex = 0;

        // Fill the array with verified applications
        for (uint256 i = 0; i < employerApplications[msg.sender].length; i++) {
            if (
                employerApplications[msg.sender][i].status ==
                ApplicationStatus.Verified
            ) {
                verifiedApps[currentIndex] = employerApplications[msg.sender][
                    i
                ];
                currentIndex++;
            }
        }

        return verifiedApps;
    }

    // Fetch all refused/refuted applications for the employer (caller)
    function getRefutedApplications()
        external
        view
        onlyEmployer
        returns (Application[] memory)
    {
        uint256 refutedCount = 0;

        // First, count refuted applications
        for (uint256 i = 0; i < employerApplications[msg.sender].length; i++) {
            if (
                employerApplications[msg.sender][i].status ==
                ApplicationStatus.Refuted
            ) {
                refutedCount++;
            }
        }

        // Create array with exact size needed
        Application[] memory refutedApps = new Application[](refutedCount);
        uint256 currentIndex = 0;

        // Fill the array with refuted applications
        for (uint256 i = 0; i < employerApplications[msg.sender].length; i++) {
            if (
                employerApplications[msg.sender][i].status ==
                ApplicationStatus.Refuted
            ) {
                refutedApps[currentIndex] = employerApplications[msg.sender][i];
                currentIndex++;
            }
        }

        return refutedApps;
    }
}
