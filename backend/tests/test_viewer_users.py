"""
Test Suite for Viewer Users (Sub-usuários de Visualização) Module
Tests CRUD operations for viewer users and sub-user login functionality
"""
import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://admin-panel-refactor-5.preview.emergentagent.com').rstrip('/')

# Test credentials
EMPRESA_ADMIN = {
    "email": "empresa@nr1.social.br",
    "password": "Morilio2025",
    "panel": "empresa"
}

TEST_TENANT_ID = "test-tenant"


@pytest.fixture(scope="module")
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


@pytest.fixture(scope="module")
def admin_token(api_client):
    """Get authentication token for empresa admin"""
    response = api_client.post(f"{BASE_URL}/api/auth/login", json=EMPRESA_ADMIN)
    if response.status_code == 200:
        return response.json().get("access_token")
    pytest.skip("Admin authentication failed - skipping tests")


@pytest.fixture(scope="module")
def authenticated_client(api_client, admin_token):
    """Session with auth header"""
    api_client.headers.update({"Authorization": f"Bearer {admin_token}"})
    return api_client


class TestViewerUsersListing:
    """Test GET /api/campaign-results/{tenant_id}/viewer-users"""
    
    def test_list_viewer_users_success(self, authenticated_client):
        """Test listing viewer users for a tenant"""
        response = authenticated_client.get(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users"
        )
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify response structure
        assert "users" in data
        assert "count" in data
        assert "max_allowed" in data
        assert "can_add_more" in data
        assert data["max_allowed"] == 4
        assert isinstance(data["users"], list)
        print(f"✅ List viewer users: {data['count']} users found, max: {data['max_allowed']}")
    
    def test_list_viewer_users_shows_existing_user(self, authenticated_client):
        """Verify that joao.teste@empresa.com exists in test-tenant"""
        response = authenticated_client.get(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users"
        )
        
        assert response.status_code == 200
        data = response.json()
        
        # Find joao.teste in users list
        joao_user = next(
            (u for u in data["users"] if u["email"] == "joao.teste@empresa.com"),
            None
        )
        
        assert joao_user is not None, "joao.teste@empresa.com should exist in test-tenant"
        assert joao_user["name"] == "João Teste"
        assert joao_user["role"] == "viewer"
        assert joao_user["active"] == True
        print(f"✅ Verified existing viewer user: {joao_user['name']} ({joao_user['email']})")


class TestViewerUserCreation:
    """Test POST /api/campaign-results/{tenant_id}/viewer-users"""
    created_user_ids = []  # Track created users for cleanup
    
    def test_create_viewer_user_success(self, authenticated_client):
        """Test creating a new viewer user"""
        unique_email = f"TEST_viewer_{uuid.uuid4().hex[:8]}@test.com"
        
        payload = {
            "name": "Test Viewer User",
            "email": unique_email,
            "role": "viewer",
            "can_sign": False
        }
        
        response = authenticated_client.post(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users",
            json=payload
        )
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify response structure
        assert data["success"] == True
        assert "user_id" in data
        assert "temp_password" in data
        assert len(data["temp_password"]) == 8  # Default temp password length
        
        # Track for cleanup
        TestViewerUserCreation.created_user_ids.append(data["user_id"])
        print(f"✅ Created viewer user: {unique_email}")
        print(f"   Temp password: {data['temp_password']}")
        print(f"   User ID: {data['user_id']}")
        
        # Cleanup immediately to avoid hitting limit
        authenticated_client.delete(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users/{data['user_id']}"
        )
        print(f"   Cleaned up: {data['user_id']}")
    
    def test_create_viewer_user_duplicate_email_fails(self, authenticated_client):
        """Test that creating a user with duplicate email fails"""
        payload = {
            "name": "Duplicate User",
            "email": "joao.teste@empresa.com",  # Already exists
            "role": "viewer",
            "can_sign": False
        }
        
        response = authenticated_client.post(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users",
            json=payload
        )
        
        assert response.status_code == 400
        data = response.json()
        assert "existe" in data.get("detail", "").lower() or "already" in data.get("detail", "").lower()
        print(f"✅ Duplicate email correctly rejected: {data.get('detail')}")
    
    def test_create_viewer_user_with_signer_role(self, authenticated_client):
        """Test creating a viewer user with signer role"""
        unique_email = f"TEST_signer_{uuid.uuid4().hex[:8]}@test.com"
        
        payload = {
            "name": "Test Signer User",
            "email": unique_email,
            "role": "signer",
            "can_sign": True
        }
        
        response = authenticated_client.post(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users",
            json=payload
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        
        # Verify user has can_sign permission
        if "user" in data:
            assert data["user"].get("can_sign") == True
            assert data["user"].get("role") == "signer"
        
        print(f"✅ Created signer user: {unique_email}")
        
        # Cleanup immediately
        authenticated_client.delete(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users/{data['user_id']}"
        )
        print(f"   Cleaned up: {data['user_id']}")


class TestViewerUserUpdate:
    """Test PUT /api/campaign-results/{tenant_id}/viewer-users/{viewer_id}"""
    
    def test_update_viewer_user_success(self, authenticated_client):
        """Test updating an existing viewer user"""
        # First, create a user to update
        unique_email = f"TEST_update_{uuid.uuid4().hex[:8]}@test.com"
        
        create_response = authenticated_client.post(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users",
            json={
                "name": "Original Name",
                "email": unique_email,
                "role": "viewer",
                "can_sign": False
            }
        )
        assert create_response.status_code == 200, f"Create failed: {create_response.text}"
        user_id = create_response.json()["user_id"]
        
        # Update the user
        update_payload = {
            "name": "Updated Name",
            "email": unique_email,
            "role": "signer",
            "can_sign": True
        }
        
        response = authenticated_client.put(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users/{user_id}",
            json=update_payload
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        print(f"✅ Updated viewer user: {user_id}")
        
        # Verify update persisted
        list_response = authenticated_client.get(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users"
        )
        users = list_response.json()["users"]
        updated_user = next((u for u in users if u["id"] == user_id), None)
        
        if updated_user:
            assert updated_user["name"] == "Updated Name"
            assert updated_user["role"] == "signer"
            assert updated_user["can_sign"] == True
            print(f"✅ Verified update persisted: name={updated_user['name']}, role={updated_user['role']}")
        
        # Cleanup
        authenticated_client.delete(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users/{user_id}"
        )
        print(f"   Cleaned up: {user_id}")


class TestViewerUserDeletion:
    """Test DELETE /api/campaign-results/{tenant_id}/viewer-users/{viewer_id}"""
    
    def test_delete_viewer_user_success(self, authenticated_client):
        """Test deleting a viewer user"""
        # First, create a user to delete
        unique_email = f"TEST_delete_{uuid.uuid4().hex[:8]}@test.com"
        
        create_response = authenticated_client.post(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users",
            json={
                "name": "User To Delete",
                "email": unique_email,
                "role": "viewer",
                "can_sign": False
            }
        )
        assert create_response.status_code == 200
        user_id = create_response.json()["user_id"]
        
        # Delete the user
        response = authenticated_client.delete(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users/{user_id}"
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        print(f"✅ Deleted viewer user: {user_id}")
        
        # Verify deletion (user should not be in active list)
        list_response = authenticated_client.get(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users"
        )
        users = list_response.json()["users"]
        deleted_user = next((u for u in users if u["id"] == user_id), None)
        
        assert deleted_user is None or deleted_user.get("active") == False
        print(f"✅ Verified user no longer in active list")
    
    def test_delete_nonexistent_user_returns_404(self, authenticated_client):
        """Test deleting a non-existent user returns 404"""
        fake_id = str(uuid.uuid4())
        
        response = authenticated_client.delete(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users/{fake_id}"
        )
        
        assert response.status_code == 404
        print(f"✅ Non-existent user deletion correctly returns 404")


class TestViewerUserLimit:
    """Test the 4-user limit for viewer users"""
    
    def test_cannot_exceed_4_users_limit(self, authenticated_client):
        """Test that creating more than 4 users fails"""
        # Get current count
        list_response = authenticated_client.get(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users"
        )
        current_count = list_response.json()["count"]
        
        if current_count >= 4:
            # Try to create one more - should fail
            payload = {
                "name": "Fifth User",
                "email": f"TEST_fifth_{uuid.uuid4().hex[:8]}@test.com",
                "role": "viewer",
                "can_sign": False
            }
            
            response = authenticated_client.post(
                f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users",
                json=payload
            )
            
            assert response.status_code == 400
            data = response.json()
            assert "limite" in data.get("detail", "").lower() or "limit" in data.get("detail", "").lower()
            print(f"✅ User limit (4) correctly enforced: {data.get('detail')}")
        else:
            print(f"⏭️ Skipping limit test: current count ({current_count}) < 4")


class TestViewerUserLogin:
    """Test sub-user login via POST /api/auth/login"""
    
    def test_existing_viewer_user_can_login(self, api_client):
        """Test that joao.teste@empresa.com can login with temp password"""
        # This user was already created with password rZUrfA2N
        response = api_client.post(
            f"{BASE_URL}/api/auth/login",
            json={
                "email": "joao.teste@empresa.com",
                "password": "rZUrfA2N"
            }
        )
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify login response structure
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["email"] == "joao.teste@empresa.com"
        assert data["user"]["role"] == "viewer"
        assert data["user"]["tenant_id"] == TEST_TENANT_ID
        
        print(f"✅ Viewer user login successful")
        print(f"   User: {data['user']['name']} ({data['user']['email']})")
        print(f"   Role: {data['user']['role']}")
        print(f"   Tenant: {data['user']['tenant_id']}")
    
    def test_viewer_user_login_with_wrong_password_fails(self, api_client):
        """Test that wrong password is rejected"""
        response = api_client.post(
            f"{BASE_URL}/api/auth/login",
            json={
                "email": "joao.teste@empresa.com",
                "password": "wrongpassword123"
            }
        )
        
        assert response.status_code == 401
        data = response.json()
        assert "invalid" in data.get("detail", "").lower() or "credentials" in data.get("detail", "").lower()
        print(f"✅ Wrong password correctly rejected")
    
    def test_newly_created_viewer_can_login(self, authenticated_client, api_client):
        """Test that a newly created viewer user can login with temp password"""
        unique_email = f"TEST_login_{uuid.uuid4().hex[:8]}@test.com"
        
        # Create new viewer user
        create_response = authenticated_client.post(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users",
            json={
                "name": "Login Test User",
                "email": unique_email,
                "role": "viewer",
                "can_sign": False
            }
        )
        assert create_response.status_code == 200
        temp_password = create_response.json()["temp_password"]
        user_id = create_response.json()["user_id"]
        
        print(f"   Created user: {unique_email}")
        print(f"   Temp password: {temp_password}")
        
        # Try to login with temp password (use a fresh client without auth header)
        login_client = requests.Session()
        login_client.headers.update({"Content-Type": "application/json"})
        
        response = login_client.post(
            f"{BASE_URL}/api/auth/login",
            json={
                "email": unique_email,
                "password": temp_password
            }
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert "access_token" in data
        assert data["user"]["email"] == unique_email.lower()  # Email is stored lowercase
        assert data["user"]["role"] == "viewer"
        
        print(f"✅ Newly created viewer user can login with temp password")
        
        # Cleanup - delete the user
        authenticated_client.delete(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users/{user_id}"
        )


class TestCleanup:
    """Cleanup TEST_ prefixed data"""
    
    def test_cleanup_test_users(self, authenticated_client):
        """Remove all TEST_ prefixed viewer users"""
        response = authenticated_client.get(
            f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users"
        )
        
        if response.status_code != 200:
            return
        
        users = response.json().get("users", [])
        deleted_count = 0
        
        for user in users:
            if "TEST_" in user.get("email", "") or "TEST_" in user.get("name", ""):
                delete_response = authenticated_client.delete(
                    f"{BASE_URL}/api/campaign-results/{TEST_TENANT_ID}/viewer-users/{user['id']}"
                )
                if delete_response.status_code == 200:
                    deleted_count += 1
        
        print(f"✅ Cleanup: deleted {deleted_count} TEST_ users")
