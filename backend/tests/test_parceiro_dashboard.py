"""
Test Empresas Parceiras Dashboard - Partner Portal
Tests: Login, Dashboard, Indicações, Email, Comissões, Dados Bancários
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
PARCEIRO_EMAIL = "parceiro@nr1.social.br"
PARCEIRO_PASSWORD = "Morilio2025"
PARCEIRO_PANEL = "empresa_parceira"


class TestParceiroLogin:
    """Test partner login flow"""
    
    def test_login_with_correct_panel(self):
        """Test login with empresa_parceira panel works"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": PARCEIRO_EMAIL,
            "password": PARCEIRO_PASSWORD,
            "panel": PARCEIRO_PANEL
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["user"]["role"] == "empresa_parceira"
        assert data["user"]["email"] == PARCEIRO_EMAIL
        print(f"✅ Login successful for {PARCEIRO_EMAIL}")
    
    def test_login_wrong_panel_rejected(self):
        """Test login with wrong panel is rejected"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": PARCEIRO_EMAIL,
            "password": PARCEIRO_PASSWORD,
            "panel": "admin"  # Wrong panel
        })
        # Should get 403 because empresa_parceira cannot access admin panel
        assert response.status_code == 403
        print("✅ Login with wrong panel correctly rejected")
    
    def test_login_wrong_password(self):
        """Test login with wrong password fails"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": PARCEIRO_EMAIL,
            "password": "WrongPassword123",
            "panel": PARCEIRO_PANEL
        })
        assert response.status_code == 401
        print("✅ Login with wrong password correctly rejected")


class TestParceiroDashboard:
    """Test partner dashboard endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token for all tests"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": PARCEIRO_EMAIL,
            "password": PARCEIRO_PASSWORD,
            "panel": PARCEIRO_PANEL
        })
        assert response.status_code == 200
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_dashboard_me_loads(self):
        """Test dashboard data loads correctly"""
        response = requests.get(f"{BASE_URL}/api/empresas-parceiras/dashboard/me", 
                               headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        
        # Verify structure
        assert "parceiro" in data
        assert "stats" in data
        assert "indicacoes_recentes" in data
        assert "comissoes_recentes" in data
        
        # Verify parceiro data
        assert data["parceiro"]["email"] == PARCEIRO_EMAIL
        assert data["parceiro"]["status"] == "aprovado"
        assert data["parceiro"]["ativo"] == True
        
        # Verify stats structure
        stats = data["stats"]
        assert "total_indicacoes" in stats
        assert "indicacoes_ativas" in stats
        assert "comissao_mensal_projetada" in stats
        
        print(f"✅ Dashboard loaded: {data['parceiro']['nome_empresa']}")
        print(f"   Total indicações: {stats['total_indicacoes']}")
        print(f"   Indicações ativas: {stats['indicacoes_ativas']}")
    
    def test_get_indicacoes_list(self):
        """Test getting list of indicações"""
        response = requests.get(f"{BASE_URL}/api/empresas-parceiras/dashboard/indicacoes",
                               headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        assert "indicacoes" in data
        assert isinstance(data["indicacoes"], list)
        print(f"✅ Got {len(data['indicacoes'])} indicações")
    
    def test_get_comissoes_list(self):
        """Test getting list of comissões"""
        response = requests.get(f"{BASE_URL}/api/empresas-parceiras/dashboard/comissoes",
                               headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        assert "comissoes" in data
        assert "totais" in data
        assert "pendente" in data["totais"]
        assert "pago" in data["totais"]
        print(f"✅ Got comissões - Pendente: R${data['totais']['pendente']}, Pago: R${data['totais']['pago']}")
    
    def test_get_link_referencia(self):
        """Test getting referral link"""
        response = requests.get(f"{BASE_URL}/api/empresas-parceiras/dashboard/link-referencia",
                               headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        assert "referral_code" in data
        assert "link" in data
        assert "link_completo" in data
        print(f"✅ Referral code: {data['referral_code']}")
    
    def test_get_pdf_apresentacao(self):
        """Test getting PDF info"""
        response = requests.get(f"{BASE_URL}/api/empresas-parceiras/dashboard/pdf-apresentacao",
                               headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        assert "pdf_url" in data
        assert "nome" in data
        print(f"✅ PDF URL: {data['pdf_url']}")


class TestIndicacoesCRUD:
    """Test indicação create/read/update operations"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token for all tests"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": PARCEIRO_EMAIL,
            "password": PARCEIRO_PASSWORD,
            "panel": PARCEIRO_PANEL
        })
        assert response.status_code == 200
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_create_indicacao(self):
        """Test creating a new indicação"""
        response = requests.post(f"{BASE_URL}/api/empresas-parceiras/dashboard/indicacoes",
                                headers=self.headers,
                                json={
                                    "empresa_nome": "TEST_Empresa Backend Test",
                                    "empresa_cnpj": "11.111.111/0001-11",
                                    "contato_nome": "Backend Teste",
                                    "contato_email": "backend_test@test.com",
                                    "contato_telefone": "(11) 99999-9999",
                                    "mensagem_personalizada": "Teste via pytest"
                                })
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        assert "indicacao" in data
        assert data["indicacao"]["empresa_nome"] == "TEST_Empresa Backend Test"
        assert data["indicacao"]["status"] == "enviado"
        assert "link_referencia" in data["indicacao"]
        assert "expira_em" in data
        
        # Store indicacao id for other tests
        self.indicacao_id = data["indicacao"]["id"]
        print(f"✅ Created indicação: {self.indicacao_id}")
        return self.indicacao_id
    
    def test_create_indicacao_validates_required_fields(self):
        """Test that creating indicação validates required fields"""
        # Missing required fields
        response = requests.post(f"{BASE_URL}/api/empresas-parceiras/dashboard/indicacoes",
                                headers=self.headers,
                                json={
                                    "empresa_nome": "Test",
                                    # Missing contato_nome and contato_email
                                })
        assert response.status_code == 422  # Validation error
        print("✅ Missing fields correctly rejected")


class TestEnviarEmail:
    """Test email sending functionality"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token and create indicação for tests"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": PARCEIRO_EMAIL,
            "password": PARCEIRO_PASSWORD,
            "panel": PARCEIRO_PANEL
        })
        assert response.status_code == 200
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        
        # Create a fresh indicação for email test
        resp = requests.post(f"{BASE_URL}/api/empresas-parceiras/dashboard/indicacoes",
                            headers=self.headers,
                            json={
                                "empresa_nome": "TEST_Email Test Company",
                                "contato_nome": "Email Tester",
                                "contato_email": "emailtest@test.com",
                                "contato_telefone": "(11) 88888-8888"
                            })
        if resp.status_code == 200:
            self.indicacao_id = resp.json()["indicacao"]["id"]
        else:
            # Get existing indicação
            resp = requests.get(f"{BASE_URL}/api/empresas-parceiras/dashboard/indicacoes",
                               headers=self.headers)
            indicacoes = resp.json().get("indicacoes", [])
            if indicacoes:
                self.indicacao_id = indicacoes[0]["id"]
            else:
                pytest.skip("No indicação available for email test")
    
    def test_send_email_with_pdf(self):
        """Test sending promotional email with PDF attachment"""
        response = requests.post(
            f"{BASE_URL}/api/empresas-parceiras/dashboard/indicacoes/{self.indicacao_id}/enviar-email",
            headers=self.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        assert "Email enviado" in data["message"]
        print(f"✅ Email sent: {data['message']}")
    
    def test_send_email_nonexistent_indicacao(self):
        """Test sending email for nonexistent indicação returns 404"""
        response = requests.post(
            f"{BASE_URL}/api/empresas-parceiras/dashboard/indicacoes/nonexistent-id/enviar-email",
            headers=self.headers
        )
        assert response.status_code == 404
        print("✅ Nonexistent indicação correctly returns 404")


class TestDadosBancarios:
    """Test bank data (PIX) functionality"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token for all tests"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": PARCEIRO_EMAIL,
            "password": PARCEIRO_PASSWORD,
            "panel": PARCEIRO_PANEL
        })
        assert response.status_code == 200
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_get_dados_bancarios(self):
        """Test getting current bank data"""
        response = requests.get(f"{BASE_URL}/api/empresas-parceiras/dashboard/dados-bancarios",
                               headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        assert "dados_bancarios" in data
        print(f"✅ Got dados bancários: {data['dados_bancarios']}")
    
    def test_update_dados_bancarios(self):
        """Test updating bank data"""
        response = requests.put(f"{BASE_URL}/api/empresas-parceiras/dashboard/dados-bancarios",
                               headers=self.headers,
                               json={
                                   "banco": "Itau",
                                   "agencia": "1234",
                                   "conta": "56789-0",
                                   "tipo_conta": "corrente",
                                   "titular": "Parceiro Teste",
                                   "cpf_cnpj": "111.222.333-44",
                                   "pix_tipo": "cpf",
                                   "pix_chave": "111.222.333-44"
                               })
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        
        # Verify it was saved
        get_resp = requests.get(f"{BASE_URL}/api/empresas-parceiras/dashboard/dados-bancarios",
                               headers=self.headers)
        saved_data = get_resp.json()["dados_bancarios"]
        assert saved_data["banco"] == "Itau"
        assert saved_data["pix_chave"] == "111.222.333-44"
        
        print("✅ Bank data saved and verified")
    
    def test_update_dados_bancarios_validates_required(self):
        """Test that required fields are validated"""
        response = requests.put(f"{BASE_URL}/api/empresas-parceiras/dashboard/dados-bancarios",
                               headers=self.headers,
                               json={
                                   "banco": "Nubank"
                                   # Missing other required fields
                               })
        assert response.status_code == 422  # Validation error
        print("✅ Missing required fields correctly rejected")


class TestUnauthorizedAccess:
    """Test that unauthorized access is blocked"""
    
    def test_dashboard_without_auth(self):
        """Test dashboard returns 401 without token"""
        response = requests.get(f"{BASE_URL}/api/empresas-parceiras/dashboard/me")
        assert response.status_code in [401, 403]
        print("✅ Unauthorized access correctly blocked")
    
    def test_dashboard_with_invalid_token(self):
        """Test dashboard returns 401 with invalid token"""
        response = requests.get(f"{BASE_URL}/api/empresas-parceiras/dashboard/me",
                               headers={"Authorization": "Bearer invalid_token"})
        assert response.status_code == 401
        print("✅ Invalid token correctly rejected")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
