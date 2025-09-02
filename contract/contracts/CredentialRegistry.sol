// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "hardhat/console.sol";

contract CredentialRegistry {
    enum Role { None, Institution, Admin, Pending }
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

    struct User {
        Role role;
        string cid;
    }

    // address[] private admins;
    address[] private pendingInstitutionList;
    address[] private institutionList;

    mapping (address => User) public users;

    mapping (bytes32 => Credential) public credentials;
    mapping (address => bytes32[]) public studentCredentials;
    mapping (address => bytes32[]) public institutionCredentials;

    event RoleAssigned(address indexed user, Role role);
    event CredentialIssued(bytes32 indexed credHash, address indexed issuer, address indexed recipient, string cid);
    event CredentialRevoked(bytes32 indexed credHash);
    event InstitutionStatusUpdate(address indexed institution, string cid, Role role);

    modifier onlyInstitution() {
        require(users[msg.sender].role == Role.Institution, "Only institutions are authorized");
        _;
    }

    modifier onlyAdmin() {
        require(users[msg.sender].role == Role.Admin, "Only admins are authorized");
        _;
    }

    // get pending institutions
    function getPendingInstitutions() external view onlyAdmin returns (User[] memory _pendingInstitutionList) {
        _pendingInstitutionList = new User[](pendingInstitutionList.length);
        for (uint i = 0; i < pendingInstitutionList.length; i++) {
            _pendingInstitutionList[i] = users[pendingInstitutionList[i]];
        }
    }

    // get verified institutions
    function getVerifiedInstitutions() external view onlyAdmin returns (User[] memory _verifiedInstitutionList) {
        _verifiedInstitutionList = new User[](institutionList.length);
        for (uint i = 0; i < institutionList.length; i++) {
            _verifiedInstitutionList[i] = users[institutionList[i]];
        }
    }

    // Submit institution for verification
    function submitInstitutionForVerification(string calldata cid) external {
        require(users[msg.sender].role != Role.Institution, "User is already an Institution");
        require(users[msg.sender].role != Role.Pending, "User is already pending verification");
        require(bytes(cid).length > 0, "CID cannot be empty");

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
        results = new bool[](credHashes.length);
        for (uint256 i = 0; i < credHashes.length; i++) {
            results[i] = credentials[credHashes[i]].issuedAt > 0 && credentials[credHashes[i]].isValid;
        }
    }

    function getCredential(bytes32 credHash) external view returns (Credential memory) {
        return credentials[credHash];
    }

    function getRole(address user) external view returns (Role) {
        return users[user].role;
    }

    function issueCredential(address issuer, address recipient, string calldata cid) external returns (bytes32 credHash) {
        require(users[issuer].role == Role.Institution, "Issuer must be an Institution");

        credHash = keccak256(abi.encodePacked(recipient, cid, block.timestamp));

        // Store the credential
        credentials[credHash] = Credential({
            issuer: issuer,
            recipient: recipient,
            cid: cid,
            issuedAt: block.timestamp,
            isValid: true
        });

        // Map credential to student and institution
        studentCredentials[recipient].push(credHash);
        institutionCredentials[issuer].push(credHash);

        // Emit event
        emit CredentialIssued(credHash, issuer, recipient, cid);
    }

    function batchIssueCredentials(address issuer, address[] calldata recipients, string[] calldata cids) external returns (bytes32[] memory credHashes) {
        require(recipients.length == cids.length, "Recipients and CIDs length mismatch");
        require(recipients.length > 0, "Empty batch not allowed");
        require(users[issuer].role == Role.Institution, "Issuer must be an Institution");
        
        credHashes = new bytes32[](recipients.length);

        for (uint256 i = 0; i < recipients.length; i++) {
            
            credHashes[i] = keccak256(abi.encodePacked(recipients[i], cids[i], block.timestamp));
            
            credentials[credHashes[i]] = Credential({
                issuer: issuer,
                recipient: recipients[i],
                cid: cids[i],
                issuedAt: block.timestamp,
                isValid: true
            });
            
            studentCredentials[recipients[i]].push(credHashes[i]);
            institutionCredentials[issuer].push(credHashes[i]);
            
            emit CredentialIssued(credHashes[i], issuer, recipients[i], cids[i]);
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
}