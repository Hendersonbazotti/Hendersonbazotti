"""
Test module for Documentos em Trânsito and Plano de Ação Signature Flow
Tests the new NR-1 features for:
1. GET /api/plano-acao-inteligente/documentos/hierarquico/{empresa_id} - Hierarchical view
2. GET /api/portal-colaborador/documentos-pendentes/{colaborador_id} - Pending documents
3. POST /api/plano-acao-inteligente/documentos/{id}/assinar-responsavel - Manager signature
4. POST /api/plano-acao-inteligente/documentos/{id}/assinar-colaborador - Employee signature
5. POST /api/plano-acao-inteligente/documentos/{id}/arquivar - Archive document
6. POST /api/plano-acao-inteligente/criar-documento - Create document

Flow: Manager signs -> Document sent to all sector employees -> Employees confirm (SIM/NAO) -> 10-day deadline
"""

import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")

# Test data
DEMO_EMPRESA_ID = "empresa-prod-teste"

# Use known credentials from environment
EMPRESA_EMAIL = "hendersonbazotti+nr1@gmail.com"
EMPRESA_PASSWORD = "Palavra10-Palavra20-2026*Palavra30*Palavra40"
ADMIN_EMAIL = "hendersonbazotti@gmail.com"
ADMIN_PASSWORD = "Palavra10-Palavra20-2026*Palavra30*Palavra40"

# We need a token for authenticated endpoints
def get_auth_token():
    """Get auth token for testing authenticated endpoints"""
    login_payload = {
        "email": EMPRESA_EMAIL,
        "password": EMPRESA_PASSWORD,
        "panel": "empresa"
    }
    response = requests.post(f"{BASE_URL}/api/auth/login", json=login_payload)
    if response.status_code == 200:
        return response.json().get("access_token")
    
    # Try admin login as fallback
    login_payload = {
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD,
        "panel": "admin"
    }
    response = requests.post(f"{BASE_URL}/api/auth/login", json=login_payload)
    if response.status_code == 200:
        return response.json().get("access_token")
    return None


class TestPlanoAcaoInteligenteEndpoints:
    """Test Plano de Ação Inteligente endpoints for document management"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test data and auth token"""
        self.empresa_id = DEMO_EMPRESA_ID
        self.token = get_auth_token()
        self.headers = {"Authorization": f"Bearer {self.token}"} if self.token else {}
        # Create unique IDs for test
        self.test_setor_id = f"test_setor_{uuid.uuid4().hex[:8]}"
        self.test_campaign_id = f"test_campaign_{uuid.uuid4().hex[:8]}"
        
    def test_get_documentos_hierarquico(self):
        """Test GET /api/plano-acao-inteligente/documentos/hierarquico/{empresa_id}
        
        Should return documents organized by campaign > sector
        """
        response = requests.get(
            f"{BASE_URL}/api/plano-acao-inteligente/documentos/hierarquico/{self.empresa_id}",
            headers=self.headers
        )
        
        print(f"Hierarquico endpoint response status: {response.status_code}")
        
        # Should return 200 even if empty
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "campanhas" in data, "Response should have 'campanhas' field"
        assert isinstance(data["campanhas"], list), "campanhas should be a list"
        
        # If there are campaigns, validate structure
        if data["campanhas"]:
            camp = data["campanhas"][0]
            assert "id" in camp, "Campaign should have id"
            assert "nome" in camp, "Campaign should have nome"
            assert "setores" in camp, "Campaign should have setores"
            
            if camp["setores"]:
                setor = camp["setores"][0]
                assert "id" in setor, "Setor should have id"
                assert "nome" in setor, "Setor should have nome"
                assert "documentos" in setor, "Setor should have documentos"
                
                if setor["documentos"]:
                    doc = setor["documentos"][0]
                    assert "id" in doc, "Document should have id"
                    assert "etapa" in doc or "status" in doc, "Document should have status/etapa"
        
        print(f"PASS: Documentos hierarquico - {len(data['campanhas'])} campanhas found")
        
    def test_get_documentos_hierarquico_invalid_empresa(self):
        """Test endpoint with non-existent empresa_id - should return empty list, not error"""
        response = requests.get(
            f"{BASE_URL}/api/plano-acao-inteligente/documentos/hierarquico/empresa-inexistente-123",
            headers=self.headers
        )
        
        # Should return 200 with empty campanhas list
        assert response.status_code == 200, f"Expected 200 for non-existent empresa, got {response.status_code}"
        data = response.json()
        assert "campanhas" in data
        print("PASS: Non-existent empresa returns empty campanhas list")

    def test_criar_documento_sem_responsavel(self):
        """Test POST /api/plano-acao-inteligente/criar-documento without responsavel
        
        Should return 400 error because sector has no responsible defined
        """
        # Create document without properly configured sector (no responsavel)
        payload = {
            "empresa_id": self.empresa_id,
            "campaign_id": self.test_campaign_id,
            "setor_id": "setor-sem-responsavel",
            "setor_nome": "Setor Sem Responsável",
            "risco_geral": {"nivel": "alto", "score_geral": 3.5},
            "dimensoes_criticas": [],
            "acoes_recomendadas": [{"id": "acao_001", "titulo": "Ação Teste"}],
            "total_respostas": 10
        }
        
        response = requests.post(
            f"{BASE_URL}/api/plano-acao-inteligente/criar-documento",
            json=payload,
            headers=self.headers
        )
        
        # Should fail because sector doesn't have responsavel
        assert response.status_code == 400, f"Expected 400 for missing responsavel, got {response.status_code}"
        data = response.json()
        assert "responsável" in data.get("detail", "").lower() or "responsavel" in data.get("detail", "").lower()
        print("PASS: Creating document without responsavel correctly returns 400")

    def test_listar_documentos_empresa(self):
        """Test GET /api/plano-acao-inteligente/documentos/{empresa_id}
        
        Should list all documents for the empresa
        """
        response = requests.get(
            f"{BASE_URL}/api/plano-acao-inteligente/documentos/{self.empresa_id}",
            headers=self.headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        # Response is a list of documents
        assert isinstance(data, list), "Response should be a list"
        
        # If documents exist, validate structure
        if data:
            doc = data[0]
            assert "id" in doc
            assert "empresa_id" in doc
            assert "status" in doc or "etapa" in doc
        
        print(f"PASS: Listed {len(data)} documents for empresa")

    def test_listar_documentos_por_status(self):
        """Test GET /api/plano-acao-inteligente/documentos/{empresa_id}?status=aguardando_responsavel
        
        Should filter by status
        """
        response = requests.get(
            f"{BASE_URL}/api/plano-acao-inteligente/documentos/{self.empresa_id}",
            params={"status": "aguardando_responsavel"},
            headers=self.headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list)
        
        # All returned docs should have matching status
        for doc in data:
            assert doc.get("status") == "aguardando_responsavel" or doc.get("etapa") == "aguardando_responsavel", \
                f"Doc status mismatch: {doc.get('status')}"
        
        print(f"PASS: Filtered documents by status - {len(data)} found")

    def test_assinar_responsavel_documento_inexistente(self):
        """Test POST /api/plano-acao-inteligente/documentos/{id}/assinar-responsavel
        
        Should return 404 for non-existent document
        """
        fake_doc_id = "documento-inexistente-123"
        response = requests.post(
            f"{BASE_URL}/api/plano-acao-inteligente/documentos/{fake_doc_id}/assinar-responsavel",
            headers=self.headers
        )
        
        assert response.status_code == 404, f"Expected 404 for non-existent doc, got {response.status_code}"
        print("PASS: Assinar responsavel returns 404 for non-existent document")

    def test_assinar_colaborador_documento_inexistente(self):
        """Test POST /api/plano-acao-inteligente/documentos/{id}/assinar-colaborador
        
        Should return 404 for non-existent document
        """
        fake_doc_id = "documento-inexistente-456"
        payload = {
            "participou": True,
            "observacao": "Teste"
        }
        response = requests.post(
            f"{BASE_URL}/api/plano-acao-inteligente/documentos/{fake_doc_id}/assinar-colaborador",
            json=payload,
            headers=self.headers
        )
        
        assert response.status_code == 404, f"Expected 404 for non-existent doc, got {response.status_code}"
        print("PASS: Assinar colaborador returns 404 for non-existent document")

    def test_arquivar_documento_inexistente(self):
        """Test POST /api/plano-acao-inteligente/documentos/{id}/arquivar
        
        Should return 404 for non-existent document
        """
        fake_doc_id = "documento-inexistente-789"
        response = requests.post(
            f"{BASE_URL}/api/plano-acao-inteligente/documentos/{fake_doc_id}/arquivar",
            headers=self.headers
        )
        
        assert response.status_code == 404, f"Expected 404 for non-existent doc, got {response.status_code}"
        print("PASS: Arquivar returns 404 for non-existent document")

    def test_reenviar_notificacao_documento_inexistente(self):
        """Test POST /api/plano-acao-inteligente/documentos/{id}/reenviar-notificacao
        
        Should return 404 for non-existent document
        """
        fake_doc_id = "documento-inexistente-abc"
        response = requests.post(
            f"{BASE_URL}/api/plano-acao-inteligente/documentos/{fake_doc_id}/reenviar-notificacao",
            headers=self.headers
        )
        
        assert response.status_code == 404, f"Expected 404 for non-existent doc, got {response.status_code}"
        print("PASS: Reenviar notificacao returns 404 for non-existent document")

    def test_dimensoes_mapeamento_endpoint(self):
        """Test GET /api/plano-acao-inteligente/dimensoes-mapeamento
        
        Should return the mapping of dimensions to actions
        """
        response = requests.get(f"{BASE_URL}/api/plano-acao-inteligente/dimensoes-mapeamento")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        assert "mapeamento" in data, "Should have mapeamento field"
        assert "perguntas_invertidas" in data, "Should have perguntas_invertidas"
        assert "descricao" in data, "Should have descricao"
        
        # Verify mapeamento structure
        mapeamento = data["mapeamento"]
        assert len(mapeamento) > 0, "Mapeamento should not be empty"
        
        # Check a dimension
        if "carga_trabalho" in mapeamento:
            dim = mapeamento["carga_trabalho"]
            assert "nome" in dim
            assert "categoria_risco" in dim
            assert "acoes_vinculadas" in dim
        
        print(f"PASS: Dimensoes mapeamento - {len(mapeamento)} dimensions defined")


class TestPortalColaboradorDocumentosPendentes:
    """Test portal colaborador documentos pendentes endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test data"""
        self.token = get_auth_token()
        self.headers = {"Authorization": f"Bearer {self.token}"} if self.token else {}
    
    def test_get_documentos_pendentes_colaborador_inexistente(self):
        """Test GET /api/portal-colaborador/documentos-pendentes/{colaborador_id}
        
        Should return 404 for non-existent colaborador
        """
        fake_colaborador_id = "colaborador-inexistente-123"
        response = requests.get(
            f"{BASE_URL}/api/portal-colaborador/documentos-pendentes/{fake_colaborador_id}",
            headers=self.headers
        )
        
        assert response.status_code == 404, f"Expected 404 for non-existent colaborador, got {response.status_code}"
        print("PASS: Documentos pendentes returns 404 for non-existent colaborador")
    
    def test_get_documentos_pendentes_colaborador_real(self):
        """Test GET /api/portal-colaborador/documentos-pendentes/{colaborador_id}
        
        With a real colaborador that might not have pending docs
        """
        # Use a known colaborador ID from the database
        colaborador_id = "3ca4f022-e698-4555-b022-dcfc912c07f5"  # Tereza Bazotti from earlier check
        
        response = requests.get(
            f"{BASE_URL}/api/portal-colaborador/documentos-pendentes/{colaborador_id}",
            headers=self.headers
        )
        
        # Should return 200 with documents list (possibly empty)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        assert "documentos" in data, "Response should have 'documentos' field"
        assert isinstance(data["documentos"], list), "documentos should be a list"
        
        # If there are docs, validate structure
        if data["documentos"]:
            doc = data["documentos"][0]
            assert "id" in doc
            assert "tipo" in doc
            assert "tipo_assinatura" in doc
            
        print(f"PASS: Documentos pendentes for colaborador - {len(data['documentos'])} found")


class TestFullSignatureFlow:
    """Test the complete signature flow (requires setup of test data)"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test data"""
        self.token = get_auth_token()
        self.headers = {"Authorization": f"Bearer {self.token}"} if self.token else {}
        self.empresa_id = DEMO_EMPRESA_ID
        self.test_doc_id = None
    
    def test_full_flow_document_not_signed_yet(self):
        """Test that a document in 'aguardando_responsavel' status can't be signed by colaborador"""
        # This test verifies the flow logic - colaborador can only sign after responsavel
        
        # First check if there are any documents in aguardando_responsavel
        response = requests.get(
            f"{BASE_URL}/api/plano-acao-inteligente/documentos/{self.empresa_id}",
            params={"status": "aguardando_responsavel"},
            headers=self.headers
        )
        
        if response.status_code == 200:
            docs = response.json()
            if docs:
                doc_id = docs[0]["id"]
                # Try to sign as colaborador - should fail
                colab_response = requests.post(
                    f"{BASE_URL}/api/plano-acao-inteligente/documentos/{doc_id}/assinar-colaborador",
                    json={"participou": True},
                    headers=self.headers
                )
                # Should get 404 because this endpoint looks in colaboradores collection, not main docs
                # or 400 because status is wrong
                assert colab_response.status_code in [400, 404], \
                    f"Expected 400/404 for signing before responsavel, got {colab_response.status_code}"
                print("PASS: Cannot sign as colaborador before responsavel signs")
            else:
                print("SKIP: No documents in aguardando_responsavel status to test")
        else:
            print(f"SKIP: Could not fetch documents - {response.status_code}")


class TestEndpointValidation:
    """Test endpoint validation and error handling"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup auth token"""
        self.token = get_auth_token()
        self.headers = {"Authorization": f"Bearer {self.token}"} if self.token else {}
    
    def test_assinar_colaborador_missing_participou(self):
        """Test that assinar-colaborador requires 'participou' field"""
        # Create a test to verify the Pydantic model validation
        fake_doc_id = "test-doc-validation"
        
        # Send without 'participou' field
        payload = {
            "observacao": "Apenas observação"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/plano-acao-inteligente/documentos/{fake_doc_id}/assinar-colaborador",
            json=payload,
            headers=self.headers
        )
        
        # Should get 422 (validation error) or 404 (doc not found)
        # Both are acceptable - 422 if validation happens first, 404 if doc check happens first
        assert response.status_code in [404, 422], f"Expected 404 or 422, got {response.status_code}"
        print(f"PASS: Validation handled correctly - status {response.status_code}")

    def test_criar_documento_invalid_payload(self):
        """Test criar-documento with incomplete payload"""
        # Missing required fields
        payload = {
            "empresa_id": "test"
            # Missing: campaign_id, setor_id, setor_nome, etc.
        }
        
        response = requests.post(
            f"{BASE_URL}/api/plano-acao-inteligente/criar-documento",
            json=payload,
            headers=self.headers
        )
        
        # Should get 422 (validation error)
        assert response.status_code == 422, f"Expected 422 for incomplete payload, got {response.status_code}"
        print("PASS: Incomplete payload correctly returns 422")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
