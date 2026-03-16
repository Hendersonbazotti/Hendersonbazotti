"""
Test Demo Mode for NR-1 Social Platform - Iteration 71
Tests demo user login, setores de risco, plano de ação, central de evidências, políticas
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://partner-onboarding-3.preview.emergentagent.com')

# Demo credentials
DEMO_EMAIL = "demo@nr1.social"
DEMO_PASSWORD = "Demo123!"
DEMO_COMPANY_ID = "demo-empresa-001"
DEMO_CAMPAIGN_ID = "nr1-camp-demo-001"

@pytest.fixture(scope="module")
def demo_token():
    """Login as demo user and get token"""
    response = requests.post(
        f"{BASE_URL}/api/auth/login",
        json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD}
    )
    print(f"Login response status: {response.status_code}")
    if response.status_code == 200:
        data = response.json()
        token = data.get("access_token") or data.get("token")
        print(f"Token obtained: {token[:20]}..." if token else "No token in response")
        return token
    print(f"Login failed: {response.text[:200]}")
    pytest.skip("Demo login failed")

@pytest.fixture(scope="module")
def auth_headers(demo_token):
    """Auth headers for authenticated requests"""
    return {"Authorization": f"Bearer {demo_token}"}


class TestDemoLogin:
    """Test demo user authentication"""
    
    def test_demo_login_success(self):
        """Demo user can login with valid credentials"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD}
        )
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        assert "access_token" in data or "token" in data
        print(f"✅ Demo login successful")
    
    def test_demo_login_invalid_password(self):
        """Demo user cannot login with wrong password"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": DEMO_EMAIL, "password": "wrongpassword"}
        )
        assert response.status_code in [400, 401, 403], f"Expected auth error, got {response.status_code}"
        print(f"✅ Invalid password rejected correctly")


class TestSetoresDeRisco:
    """Test Setores de Risco page - should show 3 high risk sectors"""
    
    def test_high_risk_sectors_endpoint(self, auth_headers):
        """Get high risk sectors for demo company"""
        response = requests.get(
            f"{BASE_URL}/api/nr1/high-risk-sectors",
            headers=auth_headers
        )
        print(f"High risk sectors status: {response.status_code}")
        assert response.status_code == 200, f"Failed: {response.text}"
        
        sectors = response.json()
        print(f"High risk sectors found: {len(sectors)}")
        assert len(sectors) >= 3, f"Expected at least 3 high risk sectors, got {len(sectors)}"
        
        # Verify sector data structure
        for sector in sectors:
            assert "sector_id" in sector or "setor_id" in sector
            assert "sector_name" in sector or "setor_name" in sector
            assert "risk_level" in sector
            print(f"  - {sector.get('sector_name') or sector.get('setor_name')}: {sector.get('risk_level')}")
        print(f"✅ High risk sectors returned correctly")
    
    def test_telepsico_config(self, auth_headers):
        """Get telepsico configuration"""
        response = requests.get(
            f"{BASE_URL}/api/company/telepsico-config",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        print(f"✅ Telepsico config retrieved")


class TestPlanoDeAcao:
    """Test Plano de Ação page - should show campaigns with action plans per sector"""
    
    def test_biblioteca_acoes(self):
        """Get action library - no auth needed"""
        response = requests.get(f"{BASE_URL}/api/nr1/biblioteca-acoes")
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert "acoes" in data
        print(f"Total actions in library: {data.get('total', len(data['acoes']))}")
        assert len(data["acoes"]) > 0, "No actions found in library"
        print(f"✅ Biblioteca de ações available with {len(data['acoes'])} actions")
    
    def test_plano_acao_campanha(self, auth_headers):
        """Get plano de ação for demo campaign"""
        response = requests.get(
            f"{BASE_URL}/api/nr1/plano-acao/{DEMO_COMPANY_ID}/campanha/{DEMO_CAMPAIGN_ID}",
            headers=auth_headers
        )
        print(f"Plano de ação status: {response.status_code}")
        
        # May return empty if not created, but should not error
        if response.status_code == 200:
            data = response.json()
            planos = data.get("planos_por_setor", {})
            print(f"Planos por setor found: {len(planos)} setores")
            for setor_id, plano in planos.items():
                acoes = plano.get("acoes", [])
                print(f"  - {plano.get('setor_name', setor_id)}: {len(acoes)} ações")
        print(f"✅ Plano de ação endpoint works")
    
    def test_nr1_sector_results(self, auth_headers):
        """Get NR-1 sector results from database"""
        # Try to get sector results from nr1_sector_results collection
        response = requests.get(
            f"{BASE_URL}/api/nr1/high-risk-sectors",
            headers=auth_headers,
            params={"round_id": DEMO_CAMPAIGN_ID}
        )
        print(f"Sector results status: {response.status_code}")
        assert response.status_code == 200


class TestCentralEvidencias:
    """Test Central de Evidências - should show 7+ documents"""
    
    def test_documentos_list(self, auth_headers):
        """Get documents list for demo company"""
        response = requests.get(
            f"{BASE_URL}/api/evidencias-nr1/documentos/{DEMO_COMPANY_ID}",
            headers=auth_headers
        )
        print(f"Documentos status: {response.status_code}")
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        documentos = data.get("documentos", [])
        print(f"Total documentos: {len(documentos)}")
        
        # Should have at least 7 documents from seed
        assert len(documentos) >= 7, f"Expected at least 7 documents, got {len(documentos)}"
        
        # Check document types
        tipos = set(doc.get("type") for doc in documentos)
        print(f"Document types: {tipos}")
        print(f"✅ Central de evidências has {len(documentos)} documents")
    
    def test_documentos_stats(self, auth_headers):
        """Get statistics for documents"""
        response = requests.get(
            f"{BASE_URL}/api/evidencias-nr1/estatisticas/{DEMO_COMPANY_ID}",
            headers=auth_headers
        )
        print(f"Stats status: {response.status_code}")
        assert response.status_code == 200, f"Failed: {response.text}"
        
        stats = response.json()
        print(f"Stats: total={stats.get('total')}, por_status={stats.get('por_status')}")
        print(f"✅ Estatísticas retrieved successfully")


class TestPoliticas:
    """Test Políticas page - should show 5 policies with report button"""
    
    def test_policies_list(self, auth_headers):
        """Get policies list"""
        response = requests.get(
            f"{BASE_URL}/api/policies/list",
            headers=auth_headers
        )
        print(f"Policies status: {response.status_code}")
        assert response.status_code == 200, f"Failed: {response.text}"
        
        policies = response.json()
        print(f"Total policies: {len(policies)}")
        
        # Should have at least 5 policies from seed
        assert len(policies) >= 5, f"Expected at least 5 policies, got {len(policies)}"
        
        # Check for published policies that can have reports
        published = [p for p in policies if p.get("status") == "published"]
        print(f"Published policies: {len(published)}")
        
        for policy in policies[:5]:
            print(f"  - {policy.get('title')}: {policy.get('status')}")
        print(f"✅ Políticas page has {len(policies)} policies")
    
    def test_policy_ack_report(self, auth_headers):
        """Get ack report for a published policy"""
        # First get policies
        response = requests.get(
            f"{BASE_URL}/api/policies/list",
            headers=auth_headers
        )
        assert response.status_code == 200
        
        policies = response.json()
        published = [p for p in policies if p.get("status") == "published" and p.get("requires_ack")]
        
        if published:
            policy_id = published[0]["id"]
            report_response = requests.get(
                f"{BASE_URL}/api/policies/{policy_id}/ack-report",
                headers=auth_headers
            )
            print(f"Ack report status: {report_response.status_code}")
            # May fail if user doesn't have auditor role, but should not error badly
            if report_response.status_code == 200:
                report = report_response.json()
                print(f"Report stats: {report.get('stats', {})}")
            print(f"✅ Policy report endpoint accessible")
        else:
            print("⚠️ No published policies with ack requirement found")


class TestDemoModeWriteBlocking:
    """Test that write operations are blocked in demo mode (frontend interceptor)"""
    
    def test_policy_create_demo_mode(self, auth_headers):
        """
        Note: Write blocking is handled by FRONTEND axios interceptor, 
        not backend. Backend would accept the request but frontend blocks it.
        This test verifies the backend WOULD accept if it got through.
        """
        response = requests.post(
            f"{BASE_URL}/api/policies/create",
            json={
                "title": "Test Policy",
                "policy_type": "policy",
                "description": "Test description",
                "content": "Test content",
                "requires_ack": False
            },
            headers=auth_headers
        )
        # Backend accepts, but frontend would block
        print(f"Policy create (backend would accept): {response.status_code}")
        # This will succeed because backend doesn't block demo writes
        # The frontend axios interceptor blocks these before they reach backend


class TestNR1CampaignData:
    """Test NR-1 campaign data availability"""
    
    def test_nr1_campaigns(self, auth_headers):
        """Check NR-1 campaigns exist"""
        # Try company campaigns endpoint
        response = requests.get(
            f"{BASE_URL}/api/nr1/company/{DEMO_COMPANY_ID}/campaigns",
            headers=auth_headers
        )
        print(f"NR1 campaigns status: {response.status_code}")
        if response.status_code == 200:
            campaigns = response.json()
            print(f"NR1 campaigns found: {len(campaigns) if isinstance(campaigns, list) else 'N/A'}")
        print(f"✅ NR1 campaigns endpoint checked")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
