"""
Test Suite: FASE 2 - Signature Integration with Trilhas de Evidências
Tests the flow: trilha -> documento -> enviar assinatura -> simular -> assinar

Endpoints tested:
- GET /api/empresa/{company_id}/colaboradores - List employees as signers
- POST /api/evidencias-nr1/assinaturas/solicitar - Create signature links
- GET /api/evidencias-nr1/assinaturas/verificar/{token} - Verify signature link
- POST /api/evidencias-nr1/assinaturas/assinar/{token} - Submit signature
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
EMPRESA_EMAIL = "hendersonbazotti+nr1@gmail.com"
EMPRESA_PASSWORD = "Palavra10-Palavra20-2026*Palavra30*Palavra40"
COMPANY_ID = "empresa-prod-teste"

# Existing active trilha from previous tests
TRILHA_ID = "242b6e42-0239-4898-afc2-79b433161a9a"


class TestSignatureIntegration:
    """Tests for FASE 2 signature integration with Trilhas de Evidências"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token before each test"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": EMPRESA_EMAIL,
            "password": EMPRESA_PASSWORD
        })
        if response.status_code == 200:
            self.token = response.json().get("access_token")
            self.headers = {"Authorization": f"Bearer {self.token}"}
        else:
            pytest.skip("Authentication failed")
    
    # ============ Employee/Colaboradores API ============
    
    def test_list_colaboradores_endpoint_exists(self):
        """Test GET /api/empresa/{company_id}/colaboradores returns proper response"""
        response = requests.get(
            f"{BASE_URL}/api/empresa/{COMPANY_ID}/colaboradores",
            headers=self.headers
        )
        # Should return 200 or empty list, but not 404
        assert response.status_code in [200, 403], f"Expected 200 or 403, got {response.status_code}: {response.text}"
        
        if response.status_code == 200:
            data = response.json()
            assert isinstance(data, list), "Should return a list of colaboradores"
            print(f"✓ Colaboradores endpoint returns {len(data)} employees")
    
    def test_list_colaboradores_structure(self):
        """Test colaboradores list has proper structure for signer selection"""
        response = requests.get(
            f"{BASE_URL}/api/empresa/{COMPANY_ID}/colaboradores",
            headers=self.headers
        )
        
        if response.status_code == 200:
            data = response.json()
            if len(data) > 0:
                employee = data[0]
                # Check fields needed for signature integration
                assert "id" in employee or "email" in employee, "Employee needs id or email"
                print(f"✓ Employee structure: {list(employee.keys())[:10]}")
    
    # ============ Trilha and Document Access ============
    
    def test_get_trilha_with_documents(self):
        """Test getting trilha details to find current document for signature"""
        response = requests.get(
            f"{BASE_URL}/api/trilhas-evidencias/{COMPANY_ID}/{TRILHA_ID}",
            headers=self.headers
        )
        
        assert response.status_code == 200, f"Failed to get trilha: {response.text}"
        data = response.json()
        
        assert "trilha" in data, "Response should contain trilha"
        assert "documentos" in data, "Response should contain documentos list"
        
        trilha = data["trilha"]
        documentos = data["documentos"]
        
        print(f"✓ Trilha '{trilha.get('nome')}' at step {trilha.get('etapa_atual')}")
        print(f"✓ Found {len(documentos)} generated documents")
        
        # Store document for signature tests
        if documentos:
            self.document_id = documentos[0].get("id")
            print(f"✓ Document ID for signature: {self.document_id[:8]}...")
            return self.document_id
        
        return None
    
    def test_get_current_etapa_document(self):
        """Test getting current etapa document for signature"""
        response = requests.get(
            f"{BASE_URL}/api/trilhas-evidencias/{COMPANY_ID}/{TRILHA_ID}",
            headers=self.headers
        )
        
        if response.status_code != 200:
            pytest.skip("Could not get trilha")
        
        data = response.json()
        trilha = data["trilha"]
        etapas = trilha.get("etapas", [])
        etapa_atual = trilha.get("etapa_atual", 1)
        
        # Find current etapa
        current_etapa = next((e for e in etapas if e.get("ordem") == etapa_atual), None)
        
        assert current_etapa, "Should find current etapa"
        print(f"✓ Current etapa: {current_etapa.get('nome')}")
        print(f"✓ Requires signature: {current_etapa.get('requer_assinatura')}")
        print(f"✓ Required signers: {current_etapa.get('assinaturas_obrigatorias', [])}")
        
        # Check if etapa has document
        doc_id = current_etapa.get("documento_id")
        if doc_id:
            # Find document in documentos list
            documentos = data.get("documentos", [])
            doc = next((d for d in documentos if d.get("id") == doc_id), None)
            if doc:
                print(f"✓ Document: {doc.get('title')}")
                print(f"✓ Document status: {doc.get('status')}")
                print(f"✓ Required signatures: {doc.get('required_signatures', 0)}")
    
    # ============ Signature Request API ============
    
    def test_solicitar_assinaturas_endpoint(self):
        """Test POST /api/evidencias-nr1/assinaturas/solicitar creates signature links"""
        # First get a document ID
        response = requests.get(
            f"{BASE_URL}/api/trilhas-evidencias/{COMPANY_ID}/{TRILHA_ID}",
            headers=self.headers
        )
        
        if response.status_code != 200:
            pytest.skip("Could not get trilha")
        
        data = response.json()
        documentos = data.get("documentos", [])
        
        if not documentos:
            pytest.skip("No documents available")
        
        document_id = documentos[0].get("id")
        
        # Test signature request
        signers = [{
            "name": "Test Signer",
            "email": "test@example.com",
            "phone": "11999999999",
            "role": "rh",
            "user_id": "test-user-id"
        }]
        
        response = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/solicitar",
            json={
                "document_id": document_id,
                "signers": signers,
                "send_sms": False,
                "expires_days": 7
            },
            headers=self.headers
        )
        
        assert response.status_code == 200, f"Failed to request signature: {response.text}"
        
        data = response.json()
        assert data.get("success") == True, "Should return success"
        assert "links" in data, "Should return links array"
        assert data.get("total_enviados", 0) > 0, "Should create at least 1 link"
        
        links = data.get("links", [])
        print(f"✓ Created {len(links)} signature link(s)")
        
        if links:
            link = links[0]
            assert "token" in link, "Link should have token"
            assert "signer_name" in link, "Link should have signer_name"
            print(f"✓ Token created: {link.get('token')[:20]}...")
            return link.get("token")
    
    def test_solicitar_assinaturas_without_document_id_fails(self):
        """Test signature request fails without valid document_id"""
        response = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/solicitar",
            json={
                "document_id": "non-existent-doc-id",
                "signers": [{"name": "Test", "email": "test@test.com", "role": "rh"}],
                "send_sms": False,
                "expires_days": 7
            },
            headers=self.headers
        )
        
        assert response.status_code == 404, "Should return 404 for non-existent document"
        print("✓ Returns 404 for non-existent document")
    
    def test_solicitar_assinaturas_without_signers_fails(self):
        """Test signature request fails without signers"""
        # Get valid document
        response = requests.get(
            f"{BASE_URL}/api/trilhas-evidencias/{COMPANY_ID}/{TRILHA_ID}",
            headers=self.headers
        )
        
        if response.status_code != 200:
            pytest.skip("Could not get trilha")
        
        documentos = response.json().get("documentos", [])
        if not documentos:
            pytest.skip("No documents")
        
        document_id = documentos[0].get("id")
        
        # Try without signers
        response = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/solicitar",
            json={
                "document_id": document_id,
                "signers": [],  # Empty signers
                "send_sms": False,
                "expires_days": 7
            },
            headers=self.headers
        )
        
        # Should either fail or create 0 links
        if response.status_code == 200:
            data = response.json()
            assert data.get("total_enviados", 0) == 0 or "links" not in data or len(data.get("links", [])) == 0
        print("✓ Handles empty signers correctly")
    
    # ============ Signature Verification API ============
    
    def test_verificar_link_assinatura_endpoint(self):
        """Test GET /api/evidencias-nr1/assinaturas/verificar/{token}"""
        # First create a signature link
        response = requests.get(
            f"{BASE_URL}/api/trilhas-evidencias/{COMPANY_ID}/{TRILHA_ID}",
            headers=self.headers
        )
        
        if response.status_code != 200:
            pytest.skip("Could not get trilha")
        
        documentos = response.json().get("documentos", [])
        if not documentos:
            pytest.skip("No documents")
        
        document_id = documentos[0].get("id")
        
        # Create signature link
        create_response = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/solicitar",
            json={
                "document_id": document_id,
                "signers": [{"name": "Verify Test", "email": "verify@test.com", "role": "rh"}],
                "send_sms": False,
                "expires_days": 7
            },
            headers=self.headers
        )
        
        if create_response.status_code != 200:
            pytest.skip("Could not create signature link")
        
        token = create_response.json().get("links", [{}])[0].get("token")
        if not token:
            pytest.skip("No token returned")
        
        # Verify the link (public endpoint - no auth needed)
        verify_response = requests.get(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/verificar/{token}"
        )
        
        assert verify_response.status_code == 200, f"Verification failed: {verify_response.text}"
        
        data = verify_response.json()
        assert "status" in data, "Should return status"
        assert "documento" in data, "Should return documento info"
        
        print(f"✓ Verification status: {data.get('status')}")
        print(f"✓ Document title: {data.get('documento', {}).get('title')}")
        
        return token
    
    def test_verificar_link_invalid_token(self):
        """Test verification with invalid token returns 404"""
        response = requests.get(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/verificar/invalid-token-12345"
        )
        
        assert response.status_code == 404, "Should return 404 for invalid token"
        print("✓ Returns 404 for invalid token")
    
    # ============ Sign Document API ============
    
    def test_assinar_documento_endpoint(self):
        """Test POST /api/evidencias-nr1/assinaturas/assinar/{token}"""
        # Create a fresh signature link for testing
        response = requests.get(
            f"{BASE_URL}/api/trilhas-evidencias/{COMPANY_ID}/{TRILHA_ID}",
            headers=self.headers
        )
        
        if response.status_code != 200:
            pytest.skip("Could not get trilha")
        
        documentos = response.json().get("documentos", [])
        if not documentos:
            pytest.skip("No documents")
        
        document_id = documentos[0].get("id")
        
        # Create signature link
        create_response = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/solicitar",
            json={
                "document_id": document_id,
                "signers": [{"name": "Sign Test User", "email": "signtest@test.com", "phone": "11888888888", "role": "rh"}],
                "send_sms": False,
                "expires_days": 7
            },
            headers=self.headers
        )
        
        if create_response.status_code != 200:
            pytest.skip("Could not create signature link")
        
        token = create_response.json().get("links", [{}])[0].get("token")
        if not token:
            pytest.skip("No token returned")
        
        # Sign the document (public endpoint)
        sign_response = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/assinar/{token}",
            json={
                "consent_lgpd": True,
                "method": "typed",
                "typed_name": "Sign Test User"
            }
        )
        
        assert sign_response.status_code == 200, f"Signing failed: {sign_response.text}"
        
        data = sign_response.json()
        assert data.get("success") == True, "Should return success"
        assert "signed_at" in data, "Should return signed_at timestamp"
        assert "signature_hash" in data, "Should return signature_hash"
        
        print(f"✓ Signature completed at: {data.get('signed_at')}")
        print(f"✓ Signature hash: {data.get('signature_hash')[:20]}...")
    
    def test_assinar_documento_requires_lgpd_consent(self):
        """Test signing fails without LGPD consent"""
        # Create a fresh signature link
        response = requests.get(
            f"{BASE_URL}/api/trilhas-evidencias/{COMPANY_ID}/{TRILHA_ID}",
            headers=self.headers
        )
        
        if response.status_code != 200:
            pytest.skip("Could not get trilha")
        
        documentos = response.json().get("documentos", [])
        if not documentos:
            pytest.skip("No documents")
        
        document_id = documentos[0].get("id")
        
        # Create signature link
        create_response = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/solicitar",
            json={
                "document_id": document_id,
                "signers": [{"name": "LGPD Test", "email": "lgpdtest@test.com", "role": "rh"}],
                "send_sms": False,
                "expires_days": 7
            },
            headers=self.headers
        )
        
        if create_response.status_code != 200:
            pytest.skip("Could not create signature link")
        
        token = create_response.json().get("links", [{}])[0].get("token")
        if not token:
            pytest.skip("No token returned")
        
        # Try to sign without LGPD consent
        sign_response = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/assinar/{token}",
            json={
                "consent_lgpd": False,  # Should fail
                "method": "typed",
                "typed_name": "LGPD Test"
            }
        )
        
        assert sign_response.status_code == 400, "Should return 400 without LGPD consent"
        print("✓ LGPD consent is required for signing")
    
    def test_assinar_documento_with_draw_method(self):
        """Test signing with draw method (signature image)"""
        # Create a fresh signature link
        response = requests.get(
            f"{BASE_URL}/api/trilhas-evidencias/{COMPANY_ID}/{TRILHA_ID}",
            headers=self.headers
        )
        
        if response.status_code != 200:
            pytest.skip("Could not get trilha")
        
        documentos = response.json().get("documentos", [])
        if not documentos:
            pytest.skip("No documents")
        
        document_id = documentos[0].get("id")
        
        # Create signature link
        create_response = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/solicitar",
            json={
                "document_id": document_id,
                "signers": [{"name": "Draw Test", "email": "drawtest@test.com", "role": "rh"}],
                "send_sms": False,
                "expires_days": 7
            },
            headers=self.headers
        )
        
        if create_response.status_code != 200:
            pytest.skip("Could not create signature link")
        
        token = create_response.json().get("links", [{}])[0].get("token")
        if not token:
            pytest.skip("No token returned")
        
        # Sign with draw method (base64 image)
        # Simple 1x1 PNG in base64
        test_signature_base64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        
        sign_response = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/assinar/{token}",
            json={
                "consent_lgpd": True,
                "method": "draw",
                "signature_base64": test_signature_base64
            }
        )
        
        assert sign_response.status_code == 200, f"Draw signing failed: {sign_response.text}"
        
        data = sign_response.json()
        assert data.get("success") == True
        print("✓ Signature with draw method works")
    
    def test_assinar_already_signed_fails(self):
        """Test signing already signed document fails"""
        # Create and sign a document
        response = requests.get(
            f"{BASE_URL}/api/trilhas-evidencias/{COMPANY_ID}/{TRILHA_ID}",
            headers=self.headers
        )
        
        if response.status_code != 200:
            pytest.skip("Could not get trilha")
        
        documentos = response.json().get("documentos", [])
        if not documentos:
            pytest.skip("No documents")
        
        document_id = documentos[0].get("id")
        
        # Create signature link
        create_response = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/solicitar",
            json={
                "document_id": document_id,
                "signers": [{"name": "Already Signed Test", "email": "alreadysigned@test.com", "role": "rh"}],
                "send_sms": False,
                "expires_days": 7
            },
            headers=self.headers
        )
        
        if create_response.status_code != 200:
            pytest.skip("Could not create signature link")
        
        token = create_response.json().get("links", [{}])[0].get("token")
        if not token:
            pytest.skip("No token returned")
        
        # Sign first time
        sign_response1 = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/assinar/{token}",
            json={"consent_lgpd": True, "method": "typed", "typed_name": "Test"}
        )
        
        if sign_response1.status_code != 200:
            pytest.skip("First sign failed")
        
        # Try to sign again
        sign_response2 = requests.post(
            f"{BASE_URL}/api/evidencias-nr1/assinaturas/assinar/{token}",
            json={"consent_lgpd": True, "method": "typed", "typed_name": "Test"}
        )
        
        assert sign_response2.status_code == 400, "Should return 400 for already signed"
        print("✓ Cannot sign already signed document")


class TestColaboradoresForSignature:
    """Tests for colaboradores endpoint used in signer selection"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token before each test"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": EMPRESA_EMAIL,
            "password": EMPRESA_PASSWORD
        })
        if response.status_code == 200:
            self.token = response.json().get("access_token")
            self.headers = {"Authorization": f"Bearer {self.token}"}
        else:
            pytest.skip("Authentication failed")
    
    def test_list_colaboradores_for_signer_selection(self):
        """Test colaboradores list is accessible and usable for signer selection"""
        response = requests.get(
            f"{BASE_URL}/api/empresa/{COMPANY_ID}/colaboradores",
            headers=self.headers
        )
        
        assert response.status_code == 200, f"Failed to list colaboradores: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Should return a list"
        
        print(f"✓ Found {len(data)} colaboradores")
        
        if len(data) > 0:
            emp = data[0]
            # Check for fields needed by frontend for signature modal
            has_name = "name" in emp or "nome" in emp
            has_email = "email" in emp
            has_phone = "phone" in emp or "telefone" in emp
            has_id = "id" in emp
            
            print(f"  - Has name: {has_name}")
            print(f"  - Has email: {has_email}")
            print(f"  - Has phone: {has_phone}")
            print(f"  - Has id: {has_id}")
            
            assert has_id, "Colaboradores should have id"
