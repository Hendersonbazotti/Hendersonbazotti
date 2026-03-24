"""
Test suite for Tendencias (Trends) API endpoints
Tests trend graphs and suggestion system for NR-1 SOCIAL platform
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://social-platform-65.preview.emergentagent.com').rstrip('/')


class TestCampanhasNR1:
    """Tests for GET /api/tendencias/campanhas-nr1 endpoint"""
    
    def test_campanhas_nr1_returns_200(self):
        """Test that campanhas-nr1 endpoint returns 200 status"""
        response = requests.get(f"{BASE_URL}/api/tendencias/campanhas-nr1")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ GET /api/tendencias/campanhas-nr1 returns 200")
    
    def test_campanhas_nr1_has_historico(self):
        """Test that response contains historico array"""
        response = requests.get(f"{BASE_URL}/api/tendencias/campanhas-nr1")
        data = response.json()
        assert "historico" in data, "Response missing 'historico' field"
        assert isinstance(data["historico"], list), "historico should be a list"
        assert len(data["historico"]) > 0, "historico should not be empty"
        print(f"✓ historico contains {len(data['historico'])} items")
    
    def test_campanhas_nr1_has_riscos_por_setor(self):
        """Test that response contains riscos_por_setor array"""
        response = requests.get(f"{BASE_URL}/api/tendencias/campanhas-nr1")
        data = response.json()
        assert "riscos_por_setor" in data, "Response missing 'riscos_por_setor' field"
        assert isinstance(data["riscos_por_setor"], list), "riscos_por_setor should be a list"
        assert len(data["riscos_por_setor"]) > 0, "riscos_por_setor should not be empty"
        print(f"✓ riscos_por_setor contains {len(data['riscos_por_setor'])} sectors")
    
    def test_campanhas_nr1_has_metricas(self):
        """Test that response contains metricas object"""
        response = requests.get(f"{BASE_URL}/api/tendencias/campanhas-nr1")
        data = response.json()
        assert "metricas" in data, "Response missing 'metricas' field"
        assert "melhoria_participacao" in data["metricas"], "metricas missing melhoria_participacao"
        assert "reducao_risco_medio" in data["metricas"], "metricas missing reducao_risco_medio"
        print("✓ metricas contains required fields")
    
    def test_campanhas_nr1_has_comentario_analitico(self):
        """Test that response contains comentario_analitico"""
        response = requests.get(f"{BASE_URL}/api/tendencias/campanhas-nr1")
        data = response.json()
        assert "comentario_analitico" in data, "Response missing 'comentario_analitico' field"
        assert len(data["comentario_analitico"]) > 100, "comentario_analitico should be substantial"
        print("✓ comentario_analitico is present and substantial")


class TestPortalColaborador:
    """Tests for GET /api/tendencias/portal-colaborador endpoint"""
    
    def test_portal_colaborador_returns_200(self):
        """Test that portal-colaborador endpoint returns 200 status"""
        response = requests.get(f"{BASE_URL}/api/tendencias/portal-colaborador")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ GET /api/tendencias/portal-colaborador returns 200")
    
    def test_portal_colaborador_has_acessos_mensais(self):
        """Test that response contains acessos_mensais array"""
        response = requests.get(f"{BASE_URL}/api/tendencias/portal-colaborador")
        data = response.json()
        assert "acessos_mensais" in data, "Response missing 'acessos_mensais' field"
        assert isinstance(data["acessos_mensais"], list), "acessos_mensais should be a list"
        print(f"✓ acessos_mensais contains {len(data['acessos_mensais'])} months")
    
    def test_portal_colaborador_has_sugestoes_mensais(self):
        """Test that response contains sugestoes_mensais array"""
        response = requests.get(f"{BASE_URL}/api/tendencias/portal-colaborador")
        data = response.json()
        assert "sugestoes_mensais" in data, "Response missing 'sugestoes_mensais' field"
        assert isinstance(data["sugestoes_mensais"], list), "sugestoes_mensais should be a list"
        print(f"✓ sugestoes_mensais contains {len(data['sugestoes_mensais'])} months")
    
    def test_portal_colaborador_has_comunicados(self):
        """Test that response contains comunicados array"""
        response = requests.get(f"{BASE_URL}/api/tendencias/portal-colaborador")
        data = response.json()
        assert "comunicados" in data, "Response missing 'comunicados' field"
        assert isinstance(data["comunicados"], list), "comunicados should be a list"
        print(f"✓ comunicados contains {len(data['comunicados'])} months")
    
    def test_portal_colaborador_has_metricas(self):
        """Test that response contains metricas with required fields"""
        response = requests.get(f"{BASE_URL}/api/tendencias/portal-colaborador")
        data = response.json()
        assert "metricas" in data, "Response missing 'metricas' field"
        assert "crescimento_acessos" in data["metricas"], "metricas missing crescimento_acessos"
        assert "taxa_resolucao" in data["metricas"], "metricas missing taxa_resolucao"
        assert "penetracao_portal" in data["metricas"], "metricas missing penetracao_portal"
        print("✓ metricas contains required fields")
    
    def test_portal_colaborador_has_comentario_analitico(self):
        """Test that response contains comentario_analitico"""
        response = requests.get(f"{BASE_URL}/api/tendencias/portal-colaborador")
        data = response.json()
        assert "comentario_analitico" in data, "Response missing 'comentario_analitico' field"
        print("✓ comentario_analitico is present")


class TestPlanosAcao:
    """Tests for GET /api/tendencias/planos-acao endpoint"""
    
    def test_planos_acao_returns_200(self):
        """Test that planos-acao endpoint returns 200 status"""
        response = requests.get(f"{BASE_URL}/api/tendencias/planos-acao")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ GET /api/tendencias/planos-acao returns 200")
    
    def test_planos_acao_has_acoes_mais_frequentes(self):
        """Test that response contains acoes_mais_frequentes array"""
        response = requests.get(f"{BASE_URL}/api/tendencias/planos-acao")
        data = response.json()
        assert "acoes_mais_frequentes" in data, "Response missing 'acoes_mais_frequentes' field"
        assert isinstance(data["acoes_mais_frequentes"], list), "acoes_mais_frequentes should be a list"
        assert len(data["acoes_mais_frequentes"]) > 0, "acoes_mais_frequentes should not be empty"
        print(f"✓ acoes_mais_frequentes contains {len(data['acoes_mais_frequentes'])} actions")
    
    def test_planos_acao_has_progresso_por_setor(self):
        """Test that response contains progresso_por_setor array"""
        response = requests.get(f"{BASE_URL}/api/tendencias/planos-acao")
        data = response.json()
        assert "progresso_por_setor" in data, "Response missing 'progresso_por_setor' field"
        assert isinstance(data["progresso_por_setor"], list), "progresso_por_setor should be a list"
        print(f"✓ progresso_por_setor contains {len(data['progresso_por_setor'])} sectors")
    
    def test_planos_acao_has_participacao_avaliacoes(self):
        """Test that response contains participacao_avaliacoes array"""
        response = requests.get(f"{BASE_URL}/api/tendencias/planos-acao")
        data = response.json()
        assert "participacao_avaliacoes" in data, "Response missing 'participacao_avaliacoes' field"
        assert isinstance(data["participacao_avaliacoes"], list), "participacao_avaliacoes should be a list"
        print(f"✓ participacao_avaliacoes contains {len(data['participacao_avaliacoes'])} sectors")
    
    def test_planos_acao_has_participacao_campanhas_acao(self):
        """Test that response contains participacao_campanhas_acao array"""
        response = requests.get(f"{BASE_URL}/api/tendencias/planos-acao")
        data = response.json()
        assert "participacao_campanhas_acao" in data, "Response missing 'participacao_campanhas_acao' field"
        assert isinstance(data["participacao_campanhas_acao"], list), "participacao_campanhas_acao should be a list"
        print(f"✓ participacao_campanhas_acao contains {len(data['participacao_campanhas_acao'])} sectors")
    
    def test_planos_acao_has_metricas(self):
        """Test that response contains metricas with required fields"""
        response = requests.get(f"{BASE_URL}/api/tendencias/planos-acao")
        data = response.json()
        assert "metricas" in data, "Response missing 'metricas' field"
        assert "total_acoes" in data["metricas"], "metricas missing total_acoes"
        assert "progresso_geral" in data["metricas"], "metricas missing progresso_geral"
        print("✓ metricas contains required fields")


class TestSugestoesRH:
    """Tests for suggestion system endpoints"""
    
    def test_post_sugestao_creates_suggestion(self):
        """Test that POST /api/tendencias/sugestoes-rh creates a suggestion"""
        payload = {
            "titulo": "TEST_Sugestao_Pytest",
            "descricao": "Test description from pytest",
            "categoria": "funcionalidade",
            "prioridade": "media"
        }
        response = requests.post(f"{BASE_URL}/api/tendencias/sugestoes-rh", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert data["success"] == True, "Expected success=True"
        assert "sugestao_id" in data, "Response missing sugestao_id"
        assert "mensagem_agradecimento" in data, "Response missing mensagem_agradecimento"
        print(f"✓ POST /api/tendencias/sugestoes-rh created suggestion: {data['sugestao_id']}")
        return data["sugestao_id"]
    
    def test_get_sugestoes_rh_returns_list(self):
        """Test that GET /api/tendencias/sugestoes-rh returns suggestions list"""
        response = requests.get(f"{BASE_URL}/api/tendencias/sugestoes-rh?empresa_id=lar-cooperativa-demo")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert "total" in data, "Response missing 'total' field"
        assert "sugestoes" in data, "Response missing 'sugestoes' field"
        assert isinstance(data["sugestoes"], list), "sugestoes should be a list"
        print(f"✓ GET /api/tendencias/sugestoes-rh returns {data['total']} suggestions")


class TestAdminSugestoes:
    """Tests for admin suggestion endpoints"""
    
    def test_admin_get_sugestoes_returns_all(self):
        """Test that GET /api/tendencias/admin/sugestoes returns all suggestions"""
        response = requests.get(f"{BASE_URL}/api/tendencias/admin/sugestoes")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert "total" in data, "Response missing 'total' field"
        assert "por_status" in data, "Response missing 'por_status' field"
        assert "por_empresa" in data, "Response missing 'por_empresa' field"
        assert "sugestoes" in data, "Response missing 'sugestoes' field"
        print(f"✓ GET /api/tendencias/admin/sugestoes returns {data['total']} suggestions")
    
    def test_admin_update_sugestao_status(self):
        """Test that PUT /api/tendencias/admin/sugestoes/{id} updates status"""
        # First create a suggestion
        payload = {
            "titulo": "TEST_Admin_Update",
            "descricao": "Test for admin update",
            "categoria": "melhoria",
            "prioridade": "baixa"
        }
        create_response = requests.post(f"{BASE_URL}/api/tendencias/sugestoes-rh", json=payload)
        sugestao_id = create_response.json()["sugestao_id"]
        
        # Update the suggestion
        update_response = requests.put(
            f"{BASE_URL}/api/tendencias/admin/sugestoes/{sugestao_id}?status=em_analise&resposta=Analisando"
        )
        assert update_response.status_code == 200, f"Expected 200, got {update_response.status_code}"
        data = update_response.json()
        assert data["success"] == True, "Expected success=True"
        print(f"✓ PUT /api/tendencias/admin/sugestoes/{sugestao_id} updated successfully")
    
    def test_admin_update_nonexistent_sugestao_returns_404(self):
        """Test that updating non-existent suggestion returns 404"""
        response = requests.put(
            f"{BASE_URL}/api/tendencias/admin/sugestoes/nonexistent-id?status=em_analise"
        )
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("✓ PUT /api/tendencias/admin/sugestoes/nonexistent returns 404")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
