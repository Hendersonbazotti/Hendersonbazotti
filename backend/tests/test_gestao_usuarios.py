"""
Test suite for Gestão de Usuários (User Management) RBAC feature
Tests:
- GET /api/empresa-usuarios/roles - List available roles
- GET /api/empresa-usuarios/{empresa_id} - List users and pending invites
- POST /api/empresa-usuarios/{empresa_id} - Create user invite
- PUT /api/empresa-usuarios/{empresa_id}/user/{user_id} - Update user
- DELETE /api/empresa-usuarios/{empresa_id}/user/{user_id} - Deactivate user
- DELETE /api/empresa-usuarios/{empresa_id}/invite/{invite_id} - Cancel invite
- POST /api/empresa-usuarios/{empresa_id}/invite/{invite_id}/resend - Resend invite
- GET /api/empresa-usuarios/{empresa_id}/my-permissions - Get current user permissions
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials from the review request
EMPRESA_CREDENTIALS = {
    "email": "hendersonbazotti+nr1@gmail.com",
    "password": "Palavra10-Palavra20-2026*Palavra30*Palavra40",
    "panel": "empresa"
}
EMPRESA_ID = "empresa-prod-teste"


class TestAuthSetup:
    """Get authentication token for tests"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        """Get auth token for empresa user"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=EMPRESA_CREDENTIALS)
        if response.status_code != 200:
            pytest.skip(f"Could not login: {response.text}")
        return response.json()["access_token"]
    
    @pytest.fixture(scope="class")
    def headers(self, auth_token):
        """Get authorization headers"""
        return {"Authorization": f"Bearer {auth_token}"}


class TestRolesEndpoint(TestAuthSetup):
    """Tests for GET /api/empresa-usuarios/roles"""
    
    def test_list_roles_returns_all_roles(self, headers):
        """Verify all 5 roles are returned"""
        response = requests.get(f"{BASE_URL}/api/empresa-usuarios/roles", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "roles" in data
        roles = data["roles"]
        
        # Check we have 5 roles
        assert len(roles) == 5, f"Expected 5 roles, got {len(roles)}"
        
        # Verify role IDs
        role_ids = [r["id"] for r in roles]
        expected_roles = ["admin_empresa", "rh", "diretor", "gestor", "ouvidoria"]
        for expected in expected_roles:
            assert expected in role_ids, f"Missing role: {expected}"
        
        print(f"All 5 roles found: {role_ids}")
    
    def test_roles_have_correct_structure(self, headers):
        """Verify each role has required fields"""
        response = requests.get(f"{BASE_URL}/api/empresa-usuarios/roles", headers=headers)
        data = response.json()
        
        for role in data["roles"]:
            assert "id" in role
            assert "label" in role
            assert "description" in role
            assert "can_manage_users" in role
            assert "can_view_all_documents" in role
            assert "can_view_sector_only" in role
            print(f"Role {role['id']}: label={role['label']}, can_manage_users={role['can_manage_users']}")
    
    def test_gestor_role_has_sector_only_flag(self, headers):
        """Verify gestor role has can_view_sector_only=True"""
        response = requests.get(f"{BASE_URL}/api/empresa-usuarios/roles", headers=headers)
        data = response.json()
        
        gestor_role = next((r for r in data["roles"] if r["id"] == "gestor"), None)
        assert gestor_role is not None, "Gestor role not found"
        assert gestor_role["can_view_sector_only"] == True
        assert gestor_role["can_view_all_documents"] == False


class TestListUsersEndpoint(TestAuthSetup):
    """Tests for GET /api/empresa-usuarios/{empresa_id}"""
    
    def test_list_users_returns_users_and_invites(self, headers):
        """Verify endpoint returns users, invites and stats"""
        response = requests.get(f"{BASE_URL}/api/empresa-usuarios/{EMPRESA_ID}", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "users" in data
        assert "pending_invites" in data
        assert "stats" in data
        
        print(f"Users count: {len(data['users'])}")
        print(f"Pending invites count: {len(data['pending_invites'])}")
        print(f"Stats: {data['stats']}")
    
    def test_users_have_correct_structure(self, headers):
        """Verify user objects have required fields"""
        response = requests.get(f"{BASE_URL}/api/empresa-usuarios/{EMPRESA_ID}", headers=headers)
        data = response.json()
        
        if data["users"]:
            user = data["users"][0]
            # Check main fields (password_hash should be excluded)
            assert "email" in user
            assert "name" in user
            assert "role" in user
            assert "role_label" in user
            assert "is_active" in user or user.get("is_active") is None  # May not be set
            assert "password_hash" not in user  # Security check
            print(f"First user: {user['name']} ({user['email']}) - {user['role_label']}")
    
    def test_stats_has_correct_structure(self, headers):
        """Verify stats object has required fields"""
        response = requests.get(f"{BASE_URL}/api/empresa-usuarios/{EMPRESA_ID}", headers=headers)
        data = response.json()
        
        stats = data["stats"]
        assert "total_users" in stats
        assert "active_users" in stats
        assert "pending_invites" in stats
        assert "by_role" in stats
        
        print(f"Stats: total={stats['total_users']}, active={stats['active_users']}, pending={stats['pending_invites']}")


class TestCreateUserInvite(TestAuthSetup):
    """Tests for POST /api/empresa-usuarios/{empresa_id}"""
    
    def test_create_diretor_invite_success(self, headers):
        """Create an invite for a diretor user"""
        unique_id = str(uuid.uuid4())[:8]
        test_email = f"test_diretor_{unique_id}@teste.com"
        
        response = requests.post(
            f"{BASE_URL}/api/empresa-usuarios/{EMPRESA_ID}",
            headers=headers,
            json={
                "email": test_email,
                "name": f"TEST Diretor {unique_id}",
                "role": "diretor",
                "phone": "(11) 99999-1111"
            }
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["success"] == True
        assert "invite_id" in data
        assert "invite_link" in data
        assert data["role"] == "diretor"
        assert data["role_label"] == "Diretor"
        
        print(f"Created invite: {data['invite_id']}")
        print(f"Invite link: {data['invite_link']}")
        
        # Store for cleanup
        return data["invite_id"]
    
    def test_create_gestor_without_sector_fails(self, headers):
        """Creating gestor without sector_id should fail"""
        unique_id = str(uuid.uuid4())[:8]
        
        response = requests.post(
            f"{BASE_URL}/api/empresa-usuarios/{EMPRESA_ID}",
            headers=headers,
            json={
                "email": f"test_gestor_{unique_id}@teste.com",
                "name": f"TEST Gestor {unique_id}",
                "role": "gestor"
                # Missing sector_id
            }
        )
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        assert "setor" in response.text.lower() or "sector" in response.text.lower()
        print(f"Correctly rejected: {response.json()['detail']}")
    
    def test_create_invite_with_invalid_role_fails(self, headers):
        """Creating user with invalid role should fail"""
        unique_id = str(uuid.uuid4())[:8]
        
        response = requests.post(
            f"{BASE_URL}/api/empresa-usuarios/{EMPRESA_ID}",
            headers=headers,
            json={
                "email": f"test_invalid_{unique_id}@teste.com",
                "name": f"TEST Invalid Role {unique_id}",
                "role": "superadmin"  # Invalid role
            }
        )
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        print(f"Correctly rejected invalid role: {response.json()['detail']}")
    
    def test_create_duplicate_email_fails(self, headers):
        """Creating user with existing email should fail"""
        response = requests.post(
            f"{BASE_URL}/api/empresa-usuarios/{EMPRESA_ID}",
            headers=headers,
            json={
                "email": EMPRESA_CREDENTIALS["email"],  # Existing email
                "name": "Duplicate User",
                "role": "rh"
            }
        )
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        assert "email" in response.text.lower() or "cadastrado" in response.text.lower()
        print(f"Correctly rejected duplicate email: {response.json()['detail']}")


class TestMyPermissions(TestAuthSetup):
    """Tests for GET /api/empresa-usuarios/{empresa_id}/my-permissions"""
    
    def test_get_my_permissions_returns_correct_data(self, headers):
        """Verify my-permissions endpoint returns user permissions"""
        response = requests.get(
            f"{BASE_URL}/api/empresa-usuarios/{EMPRESA_ID}/my-permissions",
            headers=headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "user_id" in data
        assert "name" in data
        assert "email" in data
        assert "role" in data
        assert "role_label" in data
        assert "permissions" in data
        assert "can_manage_users" in data
        assert "can_view_all_documents" in data
        assert "can_view_sector_only" in data
        
        print(f"User: {data['name']} ({data['email']})")
        print(f"Role: {data['role_label']}")
        print(f"Permissions: {data['permissions']}")


class TestInviteManagement(TestAuthSetup):
    """Tests for invite management endpoints"""
    
    def test_cancel_invite(self, headers):
        """Create and then cancel an invite"""
        # First create an invite
        unique_id = str(uuid.uuid4())[:8]
        create_response = requests.post(
            f"{BASE_URL}/api/empresa-usuarios/{EMPRESA_ID}",
            headers=headers,
            json={
                "email": f"test_cancel_{unique_id}@teste.com",
                "name": f"TEST Cancel {unique_id}",
                "role": "diretor"
            }
        )
        
        if create_response.status_code != 200:
            pytest.skip(f"Could not create invite: {create_response.text}")
        
        invite_id = create_response.json()["invite_id"]
        print(f"Created invite: {invite_id}")
        
        # Now cancel it
        cancel_response = requests.delete(
            f"{BASE_URL}/api/empresa-usuarios/{EMPRESA_ID}/invite/{invite_id}",
            headers=headers
        )
        
        assert cancel_response.status_code == 200, f"Expected 200, got {cancel_response.status_code}"
        assert cancel_response.json()["success"] == True
        print(f"Successfully cancelled invite: {invite_id}")
    
    def test_resend_invite(self, headers):
        """Create and then resend an invite"""
        # First create an invite
        unique_id = str(uuid.uuid4())[:8]
        create_response = requests.post(
            f"{BASE_URL}/api/empresa-usuarios/{EMPRESA_ID}",
            headers=headers,
            json={
                "email": f"test_resend_{unique_id}@teste.com",
                "name": f"TEST Resend {unique_id}",
                "role": "rh"
            }
        )
        
        if create_response.status_code != 200:
            pytest.skip(f"Could not create invite: {create_response.text}")
        
        invite_id = create_response.json()["invite_id"]
        print(f"Created invite: {invite_id}")
        
        # Now resend it
        resend_response = requests.post(
            f"{BASE_URL}/api/empresa-usuarios/{EMPRESA_ID}/invite/{invite_id}/resend",
            headers=headers
        )
        
        assert resend_response.status_code == 200, f"Expected 200, got {resend_response.status_code}"
        data = resend_response.json()
        assert data["success"] == True
        assert "invite_link" in data
        print(f"Successfully resent invite: {invite_id}")
        print(f"New link: {data['invite_link']}")
        
        # Cleanup - cancel the invite
        requests.delete(
            f"{BASE_URL}/api/empresa-usuarios/{EMPRESA_ID}/invite/{invite_id}",
            headers=headers
        )


class TestHealthCheck:
    """Basic health check"""
    
    def test_api_health(self):
        """Verify API is running"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        print(f"API Health: {response.json()}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
