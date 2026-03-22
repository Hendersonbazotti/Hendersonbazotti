"""
Test RBAC (Role-Based Access Control) for Company User Management
Tests:
- Login with panel validation
- Company user creation with roles (rh, ouvidoria, admin_empresa)
- Panel access restrictions
- Password reset functionality
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials from the review request
EMPRESA_ADMIN = {"email": "empresa@teste.com", "password": "teste123"}
OUVIDORIA_USER = {"email": "ouvidoria@empresa-teste.com", "password": "ouv123456"}
PLATFORM_ADMIN = {"email": "admin@teste.com", "password": "teste123"}


class TestLoginPanelValidation:
    """Test login with panel validation - RBAC feature"""
    
    def test_empresa_user_can_access_empresa_panel(self):
        """Empresa user should be able to login to empresa panel"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": EMPRESA_ADMIN["email"],
            "password": EMPRESA_ADMIN["password"],
            "panel": "empresa"
        })
        print(f"Login empresa panel response: {response.status_code} - {response.text[:500]}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["email"] == EMPRESA_ADMIN["email"]
    
    def test_empresa_user_cannot_access_admin_panel(self):
        """Empresa user should NOT be able to login to admin panel (403)"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": EMPRESA_ADMIN["email"],
            "password": EMPRESA_ADMIN["password"],
            "panel": "admin"
        })
        print(f"Login admin panel response: {response.status_code} - {response.text[:500]}")
        # Should return 403 Forbidden
        assert response.status_code == 403, f"Expected 403, got {response.status_code}: {response.text}"
    
    def test_ouvidoria_user_can_access_ouvidoria_panel(self):
        """Ouvidoria user should be able to login to ouvidoria panel"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": OUVIDORIA_USER["email"],
            "password": OUVIDORIA_USER["password"],
            "panel": "ouvidoria"
        })
        print(f"Login ouvidoria panel response: {response.status_code} - {response.text[:500]}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "access_token" in data
        assert data["user"]["email"] == OUVIDORIA_USER["email"]
    
    def test_ouvidoria_user_cannot_access_empresa_panel(self):
        """Ouvidoria user should NOT be able to login to empresa panel (403)"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": OUVIDORIA_USER["email"],
            "password": OUVIDORIA_USER["password"],
            "panel": "empresa"
        })
        print(f"Ouvidoria trying empresa panel: {response.status_code} - {response.text[:500]}")
        # Should return 403 Forbidden
        assert response.status_code == 403, f"Expected 403, got {response.status_code}: {response.text}"
    
    def test_admin_user_can_access_admin_panel(self):
        """Platform admin should be able to login to admin panel"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": PLATFORM_ADMIN["email"],
            "password": PLATFORM_ADMIN["password"],
            "panel": "admin"
        })
        print(f"Admin login response: {response.status_code} - {response.text[:500]}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "access_token" in data
        assert data["user"]["role"].lower() in ["admin", "superadmin"]


class TestCompanyUserManagement:
    """Test company user CRUD operations"""
    
    @pytest.fixture
    def empresa_token(self):
        """Get auth token for empresa admin"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": EMPRESA_ADMIN["email"],
            "password": EMPRESA_ADMIN["password"],
            "panel": "empresa"
        })
        if response.status_code != 200:
            pytest.skip(f"Could not login as empresa admin: {response.text}")
        return response.json()["access_token"]
    
    @pytest.fixture
    def empresa_id(self, empresa_token):
        """Get empresa_id from current user"""
        response = requests.get(f"{BASE_URL}/api/auth/me", headers={
            "Authorization": f"Bearer {empresa_token}"
        })
        if response.status_code != 200:
            pytest.skip(f"Could not get user info: {response.text}")
        return response.json().get("empresa_id")
    
    def test_list_company_users(self, empresa_token, empresa_id):
        """List all users of a company"""
        if not empresa_id:
            pytest.skip("No empresa_id found for user")
        
        response = requests.get(
            f"{BASE_URL}/api/empresa/{empresa_id}/users",
            headers={"Authorization": f"Bearer {empresa_token}"}
        )
        print(f"List users response: {response.status_code} - {response.text[:500]}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        users = response.json()
        assert isinstance(users, list)
        print(f"Found {len(users)} users in company")
    
    def test_create_rh_user(self, empresa_token, empresa_id):
        """Create a user with role 'rh'"""
        if not empresa_id:
            pytest.skip("No empresa_id found for user")
        
        unique_id = str(uuid.uuid4())[:8]
        test_email = f"test_rh_{unique_id}@empresa-teste.com"
        
        response = requests.post(
            f"{BASE_URL}/api/empresa/{empresa_id}/users",
            headers={"Authorization": f"Bearer {empresa_token}"},
            json={
                "email": test_email,
                "password": "testpass123",
                "name": f"TEST RH User {unique_id}",
                "role": "rh",
                "phone": "(11) 99999-0001"
            }
        )
        print(f"Create RH user response: {response.status_code} - {response.text[:500]}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "user" in data
        assert data["user"]["role"] == "rh"
        assert data["user"]["allowed_panel"] == "empresa"  # RH users access empresa panel
        assert data["user"]["email"] == test_email
        
        # Cleanup - delete the test user
        user_id = data["user"]["id"]
        requests.delete(
            f"{BASE_URL}/api/empresa/{empresa_id}/users/{user_id}",
            headers={"Authorization": f"Bearer {empresa_token}"}
        )
    
    def test_create_ouvidoria_user(self, empresa_token, empresa_id):
        """Create a user with role 'ouvidoria' - should have allowed_panel='ouvidoria'"""
        if not empresa_id:
            pytest.skip("No empresa_id found for user")
        
        unique_id = str(uuid.uuid4())[:8]
        test_email = f"test_ouv_{unique_id}@empresa-teste.com"
        
        response = requests.post(
            f"{BASE_URL}/api/empresa/{empresa_id}/users",
            headers={"Authorization": f"Bearer {empresa_token}"},
            json={
                "email": test_email,
                "password": "testpass123",
                "name": f"TEST Ouvidoria User {unique_id}",
                "role": "ouvidoria",
                "phone": "(11) 99999-0002"
            }
        )
        print(f"Create ouvidoria user response: {response.status_code} - {response.text[:500]}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "user" in data
        assert data["user"]["role"] == "ouvidoria"
        assert data["user"]["allowed_panel"] == "ouvidoria"  # Ouvidoria users access ouvidoria panel
        assert data["user"]["email"] == test_email
        
        # Cleanup - delete the test user
        user_id = data["user"]["id"]
        requests.delete(
            f"{BASE_URL}/api/empresa/{empresa_id}/users/{user_id}",
            headers={"Authorization": f"Bearer {empresa_token}"}
        )
    
    def test_create_admin_empresa_user(self, empresa_token, empresa_id):
        """Create a user with role 'admin_empresa'"""
        if not empresa_id:
            pytest.skip("No empresa_id found for user")
        
        unique_id = str(uuid.uuid4())[:8]
        test_email = f"test_admin_{unique_id}@empresa-teste.com"
        
        response = requests.post(
            f"{BASE_URL}/api/empresa/{empresa_id}/users",
            headers={"Authorization": f"Bearer {empresa_token}"},
            json={
                "email": test_email,
                "password": "testpass123",
                "name": f"TEST Admin Empresa {unique_id}",
                "role": "admin_empresa",
                "phone": "(11) 99999-0003"
            }
        )
        print(f"Create admin_empresa user response: {response.status_code} - {response.text[:500]}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "user" in data
        assert data["user"]["role"] == "admin_empresa"
        assert data["user"]["allowed_panel"] == "empresa"  # Admin empresa users access empresa panel
        
        # Cleanup - delete the test user
        user_id = data["user"]["id"]
        requests.delete(
            f"{BASE_URL}/api/empresa/{empresa_id}/users/{user_id}",
            headers={"Authorization": f"Bearer {empresa_token}"}
        )
    
    def test_reset_password_for_company_user(self, empresa_token, empresa_id):
        """Reset password for a company user"""
        if not empresa_id:
            pytest.skip("No empresa_id found for user")
        
        # First create a test user
        unique_id = str(uuid.uuid4())[:8]
        test_email = f"test_reset_{unique_id}@empresa-teste.com"
        
        create_response = requests.post(
            f"{BASE_URL}/api/empresa/{empresa_id}/users",
            headers={"Authorization": f"Bearer {empresa_token}"},
            json={
                "email": test_email,
                "password": "oldpassword123",
                "name": f"TEST Reset User {unique_id}",
                "role": "rh"
            }
        )
        
        if create_response.status_code != 200:
            pytest.skip(f"Could not create test user: {create_response.text}")
        
        user_id = create_response.json()["user"]["id"]
        
        # Reset password
        reset_response = requests.post(
            f"{BASE_URL}/api/empresa/{empresa_id}/users/{user_id}/reset-password",
            headers={"Authorization": f"Bearer {empresa_token}"}
        )
        print(f"Reset password response: {reset_response.status_code} - {reset_response.text[:500]}")
        assert reset_response.status_code == 200, f"Expected 200, got {reset_response.status_code}: {reset_response.text}"
        
        data = reset_response.json()
        assert "temporary_password" in data
        assert len(data["temporary_password"]) >= 8  # Should be a reasonable length
        
        # Cleanup - delete the test user
        requests.delete(
            f"{BASE_URL}/api/empresa/{empresa_id}/users/{user_id}",
            headers={"Authorization": f"Bearer {empresa_token}"}
        )
    
    def test_invalid_role_rejected(self, empresa_token, empresa_id):
        """Creating user with invalid role should be rejected"""
        if not empresa_id:
            pytest.skip("No empresa_id found for user")
        
        unique_id = str(uuid.uuid4())[:8]
        
        response = requests.post(
            f"{BASE_URL}/api/empresa/{empresa_id}/users",
            headers={"Authorization": f"Bearer {empresa_token}"},
            json={
                "email": f"test_invalid_{unique_id}@empresa-teste.com",
                "password": "testpass123",
                "name": f"TEST Invalid Role {unique_id}",
                "role": "superadmin"  # Invalid role for company user
            }
        )
        print(f"Invalid role response: {response.status_code} - {response.text[:500]}")
        assert response.status_code == 400, f"Expected 400, got {response.status_code}: {response.text}"


class TestOuvidoriaUserPanelAccess:
    """Test that ouvidoria users can ONLY access ouvidoria panel"""
    
    def test_ouvidoria_user_has_correct_allowed_panel(self):
        """Verify ouvidoria user has allowed_panel='ouvidoria'"""
        # Login as ouvidoria user
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": OUVIDORIA_USER["email"],
            "password": OUVIDORIA_USER["password"],
            "panel": "ouvidoria"
        })
        
        if response.status_code != 200:
            pytest.skip(f"Could not login as ouvidoria user: {response.text}")
        
        data = response.json()
        user = data["user"]
        
        print(f"Ouvidoria user data: role={user.get('role')}, allowed_panel={user.get('allowed_panel')}")
        
        # Verify the user has correct panel access
        assert user.get("role") == "ouvidoria" or user.get("allowed_panel") == "ouvidoria", \
            f"Expected ouvidoria role or allowed_panel, got role={user.get('role')}, allowed_panel={user.get('allowed_panel')}"


class TestHealthCheck:
    """Basic health check"""
    
    def test_api_health(self):
        """Verify API is running"""
        response = requests.get(f"{BASE_URL}/api/health")
        print(f"Health check: {response.status_code}")
        assert response.status_code == 200


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
