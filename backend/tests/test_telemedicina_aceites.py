"""
BLOCO 12 - Aceites com Trilha de Ciência
Testes para módulo de aceites auditáveis do Portal do Colaborador NR-1 SOCIAL

Features tested:
- Listar tipos de aceite
- Obter termo vigente
- Registrar aceite com trilha de auditoria
- Listar aceites do colaborador
- Obter detalhe do aceite (inclui verificação de integridade)
- Obter último aceite por tipo
- Verificar aceites obrigatórios
- Revogar aceite
- Estatísticas da empresa
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test colaborador data
TEST_COLABORADOR_ID = "74b47f98-1d8b-4939-aa20-a0fe1dab2069"
TEST_EMPRESA_ID = "7c36d354-cf0c-4a5b-8cb5-428503810b20"


@pytest.fixture
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


class TestTiposAceite:
    """Testes para endpoint de tipos de aceite"""
    
    def test_listar_tipos_aceite_sucesso(self, api_client):
        """GET /api/portal-colaborador/telemedicina/aceites/tipos - lista todos os tipos"""
        response = api_client.get(f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/tipos")
        
        assert response.status_code == 200
        data = response.json()
        
        # Valida estrutura
        assert "tipos" in data
        assert "total" in data
        assert "categorias" in data
        
        # Valida que existem 9 tipos
        assert data["total"] == 9
        
        # Valida tipos obrigatórios existem
        tipos_codigos = [t["codigo"] for t in data["tipos"]]
        assert "adesao_telemedicina" in tipos_codigos
        assert "termos_uso" in tipos_codigos
        assert "politica_privacidade" in tipos_codigos
        assert "cobranca_telemedicina" in tipos_codigos
        
        # Valida estrutura de cada tipo
        for tipo in data["tipos"]:
            assert "codigo" in tipo
            assert "nome" in tipo
            assert "descricao" in tipo
            assert "obrigatorio" in tipo
            assert "bloqueia_fluxo" in tipo
            assert "categoria" in tipo
            assert "tem_termo_padrao" in tipo
    
    def test_listar_tipos_por_categoria(self, api_client):
        """GET /api/portal-colaborador/telemedicina/aceites/tipos?categoria=financeiro"""
        response = api_client.get(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/tipos",
            params={"categoria": "financeiro"}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        # Todos devem ser da categoria financeiro
        for tipo in data["tipos"]:
            assert tipo["categoria"] == "financeiro"


class TestTermoVigente:
    """Testes para obter termo vigente"""
    
    def test_obter_termo_vigente_com_texto(self, api_client):
        """GET /api/portal-colaborador/telemedicina/aceites/termo-vigente/{tipo} - tipo com termo padrão"""
        response = api_client.get(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/termo-vigente/adesao_telemedicina"
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["tipo_aceite"] == "adesao_telemedicina"
        assert data["tem_termo_padrao"] == True
        assert "termo" in data
        assert data["termo"]["versao"] == "1.0.0"
        assert "TELEMEDICINA" in data["termo"]["texto"]
        assert "titulo" in data["termo"]
        assert "data_vigencia" in data["termo"]
    
    def test_obter_termo_vigente_sem_texto(self, api_client):
        """GET /api/portal-colaborador/telemedicina/aceites/termo-vigente/{tipo} - tipo sem termo padrão"""
        response = api_client.get(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/termo-vigente/convocacao"
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["tipo_aceite"] == "convocacao"
        assert data["tem_termo_padrao"] == False
        assert data["termo"] is None
        assert "mensagem" in data
    
    def test_obter_termo_vigente_tipo_invalido(self, api_client):
        """GET /api/portal-colaborador/telemedicina/aceites/termo-vigente/{tipo} - tipo inválido"""
        response = api_client.get(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/termo-vigente/tipo_inexistente"
        )
        
        assert response.status_code == 400


class TestRegistrarAceite:
    """Testes para registrar aceite"""
    
    def test_registrar_aceite_sucesso(self, api_client):
        """POST /api/portal-colaborador/telemedicina/aceites/registrar - registro com sucesso"""
        # Usar tipo "campanha" que é opcional e permite múltiplos aceites
        response = api_client.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/registrar",
            json={
                "colaborador_id": TEST_COLABORADOR_ID,
                "tipo_aceite": "campanha",
                "titulo_termo": "TEST_Campanha_Bloco12",
                "texto_customizado": "Texto de teste para campanha BLOCO 12",
                "aceito": True,
                "metadados": {"teste": True, "bloco": 12}
            }
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["success"] == True
        assert "aceite" in data
        assert "id" in data["aceite"]
        assert "hash_documento" in data["aceite"]
        assert data["aceite"]["tipo_aceite"] == "campanha"
        
        # Guardar ID para cleanup
        return data["aceite"]["id"]
    
    def test_registrar_aceite_tipo_invalido(self, api_client):
        """POST /api/portal-colaborador/telemedicina/aceites/registrar - tipo inválido"""
        response = api_client.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/registrar",
            json={
                "colaborador_id": TEST_COLABORADOR_ID,
                "tipo_aceite": "tipo_inexistente",
                "aceito": True
            }
        )
        
        assert response.status_code == 400
    
    def test_registrar_aceite_colaborador_inexistente(self, api_client):
        """POST /api/portal-colaborador/telemedicina/aceites/registrar - colaborador não existe"""
        response = api_client.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/registrar",
            json={
                "colaborador_id": str(uuid.uuid4()),
                "tipo_aceite": "adesao_telemedicina",
                "aceito": True
            }
        )
        
        assert response.status_code == 404


class TestListarAceitesColaborador:
    """Testes para listar aceites de um colaborador"""
    
    def test_listar_aceites_colaborador_sucesso(self, api_client):
        """GET /api/portal-colaborador/telemedicina/aceites/colaborador/{id}"""
        response = api_client.get(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/colaborador/{TEST_COLABORADOR_ID}"
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["colaborador_id"] == TEST_COLABORADOR_ID
        assert "total" in data
        assert "aceites" in data
        assert "resumo_por_tipo" in data
        assert "tipos_disponiveis" in data
        
        # Colaborador já tem 4 aceites obrigatórios
        assert data["total"] >= 4
        
        # Valida estrutura dos aceites
        if len(data["aceites"]) > 0:
            aceite = data["aceites"][0]
            assert "id" in aceite
            assert "tipo_aceite" in aceite
            assert "titulo_termo" in aceite
            assert "versao_termo" in aceite
            assert "data_hora_aceite" in aceite
            assert "hash_documento" in aceite
            assert "ip" in aceite
    
    def test_listar_aceites_filtro_tipo(self, api_client):
        """GET /api/portal-colaborador/telemedicina/aceites/colaborador/{id}?tipo_aceite=adesao_telemedicina"""
        response = api_client.get(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/colaborador/{TEST_COLABORADOR_ID}",
            params={"tipo_aceite": "adesao_telemedicina"}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        for aceite in data["aceites"]:
            assert aceite["tipo_aceite"] == "adesao_telemedicina"
    
    def test_listar_aceites_filtro_categoria(self, api_client):
        """GET /api/portal-colaborador/telemedicina/aceites/colaborador/{id}?categoria=plataforma"""
        response = api_client.get(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/colaborador/{TEST_COLABORADOR_ID}",
            params={"categoria": "plataforma"}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        for aceite in data["aceites"]:
            assert aceite["categoria"] == "plataforma"


class TestDetalheAceite:
    """Testes para obter detalhe e verificação de integridade"""
    
    def test_obter_detalhe_aceite_sucesso(self, api_client):
        """GET /api/portal-colaborador/telemedicina/aceites/detalhe/{id} - com verificação de integridade"""
        # Primeiro pegar um aceite existente
        list_response = api_client.get(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/colaborador/{TEST_COLABORADOR_ID}"
        )
        aceites = list_response.json()["aceites"]
        
        if len(aceites) > 0:
            aceite_id = aceites[0]["id"]
            
            response = api_client.get(
                f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/detalhe/{aceite_id}"
            )
            
            assert response.status_code == 200
            data = response.json()
            
            # Valida aceite
            assert "aceite" in data
            assert data["aceite"]["id"] == aceite_id
            assert "texto_snapshot" in data["aceite"]
            assert "ip" in data["aceite"]
            assert "user_agent" in data["aceite"]
            
            # Valida verificação de integridade
            assert "verificacao_integridade" in data
            assert "hash_armazenado" in data["verificacao_integridade"]
            assert "hash_calculado" in data["verificacao_integridade"]
            assert "integridade_ok" in data["verificacao_integridade"]
            
            # Integridade deve estar OK
            assert data["verificacao_integridade"]["integridade_ok"] == True
    
    def test_obter_detalhe_aceite_inexistente(self, api_client):
        """GET /api/portal-colaborador/telemedicina/aceites/detalhe/{id} - aceite não existe"""
        response = api_client.get(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/detalhe/{str(uuid.uuid4())}"
        )
        
        assert response.status_code == 404


class TestUltimoAceite:
    """Testes para obter último aceite por tipo"""
    
    def test_obter_ultimo_aceite_sucesso(self, api_client):
        """GET /api/portal-colaborador/telemedicina/aceites/ultimo/{id}/{tipo}"""
        response = api_client.get(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/ultimo/{TEST_COLABORADOR_ID}/adesao_telemedicina"
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["colaborador_id"] == TEST_COLABORADOR_ID
        assert data["tipo_aceite"] == "adesao_telemedicina"
        assert data["tem_aceite"] == True
        assert "ultimo_aceite" in data
        assert "versao_vigente" in data
        assert "versao_aceita" in data
        assert "versao_atualizada" in data
        assert "precisa_novo_aceite" in data
    
    def test_obter_ultimo_aceite_tipo_invalido(self, api_client):
        """GET /api/portal-colaborador/telemedicina/aceites/ultimo/{id}/{tipo} - tipo inválido"""
        response = api_client.get(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/ultimo/{TEST_COLABORADOR_ID}/tipo_inexistente"
        )
        
        assert response.status_code == 400


class TestVerificarObrigatorios:
    """Testes para verificar aceites obrigatórios pendentes"""
    
    def test_verificar_obrigatorios_sucesso(self, api_client):
        """POST /api/portal-colaborador/telemedicina/aceites/verificar-obrigatorios"""
        response = api_client.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/verificar-obrigatorios",
            json={"colaborador_id": TEST_COLABORADOR_ID}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["colaborador_id"] == TEST_COLABORADOR_ID
        assert "aceitos" in data
        assert "pendentes" in data
        assert "total_aceitos" in data
        assert "total_pendentes" in data
        assert "todos_aceites_ok" in data
        assert "bloqueia_fluxo" in data
        assert "tipos_verificados" in data
    
    def test_verificar_obrigatorios_tipos_especificos(self, api_client):
        """POST /api/portal-colaborador/telemedicina/aceites/verificar-obrigatorios - tipos específicos"""
        response = api_client.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/verificar-obrigatorios",
            json={
                "colaborador_id": TEST_COLABORADOR_ID,
                "tipos_verificar": ["adesao_telemedicina", "termos_uso"]
            }
        )
        
        assert response.status_code == 200
        data = response.json()
        
        # Deve verificar apenas os tipos solicitados
        assert len(data["tipos_verificados"]) == 2
        assert "adesao_telemedicina" in data["tipos_verificados"]
        assert "termos_uso" in data["tipos_verificados"]
        
        # Esses já foram aceitos
        assert data["total_aceitos"] == 2
        assert data["todos_aceites_ok"] == True


class TestRevogarAceite:
    """Testes para revogação de aceite"""
    
    def test_revogar_aceite_sucesso(self, api_client):
        """POST /api/portal-colaborador/telemedicina/aceites/revogar/{id}"""
        # Primeiro criar um aceite de teste para revogar
        create_response = api_client.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/registrar",
            json={
                "colaborador_id": TEST_COLABORADOR_ID,
                "tipo_aceite": "documento_interno",
                "titulo_termo": "TEST_Documento_Para_Revogar",
                "texto_customizado": "Documento de teste para revogação",
                "aceito": True
            }
        )
        
        assert create_response.status_code == 200
        aceite_id = create_response.json()["aceite"]["id"]
        
        # Agora revogar
        response = api_client.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/revogar/{aceite_id}",
            params={"motivo": "Teste de revogação BLOCO 12"}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["success"] == True
        assert data["aceite_id"] == aceite_id
        assert "data_revogacao" in data
    
    def test_revogar_aceite_inexistente(self, api_client):
        """POST /api/portal-colaborador/telemedicina/aceites/revogar/{id} - aceite não existe"""
        response = api_client.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/revogar/{str(uuid.uuid4())}"
        )
        
        assert response.status_code == 404
    
    def test_revogar_aceite_ja_revogado(self, api_client):
        """POST /api/portal-colaborador/telemedicina/aceites/revogar/{id} - já revogado"""
        # Criar e revogar um aceite
        create_response = api_client.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/registrar",
            json={
                "colaborador_id": TEST_COLABORADOR_ID,
                "tipo_aceite": "documento_interno",
                "titulo_termo": "TEST_Documento_Dupla_Revogacao",
                "texto_customizado": "Documento para teste de dupla revogação",
                "aceito": True
            }
        )
        
        aceite_id = create_response.json()["aceite"]["id"]
        
        # Primeira revogação
        api_client.post(f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/revogar/{aceite_id}")
        
        # Segunda revogação deve falhar
        response = api_client.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/revogar/{aceite_id}"
        )
        
        assert response.status_code == 400


class TestEstatisticasEmpresa:
    """Testes para estatísticas de aceites da empresa"""
    
    def test_estatisticas_empresa_sucesso(self, api_client):
        """GET /api/portal-colaborador/telemedicina/aceites/estatisticas/{empresa_id}"""
        response = api_client.get(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/estatisticas/{TEST_EMPRESA_ID}"
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["empresa_id"] == TEST_EMPRESA_ID
        assert "estatisticas_por_tipo" in data
        assert "total_colaboradores" in data
        assert "total_aceites" in data
        
        # Valida estrutura das estatísticas
        for stat in data["estatisticas_por_tipo"]:
            assert "tipo_aceite" in stat
            assert "nome" in stat
            assert "total_aceites" in stat
            assert "colaboradores_unicos" in stat


class TestFluxoCompleto:
    """Teste de fluxo completo: Criar → Verificar → Detalhe → Revogar"""
    
    def test_fluxo_aceite_completo(self, api_client):
        """Fluxo completo de aceite"""
        # 1. Registrar novo aceite
        create_response = api_client.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/registrar",
            json={
                "colaborador_id": TEST_COLABORADOR_ID,
                "tipo_aceite": "documento_interno",
                "titulo_termo": "TEST_Fluxo_Completo_Bloco12",
                "texto_customizado": "Documento para teste de fluxo completo",
                "aceito": True,
                "metadados": {"teste_fluxo": True}
            }
        )
        
        assert create_response.status_code == 200
        aceite_id = create_response.json()["aceite"]["id"]
        hash_documento = create_response.json()["aceite"]["hash_documento"]
        
        # 2. Verificar na listagem
        list_response = api_client.get(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/colaborador/{TEST_COLABORADOR_ID}",
            params={"tipo_aceite": "documento_interno"}
        )
        
        assert list_response.status_code == 200
        aceites = list_response.json()["aceites"]
        aceite_ids = [a["id"] for a in aceites]
        assert aceite_id in aceite_ids
        
        # 3. Verificar detalhe e integridade
        detail_response = api_client.get(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/detalhe/{aceite_id}"
        )
        
        assert detail_response.status_code == 200
        detail_data = detail_response.json()
        assert detail_data["verificacao_integridade"]["integridade_ok"] == True
        assert detail_data["aceite"]["hash_documento"] == hash_documento
        
        # 4. Revogar aceite
        revoke_response = api_client.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/revogar/{aceite_id}",
            params={"motivo": "Cleanup do teste de fluxo completo"}
        )
        
        assert revoke_response.status_code == 200
        
        # 5. Verificar que aceite não aparece mais em vigentes
        list_vigentes_response = api_client.get(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/aceites/colaborador/{TEST_COLABORADOR_ID}",
            params={"tipo_aceite": "documento_interno", "apenas_vigentes": True}
        )
        
        vigentes = list_vigentes_response.json()["aceites"]
        vigentes_ids = [a["id"] for a in vigentes if not a.get("revogado")]
        assert aceite_id not in vigentes_ids
