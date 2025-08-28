contract CredentialRegistry {
    enum Role { None, Institution, Student, Employer }

    mapping (address => Role) public roles;

    event RoleAssigned(address indexed user, Role role);

    // Register role to sender
    function registerRole(Role role) external {
        require(roles[msg.sender] == Role.None, "Role already assigned");
        roles[msg.sender] = role;
        emit RoleAssigned(msg.sender, role);
    }

    function getRole(address user) external view returns (Role) {
        return roles[user];
    }
}