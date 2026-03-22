"""
Test module for Assinatura Digital (Digital Signature) and Plano de Ação (Action Plan) endpoints
Tests the new NR-1 features for:
1. Solicitar assinatura via link (SMS/WhatsApp)
2. Verificar status de solicitação de assinatura
3. Submeter assinatura digital com base64
4. CRUD de Planos de Ação no MongoDB
"""

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")


class TestAssinaturaDigitalEndpoints:
    """Test digital signature endpoints"""

    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test data"""
        self.empresa_id = "test_empresa_" + str(uuid.uuid4())[:8]
        self.token_teste = "577ce1d1-5ddf-4db2-9a6c-06507f660036"  # Token fornecido nos dados do teste
        
    def test_verificar_solicitacao_token_invalido(self):
        """Test GET /api/assinaturas/verificar/{token} with invalid token - should return 404"""
        invalid_token = "invalid-token-123"
        response = requests.get(f"{BASE_URL}/api/assinaturas/verificar/{invalid_token}")
        
        assert response.status_code == 404, f"Expected 404 for invalid token, got {response.status_code}"
        data = response.json()
        assert "detail" in data
        print(f"PASS: Invalid token verification returns 404 - {data.get('detail')}")

    def test_verificar_solicitacao_token_fornecido(self):
        """Test GET /api/assinaturas/verificar/{token} with provided test token"""
        response = requests.get(f"{BASE_URL}/api/assinaturas/verificar/{self.token_teste}")
        
        # Token may be valid or expired/not exist - check both scenarios
        if response.status_code == 200:
            data = response.json()
            assert "status" in data
            print(f"PASS: Token verification returned status: {data.get('status')}")
        elif response.status_code == 404:
            print(f"PASS: Token not found (expected if not created) - status 404")
        else:
            print(f"INFO: Token verification returned {response.status_code}")
        
        # Either 200 or 404 is acceptable
        assert response.status_code in [200, 404]

    def test_solicitar_assinatura_criar_nova(self):
        """Test POST /api/assinaturas/solicitar - create new signature request"""
        payload = {
            "funcionario_id": "func_test_123",
            "funcionario_nome": "Funcionário Teste",
            "funcionario_telefone": "11999999999",
            "documento_tipo": "plano_acao",
            "documento_id": "plano_test_123",
            "documento_titulo": "Plano de Ação - Setor Teste",
            "empresa_id": self.empresa_id,
            "setor_id": "setor_test_123"
        }
        
        response = requests.post(f"{BASE_URL}/api/assinaturas/solicitar", json=payload)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Validate response structure
        assert data.get("success") == True
        assert "token" in data
        assert "link_assinatura" in data
        assert "mensagem_whatsapp" in data
        assert "/assinar/" in data["link_assinatura"]
        
        # Store token for subsequent tests
        self.created_token = data["token"]
        print(f"PASS: Signature request created with token: {data['token'][:8]}...")
        return data["token"]

    def test_assinar_documento_sem_aceite(self):
        """Test POST /api/assinaturas/assinar/{token} without aceite_termos - should fail"""
        # First create a request
        create_payload = {
            "funcionario_id": "func_assinar_test",
            "funcionario_nome": "Teste Assinar",
            "funcionario_telefone": "11888888888",
            "documento_tipo": "plano_acao",
            "documento_id": "plano_assinar_test",
            "documento_titulo": "Plano Teste Assinar",
            "empresa_id": self.empresa_id
        }
        create_response = requests.post(f"{BASE_URL}/api/assinaturas/solicitar", json=create_payload)
        assert create_response.status_code == 200
        token = create_response.json()["token"]
        
        # Try to sign without aceite_termos
        sign_payload = {
            "assinatura_base64": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
            "nome_confirmacao": "Teste Nome",
            "aceite_termos": False
        }
        
        response = requests.post(f"{BASE_URL}/api/assinaturas/assinar/{token}", json=sign_payload)
        
        assert response.status_code == 400, f"Expected 400 for missing aceite, got {response.status_code}"
        print("PASS: Signing without aceite_termos correctly returns 400")

    def test_assinar_documento_completo(self):
        """Test POST /api/assinaturas/assinar/{token} with complete data"""
        # First create a request
        create_payload = {
            "funcionario_id": "func_complete_test",
            "funcionario_nome": "Funcionário Completo",
            "funcionario_telefone": "11777777777",
            "documento_tipo": "plano_acao",
            "documento_id": "plano_complete_test",
            "documento_titulo": "Plano Completo Teste",
            "empresa_id": self.empresa_id
        }
        create_response = requests.post(f"{BASE_URL}/api/assinaturas/solicitar", json=create_payload)
        assert create_response.status_code == 200
        token = create_response.json()["token"]
        
        # Verify the request is pending
        verify_response = requests.get(f"{BASE_URL}/api/assinaturas/verificar/{token}")
        assert verify_response.status_code == 200
        assert verify_response.json().get("status") == "pendente"
        
        # Sign the document with valid base64 image
        # Minimal valid PNG (1x1 pixel)
        sign_payload = {
            "assinatura_base64": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
            "nome_confirmacao": "Funcionário Completo",
            "aceite_termos": True
        }
        
        response = requests.post(f"{BASE_URL}/api/assinaturas/assinar/{token}", json=sign_payload)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("success") == True
        assert "assinado_em" in data
        print(f"PASS: Document signed successfully at {data.get('assinado_em')}")

    def test_assinar_documento_ja_assinado(self):
        """Test signing an already signed document - should fail"""
        # Create and sign a document
        create_payload = {
            "funcionario_id": "func_already_signed",
            "funcionario_nome": "Já Assinado",
            "funcionario_telefone": "11666666666",
            "documento_tipo": "plano_acao",
            "documento_id": "plano_already_signed",
            "documento_titulo": "Plano Já Assinado",
            "empresa_id": self.empresa_id
        }
        create_response = requests.post(f"{BASE_URL}/api/assinaturas/solicitar", json=create_payload)
        token = create_response.json()["token"]
        
        # First signature
        sign_payload = {
            "assinatura_base64": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
            "nome_confirmacao": "Já Assinado",
            "aceite_termos": True
        }
        first_sign = requests.post(f"{BASE_URL}/api/assinaturas/assinar/{token}", json=sign_payload)
        assert first_sign.status_code == 200
        
        # Try to sign again
        second_sign = requests.post(f"{BASE_URL}/api/assinaturas/assinar/{token}", json=sign_payload)
        
        assert second_sign.status_code == 400, f"Expected 400 for already signed, got {second_sign.status_code}"
        print("PASS: Re-signing already signed document correctly returns 400")


class TestPlanoAcaoEndpoints:
    """Test Plano de Ação (Action Plan) CRUD endpoints"""

    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test data"""
        self.empresa_id = "test_plano_empresa_" + str(uuid.uuid4())[:8]
        self.campaign_id = "test_campaign_" + str(uuid.uuid4())[:8]
        self.setor_id = "test_setor_" + str(uuid.uuid4())[:8]

    def test_get_planos_empresa_vazia(self):
        """Test GET /api/nr1/plano-acao/{empresa_id} - lista vazia para empresa nova"""
        empresa_id_novo = "empresa_nova_" + str(uuid.uuid4())[:8]
        response = requests.get(f"{BASE_URL}/api/nr1/plano-acao/{empresa_id_novo}")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert "planos" in data
        assert isinstance(data["planos"], list)
        print(f"PASS: Empty empresa returns planos list (count: {len(data['planos'])})")

    def test_criar_plano_acao(self):
        """Test POST /api/nr1/plano-acao/{empresa_id} - criar plano de ação"""
        # Use real action IDs from biblioteca
        payload = {
            "campaign_id": self.campaign_id,
            "setor_id": self.setor_id,
            "setor_name": "Setor Administrativo",
            "nivel_risco": "alto",
            "acoes": ["acao_001", "acao_004", "acao_013"]  # IDs from BIBLIOTECA_ACOES
        }
        
        response = requests.post(f"{BASE_URL}/api/nr1/plano-acao/{self.empresa_id}", json=payload)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert data.get("success") == True
        assert "plano_id" in data
        assert "message" in data
        
        # Store for subsequent tests
        self.plano_id = data["plano_id"]
        print(f"PASS: Plano de ação criado com ID: {data['plano_id'][:8]}...")
        return data["plano_id"]

    def test_get_planos_por_campanha(self):
        """Test GET /api/nr1/plano-acao/{empresa_id}/campanha/{campaign_id}"""
        # First create a plan
        create_payload = {
            "campaign_id": self.campaign_id,
            "setor_id": self.setor_id,
            "setor_name": "Setor Campanha Test",
            "nivel_risco": "moderado",
            "acoes": ["acao_002", "acao_007"]
        }
        create_response = requests.post(f"{BASE_URL}/api/nr1/plano-acao/{self.empresa_id}", json=create_payload)
        assert create_response.status_code == 200
        
        # Get plans by campaign
        response = requests.get(f"{BASE_URL}/api/nr1/plano-acao/{self.empresa_id}/campanha/{self.campaign_id}")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert "planos_por_setor" in data
        print(f"PASS: Got planos por campanha, setores encontrados: {len(data.get('planos_por_setor', {}))}")

    def test_registrar_evidencia_texto(self):
        """Test POST /api/nr1/plano-acao/{plano_id}/acao/{acao_id}/evidencia - registrar evidência"""
        # First create a plan
        create_payload = {
            "campaign_id": self.campaign_id,
            "setor_id": "setor_evidencia_test",
            "setor_name": "Setor Evidência",
            "nivel_risco": "baixo",
            "acoes": ["acao_009", "acao_014"]  # Use actual IDs
        }
        create_response = requests.post(f"{BASE_URL}/api/nr1/plano-acao/{self.empresa_id}", json=create_payload)
        assert create_response.status_code == 200
        plano_id = create_response.json()["plano_id"]
        
        # Register evidence
        evidencia_payload = {
            "descricao_realizado": "Reunião de integração realizada com toda a equipe",
            "data_execucao": "2026-01-15",
            "responsavel": "Gerente de RH"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/nr1/plano-acao/{plano_id}/acao/acao_009/evidencia",
            json=evidencia_payload
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("success") == True
        assert "evidencia_id" in data
        print(f"PASS: Evidência registrada com ID: {data['evidencia_id'][:8]}...")

    def test_marcar_acao_concluida(self):
        """Test PUT /api/nr1/plano-acao/{plano_id}/acao/{acao_id}/concluir"""
        # Create plan with evidence first
        create_payload = {
            "campaign_id": self.campaign_id,
            "setor_id": "setor_concluir_test",
            "setor_name": "Setor Conclusão",
            "nivel_risco": "moderado",
            "acoes": ["acao_003"]
        }
        create_response = requests.post(f"{BASE_URL}/api/nr1/plano-acao/{self.empresa_id}", json=create_payload)
        assert create_response.status_code == 200
        plano_id = create_response.json()["plano_id"]
        
        # Mark as concluded
        response = requests.put(f"{BASE_URL}/api/nr1/plano-acao/{plano_id}/acao/acao_003/concluir")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("success") == True
        print("PASS: Ação marcada como concluída")

    def test_get_estatisticas_plano(self):
        """Test GET /api/nr1/plano-acao/{plano_id}/estatisticas"""
        # Create plan
        create_payload = {
            "campaign_id": self.campaign_id,
            "setor_id": "setor_stats_test",
            "setor_name": "Setor Estatísticas",
            "nivel_risco": "alto",
            "acoes": ["acao_001", "acao_004", "acao_005"]
        }
        create_response = requests.post(f"{BASE_URL}/api/nr1/plano-acao/{self.empresa_id}", json=create_payload)
        assert create_response.status_code == 200
        plano_id = create_response.json()["plano_id"]
        
        # Get statistics
        response = requests.get(f"{BASE_URL}/api/nr1/plano-acao/{plano_id}/estatisticas")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        # Validate statistics structure
        assert "plano_id" in data
        assert "total_acoes" in data
        assert "pendentes" in data
        assert "em_andamento" in data
        assert "concluidas" in data
        assert "percentual_conclusao" in data
        
        print(f"PASS: Estatísticas retornadas - Total: {data['total_acoes']}, Pendentes: {data['pendentes']}")


class TestBibliotecaAcoesEndpoints:
    """Test Biblioteca de Ações endpoints"""

    def test_get_biblioteca_completa(self):
        """Test GET /api/nr1/biblioteca-acoes - get full library"""
        response = requests.get(f"{BASE_URL}/api/nr1/biblioteca-acoes")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        assert "total" in data
        assert "acoes" in data
        assert data["total"] > 0
        assert len(data["acoes"]) > 0
        
        # Validate action structure
        first_action = data["acoes"][0]
        assert "id" in first_action
        assert "categoria_risco" in first_action
        assert "titulo" in first_action
        assert "descricao" in first_action
        
        print(f"PASS: Biblioteca com {data['total']} ações retornada")

    def test_get_acoes_por_risco_alto(self):
        """Test GET /api/nr1/biblioteca-acoes/por-risco/risco_alto"""
        response = requests.get(f"{BASE_URL}/api/nr1/biblioteca-acoes/por-risco/risco_alto")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        assert "categoria_risco" in data
        assert "acoes" in data
        assert data["categoria_risco"] == "risco_alto"
        
        print(f"PASS: Ações para risco_alto: {len(data['acoes'])} ações")

    def test_get_categorias_risco(self):
        """Test GET /api/nr1/biblioteca-acoes/categorias"""
        response = requests.get(f"{BASE_URL}/api/nr1/biblioteca-acoes/categorias")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        assert "categorias" in data
        assert len(data["categorias"]) > 0
        
        print(f"PASS: {len(data['categorias'])} categorias de risco disponíveis")


class TestAssinaturaEmpresaEndpoints:
    """Test enterprise-level signature management endpoints"""

    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test data"""
        self.empresa_id = "test_assinatura_empresa_" + str(uuid.uuid4())[:8]

    def test_listar_solicitacoes_empresa(self):
        """Test GET /api/assinaturas/empresa/{empresa_id} - list company signatures"""
        # First create some signature requests
        for i in range(2):
            payload = {
                "funcionario_id": f"func_{i}",
                "funcionario_nome": f"Funcionário {i}",
                "funcionario_telefone": f"1199999900{i}",
                "documento_tipo": "plano_acao",
                "documento_id": f"plano_{i}",
                "documento_titulo": f"Plano {i}",
                "empresa_id": self.empresa_id
            }
            requests.post(f"{BASE_URL}/api/assinaturas/solicitar", json=payload)
        
        # List signatures for company
        response = requests.get(f"{BASE_URL}/api/assinaturas/empresa/{self.empresa_id}")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        assert "solicitacoes" in data
        assert "estatisticas" in data
        assert "total" in data["estatisticas"]
        
        print(f"PASS: Listagem de assinaturas - Total: {data['estatisticas']['total']}")

    def test_listar_assinaturas_documento(self):
        """Test GET /api/assinaturas/documento/{tipo}/{id} - list document signatures"""
        doc_id = "plano_doc_test_" + str(uuid.uuid4())[:8]
        
        # Create signature request for the document
        payload = {
            "funcionario_id": "func_doc_test",
            "funcionario_nome": "Func Doc Test",
            "funcionario_telefone": "11888888888",
            "documento_tipo": "plano_acao",
            "documento_id": doc_id,
            "documento_titulo": "Plano Doc Test",
            "empresa_id": self.empresa_id
        }
        requests.post(f"{BASE_URL}/api/assinaturas/solicitar", json=payload)
        
        # List signatures for document
        response = requests.get(f"{BASE_URL}/api/assinaturas/documento/plano_acao/{doc_id}")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        assert "documento_tipo" in data
        assert "documento_id" in data
        assert "assinaturas" in data
        
        print(f"PASS: Assinaturas do documento listadas - Total: {len(data['assinaturas'])}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
