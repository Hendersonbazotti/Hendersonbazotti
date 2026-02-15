"""
Test Suite for Representantes Autônomos Module
Tests cover:
- Public registration endpoint
- Admin list and approval
- Dashboard endpoints (authenticated)
- Indicações de parceiros CRUD
- Notificações system
- Dados bancários
"""

import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_CREDENTIALS = {"email": "admin@nr1.social.br", "password": "Morilio2025", "panel": "admin"}
REP_CREDENTIALS = {"email": "representante_teste@nr1.social.br", "password": "Teste123", "panel": "representante"}

# Store tokens and IDs between tests
test_context = {
    "admin_token": None,
    "rep_token": None,
    "test_representante_id": None,
    "test_indicacao_id": None
}


@pytest.fixture(scope="module")
def admin_token():
    """Get admin token for admin operations"""
    if test_context["admin_token"]:
        return test_context["admin_token"]
    
    response = requests.post(f"{BASE_URL}/api/auth/login", json=ADMIN_CREDENTIALS)
    if response.status_code == 200:
        test_context["admin_token"] = response.json().get("access_token")
        return test_context["admin_token"]
    pytest.skip("Admin login failed - cannot run admin tests")


@pytest.fixture(scope="module")
def rep_token():
    """Get representante token for dashboard operations"""
    if test_context["rep_token"]:
        return test_context["rep_token"]
    
    response = requests.post(f"{BASE_URL}/api/auth/login", json=REP_CREDENTIALS)
    if response.status_code == 200:
        test_context["rep_token"] = response.json().get("access_token")
        return test_context["rep_token"]
    pytest.skip("Representante login failed - cannot run dashboard tests")


class TestRepresentanteLogin:
    """Test representante authentication flows"""
    
    def test_login_representante_correct_panel(self):
        """Should login successfully with correct panel"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=REP_CREDENTIALS)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert "access_token" in data
        assert data["user"]["role"] == "representante"
        test_context["rep_token"] = data["access_token"]
        print(f"SUCCESS: Representante login - token received")
    
    def test_login_representante_wrong_panel(self):
        """Should reject login with wrong panel"""
        wrong_panel = {"email": REP_CREDENTIALS["email"], "password": REP_CREDENTIALS["password"], "panel": "admin"}
        response = requests.post(f"{BASE_URL}/api/auth/login", json=wrong_panel)
        assert response.status_code == 403, f"Expected 403 for wrong panel, got {response.status_code}"
        print(f"SUCCESS: Wrong panel correctly rejected")
    
    def test_login_representante_wrong_password(self):
        """Should reject login with wrong password"""
        wrong_pass = {"email": REP_CREDENTIALS["email"], "password": "WrongPassword123", "panel": "representante"}
        response = requests.post(f"{BASE_URL}/api/auth/login", json=wrong_pass)
        assert response.status_code == 401, f"Expected 401 for wrong password, got {response.status_code}"
        print(f"SUCCESS: Wrong password correctly rejected")


class TestPublicCadastro:
    """Test public registration endpoint"""
    
    def test_get_segmentos(self):
        """Should return list of segmentos for partner indication"""
        response = requests.get(f"{BASE_URL}/api/representantes/segmentos")
        assert response.status_code == 200
        data = response.json()
        assert "segmentos" in data
        assert len(data["segmentos"]) >= 7, f"Expected at least 7 segments, got {len(data['segmentos'])}"
        print(f"SUCCESS: Got {len(data['segmentos'])} segmentos")
    
    def test_cadastro_representante_duplicate_email(self):
        """Should reject duplicate email"""
        duplicate_data = {
            "nome": "Test Duplicate",
            "cpf": "11111111111",
            "email": REP_CREDENTIALS["email"],  # Already exists
            "telefone": "(11) 99999-9999",
            "cidade": "São Paulo",
            "estado": "SP",
            "senha": "Test123!"
        }
        response = requests.post(f"{BASE_URL}/api/representantes/public/cadastro", json=duplicate_data)
        assert response.status_code == 400
        assert "CPF ou email" in response.json().get("detail", "")
        print(f"SUCCESS: Duplicate email rejected")
    
    def test_cadastro_representante_new(self):
        """Should create new representante with pending status"""
        unique_email = f"test_rep_{uuid.uuid4().hex[:8]}@test.com"
        unique_cpf = f"{uuid.uuid4().int % 10000000000:011d}"
        
        new_rep_data = {
            "nome": "TEST_Representante Novo",
            "cpf": unique_cpf,
            "email": unique_email,
            "telefone": "(11) 99999-9999",
            "cidade": "São Paulo",
            "estado": "SP",
            "experiencia_vendas": "5 anos em vendas B2B",
            "como_conheceu": "LinkedIn",
            "senha": "Test123!"
        }
        
        response = requests.post(f"{BASE_URL}/api/representantes/public/cadastro", json=new_rep_data)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data["success"] == True
        assert "representante_id" in data
        test_context["test_representante_id"] = data["representante_id"]
        print(f"SUCCESS: Created new representante with ID: {data['representante_id']}")


class TestAdminRepresentantes:
    """Test admin management endpoints"""
    
    def test_admin_login(self, admin_token):
        """Verify admin token is available"""
        assert admin_token is not None
        print(f"SUCCESS: Admin token available")
    
    def test_list_all_representantes(self, admin_token):
        """Should list all representantes"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/representantes/admin/list", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "representantes" in data
        assert "stats" in data
        print(f"SUCCESS: Listed {len(data['representantes'])} representantes")
        print(f"Stats: pendentes={data['stats']['pendentes']}, aprovados={data['stats']['aprovados']}")
    
    def test_list_pendentes_only(self, admin_token):
        """Should filter by pending status"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/representantes/admin/list", params={"status": "pendente"}, headers=headers)
        assert response.status_code == 200
        data = response.json()
        # All returned should be pendente if any exist
        for rep in data["representantes"]:
            assert rep["status"] == "pendente", f"Expected pendente, got {rep['status']}"
        print(f"SUCCESS: Filtered to {len(data['representantes'])} pending representantes")
    
    def test_get_pendentes_count(self, admin_token):
        """Should return count of pending representantes"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/representantes/admin/pendentes", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "pendentes" in data
        print(f"SUCCESS: {data['pendentes']} pending representantes")
    
    def test_get_representante_detail(self, admin_token):
        """Should return representante details"""
        # Skip if no test representante was created
        if not test_context.get("test_representante_id"):
            pytest.skip("No test representante created")
        
        headers = {"Authorization": f"Bearer {admin_token}"}
        rep_id = test_context["test_representante_id"]
        response = requests.get(f"{BASE_URL}/api/representantes/admin/{rep_id}", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == rep_id
        print(f"SUCCESS: Got details for representante {rep_id}")
    
    def test_aprovar_representante_invalid_status(self, admin_token):
        """Should reject invalid status"""
        if not test_context.get("test_representante_id"):
            pytest.skip("No test representante created")
        
        headers = {"Authorization": f"Bearer {admin_token}"}
        rep_id = test_context["test_representante_id"]
        
        response = requests.put(
            f"{BASE_URL}/api/representantes/admin/{rep_id}/aprovar",
            json={"status": "invalid_status"},
            headers=headers
        )
        assert response.status_code == 400
        print(f"SUCCESS: Invalid status rejected")


class TestRepresentanteDashboard:
    """Test representante dashboard endpoints"""
    
    def test_get_dashboard_me(self, rep_token):
        """Should return dashboard data"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        response = requests.get(f"{BASE_URL}/api/representantes/dashboard/me", headers=headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert "representante" in data
        assert "stats" in data
        assert "indicacoes_parceiros_recentes" in data
        print(f"SUCCESS: Dashboard loaded - {data['stats']['total_indicacoes_parceiros']} indicações")
    
    def test_get_indicacoes_parceiros(self, rep_token):
        """Should list indicações de parceiros"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        response = requests.get(f"{BASE_URL}/api/representantes/dashboard/indicacoes-parceiros", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "indicacoes" in data
        print(f"SUCCESS: Got {len(data['indicacoes'])} indicações de parceiros")
    
    def test_get_vendas_diretas(self, rep_token):
        """Should list vendas diretas"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        response = requests.get(f"{BASE_URL}/api/representantes/dashboard/vendas-diretas", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "vendas" in data
        print(f"SUCCESS: Got {len(data['vendas'])} vendas diretas")
    
    def test_get_comissoes(self, rep_token):
        """Should return comissões list"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        response = requests.get(f"{BASE_URL}/api/representantes/dashboard/comissoes", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "comissoes" in data
        assert "totais" in data
        print(f"SUCCESS: Comissões - pendente: R${data['totais']['pendente']}, pago: R${data['totais']['pago']}")
    
    def test_get_link_referencia(self, rep_token):
        """Should return referral links"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        response = requests.get(f"{BASE_URL}/api/representantes/dashboard/link-referencia", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "referral_code" in data
        assert "link_parceiro" in data
        assert "link_direto" in data
        print(f"SUCCESS: Referral code: {data['referral_code']}")
    
    def test_get_pdf_recrutamento(self, rep_token):
        """Should return PDF info"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        response = requests.get(f"{BASE_URL}/api/representantes/dashboard/pdf-recrutamento", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "pdf_url" in data
        print(f"SUCCESS: PDF URL: {data['pdf_url']}")


class TestIndicacoesParceiros:
    """Test indicação de parceiros CRUD"""
    
    def test_create_indicacao_parceiro(self, rep_token):
        """Should create a new indicação de parceiro"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        
        indicacao_data = {
            "empresa_nome": "TEST_Empresa Parceira Nova",
            "empresa_cnpj": "12.345.678/0001-99",
            "segmento": "consultoria_sst",
            "contato_nome": "João da Silva",
            "contato_email": f"test_{uuid.uuid4().hex[:8]}@test.com",
            "contato_telefone": "(11) 99999-9999",
            "cidade": "São Paulo",
            "estado": "SP",
            "mensagem_personalizada": "Mensagem de teste para parceria"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/representantes/dashboard/indicacoes-parceiros",
            json=indicacao_data,
            headers=headers
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data["success"] == True
        assert "indicacao" in data
        assert data["indicacao"]["status"] == "enviado"
        test_context["test_indicacao_id"] = data["indicacao"]["id"]
        print(f"SUCCESS: Created indicação with ID: {data['indicacao']['id']}")
    
    def test_create_indicacao_invalid_segmento(self, rep_token):
        """Should reject invalid segmento"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        
        indicacao_data = {
            "empresa_nome": "Test Empresa",
            "segmento": "segmento_invalido",
            "contato_nome": "Teste",
            "contato_email": "test@test.com",
            "contato_telefone": "(11) 99999-9999",
            "cidade": "SP",
            "estado": "SP"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/representantes/dashboard/indicacoes-parceiros",
            json=indicacao_data,
            headers=headers
        )
        assert response.status_code == 400
        print(f"SUCCESS: Invalid segmento rejected")
    
    def test_create_indicacao_missing_fields(self, rep_token):
        """Should reject missing required fields"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        
        # Missing empresa_nome
        indicacao_data = {
            "segmento": "consultoria_sst",
            "contato_nome": "Teste",
            "contato_email": "test@test.com"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/representantes/dashboard/indicacoes-parceiros",
            json=indicacao_data,
            headers=headers
        )
        assert response.status_code == 422  # Validation error
        print(f"SUCCESS: Missing fields rejected with 422")


class TestVendasDiretas:
    """Test vendas diretas CRUD"""
    
    def test_create_venda_direta(self, rep_token):
        """Should create a new venda direta"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        
        venda_data = {
            "empresa_nome": "TEST_Empresa Cliente Final",
            "empresa_cnpj": "12.345.678/0001-99",
            "contato_nome": "Maria Silva",
            "contato_email": f"cliente_{uuid.uuid4().hex[:8]}@test.com",
            "contato_telefone": "(11) 88888-8888",
            "mensagem_personalizada": "Venda direta de teste"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/representantes/dashboard/vendas-diretas",
            json=venda_data,
            headers=headers
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data["success"] == True
        assert "venda" in data
        assert data["venda"]["status"] == "enviado"
        print(f"SUCCESS: Created venda direta with ID: {data['venda']['id']}")


class TestDadosBancarios:
    """Test dados bancários endpoints"""
    
    def test_get_dados_bancarios(self, rep_token):
        """Should return dados bancários (may be null)"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        response = requests.get(f"{BASE_URL}/api/representantes/dashboard/dados-bancarios", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "dados_bancarios" in data
        print(f"SUCCESS: Got dados bancários - {'Set' if data['dados_bancarios'] else 'Not set yet'}")
    
    def test_update_dados_bancarios(self, rep_token):
        """Should update dados bancários"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        
        dados = {
            "banco": "Banco do Brasil",
            "agencia": "1234",
            "conta": "56789-0",
            "tipo_conta": "corrente",
            "titular": "Carlos Silva",
            "cpf_cnpj": "123.456.789-00",
            "pix_tipo": "cpf",
            "pix_chave": "123.456.789-00"
        }
        
        response = requests.put(
            f"{BASE_URL}/api/representantes/dashboard/dados-bancarios",
            json=dados,
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        print(f"SUCCESS: Updated dados bancários")
    
    def test_update_dados_bancarios_missing_fields(self, rep_token):
        """Should validate required fields"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        
        # Missing banco
        dados = {
            "agencia": "1234",
            "conta": "56789-0",
            "tipo_conta": "corrente",
            "titular": "Test",
            "cpf_cnpj": "123.456.789-00"
        }
        
        response = requests.put(
            f"{BASE_URL}/api/representantes/dashboard/dados-bancarios",
            json=dados,
            headers=headers
        )
        assert response.status_code == 422  # Validation error
        print(f"SUCCESS: Missing fields rejected")


class TestNotificacoesRepresentante:
    """Test representante notifications system"""
    
    def test_get_notificacoes(self, rep_token):
        """Should return notifications list"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        response = requests.get(f"{BASE_URL}/api/representantes/dashboard/notificacoes", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "notificacoes" in data
        assert "nao_lidas" in data
        print(f"SUCCESS: Got {len(data['notificacoes'])} notificações, {data['nao_lidas']} não lidas")
    
    def test_get_notificacoes_apenas_nao_lidas(self, rep_token):
        """Should filter only unread notifications"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        response = requests.get(
            f"{BASE_URL}/api/representantes/dashboard/notificacoes",
            params={"apenas_nao_lidas": True},
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        # All returned should be unread
        for notif in data["notificacoes"]:
            assert notif["lida"] == False
        print(f"SUCCESS: Got {len(data['notificacoes'])} unread notifications")
    
    def test_marcar_todas_lidas(self, rep_token):
        """Should mark all notifications as read"""
        headers = {"Authorization": f"Bearer {rep_token}"}
        response = requests.put(
            f"{BASE_URL}/api/representantes/dashboard/notificacoes/marcar-todas-lidas",
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        print(f"SUCCESS: Marked {data.get('marcadas', 0)} notifications as read")


class TestUnauthorizedAccess:
    """Test unauthorized access to protected endpoints"""
    
    def test_dashboard_without_auth(self):
        """Should reject dashboard access without token"""
        response = requests.get(f"{BASE_URL}/api/representantes/dashboard/me")
        assert response.status_code in [401, 403]
        print(f"SUCCESS: Dashboard rejected without auth")
    
    def test_dashboard_with_invalid_token(self):
        """Should reject invalid token"""
        headers = {"Authorization": "Bearer invalid_token_123"}
        response = requests.get(f"{BASE_URL}/api/representantes/dashboard/me", headers=headers)
        assert response.status_code == 401
        print(f"SUCCESS: Invalid token rejected")
    
    def test_notificacoes_without_auth(self):
        """Should reject notificacoes access without token"""
        response = requests.get(f"{BASE_URL}/api/representantes/dashboard/notificacoes")
        assert response.status_code in [401, 403]
        print(f"SUCCESS: Notificacoes rejected without auth")
    
    def test_indicacoes_without_auth(self):
        """Should reject indicacoes access without token"""
        response = requests.get(f"{BASE_URL}/api/representantes/dashboard/indicacoes-parceiros")
        assert response.status_code in [401, 403]
        print(f"SUCCESS: Indicacoes rejected without auth")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
