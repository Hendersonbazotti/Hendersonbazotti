"""
Multi-Tenant + RBAC Module for Dr. Line Platform
================================================
Implements:
- Multi-tenant isolation (tenant_id in all tables)
- Role-Based Access Control (RBAC)
- Audit logging for compliance
"""

from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
from enum import Enum
import uuid

# =============================================================================
# ENUMS - Roles and Permissions
# =============================================================================

class UserRole(str, Enum):
    """User roles for RBAC"""
    SUPER_ADMIN = "super_admin"       # Platform admin - full access
    COMPANY_ADMIN = "company_admin"   # Company owner - all company features + billing
    RH_ADMIN = "rh_admin"             # HR/SST admin - campaigns, reports, plans, evidences
    MANAGER = "manager"               # Department manager - view assigned sectors only
    AUDITOR_READONLY = "auditor_readonly"  # Auditor - read-only access to everything

class Permission(str, Enum):
    """Granular permissions for each feature"""
    # Company management
    MANAGE_COMPANY = "manage_company"
    MANAGE_BILLING = "manage_billing"
    MANAGE_INTEGRATIONS = "manage_integrations"
    
    # User management
    MANAGE_USERS = "manage_users"
    VIEW_USERS = "view_users"
    
    # Campaigns
    CREATE_CAMPAIGN = "create_campaign"
    EDIT_CAMPAIGN = "edit_campaign"
    VIEW_CAMPAIGN = "view_campaign"
    DELETE_CAMPAIGN = "delete_campaign"
    
    # Results and Reports
    VIEW_RESULTS = "view_results"
    VIEW_RESULTS_ALL = "view_results_all"  # All sectors
    VIEW_RESULTS_ASSIGNED = "view_results_assigned"  # Only assigned sectors
    EXPORT_REPORTS = "export_reports"
    
    # Action Plans
    CREATE_ACTION_PLAN = "create_action_plan"
    EDIT_ACTION_PLAN = "edit_action_plan"
    VIEW_ACTION_PLAN = "view_action_plan"
    COMPLETE_ACTION = "complete_action"
    
    # Evidences
    CREATE_EVIDENCE = "create_evidence"
    VIEW_EVIDENCE = "view_evidence"
    DELETE_EVIDENCE = "delete_evidence"
    
    # Employees
    MANAGE_EMPLOYEES = "manage_employees"
    IMPORT_EMPLOYEES = "import_employees"
    EXPORT_EMPLOYEES = "export_employees"
    VIEW_EMPLOYEES = "view_employees"
    
    # Structure (Departments, Shifts, Roles)
    MANAGE_STRUCTURE = "manage_structure"
    VIEW_STRUCTURE = "view_structure"
    
    # Audit
    VIEW_AUDIT_LOG = "view_audit_log"

# =============================================================================
# ROLE PERMISSIONS MAPPING
# =============================================================================

ROLE_PERMISSIONS: Dict[UserRole, List[Permission]] = {
    UserRole.SUPER_ADMIN: list(Permission),  # All permissions
    
    UserRole.COMPANY_ADMIN: [
        Permission.MANAGE_COMPANY,
        Permission.MANAGE_BILLING,
        Permission.MANAGE_INTEGRATIONS,
        Permission.MANAGE_USERS,
        Permission.VIEW_USERS,
        Permission.CREATE_CAMPAIGN,
        Permission.EDIT_CAMPAIGN,
        Permission.VIEW_CAMPAIGN,
        Permission.DELETE_CAMPAIGN,
        Permission.VIEW_RESULTS,
        Permission.VIEW_RESULTS_ALL,
        Permission.EXPORT_REPORTS,
        Permission.CREATE_ACTION_PLAN,
        Permission.EDIT_ACTION_PLAN,
        Permission.VIEW_ACTION_PLAN,
        Permission.COMPLETE_ACTION,
        Permission.CREATE_EVIDENCE,
        Permission.VIEW_EVIDENCE,
        Permission.DELETE_EVIDENCE,
        Permission.MANAGE_EMPLOYEES,
        Permission.IMPORT_EMPLOYEES,
        Permission.EXPORT_EMPLOYEES,
        Permission.VIEW_EMPLOYEES,
        Permission.MANAGE_STRUCTURE,
        Permission.VIEW_STRUCTURE,
        Permission.VIEW_AUDIT_LOG,
    ],
    
    UserRole.RH_ADMIN: [
        Permission.VIEW_USERS,
        Permission.CREATE_CAMPAIGN,
        Permission.EDIT_CAMPAIGN,
        Permission.VIEW_CAMPAIGN,
        Permission.DELETE_CAMPAIGN,
        Permission.VIEW_RESULTS,
        Permission.VIEW_RESULTS_ALL,
        Permission.EXPORT_REPORTS,
        Permission.CREATE_ACTION_PLAN,
        Permission.EDIT_ACTION_PLAN,
        Permission.VIEW_ACTION_PLAN,
        Permission.COMPLETE_ACTION,
        Permission.CREATE_EVIDENCE,
        Permission.VIEW_EVIDENCE,
        Permission.DELETE_EVIDENCE,
        Permission.MANAGE_EMPLOYEES,
        Permission.IMPORT_EMPLOYEES,
        Permission.EXPORT_EMPLOYEES,
        Permission.VIEW_EMPLOYEES,
        Permission.MANAGE_STRUCTURE,
        Permission.VIEW_STRUCTURE,
        Permission.VIEW_AUDIT_LOG,
    ],
    
    UserRole.MANAGER: [
        Permission.VIEW_CAMPAIGN,
        Permission.VIEW_RESULTS,
        Permission.VIEW_RESULTS_ASSIGNED,
        Permission.VIEW_ACTION_PLAN,
        Permission.COMPLETE_ACTION,
        Permission.CREATE_EVIDENCE,
        Permission.VIEW_EVIDENCE,
        Permission.VIEW_EMPLOYEES,
        Permission.VIEW_STRUCTURE,
    ],
    
    UserRole.AUDITOR_READONLY: [
        Permission.VIEW_USERS,
        Permission.VIEW_CAMPAIGN,
        Permission.VIEW_RESULTS,
        Permission.VIEW_RESULTS_ALL,
        Permission.VIEW_ACTION_PLAN,
        Permission.VIEW_EVIDENCE,
        Permission.VIEW_EMPLOYEES,
        Permission.VIEW_STRUCTURE,
        Permission.VIEW_AUDIT_LOG,
    ],
}

# =============================================================================
# AUDIT LOG - Action Types
# =============================================================================

class AuditActionType(str, Enum):
    """Types of actions tracked in audit log"""
    # Campaign actions
    CAMPAIGN_CREATED = "campaign_created"
    CAMPAIGN_UPDATED = "campaign_updated"
    CAMPAIGN_DELETED = "campaign_deleted"
    CAMPAIGN_STARTED = "campaign_started"
    CAMPAIGN_CLOSED = "campaign_closed"
    
    # Action plan actions
    ACTION_PLAN_CREATED = "action_plan_created"
    ACTION_PLAN_UPDATED = "action_plan_updated"
    ACTION_COMPLETED = "action_completed"
    
    # Evidence actions
    EVIDENCE_CREATED = "evidence_created"
    EVIDENCE_DELETED = "evidence_deleted"
    
    # Export actions
    REPORT_EXPORTED = "report_exported"
    DOSSIER_EXPORTED = "dossier_exported"
    EMPLOYEES_EXPORTED = "employees_exported"
    
    # Import actions
    EMPLOYEES_IMPORTED = "employees_imported"
    
    # User actions
    USER_CREATED = "user_created"
    USER_UPDATED = "user_updated"
    USER_DELETED = "user_deleted"
    USER_LOGIN = "user_login"
    USER_LOGOUT = "user_logout"
    
    # Company actions
    COMPANY_CREATED = "company_created"
    COMPANY_UPDATED = "company_updated"
    PLAN_CHANGED = "plan_changed"
    
    # Structure actions
    STRUCTURE_UPDATED = "structure_updated"
    
    # Billing actions
    BILLING_UPDATED = "billing_updated"
    INVOICE_GENERATED = "invoice_generated"
    PAYMENT_RECEIVED = "payment_received"
    PACKAGE_PURCHASED = "package_purchased"

# =============================================================================
# PYDANTIC MODELS
# =============================================================================

class TenantUser(BaseModel):
    """User model with multi-tenant support"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tenant_id: str  # Company/Tenant ID
    email: str
    name: str
    password_hash: str
    role: UserRole
    is_active: bool = True
    assigned_departments: List[str] = []  # For managers - list of department IDs
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    last_login: Optional[datetime] = None

class TenantUserCreate(BaseModel):
    """Create user request"""
    email: str
    name: str
    password: str
    role: UserRole
    assigned_departments: List[str] = []

class TenantUserUpdate(BaseModel):
    """Update user request"""
    name: Optional[str] = None
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None
    assigned_departments: Optional[List[str]] = None

class TenantUserResponse(BaseModel):
    """User response (without password)"""
    id: str
    tenant_id: str
    email: str
    name: str
    role: UserRole
    is_active: bool
    assigned_departments: List[str]
    created_at: datetime
    last_login: Optional[datetime]

class AuditLog(BaseModel):
    """Audit log entry"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tenant_id: str
    user_id: str
    user_email: str
    action_type: AuditActionType
    entity: str  # e.g., "campaign", "evidence", "user"
    entity_id: Optional[str] = None
    metadata: Dict[str, Any] = {}  # Additional context
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AuditLogResponse(BaseModel):
    """Audit log response"""
    id: str
    user_id: str
    user_email: str
    action_type: str
    entity: str
    entity_id: Optional[str]
    metadata: Dict[str, Any]
    timestamp: datetime

# =============================================================================
# HELPER FUNCTIONS
# =============================================================================

def has_permission(user_role: UserRole, required_permission: Permission) -> bool:
    """Check if a role has a specific permission"""
    permissions = ROLE_PERMISSIONS.get(user_role, [])
    return required_permission in permissions

def get_user_permissions(user_role: UserRole) -> List[str]:
    """Get all permissions for a role"""
    permissions = ROLE_PERMISSIONS.get(user_role, [])
    return [p.value for p in permissions]

def can_access_department(user: dict, department_id: str) -> bool:
    """Check if user can access a specific department"""
    role = UserRole(user.get("role", ""))
    
    # Super admin and company admin can access all
    if role in [UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN]:
        return True
    
    # RH admin can access all within tenant
    if role == UserRole.RH_ADMIN:
        return True
    
    # Manager can only access assigned departments
    if role == UserRole.MANAGER:
        assigned = user.get("assigned_departments", [])
        return department_id in assigned
    
    # Auditor can view all
    if role == UserRole.AUDITOR_READONLY:
        return True
    
    return False

def filter_by_tenant(query: dict, tenant_id: str) -> dict:
    """Add tenant_id filter to a query"""
    query["tenant_id"] = tenant_id
    return query

def create_audit_entry(
    tenant_id: str,
    user_id: str,
    user_email: str,
    action_type: AuditActionType,
    entity: str,
    entity_id: Optional[str] = None,
    metadata: Dict[str, Any] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> dict:
    """Create an audit log entry dict for MongoDB"""
    return {
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "user_id": user_id,
        "user_email": user_email,
        "action_type": action_type.value,
        "entity": entity,
        "entity_id": entity_id,
        "metadata": metadata or {},
        "ip_address": ip_address,
        "user_agent": user_agent,
        "timestamp": datetime.now(timezone.utc)
    }

# =============================================================================
# TENANT ISOLATION HELPERS
# =============================================================================

class TenantContext:
    """Context for tenant-aware operations"""
    
    def __init__(self, user: dict):
        self.user = user
        self.user_id = user.get("id", "")
        self.user_email = user.get("email", "")
        self.role = user.get("role", "")
        self.tenant_id = user.get("empresa_id")  # empresa_id is the tenant_id
        self.is_admin = self.role == "admin"
        self.is_super_admin = self.role == UserRole.SUPER_ADMIN.value
    
    def get_tenant_filter(self) -> dict:
        """Get the tenant filter for queries. Admins see all, others see only their tenant."""
        if self.is_admin or self.is_super_admin:
            return {}  # No filter for admins
        if not self.tenant_id:
            return {"__impossible__": True}  # No results if no tenant
        return {"company_id": self.tenant_id}
    
    def add_tenant_filter(self, query: dict, field_name: str = "company_id") -> dict:
        """Add tenant filter to an existing query"""
        if self.is_admin or self.is_super_admin:
            return query  # No filter for admins
        if not self.tenant_id:
            query["__impossible__"] = True  # Force empty result
            return query
        query[field_name] = self.tenant_id
        return query
    
    def validate_tenant_access(self, entity: dict, field_name: str = "company_id") -> bool:
        """Check if user has access to this entity based on tenant"""
        if self.is_admin or self.is_super_admin:
            return True
        entity_tenant = entity.get(field_name)
        if not entity_tenant:
            return True  # No tenant restriction on entity
        return entity_tenant == self.tenant_id
    
    def can_access(self, permission: Permission) -> bool:
        """Check if user has a specific permission"""
        try:
            user_role = UserRole(self.role)
            return has_permission(user_role, permission)
        except ValueError:
            # Legacy role handling
            if self.is_admin:
                return True
            return False


def get_tenant_context(user: dict) -> TenantContext:
    """Create a TenantContext from a user dict"""
    return TenantContext(user)


def validate_company_access(user: dict, company_id: str) -> bool:
    """
    Validate if a user can access a specific company's data.
    Returns True if access is allowed, False otherwise.
    """
    role = user.get("role", "")
    user_empresa_id = user.get("empresa_id")
    
    # Admin can access everything
    if role == "admin":
        return True
    
    # Super admin can access everything
    if role == UserRole.SUPER_ADMIN.value:
        return True
    
    # Company users can only access their own company
    if role in ["empresa", "rh_admin", "company_admin", "manager", "auditor_readonly"]:
        return user_empresa_id == company_id
    
    # Contabilidade and Representante have different access rules
    if role in ["contabilidade", "representante"]:
        # They access through different endpoints, not company data directly
        return False
    
    return False


async def log_audit_action(
    db,
    tenant_context: TenantContext,
    action_type: AuditActionType,
    entity: str,
    entity_id: Optional[str] = None,
    metadata: Dict[str, Any] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
):
    """Log an audit action to the database"""
    audit_entry = create_audit_entry(
        tenant_id=tenant_context.tenant_id or "system",
        user_id=tenant_context.user_id,
        user_email=tenant_context.user_email,
        action_type=action_type,
        entity=entity,
        entity_id=entity_id,
        metadata=metadata,
        ip_address=ip_address,
        user_agent=user_agent
    )
    await db.audit_logs.insert_one(audit_entry)
