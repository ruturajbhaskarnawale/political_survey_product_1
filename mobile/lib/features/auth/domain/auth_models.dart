enum UserRole { surveyor, supervisor, analyst, admin }

class AuthUser {
  final String id;
  final String name;
  final String email;
  final UserRole role;
  final String tenantId;
  final String campaignId;

  const AuthUser({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    required this.tenantId,
    required this.campaignId,
  });

  bool get isSupervisorOrAdmin =>
      role == UserRole.supervisor || role == UserRole.admin;
}
