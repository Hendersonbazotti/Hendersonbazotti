"""
Test suite for Financeiro (Billing) Bug Fix - Iteration 6
Tests:
1. Billing API - Subscription and Payment endpoints for LAR Cooperativa
2. Admin API - empresas-clientes-detalhado endpoint with num_funcionarios and mensalidade
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
LAR_ADMIN_EMAIL = "admin@lar.ind.br"
LAR_ADMIN_PASSWORD = "Lar@2026"
NR1_ADMIN_EMAIL = "admin@nr1.social"
NR1_ADMIN_PASSWORD = "Admin@2026"

# Expected values from bug fix
EXPECTED_NUM_FUNCIONARIOS = 210
EXPECTED_MENSALIDADE = 8337.0  # 210 * 39.70
EXPECTED_SUBSCRIPTION_AMOUNT = 367.5
EXPECTED_PAYMENT_COUNT = 7


class TestBillingSubscription:
    """Test billing subscription endpoints for LAR Cooperativa"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session with LAR admin auth"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as LAR admin
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": LAR_ADMIN_EMAIL,
            "password": LAR_ADMIN_PASSWORD
        })
        
        if login_response.status_code == 200:
            token = login_response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
            self.token = token
        else:
            pytest.skip(f"LAR admin login failed: {login_response.status_code} - {login_response.text}")
    
    def test_get_subscription_returns_200(self):
        """Test GET /api/billing/subscriptions/empresa/lar-cooperativa-demo returns 200"""
        response = self.session.get(f"{BASE_URL}/api/billing/subscriptions/empresa/lar-cooperativa-demo")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        print(f"✓ Subscription endpoint returns 200")
    
    def test_subscription_has_correct_plan_name(self):
        """Test subscription has plan_name 'Professional - NR-1 + Treinamentos'"""
        response = self.session.get(f"{BASE_URL}/api/billing/subscriptions/empresa/lar-cooperativa-demo")
        assert response.status_code == 200
        
        data = response.json()
        assert data is not None, "Subscription data is None"
        
        plan_name = data.get("plan_name", "")
        # Accept variations of the plan name
        assert "Professional" in plan_name or "NR-1" in plan_name, f"Expected plan with 'Professional' or 'NR-1', got: {plan_name}"
        print(f"✓ Subscription plan_name: {plan_name}")
    
    def test_subscription_has_correct_amount(self):
        """Test subscription amount is 367.5"""
        response = self.session.get(f"{BASE_URL}/api/billing/subscriptions/empresa/lar-cooperativa-demo")
        assert response.status_code == 200
        
        data = response.json()
        assert data is not None, "Subscription data is None"
        
        amount = data.get("amount", 0)
        assert amount == EXPECTED_SUBSCRIPTION_AMOUNT, f"Expected amount {EXPECTED_SUBSCRIPTION_AMOUNT}, got {amount}"
        print(f"✓ Subscription amount: R${amount}")
    
    def test_subscription_status_is_active(self):
        """Test subscription status is 'active'"""
        response = self.session.get(f"{BASE_URL}/api/billing/subscriptions/empresa/lar-cooperativa-demo")
        assert response.status_code == 200
        
        data = response.json()
        assert data is not None, "Subscription data is None"
        
        status = data.get("status", "")
        assert status == "active", f"Expected status 'active', got '{status}'"
        print(f"✓ Subscription status: {status}")


class TestBillingPayments:
    """Test billing payment endpoints for LAR Cooperativa"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session with LAR admin auth"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as LAR admin
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": LAR_ADMIN_EMAIL,
            "password": LAR_ADMIN_PASSWORD
        })
        
        if login_response.status_code == 200:
            token = login_response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
        else:
            pytest.skip(f"LAR admin login failed: {login_response.status_code}")
    
    def test_get_payments_returns_200(self):
        """Test GET /api/billing/payments/empresa/lar-cooperativa-demo returns 200"""
        response = self.session.get(f"{BASE_URL}/api/billing/payments/empresa/lar-cooperativa-demo")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        print(f"✓ Payments endpoint returns 200")
    
    def test_payments_count_is_7(self):
        """Test that there are 7 payment records"""
        response = self.session.get(f"{BASE_URL}/api/billing/payments/empresa/lar-cooperativa-demo")
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list), f"Expected list, got {type(data)}"
        assert len(data) == EXPECTED_PAYMENT_COUNT, f"Expected {EXPECTED_PAYMENT_COUNT} payments, got {len(data)}"
        print(f"✓ Payment count: {len(data)}")
    
    def test_all_payments_are_paid(self):
        """Test that all 7 payments have status 'paid'"""
        response = self.session.get(f"{BASE_URL}/api/billing/payments/empresa/lar-cooperativa-demo")
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list), f"Expected list, got {type(data)}"
        
        paid_count = sum(1 for p in data if p.get("status") == "paid")
        assert paid_count == len(data), f"Expected all {len(data)} payments to be 'paid', but only {paid_count} are paid"
        print(f"✓ All {paid_count} payments have status 'paid'")


class TestAdminEmpresasClientes:
    """Test admin empresas-clientes-detalhado endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session with NR-1 admin auth"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as NR-1 admin
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": NR1_ADMIN_EMAIL,
            "password": NR1_ADMIN_PASSWORD
        })
        
        if login_response.status_code == 200:
            token = login_response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
        else:
            pytest.skip(f"NR-1 admin login failed: {login_response.status_code} - {login_response.text}")
    
    def test_get_empresas_clientes_detalhado_returns_200(self):
        """Test GET /api/admin/empresas-clientes-detalhado returns 200"""
        response = self.session.get(f"{BASE_URL}/api/admin/empresas-clientes-detalhado")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        print(f"✓ Admin empresas-clientes-detalhado returns 200")
    
    def test_lar_has_correct_num_funcionarios(self):
        """Test LAR has num_funcionarios=210"""
        response = self.session.get(f"{BASE_URL}/api/admin/empresas-clientes-detalhado")
        assert response.status_code == 200
        
        data = response.json()
        
        # Search in both lists (sem_indicacao and com_indicacao)
        all_empresas = data.get("empresas_sem_indicacao", []) + data.get("empresas_com_indicacao", [])
        
        lar_empresa = None
        for empresa in all_empresas:
            razao = empresa.get("razao_social", "").lower()
            if "lar" in razao:
                lar_empresa = empresa
                break
        
        assert lar_empresa is not None, "LAR empresa not found in response"
        
        num_func = lar_empresa.get("num_funcionarios", 0)
        assert num_func == EXPECTED_NUM_FUNCIONARIOS, f"Expected num_funcionarios={EXPECTED_NUM_FUNCIONARIOS}, got {num_func}"
        print(f"✓ LAR num_funcionarios: {num_func}")
    
    def test_lar_has_correct_mensalidade(self):
        """Test LAR has mensalidade=8337.0 (210 * 39.70)"""
        response = self.session.get(f"{BASE_URL}/api/admin/empresas-clientes-detalhado")
        assert response.status_code == 200
        
        data = response.json()
        
        # Search in both lists
        all_empresas = data.get("empresas_sem_indicacao", []) + data.get("empresas_com_indicacao", [])
        
        lar_empresa = None
        for empresa in all_empresas:
            razao = empresa.get("razao_social", "").lower()
            if "lar" in razao:
                lar_empresa = empresa
                break
        
        assert lar_empresa is not None, "LAR empresa not found in response"
        
        mensalidade = lar_empresa.get("mensalidade", 0)
        assert mensalidade == EXPECTED_MENSALIDADE, f"Expected mensalidade={EXPECTED_MENSALIDADE}, got {mensalidade}"
        print(f"✓ LAR mensalidade: R${mensalidade}")
    
    def test_stats_show_ativas_with_revenue(self):
        """Test stats section shows at least 1 ativa with revenue"""
        response = self.session.get(f"{BASE_URL}/api/admin/empresas-clientes-detalhado")
        assert response.status_code == 200
        
        data = response.json()
        
        stats_sem = data.get("stats_sem_indicacao", {})
        stats_com = data.get("stats_com_indicacao", {})
        
        total_ativas = stats_sem.get("ativas", 0) + stats_com.get("ativas", 0)
        total_receita = stats_sem.get("receita_ativas", 0) + stats_com.get("receita_ativas", 0)
        
        assert total_ativas >= 1, f"Expected at least 1 ativa, got {total_ativas}"
        assert total_receita >= EXPECTED_MENSALIDADE, f"Expected receita >= {EXPECTED_MENSALIDADE}, got {total_receita}"
        print(f"✓ Stats: {total_ativas} ativas, receita R${total_receita}")


class TestAuthEndpoints:
    """Test authentication endpoints"""
    
    def test_lar_admin_login(self):
        """Test LAR admin can login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": LAR_ADMIN_EMAIL,
            "password": LAR_ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"LAR admin login failed: {response.status_code} - {response.text}"
        
        data = response.json()
        assert "access_token" in data, "No access_token in response"
        print(f"✓ LAR admin login successful")
    
    def test_nr1_admin_login(self):
        """Test NR-1 admin can login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": NR1_ADMIN_EMAIL,
            "password": NR1_ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"NR-1 admin login failed: {response.status_code} - {response.text}"
        
        data = response.json()
        assert "access_token" in data, "No access_token in response"
        print(f"✓ NR-1 admin login successful")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
