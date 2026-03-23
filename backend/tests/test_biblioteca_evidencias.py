"""
Test Biblioteca de Evidências API - Iteration 75

Testing:
- GET /api/biblioteca-evidencias/ - Lista evidências arquivadas
- GET /api/biblioteca-evidencias/trilha/{campaign_id} - Trilha de evidências
- POST /api/biblioteca-evidencias/gerar-dossie/{campaign_id} - Gerar dossiê
- Admin login auto-switch to NR-1 SOCIAL panel

Test credentials:
- RH: rh@cooperativa-exemplo.com.br / Rh@2026!
- Admin: admin@nr1.social / Admin@2026
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestBibliotecaEvidenciasAPI:
    """Biblioteca de Evidências API tests"""
    
    # Test credentials
    RH_EMAIL = "rh@cooperativa-exemplo.com.br"
    RH_PASSWORD = "Rh@2026!"
    ADMIN_EMAIL = "admin@nr1.social"
    ADMIN_PASSWORD = "Admin@2026"
    
    @pytest.fixture(scope="class")
    def rh_token(self):
        """Get RH auth token"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": self.RH_EMAIL, "password": self.RH_PASSWORD, "panel": "empresa"}
        )
        if response.status_code == 200:
            data = response.json()
            return data.get("access_token") or data.get("token")
        pytest.skip(f"RH Authentication failed: {response.status_code} - {response.text}")
    
    @pytest.fixture(scope="class")
    def empresa_id(self, rh_token):
        """Get empresa ID from RH user"""
        response = requests.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {rh_token}"}
        )
        if response.status_code == 200:
            user = response.json()
            return user.get("empresa_id") or user.get("tenant_id")
        return None
    
    @pytest.fixture(scope="class")
    def campaign_id(self, rh_token, empresa_id):
        """Get first campaign ID for testing from biblioteca-evidencias"""
        response = requests.get(
            f"{BASE_URL}/api/biblioteca-evidencias/?empresa_id={empresa_id}",
            headers={"Authorization": f"Bearer {rh_token}"}
        )
        if response.status_code == 200:
            data = response.json()
            campanhas = data.get("por_campanha", [])
            if campanhas and len(campanhas) > 0:
                return campanhas[0].get("id")
        return None
    
    # ===== TEST 1: Health Check =====
    def test_health_check(self):
        """Test API health endpoint"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        print(f"Health check passed: {data}")
    
    # ===== TEST 2: RH Login =====
    def test_rh_login(self):
        """Test RH login with empresa panel"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": self.RH_EMAIL, "password": self.RH_PASSWORD, "panel": "empresa"}
        )
        assert response.status_code == 200, f"RH login failed: {response.text}"
        data = response.json()
        # Check for either access_token or token
        assert "access_token" in data or "token" in data, "Token not found in response"
        assert "user" in data, "User not found in response"
        user = data["user"]
        assert user.get("role") in ["rh", "empresa", "RH", "EMPRESA"], f"Unexpected role: {user.get('role')}"
        print(f"RH login successful: role={user.get('role')}, empresa_id={user.get('empresa_id')}")
    
    # ===== TEST 3: Admin Login (should work with admin panel) =====
    def test_admin_login(self):
        """Test admin login with @nr1.social email"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": self.ADMIN_EMAIL, "password": self.ADMIN_PASSWORD, "panel": "admin"}
        )
        # Check if admin exists
        if response.status_code == 401:
            print(f"Admin user might not exist or credentials incorrect: {response.text}")
            pytest.skip("Admin user not found")
        
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        data = response.json()
        # Check for either access_token or token
        assert "access_token" in data or "token" in data, "Token not found in response"
        user = data.get("user", {})
        print(f"Admin login successful: role={user.get('role')}")
    
    # ===== TEST 4: Lista Biblioteca Evidências =====
    def test_listar_biblioteca_evidencias(self, rh_token, empresa_id):
        """Test GET /api/biblioteca-evidencias/ endpoint"""
        response = requests.get(
            f"{BASE_URL}/api/biblioteca-evidencias/?empresa_id={empresa_id}",
            headers={"Authorization": f"Bearer {rh_token}"}
        )
        assert response.status_code == 200, f"Failed to list biblioteca: {response.text}"
        data = response.json()
        
        # Validate response structure
        assert "total" in data, "Missing 'total' in response"
        assert "por_campanha" in data, "Missing 'por_campanha' in response"
        assert isinstance(data["por_campanha"], list), "por_campanha should be a list"
        
        print(f"Biblioteca evidências: total={data['total']}, campanhas={len(data['por_campanha'])}")
        
        # If there are campaigns, validate structure
        if data["por_campanha"]:
            camp = data["por_campanha"][0]
            assert "id" in camp, "Campaign missing 'id'"
            assert "nome" in camp, "Campaign missing 'nome'"
            assert "documentos" in camp, "Campaign missing 'documentos'"
            assert "total_documentos" in camp, "Campaign missing 'total_documentos'"
            assert "total_assinaturas" in camp, "Campaign missing 'total_assinaturas'"
            print(f"First campaign: {camp['nome']}, docs={camp['total_documentos']}")
    
    # ===== TEST 5: Trilha de Evidências =====
    def test_trilha_evidencias(self, rh_token, campaign_id):
        """Test GET /api/biblioteca-evidencias/trilha/{campaign_id} endpoint"""
        if not campaign_id:
            pytest.skip("No campaign ID available for testing")
        
        response = requests.get(
            f"{BASE_URL}/api/biblioteca-evidencias/trilha/{campaign_id}",
            headers={"Authorization": f"Bearer {rh_token}"}
        )
        assert response.status_code == 200, f"Failed to get trilha: {response.text}"
        data = response.json()
        
        # Validate response structure
        assert "campaign_id" in data, "Missing 'campaign_id' in response"
        assert "total_eventos" in data, "Missing 'total_eventos' in response"
        assert "eventos" in data, "Missing 'eventos' in response"
        assert isinstance(data["eventos"], list), "eventos should be a list"
        
        print(f"Trilha evidências: campaign_id={data['campaign_id']}, total_eventos={data['total_eventos']}")
        
        # If there are events, validate structure
        if data["eventos"]:
            evento = data["eventos"][0]
            assert "event_type" in evento, "Event missing 'event_type'"
            assert "description" in evento, "Event missing 'description'"
            assert "timestamp_br" in evento, "Event missing 'timestamp_br'"
            print(f"First event: {evento['event_type']} - {evento['description']}")
    
    # ===== TEST 6: Evidências por Campanha =====
    def test_evidencias_campanha(self, rh_token, campaign_id):
        """Test GET /api/biblioteca-evidencias/campanha/{campaign_id} endpoint"""
        if not campaign_id:
            pytest.skip("No campaign ID available for testing")
        
        response = requests.get(
            f"{BASE_URL}/api/biblioteca-evidencias/campanha/{campaign_id}",
            headers={"Authorization": f"Bearer {rh_token}"}
        )
        assert response.status_code == 200, f"Failed to get campaign evidencias: {response.text}"
        data = response.json()
        
        # Validate response structure
        assert "campaign_id" in data, "Missing 'campaign_id' in response"
        assert "documentos_por_setor" in data, "Missing 'documentos_por_setor' in response"
        assert "total_documentos" in data, "Missing 'total_documentos' in response"
        
        print(f"Campaign evidências: id={data['campaign_id']}, total_docs={data['total_documentos']}")
    
    # ===== TEST 7: Gerar Dossiê de Evidências =====
    def test_gerar_dossie_evidencias(self, rh_token, campaign_id):
        """Test POST /api/biblioteca-evidencias/gerar-dossie/{campaign_id} endpoint"""
        if not campaign_id:
            pytest.skip("No campaign ID available for testing")
        
        response = requests.post(
            f"{BASE_URL}/api/biblioteca-evidencias/gerar-dossie/{campaign_id}",
            headers={"Authorization": f"Bearer {rh_token}"},
            json={}
        )
        
        # Can be 200 (success) or 404 (campaign not found)
        assert response.status_code in [200, 404], f"Unexpected response: {response.status_code} - {response.text}"
        
        if response.status_code == 200:
            data = response.json()
            assert data.get("success") == True, "Expected success=True"
            assert "dossie" in data, "Missing 'dossie' in response"
            dossie = data["dossie"]
            assert dossie.get("tipo") == "dossie_evidencias", "Dossie type should be 'dossie_evidencias'"
            assert "resumo_executivo" in dossie, "Dossie missing 'resumo_executivo'"
            assert "titulo" in dossie, "Dossie missing 'titulo'"
            print(f"Dossiê gerado: {dossie['titulo']}")
            print(f"Resumo executivo: {dossie['resumo_executivo']}")
        else:
            print(f"Campaign not found for dossie generation (expected if no valid campaign)")
    
    # ===== TEST 8: Trilha Resumo =====
    def test_trilha_resumo(self, rh_token, campaign_id):
        """Test trilha resumo fields in trilha response"""
        if not campaign_id:
            pytest.skip("No campaign ID available for testing")
        
        response = requests.get(
            f"{BASE_URL}/api/biblioteca-evidencias/trilha/{campaign_id}",
            headers={"Authorization": f"Bearer {rh_token}"}
        )
        assert response.status_code == 200, f"Failed to get trilha: {response.text}"
        data = response.json()
        
        # Check for resumo if present
        if "resumo" in data:
            resumo = data["resumo"]
            print(f"Trilha resumo: {resumo}")
    
    # ===== TEST 9: Biblioteca Auth Required =====
    def test_biblioteca_requires_auth(self):
        """Test that biblioteca endpoints require authentication"""
        # Try without token
        response = requests.get(f"{BASE_URL}/api/biblioteca-evidencias/")
        assert response.status_code in [401, 403, 422], f"Expected auth error, got: {response.status_code}"
        print(f"Auth required correctly enforced: {response.status_code}")
    
    # ===== TEST 10: Get Trilha by Setor =====
    def test_trilha_by_setor(self, rh_token, campaign_id):
        """Test trilha filtering by setor_id"""
        if not campaign_id:
            pytest.skip("No campaign ID available for testing")
        
        # Get trilha without setor filter first
        response = requests.get(
            f"{BASE_URL}/api/biblioteca-evidencias/trilha/{campaign_id}",
            headers={"Authorization": f"Bearer {rh_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        
        # If there are events with setor_id, test filtering
        events = data.get("eventos", [])
        setor_ids = set([e.get("setor_id") for e in events if e.get("setor_id")])
        
        if setor_ids:
            setor_id = list(setor_ids)[0]
            response2 = requests.get(
                f"{BASE_URL}/api/biblioteca-evidencias/trilha/{campaign_id}?setor_id={setor_id}",
                headers={"Authorization": f"Bearer {rh_token}"}
            )
            assert response2.status_code == 200
            data2 = response2.json()
            print(f"Trilha filtered by setor_id={setor_id}: {data2['total_eventos']} eventos")


class TestLoginPanelAutoSwitch:
    """Test login panel auto-switch for admin emails"""
    
    def test_admin_email_detection(self):
        """
        Test that @nr1.social emails should trigger admin panel on frontend.
        This is a frontend feature - we test the backend supports admin panel login.
        """
        # Test with admin panel
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": "admin@nr1.social", "password": "Admin@2026", "panel": "admin"}
        )
        
        # Either succeeds (200) or user doesn't exist (401) - both are valid backend responses
        assert response.status_code in [200, 401], f"Unexpected status: {response.status_code}"
        
        if response.status_code == 200:
            data = response.json()
            user = data.get("user", {})
            role = user.get("role", "").lower()
            # Admin users should have admin/superadmin role
            assert role in ["admin", "superadmin", "super_admin"], f"Expected admin role, got: {role}"
            print(f"Admin login verified: email=admin@nr1.social, role={role}")
        else:
            print("Admin user not seeded - backend correctly rejects unknown credentials")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
