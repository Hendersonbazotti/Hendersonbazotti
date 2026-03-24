"""
Test Portal Colaborador - Documentos and Assinatura Flow
Tests the document listing and signing functionality for employees
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://social-platform-65.preview.emergentagent.com')

# Test credentials
COLABORADOR_EMAIL = "colaborador1@empresa.piloto.com"
COLABORADOR_SENHA = "Colab@2026"


class TestPortalColaboradorDocumentos:
    """Portal Colaborador - Documents and Signature Tests"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        self.colaborador_id = None
        self.empresa_id = None
        self.token = None
    
    def test_01_portal_login(self):
        """Test Portal Colaborador login"""
        response = self.session.post(
            f"{BASE_URL}/api/portal-colaborador/login",
            json={
                "email": COLABORADOR_EMAIL,
                "senha": COLABORADOR_SENHA
            }
        )
        
        assert response.status_code == 200, f"Login failed: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        assert "token" in data
        assert "colaborador" in data
        
        colaborador = data["colaborador"]
        assert colaborador.get("email") == COLABORADOR_EMAIL
        assert "id" in colaborador
        assert "empresa_id" in colaborador
        
        # Store for next tests
        self.__class__.colaborador_id = colaborador["id"]
        self.__class__.empresa_id = colaborador["empresa_id"]
        self.__class__.token = data["token"]
        
        print(f"Login successful: {colaborador.get('nome_completo')}")
        print(f"Colaborador ID: {self.__class__.colaborador_id}")
        print(f"Empresa ID: {self.__class__.empresa_id}")
    
    def test_02_list_documents(self):
        """Test listing documents for colaborador"""
        assert self.__class__.colaborador_id, "Need to login first"
        assert self.__class__.empresa_id, "Need empresa_id from login"
        
        response = self.session.get(
            f"{BASE_URL}/api/portal-colaborador/documentos/{self.__class__.empresa_id}/{self.__class__.colaborador_id}",
            headers={"Authorization": f"Bearer {self.__class__.token}"}
        )
        
        assert response.status_code == 200, f"Documents list failed: {response.text}"
        
        data = response.json()
        assert "documentos" in data
        
        documentos = data["documentos"]
        print(f"Found {len(documentos)} documents")
        
        # Check for pending documents
        pendentes = [d for d in documentos if d.get("status") == "pendente_assinatura"]
        print(f"Pending documents: {len(pendentes)}")
        
        if pendentes:
            doc = pendentes[0]
            assert "id" in doc
            assert "titulo" in doc
            assert doc.get("tipo") == "plano_acao"
            assert doc.get("tipo_assinatura") in ["responsavel", "colaborador"]
            print(f"Pending document: {doc.get('titulo')}")
    
    def test_03_list_pending_documents(self):
        """Test listing pending documents endpoint"""
        assert self.__class__.colaborador_id, "Need to login first"
        
        response = self.session.get(
            f"{BASE_URL}/api/portal-colaborador/documentos-pendentes/{self.__class__.colaborador_id}",
            headers={"Authorization": f"Bearer {self.__class__.token}"}
        )
        
        assert response.status_code == 200, f"Pending documents failed: {response.text}"
        
        data = response.json()
        assert "documentos" in data
        
        print(f"Pending documents from dedicated endpoint: {len(data['documentos'])}")
    
    def test_04_document_structure(self):
        """Test document structure matches expected fields"""
        assert self.__class__.colaborador_id, "Need to login first"
        assert self.__class__.empresa_id, "Need empresa_id from login"
        
        response = self.session.get(
            f"{BASE_URL}/api/portal-colaborador/documentos/{self.__class__.empresa_id}/{self.__class__.colaborador_id}",
            headers={"Authorization": f"Bearer {self.__class__.token}"}
        )
        
        assert response.status_code == 200
        
        data = response.json()
        documentos = data.get("documentos", [])
        
        if documentos:
            doc = documentos[0]
            
            # Required fields
            required_fields = ["id", "titulo", "tipo", "status"]
            for field in required_fields:
                assert field in doc, f"Missing required field: {field}"
            
            # Pending docs should have tipo_assinatura
            if doc.get("status") == "pendente_assinatura":
                assert "tipo_assinatura" in doc
                assert doc["tipo_assinatura"] in ["responsavel", "colaborador"]
            
            print(f"Document structure validated: {doc.get('titulo')}")


class TestAssinaturaDocumento:
    """Test Document Signature Flow"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
    
    def _login(self):
        """Helper to login and get credentials"""
        response = self.session.post(
            f"{BASE_URL}/api/portal-colaborador/login",
            json={
                "email": COLABORADOR_EMAIL,
                "senha": COLABORADOR_SENHA
            }
        )
        
        if response.status_code == 200:
            data = response.json()
            return {
                "token": data.get("token"),
                "colaborador_id": data["colaborador"]["id"],
                "empresa_id": data["colaborador"]["empresa_id"]
            }
        return None
    
    def test_01_signature_endpoint_exists(self):
        """Test that signature endpoint exists"""
        creds = self._login()
        assert creds, "Login failed"
        
        # Test with invalid data to verify endpoint exists
        response = self.session.post(
            f"{BASE_URL}/api/portal-colaborador/documentos/assinar",
            json={
                "documento_id": "invalid-id",
                "colaborador_id": creds["colaborador_id"],
                "tipo_assinatura": "colaborador",
                "resposta": "sim"
            },
            headers={"Authorization": f"Bearer {creds['token']}"}
        )
        
        # Should return 404 for invalid document, not 500
        assert response.status_code in [404, 400], f"Unexpected status: {response.status_code}"
        print(f"Signature endpoint responded with: {response.status_code}")
    
    def test_02_signature_requires_resposta(self):
        """Test that signature requires resposta field"""
        creds = self._login()
        assert creds, "Login failed"
        
        # Missing resposta
        response = self.session.post(
            f"{BASE_URL}/api/portal-colaborador/documentos/assinar",
            json={
                "documento_id": "some-id",
                "colaborador_id": creds["colaborador_id"],
                "tipo_assinatura": "colaborador"
                # Missing resposta
            },
            headers={"Authorization": f"Bearer {creds['token']}"}
        )
        
        # Should reject due to missing field
        assert response.status_code in [422, 400], f"Should require resposta: {response.status_code}"


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
