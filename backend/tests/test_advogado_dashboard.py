"""
Test Advogado Dashboard Module
- Tests lawyer dashboard, cases management, campaign requests, company connections
- Uses pytest for backend API testing
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://admin-panel-refactor-5.preview.emergentagent.com').rstrip('/')

# Test advogado credentials
TEST_ADVOGADO_ID = "e058a22a-6615-48f7-8de5-ab75f19f4cce"
TEST_EMPRESA_ID = "test-empresa-001"


class TestAdvogadoDashboard:
    """Tests for advogado dashboard endpoints"""
    
    def test_get_dashboard(self):
        """Test GET /api/advogado/dashboard returns proper structure"""
        response = requests.get(f"{BASE_URL}/api/advogado/dashboard?user_id={TEST_ADVOGADO_ID}")
        assert response.status_code == 200
        
        data = response.json()
        # Check required fields
        assert "advogado" in data
        assert "stats" in data
        assert "empresas" in data
        assert "casos" in data
        assert "referral" in data
        
        # Check stats structure
        stats = data["stats"]
        assert "empresas_vinculadas" in stats
        assert "casos_ativos" in stats
        assert "casos_sentenciados" in stats
        assert "documentos_recebidos" in stats
        
        # Check advogado info
        advogado = data["advogado"]
        assert advogado["id"] == TEST_ADVOGADO_ID
        assert advogado["status"] == "approved"
        
    def test_get_dashboard_mock_mode(self):
        """Test dashboard returns mock data when no user_id"""
        response = requests.get(f"{BASE_URL}/api/advogado/dashboard")
        assert response.status_code == 200
        
        data = response.json()
        assert "advogado" in data
        assert "stats" in data
        

class TestAdvogadoCases:
    """Tests for cases management endpoints"""
    
    def test_list_cases(self):
        """Test GET /api/advogado/casos returns list"""
        response = requests.get(f"{BASE_URL}/api/advogado/casos?user_id={TEST_ADVOGADO_ID}")
        assert response.status_code == 200
        assert isinstance(response.json(), list)
        
    def test_create_case_success(self):
        """Test POST /api/advogado/casos creates new case"""
        case_data = {
            "nome": f"TEST_Case_{uuid.uuid4().hex[:8]}",
            "tipo": "acao_trabalhista",
            "numero_processo": "0001234-56.2026.5.12.0001",
            "vara": "1ª Vara do Trabalho",
            "empresa_id": TEST_EMPRESA_ID,
            "data_recebimento": "2026-01-15",
            "descricao": "Test case description",
            "peticao_inicial": "Test petition summary",
            "status": "em_andamento"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/advogado/casos?user_id={TEST_ADVOGADO_ID}",
            json=case_data
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] == True
        assert "case_id" in data
        assert "case" in data
        
        # Verify case data
        case = data["case"]
        assert case["nome"] == case_data["nome"]
        assert case["tipo"] == case_data["tipo"]
        assert case["empresa_id"] == TEST_EMPRESA_ID
        assert case["empresa_nome"] == "Empresa Teste Ltda"
        
        # Verify case appears in list
        list_response = requests.get(f"{BASE_URL}/api/advogado/casos?user_id={TEST_ADVOGADO_ID}")
        cases = list_response.json()
        assert any(c["id"] == data["case_id"] for c in cases)
        
    def test_create_case_unlinked_empresa(self):
        """Test creating case with unlinked empresa fails"""
        case_data = {
            "nome": "TEST_Case_Unlinked",
            "tipo": "acao_trabalhista",
            "empresa_id": "non-existent-empresa",
            "status": "em_andamento"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/advogado/casos?user_id={TEST_ADVOGADO_ID}",
            json=case_data
        )
        assert response.status_code == 400
        assert "não vinculada" in response.json()["detail"]
        
    def test_get_case_types(self):
        """Test GET /api/advogado/tipos-caso returns case types"""
        response = requests.get(f"{BASE_URL}/api/advogado/tipos-caso")
        assert response.status_code == 200
        
        data = response.json()
        assert "acao_trabalhista" in data
        assert "assedio" in data
        assert "burnout" in data
        assert data["acao_trabalhista"] == "Ação Trabalhista"


class TestAdvogadoCampaignRequests:
    """Tests for campaign request endpoints"""
    
    def test_list_campaign_requests(self):
        """Test GET /api/advogado/solicitacoes returns list"""
        response = requests.get(f"{BASE_URL}/api/advogado/solicitacoes?user_id={TEST_ADVOGADO_ID}")
        assert response.status_code == 200
        assert isinstance(response.json(), list)
        
    def test_create_campaign_request(self):
        """Test POST /api/advogado/solicitar-campanhas creates request"""
        request_data = {
            "empresa_id": TEST_EMPRESA_ID,
            "periodo_inicio": "2025-06",
            "periodo_fim": "2025-12",
            "motivo": f"TEST_Request_{uuid.uuid4().hex[:8]}"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/advogado/solicitar-campanhas?user_id={TEST_ADVOGADO_ID}",
            json=request_data
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] == True
        assert "request_id" in data
        assert "aprovação do RH" in data["message"]
        
    def test_create_campaign_request_unlinked_empresa(self):
        """Test requesting campaigns from unlinked empresa fails"""
        request_data = {
            "empresa_id": "non-existent-empresa",
            "periodo_inicio": "2025-01",
            "periodo_fim": "2025-12",
            "motivo": "Test"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/advogado/solicitar-campanhas?user_id={TEST_ADVOGADO_ID}",
            json=request_data
        )
        assert response.status_code == 400
        assert "não vinculada" in response.json()["detail"]


class TestAdvogadoReferralLink:
    """Tests for referral link endpoints"""
    
    def test_get_referral_link(self):
        """Test GET /api/advogado/link-indicacao returns link"""
        response = requests.get(f"{BASE_URL}/api/advogado/link-indicacao?user_id={TEST_ADVOGADO_ID}")
        assert response.status_code == 200
        
        data = response.json()
        assert "codigo" in data
        assert "url" in data
        assert "empresas_indicadas" in data
        
        # Verify URL format
        assert "indicacao" in data["url"]
        assert len(data["codigo"]) == 12  # SHA256 hash truncated to 12 chars


class TestAdvogadoConnections:
    """Tests for company connection endpoints"""
    
    def test_list_connections(self):
        """Test GET /api/advogado/conexoes returns connections"""
        response = requests.get(f"{BASE_URL}/api/advogado/conexoes?user_id={TEST_ADVOGADO_ID}")
        assert response.status_code == 200
        
        connections = response.json()
        assert isinstance(connections, list)
        
        # Verify connection structure
        if len(connections) > 0:
            conn = connections[0]
            assert "advogado_id" in conn
            assert "empresa_id" in conn
            assert "status" in conn
            assert "empresa_nome" in conn


class TestAdvogadoDocuments:
    """Tests for document endpoints"""
    
    def test_list_documents(self):
        """Test GET /api/advogado/documentos returns documents"""
        response = requests.get(f"{BASE_URL}/api/advogado/documentos?user_id={TEST_ADVOGADO_ID}")
        assert response.status_code == 200
        assert isinstance(response.json(), list)
        
    def test_get_empresa_campaigns(self):
        """Test GET /api/advogado/empresas/{id}/campanhas returns campaigns"""
        response = requests.get(f"{BASE_URL}/api/advogado/empresas/{TEST_EMPRESA_ID}/campanhas?user_id={TEST_ADVOGADO_ID}")
        assert response.status_code == 200
        
        data = response.json()
        assert "empresa" in data
        assert "campanhas" in data
        assert data["empresa"]["id"] == TEST_EMPRESA_ID
        
    def test_get_empresa_campaigns_unauthorized(self):
        """Test accessing unlinked empresa campaigns fails"""
        response = requests.get(f"{BASE_URL}/api/advogado/empresas/non-existent/campanhas?user_id={TEST_ADVOGADO_ID}")
        assert response.status_code == 403


class TestAdvogadoJurisprudencia:
    """Tests for jurisprudencia endpoints"""
    
    def test_get_jurisprudencia(self):
        """Test GET /api/advogado/jurisprudencia returns legal references"""
        response = requests.get(f"{BASE_URL}/api/advogado/jurisprudencia")
        assert response.status_code == 200
        
        data = response.json()
        assert "sumulas" in data
        assert "decisoes" in data
        assert "pareceres" in data
        assert "modelos" in data
        
        # Verify structure
        assert len(data["sumulas"]) > 0
        assert "titulo" in data["sumulas"][0]
        assert "descricao" in data["sumulas"][0]


class TestHRLawyerWorkflow:
    """Tests for HR endpoints related to lawyer management"""
    
    def test_list_linked_lawyers(self):
        """Test GET /api/campaign-results/{tenant_id}/advogados-vinculados"""
        response = requests.get(f"{BASE_URL}/api/campaign-results/{TEST_EMPRESA_ID}/advogados-vinculados")
        assert response.status_code == 200
        
        lawyers = response.json()
        assert isinstance(lawyers, list)
        
        # Verify test advogado is linked
        assert any(l["id"] == TEST_ADVOGADO_ID for l in lawyers)
        
    def test_list_pending_campaign_requests(self):
        """Test GET /api/campaign-results/{tenant_id}/campaign-requests"""
        response = requests.get(f"{BASE_URL}/api/campaign-results/{TEST_EMPRESA_ID}/campaign-requests")
        assert response.status_code == 200
        assert isinstance(response.json(), list)
        
    def test_connect_lawyer_already_connected(self):
        """Test connecting already connected lawyer returns error"""
        response = requests.post(
            f"{BASE_URL}/api/campaign-results/{TEST_EMPRESA_ID}/connect-lawyer",
            json={"advogado_email": "advogado@nr1.social.br"}
        )
        assert response.status_code == 400
        assert "já está conectado" in response.json()["detail"]
        
    def test_connect_lawyer_not_found(self):
        """Test connecting non-existent lawyer returns 404"""
        response = requests.post(
            f"{BASE_URL}/api/campaign-results/{TEST_EMPRESA_ID}/connect-lawyer",
            json={"advogado_email": "nonexistent@test.com"}
        )
        assert response.status_code == 404
        
    def test_send_campaigns_to_lawyer(self):
        """Test POST /api/campaign-results/{tenant_id}/send-to-lawyer"""
        response = requests.post(
            f"{BASE_URL}/api/campaign-results/{TEST_EMPRESA_ID}/send-to-lawyer",
            json={
                "advogado_id": TEST_ADVOGADO_ID,
                "campaign_ids": ["test-campaign-001"],
                "message": "Test send"
            }
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] == True
        assert "campanha(s) enviada(s)" in data["message"]


class TestCampaignRequestApproval:
    """Tests for campaign request approval/rejection workflow"""
    
    def test_full_approval_workflow(self):
        """Test complete approval workflow: request -> approve"""
        # 1. Create a new request
        request_data = {
            "empresa_id": TEST_EMPRESA_ID,
            "periodo_inicio": "2025-03",
            "periodo_fim": "2025-05",
            "motivo": f"TEST_Approval_{uuid.uuid4().hex[:8]}"
        }
        
        create_response = requests.post(
            f"{BASE_URL}/api/advogado/solicitar-campanhas?user_id={TEST_ADVOGADO_ID}",
            json=request_data
        )
        assert create_response.status_code == 200
        request_id = create_response.json()["request_id"]
        
        # 2. Verify request appears in HR list
        hr_list = requests.get(f"{BASE_URL}/api/campaign-results/{TEST_EMPRESA_ID}/campaign-requests")
        assert any(r["id"] == request_id for r in hr_list.json())
        
        # 3. Approve request
        approve_response = requests.post(
            f"{BASE_URL}/api/campaign-results/{TEST_EMPRESA_ID}/campaign-requests/{request_id}/approve?user_id=test-hr"
        )
        assert approve_response.status_code == 200
        assert approve_response.json()["success"] == True
        
        # 4. Verify request no longer pending
        hr_list_after = requests.get(f"{BASE_URL}/api/campaign-results/{TEST_EMPRESA_ID}/campaign-requests")
        assert not any(r["id"] == request_id for r in hr_list_after.json())
        
    def test_rejection_workflow(self):
        """Test request rejection workflow"""
        # 1. Create a new request
        request_data = {
            "empresa_id": TEST_EMPRESA_ID,
            "periodo_inicio": "2024-01",
            "periodo_fim": "2024-02",
            "motivo": f"TEST_Reject_{uuid.uuid4().hex[:8]}"
        }
        
        create_response = requests.post(
            f"{BASE_URL}/api/advogado/solicitar-campanhas?user_id={TEST_ADVOGADO_ID}",
            json=request_data
        )
        request_id = create_response.json()["request_id"]
        
        # 2. Reject request
        reject_response = requests.post(
            f"{BASE_URL}/api/campaign-results/{TEST_EMPRESA_ID}/campaign-requests/{request_id}/reject?motivo=Periodo%20indisponivel&user_id=test-hr"
        )
        assert reject_response.status_code == 200
        assert reject_response.json()["success"] == True
        
        # 3. Verify request status in advogado list
        advogado_list = requests.get(f"{BASE_URL}/api/advogado/solicitacoes?user_id={TEST_ADVOGADO_ID}")
        rejected_req = next((r for r in advogado_list.json() if r["id"] == request_id), None)
        assert rejected_req is not None
        assert rejected_req["status"] == "rejected"
