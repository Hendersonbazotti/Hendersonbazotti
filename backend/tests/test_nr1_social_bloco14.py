"""
BLOCO 14 — CAMPANHAS, AVALIAÇÕES, NOTÍCIAS, GALERIA E ESPAÇO SOCIAL
Tests for NR1 Social communication, engagement and content modules.

Modules tested:
- Campanhas: CRUD, publish, close, register awareness
- Avaliações: CRUD, publish, respond, aggregated results  
- Notícias: CRUD, publish, archive
- Galeria: CRUD, add/remove media, publish
- Social: CRUD posts, like, comment, highlight
- Unified feed and admin dashboard
"""
import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
COLABORADOR_ID = "74b47f98-1d8b-4939-aa20-a0fe1dab2069"
EMPRESA_ID = "7c36d354-cf0c-4a5b-8cb5-428503810b20"
COLABORADOR_NOME = "Joao Colaborador Teste"


@pytest.fixture
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


class TestCampanhasModule:
    """Test Campanhas CRUD and workflow"""
    
    created_campanha_id = None
    
    def test_criar_campanha(self, api_client):
        """Test creating a new campaign"""
        payload = {
            "empresa_id": EMPRESA_ID,
            "titulo": "TEST_Campanha Seguranca no Trabalho",
            "descricao": "Campanha de teste para seguranca no trabalho",
            "tipo": "seguranca",
            "solicita_ciencia": True,
            "ativa_no_feed": True
        }
        response = api_client.post(f"{BASE_URL}/api/nr1-social/campanhas/criar", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["success"] is True
        assert "campanha" in data
        assert data["campanha"]["titulo"] == payload["titulo"]
        assert data["campanha"]["status"] == "rascunho"
        assert data["campanha"]["tipo"] == "seguranca"
        
        TestCampanhasModule.created_campanha_id = data["campanha"]["id"]
        print(f"Created campanha: {TestCampanhasModule.created_campanha_id}")
    
    def test_listar_campanhas_empresa(self, api_client):
        """Test listing campaigns for a company"""
        response = api_client.get(f"{BASE_URL}/api/nr1-social/campanhas/empresa/{EMPRESA_ID}")
        assert response.status_code == 200
        
        data = response.json()
        assert "campanhas" in data
        assert "total" in data
        assert "tipos_disponiveis" in data
        assert isinstance(data["campanhas"], list)
    
    def test_obter_campanha(self, api_client):
        """Test getting a single campaign"""
        if not TestCampanhasModule.created_campanha_id:
            pytest.skip("No campanha created")
        
        response = api_client.get(f"{BASE_URL}/api/nr1-social/campanhas/{TestCampanhasModule.created_campanha_id}")
        assert response.status_code == 200
        
        data = response.json()
        assert "campanha" in data
        assert data["campanha"]["id"] == TestCampanhasModule.created_campanha_id
    
    def test_atualizar_campanha(self, api_client):
        """Test updating a campaign (only draft status)"""
        if not TestCampanhasModule.created_campanha_id:
            pytest.skip("No campanha created")
        
        payload = {"titulo": "TEST_Campanha Seguranca Atualizada"}
        response = api_client.put(
            f"{BASE_URL}/api/nr1-social/campanhas/{TestCampanhasModule.created_campanha_id}", 
            json=payload
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
    
    def test_publicar_campanha(self, api_client):
        """Test publishing a campaign"""
        if not TestCampanhasModule.created_campanha_id:
            pytest.skip("No campanha created")
        
        response = api_client.post(f"{BASE_URL}/api/nr1-social/campanhas/{TestCampanhasModule.created_campanha_id}/publicar")
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        assert "publicada" in data["message"].lower()
        
        # Verify status changed
        response2 = api_client.get(f"{BASE_URL}/api/nr1-social/campanhas/{TestCampanhasModule.created_campanha_id}")
        assert response2.json()["campanha"]["status"] == "publicada"
    
    def test_listar_campanhas_colaborador(self, api_client):
        """Test listing campaigns for a collaborator (only published)"""
        response = api_client.get(f"{BASE_URL}/api/nr1-social/campanhas/colaborador/{COLABORADOR_ID}")
        assert response.status_code == 200
        
        data = response.json()
        assert "campanhas" in data
        # All returned campaigns should be published
        for campanha in data["campanhas"]:
            assert campanha["status"] == "publicada"
    
    def test_registrar_ciencia_campanha(self, api_client):
        """Test registering awareness for a campaign"""
        if not TestCampanhasModule.created_campanha_id:
            pytest.skip("No campanha created")
        
        response = api_client.post(
            f"{BASE_URL}/api/nr1-social/campanhas/{TestCampanhasModule.created_campanha_id}/registrar-ciencia?colaborador_id={COLABORADOR_ID}"
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        
        # Try to register again - should say already registered
        response2 = api_client.post(
            f"{BASE_URL}/api/nr1-social/campanhas/{TestCampanhasModule.created_campanha_id}/registrar-ciencia?colaborador_id={COLABORADOR_ID}"
        )
        assert response2.status_code == 200
        assert "já registrada" in response2.json()["message"].lower() or "ja registrada" in response2.json()["message"].lower()
    
    def test_encerrar_campanha(self, api_client):
        """Test closing a campaign"""
        if not TestCampanhasModule.created_campanha_id:
            pytest.skip("No campanha created")
        
        response = api_client.post(f"{BASE_URL}/api/nr1-social/campanhas/{TestCampanhasModule.created_campanha_id}/encerrar")
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        
        # Verify status changed
        response2 = api_client.get(f"{BASE_URL}/api/nr1-social/campanhas/{TestCampanhasModule.created_campanha_id}")
        assert response2.json()["campanha"]["status"] == "encerrada"
    
    def test_tipo_invalido_campanha(self, api_client):
        """Test creating campaign with invalid type"""
        payload = {
            "empresa_id": EMPRESA_ID,
            "titulo": "TEST_Campanha Tipo Invalido",
            "descricao": "Teste",
            "tipo": "tipo_inexistente"
        }
        response = api_client.post(f"{BASE_URL}/api/nr1-social/campanhas/criar", json=payload)
        assert response.status_code == 400


class TestAvaliacoesModule:
    """Test Avaliações CRUD and responses"""
    
    created_avaliacao_id = None
    
    def test_criar_avaliacao(self, api_client):
        """Test creating a new evaluation"""
        payload = {
            "empresa_id": EMPRESA_ID,
            "titulo": "TEST_Avaliacao Satisfacao Equipe",
            "descricao": "Avaliacao de teste sobre satisfacao",
            "tipo": "satisfacao",
            "anonima": True,
            "perguntas": [
                {"texto": "Como voce avalia sua satisfacao geral?", "tipo": "escala", "obrigatoria": True},
                {"texto": "Recomendaria a empresa?", "tipo": "sim_nao", "obrigatoria": True},
                {"texto": "Qual aspecto mais valoriza?", "tipo": "multipla_escolha", "opcoes": ["Salario", "Beneficios", "Ambiente", "Crescimento"], "obrigatoria": True},
                {"texto": "Comentarios adicionais", "tipo": "texto_livre", "obrigatoria": False}
            ]
        }
        response = api_client.post(f"{BASE_URL}/api/nr1-social/avaliacoes/criar", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        assert "avaliacao" in data
        assert len(data["avaliacao"]["perguntas"]) == 4
        assert data["avaliacao"]["status"] == "rascunho"
        
        TestAvaliacoesModule.created_avaliacao_id = data["avaliacao"]["id"]
        print(f"Created avaliacao: {TestAvaliacoesModule.created_avaliacao_id}")
    
    def test_listar_avaliacoes_empresa(self, api_client):
        """Test listing evaluations for a company"""
        response = api_client.get(f"{BASE_URL}/api/nr1-social/avaliacoes/empresa/{EMPRESA_ID}")
        assert response.status_code == 200
        
        data = response.json()
        assert "avaliacoes" in data
        assert "tipos_disponiveis" in data
    
    def test_obter_avaliacao(self, api_client):
        """Test getting a single evaluation"""
        if not TestAvaliacoesModule.created_avaliacao_id:
            pytest.skip("No avaliacao created")
        
        response = api_client.get(f"{BASE_URL}/api/nr1-social/avaliacoes/{TestAvaliacoesModule.created_avaliacao_id}")
        assert response.status_code == 200
        
        data = response.json()
        assert "avaliacao" in data
        assert data["avaliacao"]["id"] == TestAvaliacoesModule.created_avaliacao_id
    
    def test_publicar_avaliacao(self, api_client):
        """Test publishing an evaluation"""
        if not TestAvaliacoesModule.created_avaliacao_id:
            pytest.skip("No avaliacao created")
        
        response = api_client.post(f"{BASE_URL}/api/nr1-social/avaliacoes/{TestAvaliacoesModule.created_avaliacao_id}/publicar")
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        
        # Verify status
        response2 = api_client.get(f"{BASE_URL}/api/nr1-social/avaliacoes/{TestAvaliacoesModule.created_avaliacao_id}")
        assert response2.json()["avaliacao"]["status"] == "publicada"
    
    def test_listar_avaliacoes_colaborador(self, api_client):
        """Test listing evaluations for a collaborator"""
        response = api_client.get(f"{BASE_URL}/api/nr1-social/avaliacoes/colaborador/{COLABORADOR_ID}")
        assert response.status_code == 200
        
        data = response.json()
        assert "avaliacoes" in data
        # Check ja_respondeu field is present
        for avaliacao in data["avaliacoes"]:
            assert "ja_respondeu" in avaliacao
    
    def test_responder_avaliacao(self, api_client):
        """Test responding to an evaluation"""
        if not TestAvaliacoesModule.created_avaliacao_id:
            pytest.skip("No avaliacao created")
        
        # Get avaliacao to get pergunta IDs
        response = api_client.get(f"{BASE_URL}/api/nr1-social/avaliacoes/{TestAvaliacoesModule.created_avaliacao_id}")
        perguntas = response.json()["avaliacao"]["perguntas"]
        
        # Create test collaborator ID to avoid duplicate response error
        test_colab_id = f"TEST_COLAB_{uuid.uuid4()}"
        
        respostas = {}
        for p in perguntas:
            if p["tipo"] == "escala":
                respostas[p["id"]] = 4
            elif p["tipo"] == "sim_nao":
                respostas[p["id"]] = "sim"
            elif p["tipo"] == "multipla_escolha":
                respostas[p["id"]] = "Ambiente"
            elif p["tipo"] == "texto_livre":
                respostas[p["id"]] = "Teste de resposta livre"
        
        payload = {
            "colaborador_id": test_colab_id,
            "respostas": respostas
        }
        response = api_client.post(
            f"{BASE_URL}/api/nr1-social/avaliacoes/{TestAvaliacoesModule.created_avaliacao_id}/responder",
            json=payload
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        
        # Note: For anonymous evaluations, the colaborador_id is saved as "anonimo",
        # so duplicate detection works differently. For non-anonymous evaluations,
        # the same colaborador_id would be rejected on second attempt.
        # This is expected behavior - anonymous surveys don't track individual responses.
    
    def test_resultado_avaliacao(self, api_client):
        """Test getting aggregated results"""
        if not TestAvaliacoesModule.created_avaliacao_id:
            pytest.skip("No avaliacao created")
        
        response = api_client.get(f"{BASE_URL}/api/nr1-social/avaliacoes/{TestAvaliacoesModule.created_avaliacao_id}/resultado")
        assert response.status_code == 200
        
        data = response.json()
        assert "avaliacao" in data
        assert "total_respostas" in data
        assert "resultados" in data
    
    def test_encerrar_avaliacao(self, api_client):
        """Test closing an evaluation"""
        if not TestAvaliacoesModule.created_avaliacao_id:
            pytest.skip("No avaliacao created")
        
        response = api_client.post(f"{BASE_URL}/api/nr1-social/avaliacoes/{TestAvaliacoesModule.created_avaliacao_id}/encerrar")
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True


class TestNoticiasModule:
    """Test Notícias CRUD and workflow"""
    
    created_noticia_id = None
    
    def test_criar_noticia(self, api_client):
        """Test creating a news article"""
        payload = {
            "empresa_id": EMPRESA_ID,
            "titulo": "TEST_Nova Ferramenta Colaborativa",
            "resumo": "A empresa lanca nova ferramenta para colaboracao",
            "conteudo": "Detalhes completos sobre a nova ferramenta de colaboracao que sera implementada.",
            "categoria": "comunicado",
            "autor": "Equipe de TI",
            "destaque": False,
            "solicita_ciencia": False
        }
        response = api_client.post(f"{BASE_URL}/api/nr1-social/noticias/criar", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        assert "noticia" in data
        assert data["noticia"]["status"] == "rascunho"
        
        TestNoticiasModule.created_noticia_id = data["noticia"]["id"]
        print(f"Created noticia: {TestNoticiasModule.created_noticia_id}")
    
    def test_listar_noticias_empresa(self, api_client):
        """Test listing news for a company"""
        response = api_client.get(f"{BASE_URL}/api/nr1-social/noticias/empresa/{EMPRESA_ID}")
        assert response.status_code == 200
        
        data = response.json()
        assert "noticias" in data
        assert "categorias_disponiveis" in data
    
    def test_obter_noticia(self, api_client):
        """Test getting a single news article"""
        if not TestNoticiasModule.created_noticia_id:
            pytest.skip("No noticia created")
        
        response = api_client.get(f"{BASE_URL}/api/nr1-social/noticias/{TestNoticiasModule.created_noticia_id}")
        assert response.status_code == 200
        
        data = response.json()
        assert "noticia" in data
        assert data["noticia"]["id"] == TestNoticiasModule.created_noticia_id
    
    def test_atualizar_noticia(self, api_client):
        """Test updating a news article"""
        if not TestNoticiasModule.created_noticia_id:
            pytest.skip("No noticia created")
        
        payload = {"titulo": "TEST_Nova Ferramenta Colaborativa - Atualizada"}
        response = api_client.put(
            f"{BASE_URL}/api/nr1-social/noticias/{TestNoticiasModule.created_noticia_id}",
            json=payload
        )
        assert response.status_code == 200
    
    def test_publicar_noticia(self, api_client):
        """Test publishing a news article"""
        if not TestNoticiasModule.created_noticia_id:
            pytest.skip("No noticia created")
        
        response = api_client.post(f"{BASE_URL}/api/nr1-social/noticias/{TestNoticiasModule.created_noticia_id}/publicar")
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        
        # Verify status
        response2 = api_client.get(f"{BASE_URL}/api/nr1-social/noticias/{TestNoticiasModule.created_noticia_id}")
        assert response2.json()["noticia"]["status"] == "publicada"
    
    def test_listar_noticias_colaborador(self, api_client):
        """Test listing news for a collaborator (only published)"""
        response = api_client.get(f"{BASE_URL}/api/nr1-social/noticias/colaborador/{COLABORADOR_ID}")
        assert response.status_code == 200
        
        data = response.json()
        assert "noticias" in data
    
    def test_obter_noticia_com_visualizacao(self, api_client):
        """Test getting news with view count increment"""
        if not TestNoticiasModule.created_noticia_id:
            pytest.skip("No noticia created")
        
        # Get current views
        response1 = api_client.get(f"{BASE_URL}/api/nr1-social/noticias/{TestNoticiasModule.created_noticia_id}")
        views_before = response1.json()["noticia"]["visualizacoes"]
        
        # Get with colaborador_id to increment views
        response2 = api_client.get(
            f"{BASE_URL}/api/nr1-social/noticias/{TestNoticiasModule.created_noticia_id}?colaborador_id={COLABORADOR_ID}"
        )
        assert response2.status_code == 200
    
    def test_arquivar_noticia(self, api_client):
        """Test archiving a news article"""
        if not TestNoticiasModule.created_noticia_id:
            pytest.skip("No noticia created")
        
        response = api_client.post(f"{BASE_URL}/api/nr1-social/noticias/{TestNoticiasModule.created_noticia_id}/arquivar")
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        
        # Verify status
        response2 = api_client.get(f"{BASE_URL}/api/nr1-social/noticias/{TestNoticiasModule.created_noticia_id}")
        assert response2.json()["noticia"]["status"] == "arquivada"


class TestGaleriaModule:
    """Test Galeria CRUD and media management"""
    
    created_galeria_id = None
    created_midia_id = None
    
    def test_criar_galeria(self, api_client):
        """Test creating a gallery"""
        payload = {
            "empresa_id": EMPRESA_ID,
            "titulo": "TEST_Evento Integracao",
            "descricao": "Fotos do evento de integracao da equipe",
            "evento_relacionado": "Integracao 2026",
            "data_evento": "2026-03-01",
            "visibilidade": "todos"
        }
        response = api_client.post(f"{BASE_URL}/api/nr1-social/galerias/criar", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        assert "galeria" in data
        assert data["galeria"]["status"] == "rascunho"
        
        TestGaleriaModule.created_galeria_id = data["galeria"]["id"]
        print(f"Created galeria: {TestGaleriaModule.created_galeria_id}")
    
    def test_listar_galerias_empresa(self, api_client):
        """Test listing galleries for a company"""
        response = api_client.get(f"{BASE_URL}/api/nr1-social/galerias/empresa/{EMPRESA_ID}")
        assert response.status_code == 200
        
        data = response.json()
        assert "galerias" in data
        assert "total" in data
    
    def test_adicionar_midia(self, api_client):
        """Test adding media to a gallery"""
        if not TestGaleriaModule.created_galeria_id:
            pytest.skip("No galeria created")
        
        payload = {
            "url": "https://picsum.photos/800/600?test",
            "tipo": "imagem",
            "descricao": "Foto de teste",
            "ordem": 0
        }
        response = api_client.post(
            f"{BASE_URL}/api/nr1-social/galerias/{TestGaleriaModule.created_galeria_id}/adicionar-midia",
            json=payload
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        assert "midia" in data
        
        TestGaleriaModule.created_midia_id = data["midia"]["id"]
        
        # Verify total_midias increased
        response2 = api_client.get(f"{BASE_URL}/api/nr1-social/galerias/{TestGaleriaModule.created_galeria_id}")
        assert response2.json()["galeria"]["total_midias"] >= 1
    
    def test_obter_galeria_com_midias(self, api_client):
        """Test getting gallery with its media"""
        if not TestGaleriaModule.created_galeria_id:
            pytest.skip("No galeria created")
        
        response = api_client.get(f"{BASE_URL}/api/nr1-social/galerias/{TestGaleriaModule.created_galeria_id}")
        assert response.status_code == 200
        
        data = response.json()
        assert "galeria" in data
        assert "midias" in data
        assert isinstance(data["midias"], list)
    
    def test_atualizar_galeria(self, api_client):
        """Test updating a gallery"""
        if not TestGaleriaModule.created_galeria_id:
            pytest.skip("No galeria created")
        
        payload = {
            "empresa_id": EMPRESA_ID,
            "titulo": "TEST_Evento Integracao - Atualizado",
            "descricao": "Descricao atualizada",
            "evento_relacionado": "Integracao 2026",
            "data_evento": "2026-03-01",
            "visibilidade": "todos"
        }
        response = api_client.put(
            f"{BASE_URL}/api/nr1-social/galerias/{TestGaleriaModule.created_galeria_id}",
            json=payload
        )
        assert response.status_code == 200
    
    def test_publicar_galeria(self, api_client):
        """Test publishing a gallery"""
        if not TestGaleriaModule.created_galeria_id:
            pytest.skip("No galeria created")
        
        response = api_client.post(f"{BASE_URL}/api/nr1-social/galerias/{TestGaleriaModule.created_galeria_id}/publicar")
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        
        # Verify status
        response2 = api_client.get(f"{BASE_URL}/api/nr1-social/galerias/{TestGaleriaModule.created_galeria_id}")
        assert response2.json()["galeria"]["status"] == "publicada"
    
    def test_remover_midia(self, api_client):
        """Test removing media from a gallery"""
        if not TestGaleriaModule.created_galeria_id or not TestGaleriaModule.created_midia_id:
            pytest.skip("No galeria or midia created")
        
        response = api_client.delete(
            f"{BASE_URL}/api/nr1-social/galerias/{TestGaleriaModule.created_galeria_id}/midia/{TestGaleriaModule.created_midia_id}"
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True


class TestSocialModule:
    """Test Social posts, likes, comments"""
    
    created_post_id = None
    created_comment_id = None
    
    def test_criar_post(self, api_client):
        """Test creating a social post"""
        payload = {
            "empresa_id": EMPRESA_ID,
            "autor_id": COLABORADOR_ID,
            "autor_nome": COLABORADOR_NOME,
            "tipo": "livre",
            "conteudo": "TEST_Post de teste para verificar funcionalidade do mural social!",
            "destaque": False
        }
        response = api_client.post(f"{BASE_URL}/api/nr1-social/social/postar", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        assert "post" in data
        assert data["post"]["curtidas"] == 0
        assert data["post"]["total_comentarios"] == 0
        
        TestSocialModule.created_post_id = data["post"]["id"]
        print(f"Created post: {TestSocialModule.created_post_id}")
    
    def test_obter_feed(self, api_client):
        """Test getting social feed"""
        response = api_client.get(f"{BASE_URL}/api/nr1-social/social/feed/{EMPRESA_ID}")
        assert response.status_code == 200
        
        data = response.json()
        assert "posts" in data
        assert "tipos_disponiveis" in data
    
    def test_obter_post(self, api_client):
        """Test getting a single post with comments"""
        if not TestSocialModule.created_post_id:
            pytest.skip("No post created")
        
        response = api_client.get(f"{BASE_URL}/api/nr1-social/social/post/{TestSocialModule.created_post_id}")
        assert response.status_code == 200
        
        data = response.json()
        assert "post" in data
        assert "comentarios" in data
    
    def test_curtir_post(self, api_client):
        """Test liking a post"""
        if not TestSocialModule.created_post_id:
            pytest.skip("No post created")
        
        response = api_client.post(
            f"{BASE_URL}/api/nr1-social/social/post/{TestSocialModule.created_post_id}/curtir?colaborador_id={COLABORADOR_ID}"
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        assert data["curtiu"] is True
        
        # Like again should unlike
        response2 = api_client.post(
            f"{BASE_URL}/api/nr1-social/social/post/{TestSocialModule.created_post_id}/curtir?colaborador_id={COLABORADOR_ID}"
        )
        assert response2.json()["curtiu"] is False
    
    def test_comentar_post(self, api_client):
        """Test commenting on a post"""
        if not TestSocialModule.created_post_id:
            pytest.skip("No post created")
        
        payload = {
            "autor_id": COLABORADOR_ID,
            "autor_nome": COLABORADOR_NOME,
            "texto": "TEST_Comentario de teste no post!"
        }
        response = api_client.post(
            f"{BASE_URL}/api/nr1-social/social/post/{TestSocialModule.created_post_id}/comentar",
            json=payload
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        assert "comentario" in data
        
        TestSocialModule.created_comment_id = data["comentario"]["id"]
        
        # Verify comment count increased
        response2 = api_client.get(f"{BASE_URL}/api/nr1-social/social/post/{TestSocialModule.created_post_id}")
        assert response2.json()["post"]["total_comentarios"] >= 1
    
    def test_destacar_post(self, api_client):
        """Test highlighting a post"""
        if not TestSocialModule.created_post_id:
            pytest.skip("No post created")
        
        response = api_client.post(
            f"{BASE_URL}/api/nr1-social/social/post/{TestSocialModule.created_post_id}/destacar?destaque=true"
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        
        # Verify destaque
        response2 = api_client.get(f"{BASE_URL}/api/nr1-social/social/post/{TestSocialModule.created_post_id}")
        assert response2.json()["post"]["destaque"] is True
        
        # Remove destaque
        response3 = api_client.post(
            f"{BASE_URL}/api/nr1-social/social/post/{TestSocialModule.created_post_id}/destacar?destaque=false"
        )
        assert response3.status_code == 200
    
    def test_remover_post(self, api_client):
        """Test removing a post (soft delete)"""
        if not TestSocialModule.created_post_id:
            pytest.skip("No post created")
        
        response = api_client.delete(f"{BASE_URL}/api/nr1-social/social/post/{TestSocialModule.created_post_id}")
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        
        # Verify post is inactive
        response2 = api_client.get(f"{BASE_URL}/api/nr1-social/social/post/{TestSocialModule.created_post_id}")
        assert response2.json()["post"]["ativo"] is False


class TestFeedUnificadoAndDashboard:
    """Test unified feed and admin dashboard"""
    
    def test_feed_unificado(self, api_client):
        """Test unified feed for collaborator"""
        response = api_client.get(f"{BASE_URL}/api/nr1-social/feed-unificado/{COLABORADOR_ID}")
        assert response.status_code == 200
        
        data = response.json()
        assert "feed" in data
        assert "total" in data
        assert "colaborador_id" in data
        
        # Check feed items have feed_tipo and feed_data
        for item in data["feed"]:
            assert "feed_tipo" in item
            assert item["feed_tipo"] in ["campanha", "noticia", "social"]
            assert "feed_data" in item
    
    def test_dashboard_admin(self, api_client):
        """Test admin dashboard statistics"""
        response = api_client.get(f"{BASE_URL}/api/nr1-social/dashboard-admin/{EMPRESA_ID}")
        assert response.status_code == 200
        
        data = response.json()
        assert "estatisticas" in data
        
        stats = data["estatisticas"]
        assert "campanhas" in stats
        assert "avaliacoes" in stats
        assert "noticias" in stats
        assert "galerias" in stats
        assert "posts_sociais" in stats
        
        assert "ultimas_campanhas" in data
        assert "ultimas_noticias" in data


class TestEdgeCases:
    """Test edge cases and error handling"""
    
    def test_campanha_nao_encontrada(self, api_client):
        """Test getting non-existent campaign"""
        response = api_client.get(f"{BASE_URL}/api/nr1-social/campanhas/fake-id-12345")
        assert response.status_code == 404
    
    def test_avaliacao_nao_encontrada(self, api_client):
        """Test getting non-existent evaluation"""
        response = api_client.get(f"{BASE_URL}/api/nr1-social/avaliacoes/fake-id-12345")
        assert response.status_code == 404
    
    def test_noticia_nao_encontrada(self, api_client):
        """Test getting non-existent news"""
        response = api_client.get(f"{BASE_URL}/api/nr1-social/noticias/fake-id-12345")
        assert response.status_code == 404
    
    def test_galeria_nao_encontrada(self, api_client):
        """Test getting non-existent gallery"""
        response = api_client.get(f"{BASE_URL}/api/nr1-social/galerias/fake-id-12345")
        assert response.status_code == 404
    
    def test_post_nao_encontrado(self, api_client):
        """Test getting non-existent post"""
        response = api_client.get(f"{BASE_URL}/api/nr1-social/social/post/fake-id-12345")
        assert response.status_code == 404
    
    def test_colaborador_nao_encontrado_feed(self, api_client):
        """Test feed for non-existent collaborator"""
        response = api_client.get(f"{BASE_URL}/api/nr1-social/feed-unificado/fake-colab-12345")
        assert response.status_code == 404
    
    def test_tipo_post_invalido(self, api_client):
        """Test creating post with invalid type"""
        payload = {
            "empresa_id": EMPRESA_ID,
            "autor_id": COLABORADOR_ID,
            "autor_nome": COLABORADOR_NOME,
            "tipo": "tipo_invalido",
            "conteudo": "Teste"
        }
        response = api_client.post(f"{BASE_URL}/api/nr1-social/social/postar", json=payload)
        assert response.status_code == 400


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
