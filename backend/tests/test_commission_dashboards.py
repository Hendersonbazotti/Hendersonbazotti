"""
Test Commission Dashboards - Representante and Contabilidade
Tests for:
- Login flows for representante and contabilidade
- Commission panel endpoints
- Payout requests
- Bank data management
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
REP_CREDENTIALS = {"email": "rep@nr.social.br", "password": "rep123"}
CONT_CREDENTIALS = {"email": "contab1@example.com", "password": "cont123"}
ADMIN_CREDENTIALS = {"email": "admin@nr.social.br", "password": "admin123"}


class TestAuthenticationFlows:
    """Test login flows for different user types"""
    
    def test_representante_login_success(self):
        """Test representante can login successfully"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=REP_CREDENTIALS)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "access_token" in data, "Response should contain access_token"
        assert "user" in data, "Response should contain user"
        assert data["user"]["role"] == "representante", f"Expected role 'representante', got {data['user']['role']}"
        assert data["user"]["email"] == REP_CREDENTIALS["email"]
        print(f"✓ Representante login successful: {data['user']['name']}")
    
    def test_contabilidade_login_success(self):
        """Test contabilidade can login successfully"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=CONT_CREDENTIALS)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "access_token" in data, "Response should contain access_token"
        assert "user" in data, "Response should contain user"
        assert data["user"]["role"] == "contabilidade", f"Expected role 'contabilidade', got {data['user']['role']}"
        assert data["user"]["email"] == CONT_CREDENTIALS["email"]
        print(f"✓ Contabilidade login successful: {data['user']['name']}")
    
    def test_admin_login_success(self):
        """Test admin can login successfully"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=ADMIN_CREDENTIALS)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "access_token" in data
        assert data["user"]["role"] == "admin"
        print(f"✓ Admin login successful: {data['user']['name']}")
    
    def test_invalid_credentials_rejected(self):
        """Test invalid credentials are rejected"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "invalid@test.com",
            "password": "wrongpassword"
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Invalid credentials correctly rejected")


class TestRepresentantePanel:
    """Test representante commission panel endpoints"""
    
    @pytest.fixture
    def rep_token(self):
        """Get representante auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=REP_CREDENTIALS)
        if response.status_code != 200:
            pytest.skip("Representante login failed")
        return response.json()["access_token"]
    
    def test_get_commission_panel(self, rep_token):
        """Test GET /api/commissions/panel/representante returns correct data"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        response = requests.get(f"{BASE_URL}/api/commissions/panel/representante", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Validate response structure
        assert "representante" in data, "Response should contain representante info"
        assert "empresas" in data, "Response should contain empresas list"
        assert "status_counts" in data, "Response should contain status_counts"
        assert "payments" in data, "Response should contain payments info"
        assert "commissions" in data, "Response should contain commissions info"
        assert "monthly_history" in data, "Response should contain monthly_history"
        
        # Validate representante data
        rep = data["representante"]
        assert "id" in rep, "Representante should have id"
        assert "name" in rep, "Representante should have name"
        assert "email" in rep, "Representante should have email"
        
        # Validate commissions structure
        comms = data["commissions"]
        assert "total_available" in comms, "Commissions should have total_available"
        assert "total_paid" in comms, "Commissions should have total_paid"
        assert "total_requested" in comms, "Commissions should have total_requested"
        assert "month_total" in comms, "Commissions should have month_total"
        
        # Validate status_counts structure
        status = data["status_counts"]
        assert "active" in status, "Status counts should have active"
        assert "overdue" in status, "Status counts should have overdue"
        assert "blocked" in status, "Status counts should have blocked"
        
        print(f"✓ Representante panel loaded: {len(data['empresas'])} empresas, R$ {comms['total_available']:.2f} available")
    
    def test_panel_forbidden_for_non_representante(self):
        """Test panel is forbidden for non-representante users"""
        # Login as contabilidade
        response = requests.post(f"{BASE_URL}/api/auth/login", json=CONT_CREDENTIALS)
        token = response.json()["access_token"]
        
        headers = {"Authorization": f"Bearer {token}"}
        response = requests.get(f"{BASE_URL}/api/commissions/panel/representante", headers=headers)
        
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"
        print("✓ Representante panel correctly forbidden for contabilidade")


class TestContabilidadePanel:
    """Test contabilidade commission panel endpoints"""
    
    @pytest.fixture
    def cont_token(self):
        """Get contabilidade auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=CONT_CREDENTIALS)
        if response.status_code != 200:
            pytest.skip("Contabilidade login failed")
        return response.json()["access_token"]
    
    def test_get_commission_panel(self, cont_token):
        """Test GET /api/commissions/panel/contabilidade returns correct data"""
        headers = {"Authorization": f"Bearer {cont_token}"}
        response = requests.get(f"{BASE_URL}/api/commissions/panel/contabilidade", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Validate response structure
        assert "contabilidade" in data, "Response should contain contabilidade info"
        assert "empresas" in data, "Response should contain empresas list"
        assert "status_counts" in data, "Response should contain status_counts"
        assert "payments" in data, "Response should contain payments info"
        assert "commissions" in data, "Response should contain commissions info"
        assert "monthly_history" in data, "Response should contain monthly_history"
        assert "indicator_link" in data, "Response should contain indicator_link"
        
        # Validate contabilidade data
        cont = data["contabilidade"]
        assert "id" in cont, "Contabilidade should have id"
        assert "name" in cont, "Contabilidade should have name"
        assert "email" in cont, "Contabilidade should have email"
        
        # Validate commissions structure
        comms = data["commissions"]
        assert "total_available" in comms, "Commissions should have total_available"
        assert "total_paid" in comms, "Commissions should have total_paid"
        assert "total_requested" in comms, "Commissions should have total_requested"
        assert "month_total" in comms, "Commissions should have month_total"
        assert "telemedicina_bonus" in comms, "Commissions should have telemedicina_bonus"
        
        # Validate indicator_link format
        assert data["indicator_link"].startswith("/empresa/cadastro?cont_id="), "Indicator link should have correct format"
        
        print(f"✓ Contabilidade panel loaded: {len(data['empresas'])} empresas, R$ {comms['total_available']:.2f} available")
        print(f"  Indicator link: {data['indicator_link']}")
    
    def test_panel_forbidden_for_non_contabilidade(self):
        """Test panel is forbidden for non-contabilidade users"""
        # Login as representante
        response = requests.post(f"{BASE_URL}/api/auth/login", json=REP_CREDENTIALS)
        token = response.json()["access_token"]
        
        headers = {"Authorization": f"Bearer {token}"}
        response = requests.get(f"{BASE_URL}/api/commissions/panel/contabilidade", headers=headers)
        
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"
        print("✓ Contabilidade panel correctly forbidden for representante")


class TestPayoutRequests:
    """Test payout request endpoints"""
    
    @pytest.fixture
    def rep_token(self):
        """Get representante auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=REP_CREDENTIALS)
        if response.status_code != 200:
            pytest.skip("Representante login failed")
        return response.json()["access_token"]
    
    @pytest.fixture
    def cont_token(self):
        """Get contabilidade auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=CONT_CREDENTIALS)
        if response.status_code != 200:
            pytest.skip("Contabilidade login failed")
        return response.json()["access_token"]
    
    def test_get_my_payout_requests_representante(self, rep_token):
        """Test GET /api/payouts/my-requests for representante"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        response = requests.get(f"{BASE_URL}/api/payouts/my-requests", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        
        # If there are payouts, validate structure
        if len(data) > 0:
            payout = data[0]
            assert "id" in payout, "Payout should have id"
            assert "amount_requested" in payout, "Payout should have amount_requested"
            assert "status" in payout, "Payout should have status"
            assert "created_at" in payout, "Payout should have created_at"
        
        print(f"✓ Representante payout requests: {len(data)} requests found")
    
    def test_get_my_payout_requests_contabilidade(self, cont_token):
        """Test GET /api/payouts/my-requests for contabilidade"""
        headers = {"Authorization": f"Bearer {cont_token}"}
        response = requests.get(f"{BASE_URL}/api/payouts/my-requests", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        
        print(f"✓ Contabilidade payout requests: {len(data)} requests found")


class TestBankData:
    """Test bank data endpoints"""
    
    @pytest.fixture
    def rep_token(self):
        """Get representante auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=REP_CREDENTIALS)
        if response.status_code != 200:
            pytest.skip("Representante login failed")
        return response.json()["access_token"]
    
    @pytest.fixture
    def cont_token(self):
        """Get contabilidade auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=CONT_CREDENTIALS)
        if response.status_code != 200:
            pytest.skip("Contabilidade login failed")
        return response.json()["access_token"]
    
    def test_get_bank_data_representante(self, rep_token):
        """Test GET /api/users/bank-data for representante"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        response = requests.get(f"{BASE_URL}/api/users/bank-data", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "bank_data" in data, "Response should contain bank_data key"
        
        # bank_data can be None if not set
        if data["bank_data"]:
            bank = data["bank_data"]
            assert "bank_name" in bank, "Bank data should have bank_name"
            assert "agency" in bank, "Bank data should have agency"
            assert "account" in bank, "Bank data should have account"
        
        print(f"✓ Representante bank data retrieved: {data['bank_data'] is not None}")
    
    def test_get_bank_data_contabilidade(self, cont_token):
        """Test GET /api/users/bank-data for contabilidade"""
        headers = {"Authorization": f"Bearer {cont_token}"}
        response = requests.get(f"{BASE_URL}/api/users/bank-data", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "bank_data" in data, "Response should contain bank_data key"
        
        print(f"✓ Contabilidade bank data retrieved: {data['bank_data'] is not None}")
    
    def test_update_bank_data_representante(self, rep_token):
        """Test PUT /api/users/bank-data for representante"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        
        bank_data = {
            "bank_name": "TEST_Banco do Brasil",
            "agency": "1234",
            "account": "56789-0",
            "account_type": "corrente",
            "pix_key": "test@test.com",
            "pix_type": "email"
        }
        
        response = requests.put(f"{BASE_URL}/api/users/bank-data", headers=headers, json=bank_data)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        # Verify data was saved by fetching it
        get_response = requests.get(f"{BASE_URL}/api/users/bank-data", headers=headers)
        assert get_response.status_code == 200
        
        saved_data = get_response.json()["bank_data"]
        assert saved_data is not None, "Bank data should be saved"
        assert saved_data["bank_name"] == bank_data["bank_name"], "Bank name should match"
        assert saved_data["agency"] == bank_data["agency"], "Agency should match"
        assert saved_data["account"] == bank_data["account"], "Account should match"
        
        print(f"✓ Representante bank data updated and verified")
    
    def test_update_bank_data_contabilidade(self, cont_token):
        """Test PUT /api/users/bank-data for contabilidade"""
        headers = {"Authorization": f"Bearer {cont_token}"}
        
        bank_data = {
            "bank_name": "TEST_Itaú",
            "agency": "4321",
            "account": "98765-4",
            "account_type": "poupanca",
            "pix_key": "12345678901",
            "pix_type": "cpf"
        }
        
        response = requests.put(f"{BASE_URL}/api/users/bank-data", headers=headers, json=bank_data)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        # Verify data was saved
        get_response = requests.get(f"{BASE_URL}/api/users/bank-data", headers=headers)
        assert get_response.status_code == 200
        
        saved_data = get_response.json()["bank_data"]
        assert saved_data is not None, "Bank data should be saved"
        assert saved_data["bank_name"] == bank_data["bank_name"], "Bank name should match"
        
        print(f"✓ Contabilidade bank data updated and verified")


class TestAuthMe:
    """Test /api/auth/me endpoint"""
    
    def test_auth_me_representante(self):
        """Test /api/auth/me returns correct user for representante"""
        # Login
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=REP_CREDENTIALS)
        assert login_response.status_code == 200
        token = login_response.json()["access_token"]
        
        # Get current user
        headers = {"Authorization": f"Bearer {token}"}
        response = requests.get(f"{BASE_URL}/api/auth/me", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data["email"] == REP_CREDENTIALS["email"]
        assert data["role"] == "representante"
        
        print(f"✓ Auth/me returns correct representante user")
    
    def test_auth_me_contabilidade(self):
        """Test /api/auth/me returns correct user for contabilidade"""
        # Login
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=CONT_CREDENTIALS)
        assert login_response.status_code == 200
        token = login_response.json()["access_token"]
        
        # Get current user
        headers = {"Authorization": f"Bearer {token}"}
        response = requests.get(f"{BASE_URL}/api/auth/me", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data["email"] == CONT_CREDENTIALS["email"]
        assert data["role"] == "contabilidade"
        
        print(f"✓ Auth/me returns correct contabilidade user")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
