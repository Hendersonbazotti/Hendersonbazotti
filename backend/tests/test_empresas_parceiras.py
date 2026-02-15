"""
Test suite for Empresas Parceiras (Partner Companies) feature
Tests:
- GET /api/empresas-parceiras/segmentos - 8 segments
- GET /api/empresas-parceiras/verificar-disponibilidade - limit 3 per city/segment
- POST /api/empresas-parceiras/public/cadastro - create partner with mandatory segment
- GET /api/empresas-parceiras/admin/list - admin list pending partners
- PUT /api/empresas-parceiras/admin/{id}/aprovar - approve partner and create user
- GET /api/admin/sidebar-badges - should include parceiros_pendentes
- Dashboard endpoints for approved partners
"""

import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@nr1.social.br"
ADMIN_PASSWORD = "Morilio2025"

# Test partner data
TEST_PREFIX = f"TEST_{int(datetime.now().timestamp())}"


class TestSegmentos:
    """Test partner segments endpoint"""
    
    def test_get_segmentos_returns_8(self):
        """GET /api/empresas-parceiras/segmentos - should return exactly 8 segments"""
        response = requests.get(f"{BASE_URL}/api/empresas-parceiras/segmentos")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "segmentos" in data
        assert len(data["segmentos"]) == 8
        
        # Verify expected segments are present
        segment_ids = [s["id"] for s in data["segmentos"]]
        expected_ids = [
            "consultoria_sst",
            "consultoria_rh", 
            "treinamento_corporativo",
            "seguros_empresariais",
            "medicina_ocupacional",
            "contabilidade",
            "engenheiro_seguranca",
            "profissional_autonomo"
        ]
        
        for expected_id in expected_ids:
            assert expected_id in segment_ids, f"Segment {expected_id} not found"
        
        print(f"✅ Segments returned: {len(data['segmentos'])} segments")


class TestDisponibilidade:
    """Test availability check endpoint"""
    
    def test_check_disponibilidade_available(self):
        """GET /api/empresas-parceiras/verificar-disponibilidade - check availability"""
        params = {
            "cidade": "Curitiba",
            "estado": "PR",
            "segmento": "seguros_empresariais"
        }
        response = requests.get(f"{BASE_URL}/api/empresas-parceiras/verificar-disponibilidade", params=params)
        
        assert response.status_code == 200
        data = response.json()
        
        assert "disponivel" in data
        assert "vagas_restantes" in data
        assert "limite" in data
        assert data["limite"] == 3
        assert data["segmento"] == "seguros_empresariais"
        
        print(f"✅ Availability check: {data['vagas_restantes']} slots remaining")
    
    def test_check_disponibilidade_returns_correct_segmento_nome(self):
        """Verify segmento_nome is returned correctly"""
        params = {
            "cidade": "Rio de Janeiro",
            "estado": "RJ",
            "segmento": "consultoria_rh"
        }
        response = requests.get(f"{BASE_URL}/api/empresas-parceiras/verificar-disponibilidade", params=params)
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["segmento_nome"] == "Consultoria de RH"
        print(f"✅ Segment name returned correctly: {data['segmento_nome']}")


class TestCadastroPublico:
    """Test public partner registration"""
    
    def test_cadastro_with_valid_data(self):
        """POST /api/empresas-parceiras/public/cadastro - create new partner"""
        unique_id = str(uuid.uuid4())[:8]
        payload = {
            "nome_empresa": f"{TEST_PREFIX}_Empresa_{unique_id}",
            "cnpj": f"12345678{unique_id}",
            "email": f"{TEST_PREFIX.lower()}_{unique_id}@parceiro.com",
            "telefone": "(11) 99999-1111",
            "site": "www.testempresa.com.br",
            "cidade": "São Paulo",
            "estado": "SP",
            "segmento": "treinamento_corporativo",
            "descricao_servicos": "Treinamentos corporativos em segurança do trabalho",
            "responsavel_nome": f"Responsavel {unique_id}",
            "responsavel_email": f"resp_{unique_id}@teste.com",
            "responsavel_telefone": "(11) 99999-2222",
            "senha": "TestPassword123"
        }
        
        response = requests.post(f"{BASE_URL}/api/empresas-parceiras/public/cadastro", json=payload)
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["success"] == True
        assert "parceiro_id" in data
        assert "message" in data
        
        print(f"✅ Partner created with ID: {data['parceiro_id']}")
        return data["parceiro_id"]
    
    def test_cadastro_with_invalid_segmento(self):
        """POST /api/empresas-parceiras/public/cadastro - should reject invalid segment"""
        unique_id = str(uuid.uuid4())[:8]
        payload = {
            "nome_empresa": f"{TEST_PREFIX}_Invalid_{unique_id}",
            "cnpj": f"99999999{unique_id}",
            "email": f"{TEST_PREFIX.lower()}_invalid_{unique_id}@parceiro.com",
            "telefone": "(11) 99999-3333",
            "cidade": "São Paulo",
            "estado": "SP",
            "segmento": "segmento_invalido",  # Invalid segment
            "descricao_servicos": "Descrição",
            "responsavel_nome": "Nome Teste",
            "responsavel_email": f"resp_invalid_{unique_id}@teste.com",
            "responsavel_telefone": "(11) 99999-4444",
            "senha": "TestPassword123"
        }
        
        response = requests.post(f"{BASE_URL}/api/empresas-parceiras/public/cadastro", json=payload)
        
        assert response.status_code == 400
        data = response.json()
        assert "Segmento inválido" in data["detail"]
        
        print("✅ Invalid segment correctly rejected")
    
    def test_cadastro_with_duplicate_email(self):
        """POST /api/empresas-parceiras/public/cadastro - should reject duplicate email"""
        # First, create a partner
        unique_id = str(uuid.uuid4())[:8]
        email = f"{TEST_PREFIX.lower()}_dup_{unique_id}@parceiro.com"
        payload = {
            "nome_empresa": f"{TEST_PREFIX}_Dup1_{unique_id}",
            "cnpj": f"11111111{unique_id}",
            "email": email,
            "telefone": "(11) 99999-5555",
            "cidade": "Campinas",
            "estado": "SP",
            "segmento": "contabilidade",
            "descricao_servicos": "Contabilidade empresarial",
            "responsavel_nome": "Responsavel Dup",
            "responsavel_email": f"resp_dup_{unique_id}@teste.com",
            "responsavel_telefone": "(11) 99999-6666",
            "senha": "TestPassword123"
        }
        
        response1 = requests.post(f"{BASE_URL}/api/empresas-parceiras/public/cadastro", json=payload)
        assert response1.status_code == 200
        
        # Try to create another with same email
        payload["nome_empresa"] = f"{TEST_PREFIX}_Dup2_{unique_id}"
        payload["cnpj"] = f"22222222{unique_id}"
        
        response2 = requests.post(f"{BASE_URL}/api/empresas-parceiras/public/cadastro", json=payload)
        
        assert response2.status_code == 400
        data = response2.json()
        assert "Já existe" in data["detail"]
        
        print("✅ Duplicate email correctly rejected")


class TestAdminList:
    """Test admin partner list endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as admin to get token"""
        login_response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
        )
        if login_response.status_code == 200:
            self.token = login_response.json().get("access_token")
            self.headers = {"Authorization": f"Bearer {self.token}"}
        else:
            pytest.skip("Admin login failed - skipping admin tests")
    
    def test_admin_list_all_partners(self):
        """GET /api/empresas-parceiras/admin/list - list all partners"""
        response = requests.get(f"{BASE_URL}/api/empresas-parceiras/admin/list", headers=self.headers)
        
        assert response.status_code == 200
        data = response.json()
        
        assert "parceiros" in data
        assert "stats" in data
        assert "total" in data["stats"]
        assert "pendentes" in data["stats"]
        assert "aprovados" in data["stats"]
        assert "rejeitados" in data["stats"]
        
        print(f"✅ Admin list returned {len(data['parceiros'])} partners, stats: {data['stats']}")
    
    def test_admin_list_filter_by_status(self):
        """GET /api/empresas-parceiras/admin/list?status=pendente - filter by status"""
        response = requests.get(f"{BASE_URL}/api/empresas-parceiras/admin/list?status=pendente", headers=self.headers)
        
        assert response.status_code == 200
        data = response.json()
        
        # All returned partners should be pendente
        for parceiro in data["parceiros"]:
            assert parceiro["status"] == "pendente"
        
        print(f"✅ Filtered list returned {len(data['parceiros'])} pending partners")


class TestAdminApproval:
    """Test admin approval/rejection of partners"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as admin and create a test partner to approve/reject"""
        login_response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
        )
        if login_response.status_code == 200:
            self.token = login_response.json().get("access_token")
            self.headers = {"Authorization": f"Bearer {self.token}"}
        else:
            pytest.skip("Admin login failed - skipping admin tests")
    
    def test_approve_partner_and_verify_user_created(self):
        """PUT /api/empresas-parceiras/admin/{id}/aprovar - approve and verify user creation"""
        # First create a partner
        unique_id = str(uuid.uuid4())[:8]
        partner_email = f"{TEST_PREFIX.lower()}_approve_{unique_id}@parceiro.com"
        payload = {
            "nome_empresa": f"{TEST_PREFIX}_Approve_{unique_id}",
            "cnpj": f"33333333{unique_id}",
            "email": partner_email,
            "telefone": "(11) 99999-7777",
            "cidade": "Belo Horizonte",
            "estado": "MG",
            "segmento": "medicina_ocupacional",
            "descricao_servicos": "Medicina ocupacional e exames",
            "responsavel_nome": f"Resp Approve {unique_id}",
            "responsavel_email": f"resp_approve_{unique_id}@teste.com",
            "responsavel_telefone": "(11) 99999-8888",
            "senha": "ApprovePassword123"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/empresas-parceiras/public/cadastro", json=payload)
        assert create_response.status_code == 200
        parceiro_id = create_response.json()["parceiro_id"]
        
        # Approve the partner
        approve_response = requests.put(
            f"{BASE_URL}/api/empresas-parceiras/admin/{parceiro_id}/aprovar",
            json={"status": "aprovado"},
            headers=self.headers
        )
        
        assert approve_response.status_code == 200
        data = approve_response.json()
        assert data["success"] == True
        assert data["status"] == "aprovado"
        
        # Verify the partner can now login
        login_response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": partner_email, "password": "ApprovePassword123"}
        )
        
        assert login_response.status_code == 200
        login_data = login_response.json()
        assert login_data["user"]["role"] == "empresa_parceira"
        
        print(f"✅ Partner approved and can login with role: {login_data['user']['role']}")
    
    def test_reject_partner_with_reason(self):
        """PUT /api/empresas-parceiras/admin/{id}/aprovar - reject with reason"""
        # First create a partner
        unique_id = str(uuid.uuid4())[:8]
        payload = {
            "nome_empresa": f"{TEST_PREFIX}_Reject_{unique_id}",
            "cnpj": f"44444444{unique_id}",
            "email": f"{TEST_PREFIX.lower()}_reject_{unique_id}@parceiro.com",
            "telefone": "(11) 99999-9999",
            "cidade": "Salvador",
            "estado": "BA",
            "segmento": "engenheiro_seguranca",
            "descricao_servicos": "Engenharia de segurança",
            "responsavel_nome": f"Resp Reject {unique_id}",
            "responsavel_email": f"resp_reject_{unique_id}@teste.com",
            "responsavel_telefone": "(11) 99998-0000",
            "senha": "RejectPassword123"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/empresas-parceiras/public/cadastro", json=payload)
        assert create_response.status_code == 200
        parceiro_id = create_response.json()["parceiro_id"]
        
        # Reject the partner
        reject_response = requests.put(
            f"{BASE_URL}/api/empresas-parceiras/admin/{parceiro_id}/aprovar",
            json={
                "status": "rejeitado",
                "motivo_rejeicao": "Documentação incompleta para o segmento selecionado"
            },
            headers=self.headers
        )
        
        assert reject_response.status_code == 200
        data = reject_response.json()
        assert data["success"] == True
        assert data["status"] == "rejeitado"
        
        # Verify the partner status in admin list
        list_response = requests.get(f"{BASE_URL}/api/empresas-parceiras/admin/{parceiro_id}", headers=self.headers)
        assert list_response.status_code == 200
        partner_data = list_response.json()
        assert partner_data["status"] == "rejeitado"
        assert partner_data["motivo_rejeicao"] == "Documentação incompleta para o segmento selecionado"
        
        print(f"✅ Partner rejected with reason: {partner_data['motivo_rejeicao']}")


class TestSidebarBadges:
    """Test sidebar badges endpoint includes parceiros_pendentes"""
    
    def test_sidebar_badges_includes_parceiros_pendentes(self):
        """GET /api/admin/sidebar-badges - should include parceiros_pendentes"""
        response = requests.get(f"{BASE_URL}/api/admin/sidebar-badges?role=admin")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "parceiros_pendentes" in data
        assert isinstance(data["parceiros_pendentes"], int)
        assert data["parceiros_pendentes"] >= 0
        
        print(f"✅ Sidebar badges includes parceiros_pendentes: {data['parceiros_pendentes']}")


class TestPartnerDashboard:
    """Test partner dashboard endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Create and approve a test partner, then login as that partner"""
        # Login as admin first
        admin_login = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
        )
        if admin_login.status_code != 200:
            pytest.skip("Admin login failed")
        
        admin_token = admin_login.json().get("access_token")
        admin_headers = {"Authorization": f"Bearer {admin_token}"}
        
        # Create a partner
        unique_id = str(uuid.uuid4())[:8]
        self.partner_email = f"{TEST_PREFIX.lower()}_dash_{unique_id}@parceiro.com"
        self.partner_password = "DashPassword123"
        
        payload = {
            "nome_empresa": f"{TEST_PREFIX}_Dashboard_{unique_id}",
            "cnpj": f"55555555{unique_id}",
            "email": self.partner_email,
            "telefone": "(11) 99997-0000",
            "cidade": "Fortaleza",
            "estado": "CE",
            "segmento": "profissional_autonomo",
            "descricao_servicos": "Consultoria profissional autônoma",
            "responsavel_nome": f"Resp Dashboard {unique_id}",
            "responsavel_email": f"resp_dash_{unique_id}@teste.com",
            "responsavel_telefone": "(11) 99997-1111",
            "senha": self.partner_password
        }
        
        create_response = requests.post(f"{BASE_URL}/api/empresas-parceiras/public/cadastro", json=payload)
        if create_response.status_code != 200:
            pytest.skip("Failed to create test partner")
        
        self.parceiro_id = create_response.json()["parceiro_id"]
        
        # Approve the partner
        approve_response = requests.put(
            f"{BASE_URL}/api/empresas-parceiras/admin/{self.parceiro_id}/aprovar",
            json={"status": "aprovado"},
            headers=admin_headers
        )
        if approve_response.status_code != 200:
            pytest.skip("Failed to approve test partner")
        
        # Login as the partner
        partner_login = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": self.partner_email, "password": self.partner_password}
        )
        if partner_login.status_code != 200:
            pytest.skip("Partner login failed")
        
        self.token = partner_login.json().get("access_token")
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_dashboard_me_returns_partner_data(self):
        """GET /api/empresas-parceiras/dashboard/me - should return partner dashboard data"""
        response = requests.get(f"{BASE_URL}/api/empresas-parceiras/dashboard/me", headers=self.headers)
        
        assert response.status_code == 200
        data = response.json()
        
        assert "parceiro" in data
        assert "stats" in data
        assert data["parceiro"]["email"] == self.partner_email
        assert data["parceiro"]["status"] == "aprovado"
        
        # Verify stats structure
        stats = data["stats"]
        assert "total_indicacoes" in stats
        assert "indicacoes_ativas" in stats
        assert "total_funcionarios_ativos" in stats
        assert "comissao_mensal_projetada" in stats
        
        print(f"✅ Partner dashboard data retrieved successfully")
    
    def test_create_indicacao(self):
        """POST /api/empresas-parceiras/dashboard/indicacoes - create a new lead/indicação"""
        payload = {
            "empresa_nome": f"{TEST_PREFIX}_Indicacao_Empresa",
            "empresa_cnpj": "99888777000100",
            "contato_nome": "Contato Indicacao",
            "contato_email": "indicacao@empresa.com",
            "contato_telefone": "(11) 99996-0000",
            "mensagem_personalizada": "Essa empresa é cliente minha e gostaria de indicar"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/empresas-parceiras/dashboard/indicacoes",
            json=payload,
            headers=self.headers
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["success"] == True
        assert "indicacao" in data
        assert data["indicacao"]["status"] == "enviado"
        assert "link_referencia" in data["indicacao"]
        assert "expira_em" in data
        
        print(f"✅ Indicação created with link: {data['indicacao']['link_referencia']}")
    
    def test_get_link_referencia(self):
        """GET /api/empresas-parceiras/dashboard/link-referencia - get partner's referral link"""
        response = requests.get(
            f"{BASE_URL}/api/empresas-parceiras/dashboard/link-referencia",
            headers=self.headers
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert "referral_code" in data
        assert "link" in data
        assert "link_completo" in data
        assert len(data["referral_code"]) > 0
        
        print(f"✅ Referral code: {data['referral_code']}")
    
    def test_update_dados_bancarios(self):
        """PUT /api/empresas-parceiras/dashboard/dados-bancarios - update bank data"""
        payload = {
            "banco": "Banco do Brasil",
            "agencia": "1234",
            "conta": "56789-0",
            "tipo_conta": "corrente",
            "titular": "Empresa Teste LTDA",
            "cpf_cnpj": "12.345.678/0001-99",
            "pix_tipo": "cnpj",
            "pix_chave": "12345678000199"
        }
        
        response = requests.put(
            f"{BASE_URL}/api/empresas-parceiras/dashboard/dados-bancarios",
            json=payload,
            headers=self.headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        
        # Verify data was saved
        get_response = requests.get(
            f"{BASE_URL}/api/empresas-parceiras/dashboard/dados-bancarios",
            headers=self.headers
        )
        
        assert get_response.status_code == 200
        get_data = get_response.json()
        assert get_data["dados_bancarios"]["banco"] == "Banco do Brasil"
        assert get_data["dados_bancarios"]["pix_chave"] == "12345678000199"
        
        print(f"✅ Bank data saved and retrieved successfully")


class TestCleanup:
    """Cleanup TEST_ prefixed partners"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as admin"""
        login_response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
        )
        if login_response.status_code == 200:
            self.token = login_response.json().get("access_token")
            self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_cleanup_test_partners(self):
        """List all partners and note TEST_ prefixed ones for manual cleanup"""
        response = requests.get(f"{BASE_URL}/api/empresas-parceiras/admin/list", headers=self.headers)
        
        if response.status_code == 200:
            data = response.json()
            test_partners = [p for p in data["parceiros"] if p["nome_empresa"].startswith("TEST_")]
            print(f"ℹ️ Found {len(test_partners)} TEST_ prefixed partners (manual cleanup may be needed)")
        
        assert True  # Always pass, just for cleanup reporting


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
