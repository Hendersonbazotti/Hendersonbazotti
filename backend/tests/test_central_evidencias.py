"""
Test Central de Evidências NR-1 Module
Tests for:
- GET /api/evidencias-nr1/documentos/{company_id} - list documents
- POST /api/evidencias-nr1/documentos/{company_id} - create document
- GET /api/evidencias-nr1/estatisticas/{company_id} - statistics
- POST /api/evidencias-nr1/assinaturas/solicitar - request signatures
- GET /api/evidencias-nr1/assinaturas/verificar/{token} - verify link
- POST /api/evidencias-nr1/assinaturas/assinar/{token} - sign document
- GET /api/evidencias-nr1/tipos-documento - list document types
"""

import pytest
import requests
import os
import uuid
import base64

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
EMPRESA_EMAIL = "hendersonbazotti+nr1@gmail.com"
EMPRESA_PASSWORD = "Palavra10-Palavra20-2026*Palavra30*Palavra40"


class TestAuthSetup:
    """Get authentication token and empresa_id"""
    token = None
    empresa_id = None
    
    @pytest.fixture(autouse=True, scope="class")
    def setup_auth(self, request):
        """Login and get token"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": EMPRESA_EMAIL, "password": EMPRESA_PASSWORD}
        )
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        request.cls.token = data.get("access_token")
        request.cls.empresa_id = data.get("user", {}).get("empresa_id") or data.get("user", {}).get("tenant_id")
        assert request.cls.token, "No token received"
        assert request.cls.empresa_id, "No empresa_id found"
        print(f"Login successful. Empresa ID: {request.cls.empresa_id}")


class TestTiposDocumento:
    """Test document types endpoint (public)"""
    
    def test_listar_tipos_documento(self):
        """GET /api/evidencias-nr1/tipos-documento - list document types"""
        response = requests.get(f"{BASE_URL}/api/evidencias-nr1/tipos-documento")
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert "tipos" in data
        assert len(data["tipos"]) > 0
        
        # Verify expected types exist
        valores = [t["value"] for t in data["tipos"]]
        assert "ata" in valores
        assert "plano_acao" in valores
        assert "relatorio" in valores
        print(f"✓ Found {len(data['tipos'])} document types")


class TestDocumentosEndpoints(TestAuthSetup):
    """Test documents CRUD endpoints"""
    document_id = None
    
    def test_criar_documento(self):
        """POST /api/evidencias-nr1/documentos/{company_id} - create document"""
        headers = {"Authorization": f"Bearer {self.token}"}
        payload = {
            "type": "ata",
            "title": f"TEST_Ata de Teste {uuid.uuid4().hex[:8]}",
            "description": "Documento de teste para validação",
            "content": "<p>Conteúdo de teste da ata de reunião</p>",
            "tags": ["teste", "validacao"],
            "visibility": "rh_only"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/documentos/{self.empresa_id}",
            json=payload,
            headers=headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data.get("success") == True
        assert "document_id" in data
        TestDocumentosEndpoints.document_id = data["document_id"]
        print(f"✓ Document created: {data['document_id']}")
    
    def test_listar_documentos(self):
        """GET /api/evidencias-nr1/documentos/{company_id} - list documents"""
        headers = {"Authorization": f"Bearer {self.token}"}
        response = requests.get(
            f"{BASE_URL}/api/evidencias-nr1/documentos/{self.empresa_id}",
            headers=headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert "documentos" in data
        assert "total" in data
        assert "stats" in data
        print(f"✓ Listed {data['total']} documents")
    
    def test_listar_documentos_com_filtros(self):
        """GET /api/evidencias-nr1/documentos/{company_id} - list with filters"""
        headers = {"Authorization": f"Bearer {self.token}"}
        
        # Filter by type
        response = requests.get(
            f"{BASE_URL}/api/evidencias-nr1/documentos/{self.empresa_id}?type=ata",
            headers=headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        # All returned should be ata type
        for doc in data.get("documentos", []):
            assert doc["type"] == "ata"
        print(f"✓ Filter by type working - found {len(data.get('documentos', []))} atas")
    
    def test_obter_documento_detalhes(self):
        """GET /api/evidencias-nr1/documentos/{company_id}/{document_id} - get details"""
        if not TestDocumentosEndpoints.document_id:
            pytest.skip("No document created yet")
        
        headers = {"Authorization": f"Bearer {self.token}"}
        response = requests.get(
            f"{BASE_URL}/api/evidencias-nr1/documentos/{self.empresa_id}/{TestDocumentosEndpoints.document_id}",
            headers=headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert "documento" in data
        assert "assinaturas" in data
        assert "versoes" in data
        assert "audit_logs" in data
        assert data["documento"]["id"] == TestDocumentosEndpoints.document_id
        print(f"✓ Document details retrieved")


class TestEstatisticasEndpoint(TestAuthSetup):
    """Test statistics endpoint"""
    
    def test_obter_estatisticas(self):
        """GET /api/evidencias-nr1/estatisticas/{company_id} - get stats"""
        headers = {"Authorization": f"Bearer {self.token}"}
        response = requests.get(
            f"{BASE_URL}/api/evidencias-nr1/estatisticas/{self.empresa_id}",
            headers=headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert "total" in data
        assert "por_status" in data
        assert "por_tipo" in data
        assert "assinaturas_pendentes" in data
        print(f"✓ Statistics: total={data['total']}, pending signatures={data['assinaturas_pendentes']}")


class TestAssinaturasEndpoints(TestAuthSetup):
    """Test signature flow endpoints"""
    document_id = None
    signature_token = None
    
    @pytest.fixture(autouse=True, scope="class")
    def create_test_document(self, request):
        """Create a document for signature tests"""
        # First get auth
        login_response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": EMPRESA_EMAIL, "password": EMPRESA_PASSWORD}
        )
        assert login_response.status_code == 200
        data = login_response.json()
        token = data.get("access_token")
        empresa_id = data.get("user", {}).get("empresa_id") or data.get("user", {}).get("tenant_id")
        request.cls.token = token
        request.cls.empresa_id = empresa_id
        
        # Create document for signature
        headers = {"Authorization": f"Bearer {token}"}
        payload = {
            "type": "politica",
            "title": f"TEST_Política para Assinatura {uuid.uuid4().hex[:8]}",
            "description": "Documento para teste de assinatura",
            "content": "<p>Conteúdo da política a ser assinada</p>",
            "tags": ["teste-assinatura"],
            "visibility": "company"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/documentos/{empresa_id}",
            json=payload,
            headers=headers
        )
        if response.status_code == 200:
            request.cls.document_id = response.json()["document_id"]
            print(f"Created test document: {request.cls.document_id}")
    
    def test_solicitar_assinaturas(self):
        """POST /api/evidencias-nr1/assinaturas/solicitar - request signatures"""
        if not self.document_id:
            pytest.skip("No document available for signature")
        
        headers = {"Authorization": f"Bearer {self.token}"}
        payload = {
            "document_id": self.document_id,
            "signers": [
                {
                    "name": "Colaborador Teste",
                    "email": "teste@example.com",
                    "phone": "11999999999",
                    "role": "colaborador"
                }
            ],
            "expires_days": 7,
            "send_sms": False
        }
        
        response = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/solicitar",
            json=payload,
            headers=headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data.get("success") == True
        assert "links" in data
        assert len(data["links"]) == 1
        
        # Save token for next tests
        TestAssinaturasEndpoints.signature_token = data["links"][0]["token"]
        print(f"✓ Signature requested. Token: {TestAssinaturasEndpoints.signature_token[:20]}...")
    
    def test_verificar_link_assinatura(self):
        """GET /api/evidencias-nr1/assinaturas/verificar/{token} - verify link"""
        if not TestAssinaturasEndpoints.signature_token:
            pytest.skip("No signature token available")
        
        response = requests.get(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/verificar/{TestAssinaturasEndpoints.signature_token}"
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data.get("status") == "pending"
        assert "documento" in data
        assert data["documento"]["title"] is not None
        print(f"✓ Link verified: status={data['status']}, document={data['documento']['title']}")
    
    def test_verificar_link_invalido(self):
        """GET /api/evidencias-nr1/assinaturas/verificar/{token} - invalid token"""
        response = requests.get(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/verificar/token-invalido-12345"
        )
        assert response.status_code == 404, f"Should return 404 for invalid token: {response.text}"
        print("✓ Invalid token returns 404")
    
    def test_assinar_documento_sem_aceite(self):
        """POST /api/evidencias-nr1/assinaturas/assinar/{token} - without LGPD consent"""
        if not TestAssinaturasEndpoints.signature_token:
            pytest.skip("No signature token available")
        
        payload = {
            "method": "typed",
            "typed_name": "Colaborador Teste",
            "consent_lgpd": False  # Should fail
        }
        
        response = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/assinar/{TestAssinaturasEndpoints.signature_token}",
            json=payload
        )
        assert response.status_code == 400, f"Should require LGPD consent: {response.text}"
        print("✓ LGPD consent validation working")
    
    def test_assinar_documento_completo(self):
        """POST /api/evidencias-nr1/assinaturas/assinar/{token} - complete signature"""
        if not TestAssinaturasEndpoints.signature_token:
            pytest.skip("No signature token available")
        
        # Create a simple base64 signature image (1x1 white pixel PNG)
        fake_signature = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        
        payload = {
            "method": "draw",
            "signature_base64": f"data:image/png;base64,{fake_signature}",
            "typed_name": "Colaborador Teste",
            "consent_lgpd": True
        }
        
        response = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/assinar/{TestAssinaturasEndpoints.signature_token}",
            json=payload
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data.get("success") == True
        assert "signature_hash" in data
        assert "signed_at" in data
        print(f"✓ Document signed. Hash: {data['signature_hash'][:20]}...")
    
    def test_verificar_link_ja_assinado(self):
        """GET /api/evidencias-nr1/assinaturas/verificar/{token} - already signed"""
        if not TestAssinaturasEndpoints.signature_token:
            pytest.skip("No signature token available")
        
        response = requests.get(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/verificar/{TestAssinaturasEndpoints.signature_token}"
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data.get("status") == "already_signed"
        print("✓ Already signed document shows correct status")
    
    def test_assinar_documento_ja_assinado(self):
        """POST /api/evidencias-nr1/assinaturas/assinar/{token} - already signed"""
        if not TestAssinaturasEndpoints.signature_token:
            pytest.skip("No signature token available")
        
        payload = {
            "method": "typed",
            "typed_name": "Colaborador Teste",
            "consent_lgpd": True
        }
        
        response = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/assinar/{TestAssinaturasEndpoints.signature_token}",
            json=payload
        )
        assert response.status_code == 400, f"Should reject already signed: {response.text}"
        print("✓ Cannot sign already signed document")


class TestCleanup(TestAuthSetup):
    """Cleanup test data"""
    
    def test_cleanup_test_documents(self):
        """Archive test documents"""
        headers = {"Authorization": f"Bearer {self.token}"}
        
        # List all test documents
        response = requests.get(
            f"{BASE_URL}/api/evidencias-nr1/documentos/{self.empresa_id}?search=TEST_",
            headers=headers
        )
        
        if response.status_code == 200:
            data = response.json()
            for doc in data.get("documentos", []):
                if doc["title"].startswith("TEST_"):
                    # Archive test document
                    requests.delete(
                        f"{BASE_URL}/api/evidencias-nr1/documentos/{self.empresa_id}/{doc['id']}",
                        headers=headers
                    )
            print(f"✓ Cleaned up test documents")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
