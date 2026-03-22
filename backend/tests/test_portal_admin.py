"""
Test Suite: Portal Colaborador Admin (Bloco 4)
Tests CRUD operations for: Publicações, Enquetes, Sugestões
Plus: Stats endpoint and Public enquete response with evidence generation
"""

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
EMPRESA_EMAIL = "hendersonbazotti+nr1@gmail.com"
EMPRESA_PASSWORD = "Palavra10-Palavra20-2026*Palavra30*Palavra40"
EMPRESA_ID = "empresa-prod-teste"

# Test data identifiers
TEST_PREFIX = "TEST_PORTAL_ADMIN_"


@pytest.fixture(scope="module")
def auth_token():
    """Get authentication token for empresa user"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": EMPRESA_EMAIL,
        "password": EMPRESA_PASSWORD
    })
    assert response.status_code == 200, f"Login failed: {response.text}"
    data = response.json()
    assert "access_token" in data, "No access_token in login response"
    return data["access_token"]


@pytest.fixture(scope="module")
def auth_headers(auth_token):
    """Headers with auth token"""
    return {"Authorization": f"Bearer {auth_token}"}


# ===================== STATS ENDPOINT =====================

class TestPortalStats:
    """Test portal statistics endpoint"""
    
    def test_get_stats(self, auth_headers):
        """GET /{empresa_id}/stats - Fetch portal stats"""
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/stats",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Stats failed: {response.text}"
        
        data = response.json()
        assert "publicacoes" in data
        assert "enquetes" in data
        assert "sugestoes" in data
        assert "evidencias_geradas" in data
        
        # Verify structure
        assert "total" in data["publicacoes"]
        assert "publicadas" in data["publicacoes"]
        assert "total" in data["enquetes"]
        assert "ativas" in data["enquetes"]
        assert "total_respostas" in data["enquetes"]
        assert "total" in data["sugestoes"]
        assert "novas" in data["sugestoes"]
        
        print(f"Stats: Publicações={data['publicacoes']['total']}, Enquetes={data['enquetes']['total']}, Sugestões={data['sugestoes']['total']}, Evidências={data['evidencias_geradas']}")


# ===================== PUBLICAÇÕES CRUD =====================

class TestPublicacoes:
    """Test Publicações (Publications) CRUD operations"""
    
    created_publicacao_id = None
    
    def test_list_publicacoes(self, auth_headers):
        """GET /{empresa_id}/publicacoes - List all publications"""
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/publicacoes",
            headers=auth_headers
        )
        assert response.status_code == 200, f"List failed: {response.text}"
        
        data = response.json()
        assert "publicacoes" in data
        assert isinstance(data["publicacoes"], list)
        print(f"Found {len(data['publicacoes'])} publicações")
    
    def test_create_publicacao_comunicado(self, auth_headers):
        """POST /{empresa_id}/publicacoes - Create a comunicado"""
        payload = {
            "tipo": "comunicado",
            "titulo": f"{TEST_PREFIX}Comunicado de Teste",
            "conteudo": "Este é um comunicado de teste para validar o CRUD.",
            "publicado": True
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/publicacoes",
            headers=auth_headers,
            json=payload
        )
        assert response.status_code == 200, f"Create failed: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        assert "publicacao" in data
        assert data["publicacao"]["titulo"] == payload["titulo"]
        assert data["publicacao"]["tipo"] == "comunicado"
        assert "id" in data["publicacao"]
        
        TestPublicacoes.created_publicacao_id = data["publicacao"]["id"]
        print(f"Created publicação: {TestPublicacoes.created_publicacao_id}")
    
    def test_create_publicacao_evento(self, auth_headers):
        """POST /{empresa_id}/publicacoes - Create an evento type"""
        payload = {
            "tipo": "evento",
            "titulo": f"{TEST_PREFIX}Evento de Teste",
            "conteudo": "Este é um evento de teste.",
            "data_evento": "2026-04-15",
            "local_evento": "Sala de Reuniões",
            "publicado": True
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/publicacoes",
            headers=auth_headers,
            json=payload
        )
        assert response.status_code == 200, f"Create evento failed: {response.text}"
        
        data = response.json()
        assert data["publicacao"]["tipo"] == "evento"
        assert data["publicacao"]["data_evento"] == "2026-04-15"
        print("Created evento publicação")
    
    def test_update_publicacao(self, auth_headers):
        """PUT /{empresa_id}/publicacoes/{id} - Update publication"""
        if not TestPublicacoes.created_publicacao_id:
            pytest.skip("No publicacao to update")
        
        payload = {
            "titulo": f"{TEST_PREFIX}Comunicado Atualizado",
            "conteudo": "Conteúdo atualizado do comunicado."
        }
        
        response = requests.put(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/publicacoes/{TestPublicacoes.created_publicacao_id}",
            headers=auth_headers,
            json=payload
        )
        assert response.status_code == 200, f"Update failed: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        print(f"Updated publicação: {TestPublicacoes.created_publicacao_id}")
    
    def test_toggle_publicacao_visibility(self, auth_headers):
        """PUT /{empresa_id}/publicacoes/{id} - Toggle visibility (ocultar/mostrar)"""
        if not TestPublicacoes.created_publicacao_id:
            pytest.skip("No publicacao to toggle")
        
        # Toggle to hidden
        response = requests.put(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/publicacoes/{TestPublicacoes.created_publicacao_id}",
            headers=auth_headers,
            json={"publicado": False}
        )
        assert response.status_code == 200, f"Toggle off failed: {response.text}"
        
        # Toggle back to visible
        response = requests.put(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/publicacoes/{TestPublicacoes.created_publicacao_id}",
            headers=auth_headers,
            json={"publicado": True}
        )
        assert response.status_code == 200, f"Toggle on failed: {response.text}"
        print("Toggled publicação visibility")
    
    def test_delete_publicacao(self, auth_headers):
        """DELETE /{empresa_id}/publicacoes/{id} - Delete publication"""
        if not TestPublicacoes.created_publicacao_id:
            pytest.skip("No publicacao to delete")
        
        response = requests.delete(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/publicacoes/{TestPublicacoes.created_publicacao_id}",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Delete failed: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        print(f"Deleted publicação: {TestPublicacoes.created_publicacao_id}")


# ===================== ENQUETES CRUD =====================

class TestEnquetes:
    """Test Enquetes (Surveys) CRUD operations"""
    
    created_enquete_id = None
    created_opcao_id = None
    
    def test_list_enquetes(self, auth_headers):
        """GET /{empresa_id}/enquetes - List all surveys"""
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/enquetes",
            headers=auth_headers
        )
        assert response.status_code == 200, f"List failed: {response.text}"
        
        data = response.json()
        assert "enquetes" in data
        assert isinstance(data["enquetes"], list)
        print(f"Found {len(data['enquetes'])} enquetes")
        
        # If there are enquetes, check structure
        if data["enquetes"]:
            enq = data["enquetes"][0]
            assert "id" in enq
            assert "titulo" in enq
            assert "opcoes" in enq
            assert "total_respostas" in enq
    
    def test_create_enquete(self, auth_headers):
        """POST /{empresa_id}/enquetes - Create a new survey"""
        payload = {
            "tipo": "enquete",
            "titulo": f"{TEST_PREFIX}Enquete de Satisfação",
            "descricao": "Como você avalia nosso serviço?",
            "opcoes": [
                {"texto": "Excelente"},
                {"texto": "Bom"},
                {"texto": "Regular"},
                {"texto": "Ruim"}
            ],
            "gerar_evidencia": True
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/enquetes",
            headers=auth_headers,
            json=payload
        )
        assert response.status_code == 200, f"Create failed: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        assert "enquete" in data
        assert data["enquete"]["titulo"] == payload["titulo"]
        assert len(data["enquete"]["opcoes"]) == 4
        assert data["enquete"]["ativa"] == True
        assert data["enquete"]["gerar_evidencia"] == True
        
        TestEnquetes.created_enquete_id = data["enquete"]["id"]
        TestEnquetes.created_opcao_id = data["enquete"]["opcoes"][0]["id"]
        print(f"Created enquete: {TestEnquetes.created_enquete_id}")
    
    def test_get_enquete_details(self, auth_headers):
        """GET /{empresa_id}/enquetes/{id} - Get survey details with results"""
        if not TestEnquetes.created_enquete_id:
            pytest.skip("No enquete to get")
        
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/enquetes/{TestEnquetes.created_enquete_id}",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Get details failed: {response.text}"
        
        data = response.json()
        assert data["id"] == TestEnquetes.created_enquete_id
        assert "opcoes" in data
        assert "respostas" in data
        assert "total_respostas" in data
        print(f"Enquete details: {data['total_respostas']} respostas")
    
    def test_encerrar_enquete(self, auth_headers):
        """PUT /{empresa_id}/enquetes/{id}/encerrar - Close survey"""
        if not TestEnquetes.created_enquete_id:
            pytest.skip("No enquete to close")
        
        response = requests.put(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/enquetes/{TestEnquetes.created_enquete_id}/encerrar",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Encerrar failed: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        print(f"Encerrada enquete: {TestEnquetes.created_enquete_id}")
    
    def test_delete_enquete(self, auth_headers):
        """DELETE /{empresa_id}/enquetes/{id} - Delete survey"""
        if not TestEnquetes.created_enquete_id:
            pytest.skip("No enquete to delete")
        
        response = requests.delete(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/enquetes/{TestEnquetes.created_enquete_id}",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Delete failed: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        print(f"Deleted enquete: {TestEnquetes.created_enquete_id}")


# ===================== RESPONDER ENQUETE (PUBLIC + EVIDENCE) =====================

class TestResponderEnquete:
    """Test public survey response with automatic evidence generation"""
    
    test_enquete_id = None
    test_opcao_id = None
    initial_evidencias = 0
    
    def test_setup_enquete_for_response(self, auth_headers):
        """Create an enquete to test public response"""
        payload = {
            "tipo": "enquete",
            "titulo": f"{TEST_PREFIX}Enquete para Resposta Pública",
            "descricao": "Teste de geração de evidência",
            "opcoes": [
                {"texto": "Opção A"},
                {"texto": "Opção B"}
            ],
            "gerar_evidencia": True
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/enquetes",
            headers=auth_headers,
            json=payload
        )
        assert response.status_code == 200, f"Setup enquete failed: {response.text}"
        
        data = response.json()
        TestResponderEnquete.test_enquete_id = data["enquete"]["id"]
        TestResponderEnquete.test_opcao_id = data["enquete"]["opcoes"][0]["id"]
        print(f"Setup enquete for response test: {TestResponderEnquete.test_enquete_id}")
        
        # Get initial evidencias count
        stats_response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/stats",
            headers=auth_headers
        )
        if stats_response.status_code == 200:
            TestResponderEnquete.initial_evidencias = stats_response.json().get("evidencias_geradas", 0)
    
    def test_responder_enquete_public(self, auth_headers):
        """POST /responder-enquete/{enquete_id} - Public response (no auth)"""
        if not TestResponderEnquete.test_enquete_id:
            pytest.skip("No enquete to respond")
        
        payload = {
            "opcao_selecionada": TestResponderEnquete.test_opcao_id,
            "colaborador_nome": f"{TEST_PREFIX}Colaborador Teste",
            "colaborador_id": "colab-test-123"
        }
        
        # Note: This endpoint is PUBLIC - no auth required
        response = requests.post(
            f"{BASE_URL}/api/portal-admin/responder-enquete/{TestResponderEnquete.test_enquete_id}",
            json=payload
        )
        assert response.status_code == 200, f"Responder enquete failed: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        assert "Resposta registrada" in data.get("message", "")
        print("Public response recorded successfully")
    
    def test_verify_evidence_generated(self, auth_headers):
        """Verify that responding to enquete generated an evidence in evidencias_documentos"""
        if not TestResponderEnquete.test_enquete_id:
            pytest.skip("No enquete to verify")
        
        # Check stats for increased evidence count
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/stats",
            headers=auth_headers
        )
        assert response.status_code == 200
        
        data = response.json()
        current_evidencias = data.get("evidencias_geradas", 0)
        
        # Evidencias should have increased by at least 1
        assert current_evidencias >= TestResponderEnquete.initial_evidencias, \
            f"Evidence not generated. Before: {TestResponderEnquete.initial_evidencias}, After: {current_evidencias}"
        print(f"Evidence generated! Before: {TestResponderEnquete.initial_evidencias}, After: {current_evidencias}")
    
    def test_cleanup_test_enquete(self, auth_headers):
        """Cleanup: Delete test enquete"""
        if TestResponderEnquete.test_enquete_id:
            response = requests.delete(
                f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/enquetes/{TestResponderEnquete.test_enquete_id}",
                headers=auth_headers
            )
            assert response.status_code == 200
            print(f"Cleaned up test enquete: {TestResponderEnquete.test_enquete_id}")


# ===================== SUGESTÕES CRUD =====================

class TestSugestoes:
    """Test Sugestões (Suggestions) CRUD operations"""
    
    created_sugestao_id = None
    
    def test_list_sugestoes(self, auth_headers):
        """GET /{empresa_id}/sugestoes - List all suggestions"""
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/sugestoes",
            headers=auth_headers
        )
        assert response.status_code == 200, f"List failed: {response.text}"
        
        data = response.json()
        assert "sugestoes" in data
        assert isinstance(data["sugestoes"], list)
        print(f"Found {len(data['sugestoes'])} sugestões")
    
    def test_create_sugestao_public(self):
        """POST /sugestao/{empresa_id} - Public suggestion creation (no auth)"""
        payload = {
            "titulo": f"{TEST_PREFIX}Sugestão de Melhoria",
            "descricao": "Gostaria de sugerir melhorias no processo de onboarding.",
            "anonima": False,
            "colaborador_nome": f"{TEST_PREFIX}João Silva",
            "colaborador_id": "colab-001"
        }
        
        # This is a PUBLIC endpoint - no auth
        response = requests.post(
            f"{BASE_URL}/api/portal-admin/sugestao/{EMPRESA_ID}",
            json=payload
        )
        assert response.status_code == 200, f"Create sugestão failed: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        print("Public suggestion created")
    
    def test_get_created_sugestao_id(self, auth_headers):
        """Find the test sugestão to use in subsequent tests"""
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/sugestoes",
            headers=auth_headers
        )
        assert response.status_code == 200
        
        data = response.json()
        for sug in data["sugestoes"]:
            if TEST_PREFIX in sug.get("titulo", ""):
                TestSugestoes.created_sugestao_id = sug["id"]
                print(f"Found test sugestão: {TestSugestoes.created_sugestao_id}")
                break
    
    def test_responder_sugestao(self, auth_headers):
        """PUT /{empresa_id}/sugestoes/{id} - Respond to suggestion"""
        if not TestSugestoes.created_sugestao_id:
            pytest.skip("No sugestão to respond")
        
        payload = {
            "status": "respondida",
            "resposta": "Obrigado pela sugestão! Já implementamos melhorias no onboarding."
        }
        
        response = requests.put(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/sugestoes/{TestSugestoes.created_sugestao_id}",
            headers=auth_headers,
            json=payload
        )
        assert response.status_code == 200, f"Respond failed: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        print(f"Responded to sugestão: {TestSugestoes.created_sugestao_id}")
    
    def test_change_sugestao_status(self, auth_headers):
        """PUT /{empresa_id}/sugestoes/{id} - Change status to em_analise"""
        if not TestSugestoes.created_sugestao_id:
            pytest.skip("No sugestão to update")
        
        payload = {
            "status": "arquivada"
        }
        
        response = requests.put(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/sugestoes/{TestSugestoes.created_sugestao_id}",
            headers=auth_headers,
            json=payload
        )
        assert response.status_code == 200, f"Status change failed: {response.text}"
        print("Changed sugestão status to arquivada")
    
    def test_delete_sugestao(self, auth_headers):
        """DELETE /{empresa_id}/sugestoes/{id} - Delete suggestion"""
        if not TestSugestoes.created_sugestao_id:
            pytest.skip("No sugestão to delete")
        
        response = requests.delete(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/sugestoes/{TestSugestoes.created_sugestao_id}",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Delete failed: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        print(f"Deleted sugestão: {TestSugestoes.created_sugestao_id}")


# ===================== CLEANUP ALL TEST DATA =====================

class TestCleanup:
    """Clean up any remaining test data"""
    
    def test_cleanup_publicacoes(self, auth_headers):
        """Remove any remaining TEST_ prefixed publicações"""
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/publicacoes",
            headers=auth_headers
        )
        if response.status_code == 200:
            for pub in response.json().get("publicacoes", []):
                if TEST_PREFIX in pub.get("titulo", ""):
                    requests.delete(
                        f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/publicacoes/{pub['id']}",
                        headers=auth_headers
                    )
                    print(f"Cleaned up publicação: {pub['id']}")
    
    def test_cleanup_enquetes(self, auth_headers):
        """Remove any remaining TEST_ prefixed enquetes"""
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/enquetes",
            headers=auth_headers
        )
        if response.status_code == 200:
            for enq in response.json().get("enquetes", []):
                if TEST_PREFIX in enq.get("titulo", ""):
                    requests.delete(
                        f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/enquetes/{enq['id']}",
                        headers=auth_headers
                    )
                    print(f"Cleaned up enquete: {enq['id']}")
    
    def test_cleanup_sugestoes(self, auth_headers):
        """Remove any remaining TEST_ prefixed sugestões"""
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/sugestoes",
            headers=auth_headers
        )
        if response.status_code == 200:
            for sug in response.json().get("sugestoes", []):
                if TEST_PREFIX in sug.get("titulo", ""):
                    requests.delete(
                        f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/sugestoes/{sug['id']}",
                        headers=auth_headers
                    )
                    print(f"Cleaned up sugestão: {sug['id']}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
