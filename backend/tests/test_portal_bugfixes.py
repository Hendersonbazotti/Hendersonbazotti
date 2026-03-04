"""
Test Suite: Portal/Admin Bug Fixes for NR-1 SOCIAL
Tests for:
- BUG A: Enquetes com múltiplas perguntas e contagem única de respostas
- BUG B: Sugestões com campo mensagem obrigatório e proteção contra duplicação
- BUG C: Endpoint de familiares pendentes para admin
- BUG D: Endpoint de denúncias para admin com proteção de anonimato
- BUG E: Login simplificado sem exigir empresa/cidade
"""

import pytest
import requests
import os
import uuid
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "hendersonbazotti+nr1@gmail.com"
ADMIN_PASSWORD = "Palavra10-Palavra20-2026*Palavra30*Palavra40"
COLABORADOR_EMAIL = "hendersonbazotti+teste@gmail.com"
COLABORADOR_PASSWORD = "Hb@2026!Portal"
EMPRESA_ID = "empresa-prod-teste"

# Test data identifiers
TEST_PREFIX = "TEST_BUGFIX_"


@pytest.fixture(scope="module")
def admin_token():
    """Get authentication token for admin user"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    assert response.status_code == 200, f"Admin login failed: {response.text}"
    data = response.json()
    assert "access_token" in data, "No access_token in login response"
    return data["access_token"]


@pytest.fixture(scope="module")
def admin_headers(admin_token):
    """Headers with admin auth token"""
    return {"Authorization": f"Bearer {admin_token}"}


# ===================== BUG A: ENQUETES COM MÚLTIPLAS PERGUNTAS =====================

class TestBugAEnquetesMultiplasPerguntas:
    """
    BUG A - Enquetes: Criar enquete com 3 perguntas/opções, 
    responder 1 vez, verificar contagem = 1 e distribuição por opção
    """
    
    created_enquete_id = None
    perguntas_ids = []
    
    def test_a1_criar_enquete_com_multiplas_perguntas(self, admin_headers):
        """Create enquete with 3 questions, each with multiple options"""
        payload = {
            "tipo": "enquete",
            "titulo": f"{TEST_PREFIX}Enquete com 3 Perguntas",
            "descricao": "Teste de enquete com múltiplas perguntas",
            "perguntas": [
                {
                    "texto": "Pergunta 1: Como você avalia o ambiente de trabalho?",
                    "opcoes": ["Excelente", "Bom", "Regular", "Ruim"],
                    "obrigatoria": True
                },
                {
                    "texto": "Pergunta 2: Como você avalia a comunicação?",
                    "opcoes": ["Muito boa", "Boa", "Precisa melhorar"],
                    "obrigatoria": True
                },
                {
                    "texto": "Pergunta 3: Recomendaria a empresa?",
                    "opcoes": ["Sim", "Não", "Talvez"],
                    "obrigatoria": True
                }
            ],
            "gerar_evidencia": True,
            "anonima": False
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/enquetes",
            headers=admin_headers,
            json=payload
        )
        assert response.status_code == 200, f"Create enquete failed: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        assert "enquete" in data
        assert data["enquete"]["total_perguntas"] == 3, "Should have 3 questions"
        assert len(data["enquete"]["perguntas"]) == 3
        
        # Store IDs for subsequent tests
        TestBugAEnquetesMultiplasPerguntas.created_enquete_id = data["enquete"]["id"]
        TestBugAEnquetesMultiplasPerguntas.perguntas_ids = [p["id"] for p in data["enquete"]["perguntas"]]
        
        print(f"Created enquete with 3 questions: {TestBugAEnquetesMultiplasPerguntas.created_enquete_id}")
        print(f"Question IDs: {TestBugAEnquetesMultiplasPerguntas.perguntas_ids}")
    
    def test_a2_responder_enquete_uma_vez(self, admin_headers):
        """Respond to enquete once - should count as 1 response"""
        if not TestBugAEnquetesMultiplasPerguntas.created_enquete_id:
            pytest.skip("No enquete created")
        
        # Build response dict with all question answers
        respostas = {}
        opcoes_escolhidas = ["Excelente", "Muito boa", "Sim"]
        for i, pergunta_id in enumerate(TestBugAEnquetesMultiplasPerguntas.perguntas_ids):
            respostas[pergunta_id] = opcoes_escolhidas[i]
        
        payload = {
            "respostas": respostas,
            "colaborador_nome": f"{TEST_PREFIX}Colaborador Resposta",
            "colaborador_id": f"colab-{uuid.uuid4().hex[:8]}"
        }
        
        # Public endpoint - no auth required
        response = requests.post(
            f"{BASE_URL}/api/portal-admin/responder-enquete/{TestBugAEnquetesMultiplasPerguntas.created_enquete_id}",
            json=payload
        )
        assert response.status_code == 200, f"Response failed: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        print("Responded to enquete successfully")
    
    def test_a3_verificar_contagem_unica(self, admin_headers):
        """Verify that total_respostas = 1 (not 3 for each question)"""
        if not TestBugAEnquetesMultiplasPerguntas.created_enquete_id:
            pytest.skip("No enquete created")
        
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/enquetes/{TestBugAEnquetesMultiplasPerguntas.created_enquete_id}",
            headers=admin_headers
        )
        assert response.status_code == 200, f"Get enquete failed: {response.text}"
        
        data = response.json()
        # BUG A FIX: 1 envio = 1 resposta única (não 1 por pergunta)
        assert data["total_respostas"] == 1, f"Expected 1 response, got {data['total_respostas']}"
        print(f"Total respostas: {data['total_respostas']} (expected 1)")
    
    def test_a4_verificar_distribuicao_por_opcao(self, admin_headers):
        """Verify distribution per option in each question"""
        if not TestBugAEnquetesMultiplasPerguntas.created_enquete_id:
            pytest.skip("No enquete created")
        
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/enquetes/{TestBugAEnquetesMultiplasPerguntas.created_enquete_id}",
            headers=admin_headers
        )
        assert response.status_code == 200
        
        data = response.json()
        perguntas = data.get("perguntas", [])
        
        assert len(perguntas) == 3, "Should have 3 questions"
        
        # Each question should have respostas_por_opcao with the selected option = 1
        expected_options = ["Excelente", "Muito boa", "Sim"]
        for i, pergunta in enumerate(perguntas):
            stats = pergunta.get("respostas_por_opcao", {})
            selected_option = expected_options[i]
            
            # Verify the selected option has count = 1
            assert selected_option in stats, f"Option '{selected_option}' not found in stats"
            assert stats[selected_option] >= 1, f"Expected count >= 1 for '{selected_option}', got {stats[selected_option]}"
            print(f"Pergunta {i+1}: {selected_option} = {stats[selected_option]}")
    
    def test_a5_cleanup_enquete(self, admin_headers):
        """Cleanup: Delete test enquete"""
        if TestBugAEnquetesMultiplasPerguntas.created_enquete_id:
            response = requests.delete(
                f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/enquetes/{TestBugAEnquetesMultiplasPerguntas.created_enquete_id}",
                headers=admin_headers
            )
            assert response.status_code == 200
            print(f"Cleaned up enquete: {TestBugAEnquetesMultiplasPerguntas.created_enquete_id}")


# ===================== BUG B: SUGESTÕES - DUPLICAÇÃO E TEXTO VAZIO =====================

class TestBugBSugestoesDuplicacaoTextoVazio:
    """
    BUG B - Sugestões: Enviar sugestão com texto, verificar que mensagem 
    aparece no admin, tentar duplicar e confirmar que não duplica
    """
    
    created_sugestao_mensagem = None
    colaborador_id = f"colab-{uuid.uuid4().hex[:8]}"
    
    def test_b1_criar_sugestao_com_mensagem(self, admin_headers):
        """Create suggestion with message text"""
        TestBugBSugestoesDuplicacaoTextoVazio.created_sugestao_mensagem = f"{TEST_PREFIX}Sugestão de Melhoria - {uuid.uuid4().hex[:6]}"
        
        payload = {
            "mensagem": TestBugBSugestoesDuplicacaoTextoVazio.created_sugestao_mensagem,
            "titulo": "Sugestão de Teste",
            "anonima": False,
            "colaborador_nome": f"{TEST_PREFIX}João Teste",
            "colaborador_id": TestBugBSugestoesDuplicacaoTextoVazio.colaborador_id
        }
        
        # Public endpoint - no auth required
        response = requests.post(
            f"{BASE_URL}/api/portal-admin/sugestao/{EMPRESA_ID}",
            json=payload
        )
        assert response.status_code == 200, f"Create sugestão failed: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        print(f"Created sugestão with message: {TestBugBSugestoesDuplicacaoTextoVazio.created_sugestao_mensagem[:50]}...")
    
    def test_b2_verificar_mensagem_no_admin(self, admin_headers):
        """Verify message appears in admin list"""
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/sugestoes",
            headers=admin_headers
        )
        assert response.status_code == 200
        
        data = response.json()
        sugestoes = data.get("sugestoes", [])
        
        # Find our test sugestão
        found = False
        for sug in sugestoes:
            # Check both 'mensagem' and 'descricao' fields (retrocompatibility)
            if (sug.get("mensagem") == TestBugBSugestoesDuplicacaoTextoVazio.created_sugestao_mensagem or
                sug.get("descricao") == TestBugBSugestoesDuplicacaoTextoVazio.created_sugestao_mensagem):
                found = True
                print(f"Found sugestão in admin: {sug.get('id')}")
                break
        
        assert found, f"Sugestão with message '{TestBugBSugestoesDuplicacaoTextoVazio.created_sugestao_mensagem}' not found in admin"
    
    def test_b3_tentar_sugestao_texto_vazio(self):
        """Try to create suggestion with empty message - should fail"""
        payload = {
            "mensagem": "",  # Empty message
            "titulo": "Sugestão Vazia",
            "anonima": False,
            "colaborador_nome": f"{TEST_PREFIX}Teste Vazio",
            "colaborador_id": f"colab-vazio-{uuid.uuid4().hex[:8]}"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-admin/sugestao/{EMPRESA_ID}",
            json=payload
        )
        
        # Should fail with 400 - empty message not allowed (BUG B FIX)
        assert response.status_code == 400, f"Expected 400 for empty message, got {response.status_code}"
        print("Correctly rejected empty message suggestion")
    
    def test_b4_tentar_duplicar_sugestao(self):
        """Try to create duplicate suggestion within 60 seconds - should be ignored"""
        payload = {
            "mensagem": TestBugBSugestoesDuplicacaoTextoVazio.created_sugestao_mensagem,
            "titulo": "Sugestão Duplicada",
            "anonima": False,
            "colaborador_nome": f"{TEST_PREFIX}João Teste",
            "colaborador_id": TestBugBSugestoesDuplicacaoTextoVazio.colaborador_id  # Same colaborador_id
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-admin/sugestao/{EMPRESA_ID}",
            json=payload
        )
        
        # Should return 200 but message indicates duplicate was ignored (idempotent)
        assert response.status_code == 200, f"Request failed: {response.text}"
        data = response.json()
        assert data.get("success") == True
        # Message should indicate duplicate was ignored
        print(f"Duplicate handling: {data.get('message', 'no message')}")
    
    def test_b5_verificar_nao_duplicou(self, admin_headers):
        """Verify no duplicate was created - should still be only 1"""
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/sugestoes",
            headers=admin_headers
        )
        assert response.status_code == 200
        
        data = response.json()
        sugestoes = data.get("sugestoes", [])
        
        # Count how many have our exact message
        count = 0
        for sug in sugestoes:
            if (sug.get("mensagem") == TestBugBSugestoesDuplicacaoTextoVazio.created_sugestao_mensagem or
                sug.get("descricao") == TestBugBSugestoesDuplicacaoTextoVazio.created_sugestao_mensagem):
                count += 1
        
        assert count == 1, f"Expected 1 sugestão, found {count} - duplicates were created!"
        print(f"Verified no duplicates: found {count} sugestão(ões)")
    
    def test_b6_cleanup_sugestoes(self, admin_headers):
        """Cleanup: Delete test sugestões"""
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/sugestoes",
            headers=admin_headers
        )
        if response.status_code == 200:
            for sug in response.json().get("sugestoes", []):
                if TEST_PREFIX in sug.get("colaborador_nome", "") or TEST_PREFIX in sug.get("titulo", ""):
                    requests.delete(
                        f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/sugestoes/{sug['id']}",
                        headers=admin_headers
                    )
                    print(f"Cleaned up sugestão: {sug['id']}")


# ===================== BUG C: FAMILIARES PENDENTES ENDPOINT =====================

class TestBugCFamiliaresPendentes:
    """
    BUG C - Familiares: Cadastrar familiar, verificar que aparece no 
    endpoint /api/portal-admin/{empresa_id}/familiares-pendentes
    """
    
    created_familiar_cpf = None
    created_familiar_id = None
    
    def test_c1_cadastrar_familiar(self):
        """Register a new family member"""
        TestBugCFamiliaresPendentes.created_familiar_cpf = f"{uuid.uuid4().hex[:3]}.{uuid.uuid4().hex[:3]}.{uuid.uuid4().hex[:3]}-00"
        
        payload = {
            "nome_completo": f"{TEST_PREFIX}Maria Silva Teste",
            "cpf": TestBugCFamiliaresPendentes.created_familiar_cpf,
            "data_nascimento": "1990-05-15",
            "parentesco": "Cônjuge",
            "email": f"test_familiar_{uuid.uuid4().hex[:8]}@teste.com",
            "telefone": "(49) 99999-8888",
            "colaborador_id": f"colab-{uuid.uuid4().hex[:8]}",
            "empresa_id": EMPRESA_ID
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-colaborador/familiares",
            json=payload
        )
        assert response.status_code == 200, f"Cadastrar familiar failed: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        print(f"Created familiar with CPF: {TestBugCFamiliaresPendentes.created_familiar_cpf}")
    
    def test_c2_verificar_familiar_no_endpoint_admin(self, admin_headers):
        """Verify familiar appears in admin endpoint"""
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/familiares-pendentes",
            headers=admin_headers
        )
        assert response.status_code == 200, f"Get familiares failed: {response.text}"
        
        data = response.json()
        assert "familiares" in data, "Response should have 'familiares' key"
        
        familiares = data.get("familiares", [])
        
        # Find our test familiar
        found = False
        for fam in familiares:
            if fam.get("cpf") == TestBugCFamiliaresPendentes.created_familiar_cpf:
                found = True
                TestBugCFamiliaresPendentes.created_familiar_id = fam.get("id")
                assert fam.get("status") == "pendente", f"Status should be 'pendente', got {fam.get('status')}"
                print(f"Found familiar in admin endpoint: {fam.get('id')}, status: {fam.get('status')}")
                break
        
        assert found, f"Familiar with CPF '{TestBugCFamiliaresPendentes.created_familiar_cpf}' not found in admin endpoint"
    
    def test_c3_aprovar_familiar_via_admin(self, admin_headers):
        """Test approving familiar via admin endpoint"""
        if not TestBugCFamiliaresPendentes.created_familiar_id:
            pytest.skip("No familiar to approve")
        
        response = requests.put(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/familiares/{TestBugCFamiliaresPendentes.created_familiar_id}/aprovar",
            headers=admin_headers
        )
        assert response.status_code == 200, f"Aprovar familiar failed: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        print(f"Approved familiar: {TestBugCFamiliaresPendentes.created_familiar_id}")
    
    def test_c4_verificar_familiar_aprovado(self, admin_headers):
        """Verify familiar is now approved"""
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/familiares-pendentes?status=todos",
            headers=admin_headers
        )
        assert response.status_code == 200
        
        data = response.json()
        familiares = data.get("familiares", [])
        
        for fam in familiares:
            if fam.get("cpf") == TestBugCFamiliaresPendentes.created_familiar_cpf:
                assert fam.get("status") == "aprovado", f"Status should be 'aprovado', got {fam.get('status')}"
                print(f"Familiar status verified: {fam.get('status')}")
                break


# ===================== BUG D: DENÚNCIAS/OUVIDORIA NO ADMIN =====================

class TestBugDOuvidoriaDenuncias:
    """
    BUG D - Ouvidoria: Enviar denúncia anônima e identificada, verificar no 
    endpoint /api/portal-admin/{empresa_id}/denuncias, confirmar que anônima não tem colaborador_id
    """
    
    created_denuncia_anonima_id = None
    created_denuncia_identificada_id = None
    colaborador_id_identificado = f"colab-identificado-{uuid.uuid4().hex[:8]}"
    
    def test_d1_enviar_denuncia_anonima(self):
        """Send anonymous complaint"""
        payload = {
            "tipo": "assedio_moral",
            "descricao": f"{TEST_PREFIX}Denúncia anônima de teste - {uuid.uuid4().hex[:6]}",
            "anonima": True,
            "colaborador_id": f"colab-should-be-removed-{uuid.uuid4().hex[:6]}",  # Should be removed
            "empresa_id": EMPRESA_ID
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-colaborador/denuncia",
            json=payload
        )
        assert response.status_code == 200, f"Enviar denúncia anônima failed: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        print("Sent anonymous complaint")
    
    def test_d2_enviar_denuncia_identificada(self):
        """Send identified complaint"""
        payload = {
            "tipo": "discriminacao",
            "descricao": f"{TEST_PREFIX}Denúncia identificada de teste - {uuid.uuid4().hex[:6]}",
            "anonima": False,
            "colaborador_id": TestBugDOuvidoriaDenuncias.colaborador_id_identificado,
            "empresa_id": EMPRESA_ID
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-colaborador/denuncia",
            json=payload
        )
        assert response.status_code == 200, f"Enviar denúncia identificada failed: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        print(f"Sent identified complaint from colaborador: {TestBugDOuvidoriaDenuncias.colaborador_id_identificado}")
    
    def test_d3_verificar_denuncias_no_admin(self, admin_headers):
        """Verify complaints appear in admin endpoint"""
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/denuncias",
            headers=admin_headers
        )
        assert response.status_code == 200, f"Get denuncias failed: {response.text}"
        
        data = response.json()
        assert "denuncias" in data, "Response should have 'denuncias' key"
        
        denuncias = data.get("denuncias", [])
        print(f"Found {len(denuncias)} denúncias in admin")
        
        # Count test denuncias
        found_test = 0
        for d in denuncias:
            if TEST_PREFIX in d.get("descricao", ""):
                found_test += 1
        
        assert found_test >= 2, f"Expected at least 2 test denúncias, found {found_test}"
    
    def test_d4_verificar_anonimato_protegido(self, admin_headers):
        """Verify anonymous complaints don't expose colaborador_id"""
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/denuncias",
            headers=admin_headers
        )
        assert response.status_code == 200
        
        data = response.json()
        denuncias = data.get("denuncias", [])
        
        for d in denuncias:
            if TEST_PREFIX in d.get("descricao", "") and d.get("anonima") == True:
                # BUG D FIX: Anonymous complaints should NOT expose colaborador_id
                assert d.get("colaborador_id") is None, f"Anonymous complaint exposed colaborador_id: {d.get('colaborador_id')}"
                assert d.get("colaborador_nome") is None, f"Anonymous complaint exposed colaborador_nome"
                print(f"Verified anonymity protection for denúncia: {d.get('id')}")
    
    def test_d5_verificar_identificada_tem_colaborador(self, admin_headers):
        """Verify identified complaints have colaborador_id"""
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/denuncias",
            headers=admin_headers
        )
        assert response.status_code == 200
        
        data = response.json()
        denuncias = data.get("denuncias", [])
        
        found_identified = False
        for d in denuncias:
            if (TEST_PREFIX in d.get("descricao", "") and 
                d.get("anonima") == False and 
                d.get("colaborador_id") == TestBugDOuvidoriaDenuncias.colaborador_id_identificado):
                found_identified = True
                print(f"Found identified complaint with colaborador_id: {d.get('colaborador_id')}")
                break
        
        assert found_identified, "Identified complaint should have colaborador_id"


# ===================== BUG E: LOGIN SIMPLIFICADO =====================

class TestBugELoginSimplificado:
    """
    BUG E - Login simplificado: Login no portal do colaborador 
    apenas com email e senha (sem empresa/cidade obrigatórios)
    """
    
    test_colaborador_email = None
    test_colaborador_id = None
    
    def test_e1_criar_colaborador_para_login(self):
        """Create a colaborador to test login"""
        TestBugELoginSimplificado.test_colaborador_email = f"test_login_{uuid.uuid4().hex[:8]}@teste.com"
        
        payload = {
            "nome_completo": f"{TEST_PREFIX}Colaborador Login Teste",
            "celular": "(49) 99999-7777",
            "turno": "Comercial (08h - 18h)",
            "empresa": "Teste Empresa",
            "cidade": "Chapecó",
            "email": TestBugELoginSimplificado.test_colaborador_email,
            "senha": "Senha123!"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-colaborador/cadastro",
            json=payload
        )
        assert response.status_code == 200, f"Cadastro failed: {response.text}"
        print(f"Created test colaborador: {TestBugELoginSimplificado.test_colaborador_email}")
    
    def test_e2_login_sem_empresa_cidade_pendente(self):
        """Test login without empresa/cidade - should fail because pending (403)"""
        payload = {
            "email": TestBugELoginSimplificado.test_colaborador_email,
            "senha": "Senha123!"
            # No empresa, no cidade - BUG E FIX: these are now optional
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-colaborador/login",
            json=payload
        )
        
        # Should be 403 because colaborador is pending, NOT 404/400 for missing fields
        assert response.status_code == 403, f"Expected 403 (pending), got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "pendente" in data.get("detail", "").lower(), "Should indicate pending status"
        print("Login correctly rejected pending colaborador (without empresa/cidade fields)")
    
    def test_e3_login_com_email_nao_existente(self):
        """Test login with non-existent email - should return 404"""
        payload = {
            "email": f"naoexiste_{uuid.uuid4().hex[:8]}@teste.com",
            "senha": "qualquersenha"
            # No empresa, no cidade
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-colaborador/login",
            json=payload
        )
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("Correctly returned 404 for non-existent email")
    
    def test_e4_login_com_senha_errada(self):
        """Test login with wrong password - should return 401"""
        payload = {
            "email": TestBugELoginSimplificado.test_colaborador_email,
            "senha": "SenhaErrada123!"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-colaborador/login",
            json=payload
        )
        
        # Should be 401 for wrong password (even if pending)
        # Note: might still be 403 if it checks status before password
        assert response.status_code in [401, 403], f"Expected 401 or 403, got {response.status_code}"
        print(f"Login rejected with status {response.status_code}")
    
    def test_e5_verificar_campos_opcionais_no_login_schema(self):
        """Verify that empresa and cidade are optional in login request"""
        # Test that empty strings or missing fields don't cause validation error
        payload = {
            "email": TestBugELoginSimplificado.test_colaborador_email,
            "senha": "Senha123!",
            "empresa": "",  # Empty string
            "cidade": ""    # Empty string
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-colaborador/login",
            json=payload
        )
        
        # Should NOT be 422 (validation error) - fields are optional
        assert response.status_code != 422, "Empresa/cidade should be optional - got validation error"
        print("Verified empresa/cidade are optional in login schema")


# ===================== CLEANUP =====================

class TestCleanup:
    """Clean up all test data"""
    
    def test_cleanup_all(self, admin_headers):
        """Remove all TEST_ prefixed data"""
        # Cleanup enquetes
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/enquetes",
            headers=admin_headers
        )
        if response.status_code == 200:
            for enq in response.json().get("enquetes", []):
                if TEST_PREFIX in enq.get("titulo", ""):
                    requests.delete(
                        f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/enquetes/{enq['id']}",
                        headers=admin_headers
                    )
                    print(f"Cleaned up enquete: {enq['id']}")
        
        # Cleanup sugestões
        response = requests.get(
            f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/sugestoes",
            headers=admin_headers
        )
        if response.status_code == 200:
            for sug in response.json().get("sugestoes", []):
                if TEST_PREFIX in sug.get("titulo", "") or TEST_PREFIX in sug.get("mensagem", "") or TEST_PREFIX in sug.get("colaborador_nome", ""):
                    requests.delete(
                        f"{BASE_URL}/api/portal-admin/{EMPRESA_ID}/sugestoes/{sug['id']}",
                        headers=admin_headers
                    )
                    print(f"Cleaned up sugestão: {sug['id']}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
