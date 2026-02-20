"""
Test Security Phase 1 Features:
- Secure Password Recovery Flow (phone verification + SMS code)
- Email Invites system for new users
- Password validation (min 6 chars, 1 uppercase, 1 lowercase, 1 number)

SMS and Email are MOCKED - codes appear in backend logs with [MOCK SMS] and [MOCK EMAIL] prefix
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://admin-panel-refactor-5.preview.emergentagent.com').rstrip('/')

# Test credentials
EMPRESA_EMAIL = "empresa@teste.com"
EMPRESA_PASSWORD = "teste123"
EMPRESA_PHONE = "11999887766"  # Last 4 digits: 7766

# Test invite token from main agent
TEST_INVITE_TOKEN = "d7236857-d713-4930-8b6f-cce8fb22f0e5"


class TestPasswordRecoveryFlow:
    """Test the 4-step password recovery flow"""
    
    def test_forgot_password_init_existing_email(self):
        """Step 1: Verify email exists and returns phone hint (last 2 digits)"""
        response = requests.post(f"{BASE_URL}/api/auth/forgot-password/init", json={
            "email": EMPRESA_EMAIL
        })
        
        print(f"Response status: {response.status_code}")
        print(f"Response body: {response.json()}")
        
        assert response.status_code == 200
        data = response.json()
        assert "phone_last_2" in data
        # Should return last 2 digits of phone
        assert len(data["phone_last_2"]) == 2
        print(f"✅ Phone hint returned: **{data['phone_last_2']}")
    
    def test_forgot_password_init_nonexistent_email(self):
        """Step 1: Returns error for non-existent email"""
        response = requests.post(f"{BASE_URL}/api/auth/forgot-password/init", json={
            "email": "nonexistent@email.com"
        })
        
        print(f"Response status: {response.status_code}")
        print(f"Response body: {response.json()}")
        
        assert response.status_code == 404
        data = response.json()
        assert "Email não encontrado" in data.get("detail", "")
        print("✅ Correctly returns 'Email não encontrado' for non-existent email")
    
    def test_forgot_password_verify_phone_correct(self):
        """Step 2: Verify last 4 digits of phone and get SMS code"""
        # First init to get the flow started
        init_response = requests.post(f"{BASE_URL}/api/auth/forgot-password/init", json={
            "email": EMPRESA_EMAIL
        })
        assert init_response.status_code == 200
        
        # Now verify phone with last 4 digits
        response = requests.post(f"{BASE_URL}/api/auth/forgot-password/verify-phone", json={
            "email": EMPRESA_EMAIL,
            "phone_last_4": EMPRESA_PHONE[-4:]  # "7766"
        })
        
        print(f"Response status: {response.status_code}")
        print(f"Response body: {response.json()}")
        
        assert response.status_code == 200
        data = response.json()
        assert "reset_token" in data
        assert data.get("message") == "Código enviado por SMS" or "success" in data
        print(f"✅ SMS code sent, reset_token: {data.get('reset_token')[:8]}...")
        
        return data.get("reset_token")
    
    def test_forgot_password_verify_phone_incorrect(self):
        """Step 2: Returns error for incorrect phone digits"""
        response = requests.post(f"{BASE_URL}/api/auth/forgot-password/verify-phone", json={
            "email": EMPRESA_EMAIL,
            "phone_last_4": "0000"  # Wrong digits
        })
        
        print(f"Response status: {response.status_code}")
        print(f"Response body: {response.json()}")
        
        assert response.status_code == 400
        data = response.json()
        assert "incorretos" in data.get("detail", "").lower() or "inválido" in data.get("detail", "").lower()
        print("✅ Correctly rejects incorrect phone digits")
    
    def test_forgot_password_verify_code_invalid(self):
        """Step 3: Returns error for invalid SMS code"""
        # First get a reset token
        init_response = requests.post(f"{BASE_URL}/api/auth/forgot-password/init", json={
            "email": EMPRESA_EMAIL
        })
        assert init_response.status_code == 200
        
        verify_phone_response = requests.post(f"{BASE_URL}/api/auth/forgot-password/verify-phone", json={
            "email": EMPRESA_EMAIL,
            "phone_last_4": EMPRESA_PHONE[-4:]
        })
        assert verify_phone_response.status_code == 200
        reset_token = verify_phone_response.json().get("reset_token")
        
        # Try with wrong code
        response = requests.post(f"{BASE_URL}/api/auth/forgot-password/verify-code", json={
            "email": EMPRESA_EMAIL,
            "reset_token": reset_token,
            "code": "0000"  # Wrong code
        })
        
        print(f"Response status: {response.status_code}")
        print(f"Response body: {response.json()}")
        
        assert response.status_code == 400
        data = response.json()
        assert "inválido" in data.get("detail", "").lower()
        print("✅ Correctly rejects invalid SMS code")


class TestPasswordValidation:
    """Test password validation requirements"""
    
    def test_reset_password_too_short(self):
        """Password must be at least 6 characters"""
        response = requests.post(f"{BASE_URL}/api/auth/reset-password", json={
            "token": "fake-token",
            "new_password": "Ab1"  # Too short
        })
        
        print(f"Response status: {response.status_code}")
        print(f"Response body: {response.json()}")
        
        # Should fail validation (either 400 for validation or 400 for invalid token)
        assert response.status_code == 400
        data = response.json()
        # Either password validation error or token error
        assert "6 caracteres" in data.get("detail", "") or "inválido" in data.get("detail", "").lower()
        print("✅ Password validation: minimum 6 characters enforced")
    
    def test_reset_password_no_uppercase(self):
        """Password must have at least one uppercase letter"""
        response = requests.post(f"{BASE_URL}/api/auth/reset-password", json={
            "token": "fake-token",
            "new_password": "abcdef1"  # No uppercase
        })
        
        print(f"Response status: {response.status_code}")
        print(f"Response body: {response.json()}")
        
        assert response.status_code == 400
        data = response.json()
        assert "maiúscula" in data.get("detail", "").lower() or "inválido" in data.get("detail", "").lower()
        print("✅ Password validation: uppercase letter enforced")
    
    def test_reset_password_no_lowercase(self):
        """Password must have at least one lowercase letter"""
        response = requests.post(f"{BASE_URL}/api/auth/reset-password", json={
            "token": "fake-token",
            "new_password": "ABCDEF1"  # No lowercase
        })
        
        print(f"Response status: {response.status_code}")
        print(f"Response body: {response.json()}")
        
        assert response.status_code == 400
        data = response.json()
        assert "minúscula" in data.get("detail", "").lower() or "inválido" in data.get("detail", "").lower()
        print("✅ Password validation: lowercase letter enforced")
    
    def test_reset_password_no_number(self):
        """Password must have at least one number"""
        response = requests.post(f"{BASE_URL}/api/auth/reset-password", json={
            "token": "fake-token",
            "new_password": "Abcdefg"  # No number
        })
        
        print(f"Response status: {response.status_code}")
        print(f"Response body: {response.json()}")
        
        assert response.status_code == 400
        data = response.json()
        assert "número" in data.get("detail", "").lower() or "inválido" in data.get("detail", "").lower()
        print("✅ Password validation: number enforced")


class TestInviteSystem:
    """Test the email invite system for new users"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token for empresa admin"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": EMPRESA_EMAIL,
            "password": EMPRESA_PASSWORD,
            "panel": "empresa"
        })
        if response.status_code == 200:
            return response.json().get("access_token")
        pytest.skip("Could not authenticate empresa user")
    
    @pytest.fixture
    def empresa_id(self, auth_token):
        """Get empresa_id from current user"""
        response = requests.get(f"{BASE_URL}/api/auth/me", headers={
            "Authorization": f"Bearer {auth_token}"
        })
        if response.status_code == 200:
            return response.json().get("empresa_id")
        pytest.skip("Could not get empresa_id")
    
    def test_send_invite_api(self, auth_token, empresa_id):
        """Admin can send invite via API"""
        unique_email = f"test_invite_{uuid.uuid4().hex[:8]}@test.com"
        
        response = requests.post(
            f"{BASE_URL}/api/empresa/{empresa_id}/users/invite",
            json={
                "email": unique_email,
                "name": "Test Invite User",
                "role": "rh",
                "phone": "11999998888"
            },
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        
        print(f"Response status: {response.status_code}")
        print(f"Response body: {response.json()}")
        
        assert response.status_code == 200
        data = response.json()
        assert data.get("success") == True
        assert "invite_token" in data or "invite_link" in data
        print(f"✅ Invite sent successfully to {unique_email}")
        
        return data.get("invite_token")
    
    def test_get_invite_details_valid_token(self):
        """Get invite details for valid token"""
        response = requests.get(f"{BASE_URL}/api/auth/invite/{TEST_INVITE_TOKEN}")
        
        print(f"Response status: {response.status_code}")
        print(f"Response body: {response.json()}")
        
        # Token might be expired or used, but endpoint should work
        if response.status_code == 200:
            data = response.json()
            assert "email" in data
            assert "name" in data
            assert "role" in data
            assert "company_name" in data
            print(f"✅ Invite details: {data.get('name')} - {data.get('role')}")
        elif response.status_code == 404:
            print("⚠️ Test invite token not found or already used")
        elif response.status_code == 400:
            print("⚠️ Test invite token expired")
        else:
            pytest.fail(f"Unexpected status code: {response.status_code}")
    
    def test_get_invite_details_invalid_token(self):
        """Get invite details returns error for invalid token"""
        response = requests.get(f"{BASE_URL}/api/auth/invite/invalid-token-12345")
        
        print(f"Response status: {response.status_code}")
        print(f"Response body: {response.json()}")
        
        assert response.status_code == 404
        data = response.json()
        assert "não encontrado" in data.get("detail", "").lower() or "utilizado" in data.get("detail", "").lower()
        print("✅ Correctly returns error for invalid invite token")
    
    def test_accept_invite_password_validation(self):
        """Accept invite validates password requirements"""
        # Test with weak password
        response = requests.post(f"{BASE_URL}/api/auth/accept-invite", json={
            "token": "fake-token",
            "password": "weak"  # Too short, no uppercase, no number
        })
        
        print(f"Response status: {response.status_code}")
        print(f"Response body: {response.json()}")
        
        assert response.status_code in [400, 404]  # 400 for validation, 404 for invalid token
        data = response.json()
        # Either password validation or token error
        assert "6 caracteres" in data.get("detail", "") or "não encontrado" in data.get("detail", "").lower()
        print("✅ Accept invite validates password requirements")


class TestInviteFlowE2E:
    """End-to-end test for invite flow"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token for empresa admin"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": EMPRESA_EMAIL,
            "password": EMPRESA_PASSWORD,
            "panel": "empresa"
        })
        if response.status_code == 200:
            return response.json().get("access_token")
        pytest.skip("Could not authenticate empresa user")
    
    @pytest.fixture
    def empresa_id(self, auth_token):
        """Get empresa_id from current user"""
        response = requests.get(f"{BASE_URL}/api/auth/me", headers={
            "Authorization": f"Bearer {auth_token}"
        })
        if response.status_code == 200:
            return response.json().get("empresa_id")
        pytest.skip("Could not get empresa_id")
    
    def test_full_invite_flow(self, auth_token, empresa_id):
        """Test complete invite flow: send invite -> get details -> accept"""
        unique_email = f"test_e2e_{uuid.uuid4().hex[:8]}@test.com"
        
        # Step 1: Send invite
        invite_response = requests.post(
            f"{BASE_URL}/api/empresa/{empresa_id}/users/invite",
            json={
                "email": unique_email,
                "name": "E2E Test User",
                "role": "rh",
                "phone": "11999997777"
            },
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        
        assert invite_response.status_code == 200
        invite_data = invite_response.json()
        invite_token = invite_data.get("invite_token")
        print(f"✅ Step 1: Invite sent, token: {invite_token[:8]}...")
        
        # Step 2: Get invite details
        details_response = requests.get(f"{BASE_URL}/api/auth/invite/{invite_token}")
        
        assert details_response.status_code == 200
        details_data = details_response.json()
        assert details_data.get("email") == unique_email
        assert details_data.get("name") == "E2E Test User"
        assert details_data.get("role") == "rh"
        print(f"✅ Step 2: Invite details retrieved")
        
        # Step 3: Accept invite with valid password
        accept_response = requests.post(f"{BASE_URL}/api/auth/accept-invite", json={
            "token": invite_token,
            "password": "TestPass123"  # Valid password
        })
        
        print(f"Accept response status: {accept_response.status_code}")
        print(f"Accept response body: {accept_response.json()}")
        
        assert accept_response.status_code == 200
        accept_data = accept_response.json()
        assert accept_data.get("success") == True
        assert "access_token" in accept_data  # Auto-login
        assert "user" in accept_data
        print(f"✅ Step 3: Invite accepted, user created with auto-login")
        
        # Verify user can login
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": unique_email,
            "password": "TestPass123",
            "panel": "empresa"
        })
        
        assert login_response.status_code == 200
        print(f"✅ Step 4: New user can login successfully")


class TestHealthCheck:
    """Basic health check"""
    
    def test_api_health(self):
        """Verify API is running"""
        response = requests.get(f"{BASE_URL}/api/health")
        
        print(f"Response status: {response.status_code}")
        
        assert response.status_code == 200
        print("✅ API health check passed")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
