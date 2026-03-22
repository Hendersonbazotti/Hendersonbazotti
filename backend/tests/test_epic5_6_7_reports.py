"""
Test suite for EPICs 5, 6, 7 - Reports Module
EPIC 5: Leads por Segmento (8 segmentos)
EPIC 6: Rankings por Segmento
EPIC 7: Relatórios Filtráveis (representantes, contabilidades, ranking mensal)
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# 8 Segmentos esperados
SEGMENTOS_ESPERADOS = [
    "consultoria_sst",
    "consultoria_rh",
    "treinamento_corporativo",
    "seguros_empresariais",
    "medicina_ocupacional",
    "contabilidade",
    "engenheiro_seguranca",
    "profissional_autonomo"
]


@pytest.fixture(scope="module")
def api_client():
    """Session HTTP client"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


# ============ EPIC 5: Leads por Segmento ============

class TestEpic5LeadsPorSegmento:
    """EPIC 5: Relatório de Leads por Segmento com 8 segmentos"""
    
    def test_leads_por_segmento_returns_200(self, api_client):
        """Endpoint deve retornar 200 OK"""
        response = api_client.get(f"{BASE_URL}/api/reports/leads-por-segmento?role=admin")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    def test_leads_por_segmento_has_8_segments(self, api_client):
        """Deve retornar exatamente 8 segmentos"""
        response = api_client.get(f"{BASE_URL}/api/reports/leads-por-segmento?role=admin")
        assert response.status_code == 200
        
        data = response.json()
        assert "segmentos" in data, "Response missing 'segmentos' field"
        assert len(data["segmentos"]) == 8, f"Expected 8 segments, got {len(data['segmentos'])}"
        
        # Verificar IDs dos segmentos
        segment_ids = [s["id"] for s in data["segmentos"]]
        for expected_id in SEGMENTOS_ESPERADOS:
            assert expected_id in segment_ids, f"Missing segment: {expected_id}"
    
    def test_leads_por_segmento_has_status_counts(self, api_client):
        """Cada segmento deve ter totais de aprovados, pendentes, arquivados"""
        response = api_client.get(f"{BASE_URL}/api/reports/leads-por-segmento?role=admin")
        assert response.status_code == 200
        
        data = response.json()
        assert "por_segmento" in data, "Response missing 'por_segmento' field"
        
        for seg_id, seg_data in data["por_segmento"].items():
            assert "aprovados" in seg_data, f"Segment {seg_id} missing 'aprovados'"
            assert "pendentes" in seg_data, f"Segment {seg_id} missing 'pendentes'"
            assert "arquivados" in seg_data, f"Segment {seg_id} missing 'arquivados'"
            assert "total" in seg_data, f"Segment {seg_id} missing 'total'"
            assert "nome" in seg_data, f"Segment {seg_id} missing 'nome'"
    
    def test_leads_por_segmento_has_resumo(self, api_client):
        """Deve ter resumo com totais gerais"""
        response = api_client.get(f"{BASE_URL}/api/reports/leads-por-segmento?role=admin")
        assert response.status_code == 200
        
        data = response.json()
        assert "resumo" in data, "Response missing 'resumo' field"
        assert "total_aprovados" in data["resumo"], "Resumo missing 'total_aprovados'"
        assert "total_pendentes" in data["resumo"], "Resumo missing 'total_pendentes'"
        assert "total_arquivados" in data["resumo"], "Resumo missing 'total_arquivados'"
        assert "total_geral" in data, "Response missing 'total_geral'"
    
    def test_leads_por_segmento_has_por_estado(self, api_client):
        """Cada segmento deve ter distribuição por estado"""
        response = api_client.get(f"{BASE_URL}/api/reports/leads-por-segmento?role=admin")
        assert response.status_code == 200
        
        data = response.json()
        for seg_id, seg_data in data["por_segmento"].items():
            assert "por_estado" in seg_data, f"Segment {seg_id} missing 'por_estado'"
            assert isinstance(seg_data["por_estado"], dict), f"'por_estado' should be a dict for {seg_id}"


# ============ EPIC 6: Rankings por Segmento ============

class TestEpic6RankingSegmentos:
    """EPIC 6: Rankings de Parceiros por Segmento"""
    
    def test_ranking_segmentos_returns_200(self, api_client):
        """Endpoint deve retornar 200 OK"""
        response = api_client.get(f"{BASE_URL}/api/reports/ranking-segmentos?role=admin")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    def test_ranking_segmentos_has_8_segments(self, api_client):
        """Deve ter ranking para os 8 segmentos"""
        response = api_client.get(f"{BASE_URL}/api/reports/ranking-segmentos?role=admin")
        assert response.status_code == 200
        
        data = response.json()
        assert "rankings" in data, "Response missing 'rankings' field"
        assert "segmentos" in data, "Response missing 'segmentos' field"
        
        # Verificar que todos os 8 segmentos têm ranking
        for seg_id in SEGMENTOS_ESPERADOS:
            assert seg_id in data["rankings"], f"Missing ranking for segment: {seg_id}"
    
    def test_ranking_segmentos_has_metrics(self, api_client):
        """Cada segmento deve ter métricas de parceiros"""
        response = api_client.get(f"{BASE_URL}/api/reports/ranking-segmentos?role=admin")
        assert response.status_code == 200
        
        data = response.json()
        for seg_id, ranking_data in data["rankings"].items():
            assert "nome" in ranking_data, f"Segment {seg_id} missing 'nome'"
            assert "total_parceiros" in ranking_data, f"Segment {seg_id} missing 'total_parceiros'"
            assert "ranking" in ranking_data, f"Segment {seg_id} missing 'ranking'"
            assert "totais" in ranking_data, f"Segment {seg_id} missing 'totais'"
            
            # Verificar campos de totais
            totais = ranking_data["totais"]
            assert "total_empresas" in totais, f"Totais missing 'total_empresas' for {seg_id}"
            assert "empresas_ativas" in totais, f"Totais missing 'empresas_ativas' for {seg_id}"
            assert "receita_total" in totais, f"Totais missing 'receita_total' for {seg_id}"
    
    def test_ranking_parceiro_has_required_fields(self, api_client):
        """Parceiros no ranking devem ter campos obrigatórios"""
        response = api_client.get(f"{BASE_URL}/api/reports/ranking-segmentos?role=admin")
        assert response.status_code == 200
        
        data = response.json()
        required_fields = ["id", "nome", "email", "cidade", "estado", "total_empresas", 
                          "empresas_ativas", "receita_gerada", "taxa_conversao"]
        
        for seg_id, ranking_data in data["rankings"].items():
            for parceiro in ranking_data.get("ranking", []):
                for field in required_fields:
                    assert field in parceiro, f"Parceiro missing '{field}' in segment {seg_id}"


class TestEpic6SegmentoDetalhes:
    """EPIC 6: Detalhes de Segmento Específico"""
    
    def test_segmento_detalhes_returns_200(self, api_client):
        """Endpoint deve retornar 200 para segmento válido"""
        response = api_client.get(f"{BASE_URL}/api/reports/segmento/consultoria_sst?role=admin")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    def test_segmento_invalid_returns_404(self, api_client):
        """Endpoint deve retornar 404 para segmento inválido"""
        response = api_client.get(f"{BASE_URL}/api/reports/segmento/segmento_inexistente?role=admin")
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
    
    def test_segmento_detalhes_has_required_data(self, api_client):
        """Detalhes do segmento devem ter dados completos"""
        response = api_client.get(f"{BASE_URL}/api/reports/segmento/consultoria_sst?role=admin")
        assert response.status_code == 200
        
        data = response.json()
        assert "segmento" in data, "Response missing 'segmento' field"
        assert "parceiros" in data, "Response missing 'parceiros' field"
        assert "por_estado" in data, "Response missing 'por_estado' field"
        assert "totais" in data, "Response missing 'totais' field"
        
        # Verificar segmento info
        assert data["segmento"]["id"] == "consultoria_sst"
        assert "nome" in data["segmento"]
        
        # Verificar totais
        totais = data["totais"]
        assert "total_parceiros" in totais
        assert "aprovados" in totais
        assert "pendentes" in totais
        assert "arquivados" in totais
    
    def test_all_8_segments_accessible(self, api_client):
        """Todos os 8 segmentos devem ser acessíveis"""
        for seg_id in SEGMENTOS_ESPERADOS:
            response = api_client.get(f"{BASE_URL}/api/reports/segmento/{seg_id}?role=admin")
            assert response.status_code == 200, f"Segment {seg_id} not accessible, got {response.status_code}"
            
            data = response.json()
            assert data["segmento"]["id"] == seg_id, f"Wrong segment returned for {seg_id}"


# ============ EPIC 7: Relatórios Filtráveis ============

class TestEpic7RepresentantesPorEstado:
    """EPIC 7: Relatório de Representantes por Estado"""
    
    def test_representantes_por_estado_returns_200(self, api_client):
        """Endpoint deve retornar 200 OK"""
        response = api_client.get(f"{BASE_URL}/api/reports/representantes-por-estado?role=admin")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    def test_representantes_por_estado_has_required_fields(self, api_client):
        """Resposta deve ter campos obrigatórios"""
        response = api_client.get(f"{BASE_URL}/api/reports/representantes-por-estado?role=admin")
        assert response.status_code == 200
        
        data = response.json()
        assert "por_estado" in data, "Response missing 'por_estado'"
        assert "representantes" in data, "Response missing 'representantes'"
        assert "ranking_por_empresas" in data, "Response missing 'ranking_por_empresas'"
        assert "ranking_por_receita" in data, "Response missing 'ranking_por_receita'"
    
    def test_representantes_stats_has_metrics(self, api_client):
        """Stats de representantes devem ter métricas"""
        response = api_client.get(f"{BASE_URL}/api/reports/representantes-por-estado?role=admin")
        assert response.status_code == 200
        
        data = response.json()
        for rep_id, rep_data in data["representantes"].items():
            assert "name" in rep_data, f"Rep {rep_id} missing 'name'"
            assert "email" in rep_data, f"Rep {rep_id} missing 'email'"
            assert "total_empresas" in rep_data, f"Rep {rep_id} missing 'total_empresas'"
            assert "empresas_ativas" in rep_data, f"Rep {rep_id} missing 'empresas_ativas'"
            assert "receita_confirmada" in rep_data, f"Rep {rep_id} missing 'receita_confirmada'"
            assert "comissoes_geradas" in rep_data, f"Rep {rep_id} missing 'comissoes_geradas'"


class TestEpic7ContabilidadesPorEstado:
    """EPIC 7: Relatório de Contabilidades por Estado"""
    
    def test_contabilidades_por_estado_returns_200(self, api_client):
        """Endpoint deve retornar 200 OK"""
        response = api_client.get(f"{BASE_URL}/api/reports/contabilidades-por-estado?role=admin")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    def test_contabilidades_por_estado_has_required_fields(self, api_client):
        """Resposta deve ter campos obrigatórios"""
        response = api_client.get(f"{BASE_URL}/api/reports/contabilidades-por-estado?role=admin")
        assert response.status_code == 200
        
        data = response.json()
        assert "contabilidades" in data, "Response missing 'contabilidades'"
        assert "ranking_por_empresas" in data, "Response missing 'ranking_por_empresas'"
        assert "ranking_por_receita" in data, "Response missing 'ranking_por_receita'"
    
    def test_contabilidades_stats_has_metrics(self, api_client):
        """Stats de contabilidades devem ter métricas"""
        response = api_client.get(f"{BASE_URL}/api/reports/contabilidades-por-estado?role=admin")
        assert response.status_code == 200
        
        data = response.json()
        for cont_id, cont_data in data["contabilidades"].items():
            assert "name" in cont_data, f"Cont {cont_id} missing 'name'"
            assert "email" in cont_data, f"Cont {cont_id} missing 'email'"
            assert "total_empresas" in cont_data, f"Cont {cont_id} missing 'total_empresas'"
            assert "empresas_ativas" in cont_data, f"Cont {cont_id} missing 'empresas_ativas'"


class TestEpic7RankingMensal:
    """EPIC 7: Ranking Mensal com parâmetro mes"""
    
    def test_ranking_mensal_returns_200(self, api_client):
        """Endpoint deve retornar 200 OK"""
        response = api_client.get(f"{BASE_URL}/api/reports/ranking-mensal?role=admin")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    def test_ranking_mensal_default_month(self, api_client):
        """Sem parâmetro mes, deve usar mês atual"""
        response = api_client.get(f"{BASE_URL}/api/reports/ranking-mensal?role=admin")
        assert response.status_code == 200
        
        data = response.json()
        assert "mes" in data, "Response missing 'mes' field"
        # Verifica formato YYYY-MM
        assert len(data["mes"]) == 7, f"Invalid month format: {data['mes']}"
        assert "-" in data["mes"], f"Invalid month format: {data['mes']}"
    
    def test_ranking_mensal_accepts_mes_param(self, api_client):
        """Deve aceitar parâmetro mes para filtrar"""
        response = api_client.get(f"{BASE_URL}/api/reports/ranking-mensal?mes=2026-01&role=admin")
        assert response.status_code == 200
        
        data = response.json()
        assert data["mes"] == "2026-01", f"Expected mes='2026-01', got '{data['mes']}'"
    
    def test_ranking_mensal_has_required_fields(self, api_client):
        """Resposta deve ter campos obrigatórios"""
        response = api_client.get(f"{BASE_URL}/api/reports/ranking-mensal?mes=2026-01&role=admin")
        assert response.status_code == 200
        
        data = response.json()
        assert "ranking_representantes" in data, "Response missing 'ranking_representantes'"
        assert "ranking_contabilidades" in data, "Response missing 'ranking_contabilidades'"
        assert "total_novas_empresas" in data, "Response missing 'total_novas_empresas'"
        assert "total_receita_mes" in data, "Response missing 'total_receita_mes'"
    
    def test_ranking_entries_have_required_fields(self, api_client):
        """Entradas do ranking devem ter campos obrigatórios"""
        response = api_client.get(f"{BASE_URL}/api/reports/ranking-mensal?mes=2026-01&role=admin")
        assert response.status_code == 200
        
        data = response.json()
        
        for rep in data.get("ranking_representantes", []):
            assert "id" in rep, "Ranking entry missing 'id'"
            assert "name" in rep, "Ranking entry missing 'name'"
            assert "novas_empresas" in rep, "Ranking entry missing 'novas_empresas'"
            assert "receita_mes" in rep, "Ranking entry missing 'receita_mes'"


# ============ Access Control Tests ============

class TestAdminAccessControl:
    """Testes de controle de acesso admin/super_admin"""
    
    def test_super_admin_can_access_leads_segmento(self, api_client):
        """super_admin deve poder acessar leads-por-segmento"""
        response = api_client.get(f"{BASE_URL}/api/reports/leads-por-segmento?role=super_admin")
        assert response.status_code == 200, f"super_admin should have access, got {response.status_code}"
    
    def test_super_admin_can_access_ranking_segmentos(self, api_client):
        """super_admin deve poder acessar ranking-segmentos"""
        response = api_client.get(f"{BASE_URL}/api/reports/ranking-segmentos?role=super_admin")
        assert response.status_code == 200, f"super_admin should have access, got {response.status_code}"
    
    def test_non_admin_cannot_access(self, api_client):
        """Usuário não-admin deve receber 403"""
        response = api_client.get(f"{BASE_URL}/api/reports/leads-por-segmento?role=user")
        assert response.status_code == 403, f"Non-admin should get 403, got {response.status_code}"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
