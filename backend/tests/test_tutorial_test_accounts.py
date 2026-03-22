"""
Test Tutorial Feature and Test Accounts API
Tests for:
1. POST /api/auth/create-test-accounts - Creates test accounts for all roles
2. POST /api/auth/login - Login with test accounts
3. Verify test accounts have is_trial=False (full access)
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test accounts credentials
TEST_ACCOUNTS = [
    {"email": "admin@teste.com", "password": "teste123", "role": "admin"},
    {"email": "empresa@teste.com", "password": "teste123", "role": "empresa"},
    {"email": "contabilidade@teste.com", "password": "teste123", "role": "contabilidade"},
    {"email": "representante@teste.com", "password": "teste123", "role": "representante"},
    {"email": "ouvidoria@teste.com", "password": "teste123", "role": "ouvidoria"},
    {"email": "colaborador@teste.com", "password": "teste123", "role": "colaborador"},
]


class TestCreateTestAccounts:
    """Test the create-test-accounts endpoint"""
    
    def test_create_test_accounts_endpoint(self):
        """POST /api/auth/create-test-accounts should create or return existing accounts"""
        response = requests.post(f"{BASE_URL}/api/auth/create-test-accounts")
        
        assert response.status_code == 200
        data = response.json()
        
        # Should return status (created or already_exists)
        assert "status" in data
        assert data["status"] in ["created", "already_exists"]
        
        # Should return list of accounts
        assert "accounts" in data
        assert len(data["accounts"]) >= 6
        
        # Verify all expected accounts are present
        account_emails = [acc["email"] for acc in data["accounts"]]
        for test_acc in TEST_ACCOUNTS:
            assert test_acc["email"] in account_emails, f"Missing account: {test_acc['email']}"
        
        print(f"✅ Test accounts API returned status: {data['status']}")
        print(f"✅ Found {len(data['accounts'])} accounts")


class TestLoginTestAccounts:
    """Test login with all test accounts"""
    
    @pytest.mark.parametrize("account", TEST_ACCOUNTS)
    def test_login_test_account(self, account):
        """Each test account should be able to login successfully"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": account["email"], "password": account["password"]}
        )
        
        assert response.status_code == 200, f"Login failed for {account['email']}: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert "access_token" in data
        assert "user" in data
        
        user = data["user"]
        
        # Verify user data
        assert user["email"] == account["email"]
        assert user["role"] == account["role"]
        
        # CRITICAL: Verify is_trial is False (full access)
        assert user["is_trial"] == False, f"Account {account['email']} should have is_trial=False"
        
        print(f"✅ Login successful for {account['email']} (role: {account['role']}, is_trial: {user['is_trial']})")
    
    def test_admin_login_has_full_access(self):
        """Admin account should have full access (is_trial=False)"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": "admin@teste.com", "password": "teste123"}
        )
        
        assert response.status_code == 200
        user = response.json()["user"]
        
        assert user["role"] == "admin"
        assert user["is_trial"] == False
        assert user["trial_days_left"] is None
        
        print("✅ Admin has full access (no trial restrictions)")
    
    def test_empresa_login_has_full_access(self):
        """Empresa account should have full access (is_trial=False)"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": "empresa@teste.com", "password": "teste123"}
        )
        
        assert response.status_code == 200
        user = response.json()["user"]
        
        assert user["role"] == "empresa"
        assert user["is_trial"] == False
        assert user["empresa_id"] is not None  # Should have empresa_id
        
        print(f"✅ Empresa has full access, empresa_id: {user['empresa_id']}")
    
    def test_colaborador_login_has_full_access(self):
        """Colaborador account should have full access (is_trial=False)"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": "colaborador@teste.com", "password": "teste123"}
        )
        
        assert response.status_code == 200
        user = response.json()["user"]
        
        assert user["role"] == "colaborador"
        assert user["is_trial"] == False
        assert user["empresa_id"] is not None  # Should have empresa_id
        
        print(f"✅ Colaborador has full access, empresa_id: {user['empresa_id']}")


class TestInvalidLogin:
    """Test invalid login attempts"""
    
    def test_login_wrong_password(self):
        """Login with wrong password should fail"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": "admin@teste.com", "password": "wrongpassword"}
        )
        
        assert response.status_code == 401
        print("✅ Wrong password correctly rejected")
    
    def test_login_nonexistent_user(self):
        """Login with non-existent user should fail"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": "nonexistent@teste.com", "password": "teste123"}
        )
        
        assert response.status_code == 401
        print("✅ Non-existent user correctly rejected")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
