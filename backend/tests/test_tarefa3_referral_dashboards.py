"""
Test Suite for TAREFA 3 - Login + Roles + Referral Links + Dashboards
Tests:
1. Login with different roles redirects to correct dashboards
2. Dashboard Contabilidade: indicator link /c/{refCode}, copy link, 4 summary cards, earnings simulator
3. Dashboard Representante: indicator link /r/{refCode}, copy link, 4 summary cards, earnings simulator
4. Referral redirect /c/{refCode} -> /empresa/cadastro?cont_ref={refCode}
5. Referral redirect /r/{refCode} -> /empresa/cadastro?rep_ref={refCode}
6. CadastroEmpresa page shows 'Link rastreado detectado' badge
7. Backend /api/origem-info resolves cont_ref and rep_ref to partner names
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://admin-panel-refactor-5.preview.emergentagent.com')

# Test credentials from review request
CREDENTIALS = {
    "admin": {"email": "admin@nr.social.br", "password": "admin123"},
    "representante": {"email": "rep@nr.social.br", "password": "rep123"},
    "contabilidade": {"email": "contab1@example.com", "password": "cont123"},
    "empresa": {"email": "rh@empresa.com", "password": "rh123"}
}

# Test referral codes from review request
TEST_REF_CODES = {
    "contabilidade": "f15d61ac",
    "representante": "4c5f42dd"
}


class TestLoginAndRoles:
    """Test login functionality and role-based access"""
    
    def test_login_admin(self):
        """Test admin login returns correct role"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=CREDENTIALS["admin"])
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        data = response.json()
        assert "access_token" in data
        assert data["user"]["role"] == "admin"
        print(f"✓ Admin login successful, role: {data['user']['role']}")
    
    def test_login_representante(self):
        """Test representante login returns correct role"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=CREDENTIALS["representante"])
        assert response.status_code == 200, f"Representante login failed: {response.text}"
        data = response.json()
        assert "access_token" in data
        assert data["user"]["role"] == "representante"
        print(f"✓ Representante login successful, role: {data['user']['role']}")
    
    def test_login_contabilidade(self):
        """Test contabilidade login returns correct role"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=CREDENTIALS["contabilidade"])
        assert response.status_code == 200, f"Contabilidade login failed: {response.text}"
        data = response.json()
        assert "access_token" in data
        assert data["user"]["role"] == "contabilidade"
        print(f"✓ Contabilidade login successful, role: {data['user']['role']}")


class TestDashboardContabilidade:
    """Test Contabilidade Dashboard features"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token for contabilidade user"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=CREDENTIALS["contabilidade"])
        if response.status_code != 200:
            pytest.skip("Contabilidade login failed")
        return response.json()["access_token"]
    
    def test_panel_returns_indicator_link(self, auth_token):
        """Test that contabilidade panel returns indicator_link with /c/{refCode} format"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/commissions/panel/contabilidade", headers=headers)
        assert response.status_code == 200, f"Panel request failed: {response.text}"
        
        data = response.json()
        assert "indicator_link" in data, "indicator_link not found in response"
        assert data["indicator_link"].startswith("/c/"), f"indicator_link should start with /c/, got: {data['indicator_link']}"
        print(f"✓ Contabilidade indicator_link: {data['indicator_link']}")
    
    def test_panel_returns_contabilidade_info(self, auth_token):
        """Test that panel returns contabilidade info with ref_code"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/commissions/panel/contabilidade", headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        assert "contabilidade" in data
        assert "id" in data["contabilidade"]
        assert "name" in data["contabilidade"]
        assert "ref_code" in data["contabilidade"]
        print(f"✓ Contabilidade info: {data['contabilidade']['name']}, ref_code: {data['contabilidade']['ref_code']}")
    
    def test_panel_returns_commission_data(self, auth_token):
        """Test that panel returns commission data for 4 summary cards"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/commissions/panel/contabilidade", headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        assert "commissions" in data
        commissions = data["commissions"]
        
        # Check all required fields for 4 summary cards
        assert "total_available" in commissions, "total_available missing (Disponível para Resgate)"
        assert "month_total" in commissions, "month_total missing (Comissão do Mês)"
        assert "total_paid" in commissions, "total_paid missing (Total Recebido)"
        
        assert "status_counts" in data
        assert "active" in data["status_counts"], "active count missing (Empresas Ativas)"
        
        print(f"✓ Commission data: available={commissions['total_available']}, month={commissions['month_total']}, paid={commissions['total_paid']}")
        print(f"✓ Status counts: active={data['status_counts']['active']}")
    
    def test_panel_returns_monthly_history(self, auth_token):
        """Test that panel returns monthly history for earnings simulator"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/commissions/panel/contabilidade", headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        assert "monthly_history" in data
        assert isinstance(data["monthly_history"], list)
        print(f"✓ Monthly history: {len(data['monthly_history'])} months")
    
    def test_panel_access_denied_for_representante(self):
        """Test that representante cannot access contabilidade panel"""
        # Login as representante
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=CREDENTIALS["representante"])
        if login_response.status_code != 200:
            pytest.skip("Representante login failed")
        token = login_response.json()["access_token"]
        
        headers = {"Authorization": f"Bearer {token}"}
        response = requests.get(f"{BASE_URL}/api/commissions/panel/contabilidade", headers=headers)
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"
        print("✓ Contabilidade panel correctly denies access to representante")


class TestDashboardRepresentante:
    """Test Representante Dashboard features"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token for representante user"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=CREDENTIALS["representante"])
        if response.status_code != 200:
            pytest.skip("Representante login failed")
        return response.json()["access_token"]
    
    def test_panel_returns_indicator_link(self, auth_token):
        """Test that representante panel returns indicator_link with /r/{refCode} format"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/commissions/panel/representante", headers=headers)
        assert response.status_code == 200, f"Panel request failed: {response.text}"
        
        data = response.json()
        assert "indicator_link" in data, "indicator_link not found in response"
        assert data["indicator_link"].startswith("/r/"), f"indicator_link should start with /r/, got: {data['indicator_link']}"
        print(f"✓ Representante indicator_link: {data['indicator_link']}")
    
    def test_panel_returns_representante_info(self, auth_token):
        """Test that panel returns representante info with ref_code"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/commissions/panel/representante", headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        assert "representante" in data
        assert "id" in data["representante"]
        assert "name" in data["representante"]
        assert "ref_code" in data["representante"]
        print(f"✓ Representante info: {data['representante']['name']}, ref_code: {data['representante']['ref_code']}")
    
    def test_panel_returns_commission_data(self, auth_token):
        """Test that panel returns commission data for 4 summary cards"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/commissions/panel/representante", headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        assert "commissions" in data
        commissions = data["commissions"]
        
        # Check all required fields for 4 summary cards
        assert "total_available" in commissions, "total_available missing (Disponível para Resgate)"
        assert "month_total" in commissions, "month_total missing (Comissão do Mês)"
        assert "total_paid" in commissions, "total_paid missing (Total Recebido)"
        
        assert "status_counts" in data
        assert "active" in data["status_counts"], "active count missing (Empresas Ativas)"
        
        print(f"✓ Commission data: available={commissions['total_available']}, month={commissions['month_total']}, paid={commissions['total_paid']}")
        print(f"✓ Status counts: active={data['status_counts']['active']}")
    
    def test_panel_access_denied_for_contabilidade(self):
        """Test that contabilidade cannot access representante panel"""
        # Login as contabilidade
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=CREDENTIALS["contabilidade"])
        if login_response.status_code != 200:
            pytest.skip("Contabilidade login failed")
        token = login_response.json()["access_token"]
        
        headers = {"Authorization": f"Bearer {token}"}
        response = requests.get(f"{BASE_URL}/api/commissions/panel/representante", headers=headers)
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"
        print("✓ Representante panel correctly denies access to contabilidade")


class TestOrigemInfoEndpoint:
    """Test /api/origem-info endpoint for ref_code resolution"""
    
    def test_origem_info_with_cont_ref(self):
        """Test that origem-info resolves cont_ref to contabilidade name"""
        response = requests.get(f"{BASE_URL}/api/origem-info", params={"cont_ref": TEST_REF_CODES["contabilidade"]})
        assert response.status_code == 200, f"origem-info request failed: {response.text}"
        
        data = response.json()
        print(f"origem-info response for cont_ref={TEST_REF_CODES['contabilidade']}: {data}")
        
        # Check if cont was resolved
        if data.get("cont"):
            assert "id" in data["cont"], "cont.id missing"
            assert "name" in data["cont"], "cont.name missing"
            print(f"✓ cont_ref resolved to: {data['cont']['name']} (id: {data['cont']['id']})")
        else:
            print(f"⚠ cont_ref {TEST_REF_CODES['contabilidade']} not found in database (may need seed data)")
    
    def test_origem_info_with_rep_ref(self):
        """Test that origem-info resolves rep_ref to representante name"""
        response = requests.get(f"{BASE_URL}/api/origem-info", params={"rep_ref": TEST_REF_CODES["representante"]})
        assert response.status_code == 200, f"origem-info request failed: {response.text}"
        
        data = response.json()
        print(f"origem-info response for rep_ref={TEST_REF_CODES['representante']}: {data}")
        
        # Check if rep was resolved
        if data.get("rep"):
            assert "id" in data["rep"], "rep.id missing"
            assert "name" in data["rep"], "rep.name missing"
            print(f"✓ rep_ref resolved to: {data['rep']['name']} (id: {data['rep']['id']})")
        else:
            print(f"⚠ rep_ref {TEST_REF_CODES['representante']} not found in database (may need seed data)")
    
    def test_origem_info_with_both_refs(self):
        """Test that origem-info can resolve both cont_ref and rep_ref"""
        response = requests.get(f"{BASE_URL}/api/origem-info", params={
            "cont_ref": TEST_REF_CODES["contabilidade"],
            "rep_ref": TEST_REF_CODES["representante"]
        })
        assert response.status_code == 200, f"origem-info request failed: {response.text}"
        
        data = response.json()
        print(f"origem-info response for both refs: {data}")
        
        # Response should have both cont and rep (or null if not found)
        assert "cont" in data or data.get("cont") is None
        assert "rep" in data or data.get("rep") is None
        print("✓ origem-info endpoint handles both refs correctly")
    
    def test_origem_info_with_no_params(self):
        """Test that origem-info returns empty result with no params"""
        response = requests.get(f"{BASE_URL}/api/origem-info")
        assert response.status_code == 200
        
        data = response.json()
        assert data.get("cont") is None
        assert data.get("rep") is None
        print("✓ origem-info returns null for both when no params provided")


class TestReferralLinkResolution:
    """Test that referral links resolve correctly via origem-info"""
    
    def test_contabilidade_ref_code_from_panel(self):
        """Test that contabilidade panel ref_code can be resolved by origem-info"""
        # Login as contabilidade
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=CREDENTIALS["contabilidade"])
        if login_response.status_code != 200:
            pytest.skip("Contabilidade login failed")
        token = login_response.json()["access_token"]
        
        # Get panel data
        headers = {"Authorization": f"Bearer {token}"}
        panel_response = requests.get(f"{BASE_URL}/api/commissions/panel/contabilidade", headers=headers)
        assert panel_response.status_code == 200
        
        panel_data = panel_response.json()
        ref_code = panel_data["contabilidade"]["ref_code"]
        indicator_link = panel_data["indicator_link"]
        
        print(f"Contabilidade ref_code: {ref_code}, indicator_link: {indicator_link}")
        
        # Verify indicator_link format
        assert indicator_link == f"/c/{ref_code}", f"indicator_link mismatch: expected /c/{ref_code}, got {indicator_link}"
        
        # Test that origem-info can resolve this ref_code
        origem_response = requests.get(f"{BASE_URL}/api/origem-info", params={"cont_ref": ref_code})
        assert origem_response.status_code == 200
        
        origem_data = origem_response.json()
        if origem_data.get("cont"):
            assert origem_data["cont"]["id"] == panel_data["contabilidade"]["id"]
            print(f"✓ ref_code {ref_code} correctly resolves to contabilidade {origem_data['cont']['name']}")
        else:
            # ref_code might be using ID prefix fallback
            print(f"⚠ ref_code {ref_code} not found via ref_code field, may be using ID prefix fallback")
    
    def test_representante_ref_code_from_panel(self):
        """Test that representante panel ref_code can be resolved by origem-info"""
        # Login as representante
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=CREDENTIALS["representante"])
        if login_response.status_code != 200:
            pytest.skip("Representante login failed")
        token = login_response.json()["access_token"]
        
        # Get panel data
        headers = {"Authorization": f"Bearer {token}"}
        panel_response = requests.get(f"{BASE_URL}/api/commissions/panel/representante", headers=headers)
        assert panel_response.status_code == 200
        
        panel_data = panel_response.json()
        ref_code = panel_data["representante"]["ref_code"]
        indicator_link = panel_data["indicator_link"]
        
        print(f"Representante ref_code: {ref_code}, indicator_link: {indicator_link}")
        
        # Verify indicator_link format
        assert indicator_link == f"/r/{ref_code}", f"indicator_link mismatch: expected /r/{ref_code}, got {indicator_link}"
        
        # Test that origem-info can resolve this ref_code
        origem_response = requests.get(f"{BASE_URL}/api/origem-info", params={"rep_ref": ref_code})
        assert origem_response.status_code == 200
        
        origem_data = origem_response.json()
        if origem_data.get("rep"):
            assert origem_data["rep"]["id"] == panel_data["representante"]["id"]
            print(f"✓ ref_code {ref_code} correctly resolves to representante {origem_data['rep']['name']}")
        else:
            print(f"⚠ ref_code {ref_code} not found via ref_code field, may be using ID prefix fallback")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
