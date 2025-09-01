// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "hardhat/console.sol";

contract CredentialRegistry {
    enum Role { None, Institution, Student, Employer }
    struct Credential {
        address issuer;
        address recipient;
        string cid; // Content Identifier (e.g., IPFS hash)
        uint256 issuedAt;
        bool isValid;
    }

    mapping (address => Role) public roles;
    mapping (bytes32 => Credential) public credentials;
    mapping (address => bytes32[]) public studentCredentials;
    mapping (address => bytes32[]) public institutionCredentials;

    event RoleAssigned(address indexed user, Role role);
    event CredentialIssued(bytes32 indexed credHash, address indexed issuer, address indexed recipient, string cid);
    event CredentialRevoked(bytes32 indexed credHash);

    modifier onlyInstitution() {
        require(roles[msg.sender] == Role.Institution, "Only institutions are authorized");
        _;
    }

    modifier onlyStudent() {
        require(roles[msg.sender] == Role.Student, "Only students are authorized");
        _;
    }

    // Register role to sender
    function registerRole(Role role) external {
        require(roles[msg.sender] == Role.None, "Role already assigned");
        roles[msg.sender] = role;
        emit RoleAssigned(msg.sender, role);
    }

    function verifyCredential(bytes32 credHash) external view returns (bool) {
        // Verification logic
        return credentials[credHash].isValid; 
    }

    function batchVerifyCredentials(bytes32[] calldata credHashes) external view returns (bool[] memory results) {
        results = new bool[](credHashes.length);
        for (uint256 i = 0; i < credHashes.length; i++) {
            results[i] = credentials[credHashes[i]].isValid;
        }
    }

    function getCredential(bytes32 credHash) external view returns (Credential memory) {
        return credentials[credHash];
    }

    function getRole(address user) external view returns (Role) {
        return roles[user];
    }

    function issueCredential(address issuer, address recipient, string calldata cid) external returns (bytes32 credHash) {
        require(roles[issuer] == Role.Institution, "Issuer must be an Institution");
        require(roles[recipient] == Role.Student, "Recipient must be a Student");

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

    function batchIssueCredentials(address issuer, address[] calldata recipients, string[] calldata cids) external onlyInstitution returns (bytes32[] memory credHashes) {
        require(recipients.length == cids.length, "Recipients and CIDs length mismatch");
        credHashes = new bytes32[](recipients.length);

        for (uint256 i = 0; i < recipients.length; i++) {
            credHashes[i] = this.issueCredential(issuer, recipients[i], cids[i]);
        }    
    }  

    function revokeCredential(bytes32 credHash) external onlyInstitution {
        credentials[credHash].isValid = false;
        emit CredentialRevoked(credHash);
    }

    function getStudentCredentials() external view onlyStudent returns (bytes32[] memory) {
        return studentCredentials[msg.sender];
    }   

    function getInstitutionCredentials() external view onlyInstitution returns (bytes32[] memory) {
        return institutionCredentials[msg.sender];
    } 
}