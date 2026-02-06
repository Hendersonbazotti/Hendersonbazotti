"""
Test suite for Asaas Integration (ETAPA 7)
Tests: Asaas config endpoints, financial page integration, manual mode fallback
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@nr.social.br"
ADMIN_PASSWORD = "admin123"
EMPRESA_ID = "36079c4d-e490-4234-bcef-c4bd7d659543"


class TestAsaasConfig:
    """Tests for Asaas configuration endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - get admin token"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        if response.status_code == 200:
            token = response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
            self.token = token
        else:
            pytest.skip(f"Admin login failed: {response.status_code}")
    
    def test_get_asaas_config_status(self):
        """GET /api/asaas/config - should return config status"""
        response = self.session.get(f"{BASE_URL}/api/asaas/config")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        # Should have 'configured' field
        assert "configured" in data, "Response should have 'configured' field"
        assert isinstance(data["configured"], bool), "'configured' should be boolean"
        
        print(f"Asaas config status: configured={data['configured']}")
        
        # If configured, should have environment and webhook_token
        if data["configured"]:
            assert "environment" in data, "Configured response should have 'environment'"
            assert "webhook_token" in data, "Configured response should have 'webhook_token'"
            print(f"Environment: {data.get('environment')}")
    
    def test_post_asaas_config_validation(self):
        """POST /api/asaas/config - should validate input"""
        # Test with empty API key
        response = self.session.post(f"{BASE_URL}/api/asaas/config", json={
            "api_key": "",
            "environment": "sandbox"
        })
        
        # Should either reject empty key or accept it (depends on implementation)
        # We're testing the endpoint works
        assert response.status_code in [200, 400, 422], f"Unexpected status: {response.status_code}"
        print(f"Empty API key response: {response.status_code}")
    
    def test_post_asaas_config_with_valid_data(self):
        """POST /api/asaas/config - should save config with valid data"""
        # Test with a fake API key (won't work with real Asaas but tests the endpoint)
        response = self.session.post(f"{BASE_URL}/api/asaas/config", json={
            "api_key": "$aact_test_key_12345",
            "environment": "sandbox"
        })
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        # Response has message, environment, and webhook_token
        assert "webhook_token" in data, "Should return webhook_token"
        assert "message" in data or "environment" in data, "Should have message or environment"
        
        print(f"Config saved successfully. Webhook token: {data.get('webhook_token')}")
    
    def test_delete_asaas_config(self):
        """DELETE /api/asaas/config - should deactivate integration"""
        response = self.session.delete(f"{BASE_URL}/api/asaas/config")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "message" in data, "Response should have 'message' field"
        
        print(f"Delete response: {data.get('message')}")
        
        # Verify config is now not configured
        verify_response = self.session.get(f"{BASE_URL}/api/asaas/config")
        assert verify_response.status_code == 200
        verify_data = verify_response.json()
        assert verify_data["configured"] == False, "Should be not configured after delete"
        
        print("Verified: Asaas integration is now deactivated")


class TestFinancialPageIntegration:
    """Tests for financial page with Asaas integration"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - get admin token"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        if response.status_code == 200:
            token = response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
        else:
            pytest.skip(f"Admin login failed: {response.status_code}")
    
    def test_get_empresa_exists(self):
        """GET /api/empresas/{id} - verify test empresa exists"""
        response = self.session.get(f"{BASE_URL}/api/empresas/{EMPRESA_ID}")
        
        assert response.status_code == 200, f"Empresa not found: {response.status_code}"
        
        data = response.json()
        assert "id" in data, "Response should have 'id'"
        assert "name" in data, "Response should have 'name'"
        
        print(f"Empresa found: {data.get('name')}")
    
    def test_get_subscription_for_empresa(self):
        """GET /api/subscriptions/empresa/{id} - get subscription status"""
        response = self.session.get(f"{BASE_URL}/api/subscriptions/empresa/{EMPRESA_ID}")
        
        # Can be 200 (has subscription) or null response (no subscription)
        assert response.status_code == 200, f"Unexpected status: {response.status_code}"
        
        data = response.json()
        if data:
            print(f"Subscription found: plan={data.get('plan_name')}, status={data.get('status')}")
            assert "company_id" in data, "Subscription should have 'company_id'"
            assert "status" in data, "Subscription should have 'status'"
        else:
            print("No subscription found for this empresa")
    
    def test_get_payments_for_empresa(self):
        """GET /api/payments/empresa/{id} - get payment history"""
        response = self.session.get(f"{BASE_URL}/api/payments/empresa/{EMPRESA_ID}")
        
        assert response.status_code == 200, f"Unexpected status: {response.status_code}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        
        print(f"Found {len(data)} payments for empresa")
        
        if len(data) > 0:
            payment = data[0]
            assert "id" in payment, "Payment should have 'id'"
            assert "status" in payment, "Payment should have 'status'"
            assert "amount" in payment, "Payment should have 'amount'"
    
    def test_get_billing_events(self):
        """GET /api/billing/events/{id} - get billing event history"""
        response = self.session.get(f"{BASE_URL}/api/billing/events/{EMPRESA_ID}")
        
        assert response.status_code == 200, f"Unexpected status: {response.status_code}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        
        print(f"Found {len(data)} billing events")


class TestAsaasChargeGeneration:
    """Tests for Asaas charge generation (requires configured Asaas)"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - get admin token"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        if response.status_code == 200:
            token = response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
        else:
            pytest.skip(f"Admin login failed: {response.status_code}")
    
    def test_generate_charge_without_config(self):
        """POST /api/asaas/generate-charge/{id} - should fail without config"""
        # First ensure Asaas is not configured
        self.session.delete(f"{BASE_URL}/api/asaas/config")
        
        # Try to generate charge
        response = self.session.post(f"{BASE_URL}/api/asaas/generate-charge/fake-payment-id")
        
        # Should return 400 because Asaas is not configured
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        
        data = response.json()
        assert "detail" in data, "Error response should have 'detail'"
        print(f"Expected error: {data.get('detail')}")
    
    def test_get_payment_details(self):
        """GET /api/asaas/payment-details/{id} - get payment details"""
        # First get a payment ID
        payments_response = self.session.get(f"{BASE_URL}/api/payments/empresa/{EMPRESA_ID}")
        
        if payments_response.status_code == 200:
            payments = payments_response.json()
            if len(payments) > 0:
                payment_id = payments[0]["id"]
                
                response = self.session.get(f"{BASE_URL}/api/asaas/payment-details/{payment_id}")
                
                assert response.status_code == 200, f"Unexpected status: {response.status_code}"
                
                data = response.json()
                assert "has_asaas" in data, "Response should have 'has_asaas'"
                print(f"Payment details: has_asaas={data.get('has_asaas')}")
            else:
                print("No payments to test payment details")
        else:
            print("Could not get payments to test payment details")


class TestWebhookEndpoint:
    """Tests for Asaas webhook endpoint"""
    
    def test_webhook_with_invalid_token(self):
        """POST /api/webhooks/asaas/{token} - should reject invalid token"""
        session = requests.Session()
        session.headers.update({"Content-Type": "application/json"})
        
        response = session.post(
            f"{BASE_URL}/api/webhooks/asaas/invalid-token-12345",
            json={
                "event": "PAYMENT_CONFIRMED",
                "payment": {"id": "test"}
            }
        )
        
        # Should return 401 or 403 for invalid token
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print("Webhook correctly rejects invalid token")


class TestManualModeOperations:
    """Tests for manual mode operations (when Asaas is not configured)"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - get admin token and ensure Asaas is not configured"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        if response.status_code == 200:
            token = response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
            
            # Ensure Asaas is not configured for manual mode tests
            self.session.delete(f"{BASE_URL}/api/asaas/config")
        else:
            pytest.skip(f"Admin login failed: {response.status_code}")
    
    def test_manual_mode_config_status(self):
        """Verify system shows not configured status"""
        response = self.session.get(f"{BASE_URL}/api/asaas/config")
        
        assert response.status_code == 200
        data = response.json()
        assert data["configured"] == False, "Should be in manual mode (not configured)"
        
        print("System is in manual mode (Asaas not configured)")
    
    def test_subscription_creation_in_manual_mode(self):
        """Test subscription can be created in manual mode"""
        # Create a test empresa first
        empresa_response = self.session.post(f"{BASE_URL}/api/empresas", json={
            "name": "TEST_Manual_Mode_Empresa",
            "cnpj": "99.999.999/0001-99",
            "city": "São Paulo",
            "state": "SP",
            "employees_count": "1-10",
            "sectors": ["Administrativo"],
            "shifts": ["Comercial"]
        })
        
        if empresa_response.status_code == 200:
            empresa = empresa_response.json()
            empresa_id = empresa["id"]
            
            # Create subscription
            sub_response = self.session.post(f"{BASE_URL}/api/subscriptions", json={
                "company_id": empresa_id,
                "plan_name": "Portal NR-1 + Treinamentos",
                "amount": 299.00,
                "due_day": 10
            })
            
            assert sub_response.status_code == 200, f"Subscription creation failed: {sub_response.status_code}"
            
            sub_data = sub_response.json()
            assert sub_data["company_id"] == empresa_id
            assert sub_data["status"] == "active"
            
            print(f"Subscription created in manual mode: {sub_data['id']}")
        else:
            print(f"Could not create test empresa: {empresa_response.status_code}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
