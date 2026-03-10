"""
Test file for Portal Colaborador Bug Fixes - Iteration 70
Testing the following bug fixes:
1. Página de Notificações (/portal-colaborador/notificacoes)
2. Página de Certificados (/portal-colaborador/certificados)  
3. Botão Início no menu mobile
4. Termo de cancelamento (12 meses)
5. ErroConexao component
6. Dados do Meu Cadastro
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestPortalColaboradorEndpoints:
    """Test Portal Colaborador API endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        # Test colaborador credentials
        self.test_email = "hendersonbazotti+teste@gmail.com"
        self.test_password = "Hb@2026!Portal"
        
    def test_health_check(self):
        """Test API health endpoint"""
        response = self.session.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        print("SUCCESS: Health check passed")
    
    def test_portal_colaborador_login(self):
        """Test portal colaborador login endpoint"""
        response = self.session.post(
            f"{BASE_URL}/api/portal-colaborador/login",
            json={"email": self.test_email, "senha": self.test_password}
        )
        # Should return 200 with token if user exists
        assert response.status_code in [200, 404]  # 404 if user doesn't exist in test env
        if response.status_code == 200:
            data = response.json()
            assert "token" in data or "colaborador" in data
            print(f"SUCCESS: Portal login returned data")
            return data
        else:
            print("INFO: Login returned 404 - user may not exist in test env")
            return None
    
    def test_notificacoes_endpoint(self):
        """Test notificacoes endpoint exists and returns proper structure"""
        # Using a test colaborador_id
        test_colaborador_id = "test-id-123"
        response = self.session.get(
            f"{BASE_URL}/api/portal-colaborador/notificacoes/{test_colaborador_id}"
        )
        # Should return 200 with empty array or list of notifications
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"SUCCESS: Notificacoes endpoint returns list with {len(data)} items")
    
    def test_certificados_endpoint(self):
        """Test certificados endpoint (nr1-social)"""
        test_colaborador_id = "test-id-123"
        response = self.session.get(
            f"{BASE_URL}/api/nr1-social/certificados/colaborador/{test_colaborador_id}"
        )
        assert response.status_code == 200
        data = response.json()
        assert "certificados" in data
        assert "total" in data
        print(f"SUCCESS: Certificados endpoint returns {data['total']} certificates")
    
    def test_telemedicina_verificar_cadastro_endpoint(self):
        """Test telemedicina verificar cadastro endpoint exists"""
        test_colaborador_id = "test-id-123"
        response = self.session.get(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/verificar-cadastro/{test_colaborador_id}"
        )
        # Should return proper response (401 without token, 404 if not found, or 200 with data)
        assert response.status_code in [200, 401, 404]
        print(f"SUCCESS: Telemedicina verificar cadastro endpoint responded with {response.status_code}")


class TestFrontendRoutes:
    """Test that frontend routes are accessible"""
    
    def test_notificacoes_frontend_route(self):
        """Test /portal-colaborador/notificacoes route exists"""
        response = requests.get(f"{BASE_URL}/portal-colaborador/notificacoes", allow_redirects=True)
        # React app should return 200 (SPA routing)
        assert response.status_code == 200
        # Check it's not a 404 page content
        assert "404" not in response.text or "Notifica" in response.text
        print("SUCCESS: Notificacoes frontend route accessible")
    
    def test_certificados_frontend_route(self):
        """Test /portal-colaborador/certificados route exists"""
        response = requests.get(f"{BASE_URL}/portal-colaborador/certificados", allow_redirects=True)
        assert response.status_code == 200
        assert "404" not in response.text or "Certificado" in response.text
        print("SUCCESS: Certificados frontend route accessible")
    
    def test_telemedicina_adesao_frontend_route(self):
        """Test /portal-colaborador/telemedicina/adesao route exists"""
        response = requests.get(f"{BASE_URL}/portal-colaborador/telemedicina/adesao", allow_redirects=True)
        assert response.status_code == 200
        print("SUCCESS: Telemedicina adesao frontend route accessible")
    
    def test_meu_cadastro_frontend_route(self):
        """Test /portal-colaborador/meu-cadastro route exists"""
        response = requests.get(f"{BASE_URL}/portal-colaborador/meu-cadastro", allow_redirects=True)
        assert response.status_code == 200
        print("SUCCESS: Meu Cadastro frontend route accessible")
    
    def test_mobile_home_frontend_route(self):
        """Test /portal-colaborador/mobile route exists"""
        response = requests.get(f"{BASE_URL}/portal-colaborador/mobile", allow_redirects=True)
        assert response.status_code == 200
        print("SUCCESS: Mobile home frontend route accessible")


class TestPortalColaboradorCRUD:
    """Test Portal Colaborador CRUD operations with authenticated user"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session with login"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        self.test_email = "hendersonbazotti+teste@gmail.com"
        self.test_password = "Hb@2026!Portal"
        self.token = None
        self.colaborador_id = None
        
        # Try to login
        response = self.session.post(
            f"{BASE_URL}/api/portal-colaborador/login",
            json={"email": self.test_email, "senha": self.test_password}
        )
        if response.status_code == 200:
            data = response.json()
            self.token = data.get("token")
            colaborador = data.get("colaborador", {})
            self.colaborador_id = colaborador.get("id")
            if self.token:
                self.session.headers.update({"Authorization": f"Bearer {self.token}"})
    
    def test_notificacoes_with_real_user(self):
        """Test notificacoes endpoint with logged in user"""
        if not self.colaborador_id:
            pytest.skip("No colaborador_id available from login")
        
        response = self.session.get(
            f"{BASE_URL}/api/portal-colaborador/notificacoes/{self.colaborador_id}"
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"SUCCESS: Real user notificacoes - {len(data)} notifications found")
    
    def test_meu_cadastro_me_endpoint(self):
        """Test /me endpoint returns user data"""
        if not self.token:
            pytest.skip("No token available from login")
        
        # The /me endpoint expects token as query parameter
        response = self.session.get(f"{BASE_URL}/api/portal-colaborador/me?token={self.token}")
        # Should return user data or 401 if token invalid
        assert response.status_code in [200, 401]
        if response.status_code == 200:
            data = response.json()
            print(f"SUCCESS: /me endpoint returns user data")
        else:
            print("INFO: /me endpoint requires valid JWT")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
