"""
Test Dashboard Executivo - Iteration 4
Tests the executive dashboard API endpoint for NR-1 SOCIAL platform.
Features: KPI cards, evolution chart, risk distribution, risk map, action plan progress,
sector ranking, critical dimensions, recent activities.
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestDashboardExecutivoAPI:
    """Dashboard Executivo API endpoint tests"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test fixtures"""
        self.empresa_id = "lar-cooperativa-demo"
        self.api_url = f"{BASE_URL}/api/dashboard-executivo/{self.empresa_id}"
    
    def test_dashboard_executivo_endpoint_returns_200(self):
        """Test that the dashboard executivo endpoint returns 200"""
        response = requests.get(self.api_url)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ Dashboard Executivo endpoint returns 200")
    
    def test_dashboard_executivo_returns_all_required_keys(self):
        """Test that response contains all required top-level keys"""
        response = requests.get(self.api_url)
        assert response.status_code == 200
        data = response.json()
        
        required_keys = [
            'kpis', 'evolucao_risco', 'risco_por_setor', 'progresso_planos',
            'ranking', 'dimensoes_criticas', 'atividades', 'departamentos', 'atualizado_em'
        ]
        
        for key in required_keys:
            assert key in data, f"Missing required key: {key}"
        
        print(f"✓ All {len(required_keys)} required keys present in response")
    
    def test_kpis_structure_and_values(self):
        """Test KPIs structure and expected values"""
        response = requests.get(self.api_url)
        assert response.status_code == 200
        kpis = response.json()['kpis']
        
        # Check required KPI fields
        required_kpi_fields = [
            'total_colaboradores', 'campanhas_realizadas', 'campanha_atual',
            'taxa_participacao', 'indice_risco_geral', 'planos_acao_total',
            'planos_acao_concluidos', 'documentos_gerados', 'treinamentos_concluidos',
            'treinamentos_total'
        ]
        
        for field in required_kpi_fields:
            assert field in kpis, f"Missing KPI field: {field}"
        
        # Verify specific values as per requirements
        assert kpis['total_colaboradores'] == 210, f"Expected 210 colaboradores, got {kpis['total_colaboradores']}"
        assert kpis['taxa_participacao'] == 92.9, f"Expected 92.9% participation, got {kpis['taxa_participacao']}"
        assert kpis['indice_risco_geral'] == 55.0, f"Expected risk index 55, got {kpis['indice_risco_geral']}"
        assert kpis['planos_acao_concluidos'] == 31, f"Expected 31 completed plans, got {kpis['planos_acao_concluidos']}"
        assert kpis['planos_acao_total'] == 47, f"Expected 47 total plans, got {kpis['planos_acao_total']}"
        assert kpis['treinamentos_concluidos'] == 48, f"Expected 48 trained managers, got {kpis['treinamentos_concluidos']}"
        assert kpis['treinamentos_total'] == 61, f"Expected 61 total managers, got {kpis['treinamentos_total']}"
        
        print("✓ KPIs structure and values verified")
        print(f"  - Colaboradores: {kpis['total_colaboradores']}")
        print(f"  - Participação: {kpis['taxa_participacao']}%")
        print(f"  - Risco Geral: {kpis['indice_risco_geral']}")
        print(f"  - Planos: {kpis['planos_acao_concluidos']}/{kpis['planos_acao_total']}")
        print(f"  - Gestores: {kpis['treinamentos_concluidos']}/{kpis['treinamentos_total']}")
    
    def test_evolucao_risco_has_3_data_points(self):
        """Test evolution chart has 3 campaign data points"""
        response = requests.get(self.api_url)
        assert response.status_code == 200
        evolucao = response.json()['evolucao_risco']
        
        assert len(evolucao) == 3, f"Expected 3 evolution data points, got {len(evolucao)}"
        
        # Verify structure of each data point
        for item in evolucao:
            assert 'periodo' in item, "Missing 'periodo' in evolution item"
            assert 'risco_medio' in item, "Missing 'risco_medio' in evolution item"
            assert 'participacao' in item, "Missing 'participacao' in evolution item"
            assert 'setores_alto' in item, "Missing 'setores_alto' in evolution item"
        
        # Verify periods
        periodos = [item['periodo'] for item in evolucao]
        assert 'Set/2025' in periodos, "Missing Set/2025 period"
        assert 'Dez/2025' in periodos, "Missing Dez/2025 period"
        assert 'Mar/2026' in periodos, "Missing Mar/2026 period"
        
        print("✓ Evolution chart has 3 data points with correct structure")
        for item in evolucao:
            print(f"  - {item['periodo']}: Risco {item['risco_medio']}, Participação {item['participacao']}%")
    
    def test_risco_por_setor_has_10_sectors(self):
        """Test risk map has 10 sectors with correct structure"""
        response = requests.get(self.api_url)
        assert response.status_code == 200
        risco_por_setor = response.json()['risco_por_setor']
        
        assert len(risco_por_setor) == 10, f"Expected 10 sectors, got {len(risco_por_setor)}"
        
        # Verify structure
        for setor in risco_por_setor:
            assert 'setor' in setor, "Missing 'setor' field"
            assert 'risco' in setor, "Missing 'risco' field"
            assert 'nivel' in setor, "Missing 'nivel' field"
            assert 'variacao' in setor, "Missing 'variacao' field"
            assert setor['nivel'] in ['baixo', 'medio', 'alto'], f"Invalid nivel: {setor['nivel']}"
        
        # Count risk levels
        baixo = len([s for s in risco_por_setor if s['nivel'] == 'baixo'])
        medio = len([s for s in risco_por_setor if s['nivel'] == 'medio'])
        alto = len([s for s in risco_por_setor if s['nivel'] == 'alto'])
        
        print(f"✓ Risk map has 10 sectors: {baixo} baixo, {medio} médio, {alto} alto")
    
    def test_progresso_planos_has_10_sectors(self):
        """Test action plan progress has 10 sectors"""
        response = requests.get(self.api_url)
        assert response.status_code == 200
        progresso = response.json()['progresso_planos']
        
        assert len(progresso) == 10, f"Expected 10 sectors in progress, got {len(progresso)}"
        
        # Verify structure
        for item in progresso:
            assert 'setor' in item, "Missing 'setor' field"
            assert 'progresso' in item, "Missing 'progresso' field"
            assert 'concluidas' in item, "Missing 'concluidas' field"
            assert 'total' in item, "Missing 'total' field"
            assert 0 <= item['progresso'] <= 100, f"Invalid progress: {item['progresso']}"
        
        print("✓ Action plan progress has 10 sectors with progress bars")
    
    def test_ranking_has_top_and_bottom_sectors(self):
        """Test ranking has top 3 and bottom 3 sectors"""
        response = requests.get(self.api_url)
        assert response.status_code == 200
        ranking = response.json()['ranking']
        
        assert len(ranking) == 6, f"Expected 6 ranking items (top 3 + bottom 3), got {len(ranking)}"
        
        # Verify structure
        for item in ranking:
            assert 'posicao' in item, "Missing 'posicao' field"
            assert 'setor' in item, "Missing 'setor' field"
            assert 'score' in item, "Missing 'score' field"
            assert 'destaque' in item, "Missing 'destaque' field"
        
        # Verify top 3 (positions 1, 2, 3)
        top_positions = [item['posicao'] for item in ranking if item['posicao'] <= 3]
        assert len(top_positions) == 3, "Expected 3 top positions"
        
        # Verify bottom 3 (positions 8, 9, 10)
        bottom_positions = [item['posicao'] for item in ranking if item['posicao'] > 3]
        assert len(bottom_positions) == 3, "Expected 3 bottom positions"
        
        print("✓ Ranking has top 3 and bottom 3 sectors")
        for item in ranking:
            print(f"  - #{item['posicao']} {item['setor']}: Score {item['score']}")
    
    def test_dimensoes_criticas_has_5_items(self):
        """Test critical dimensions has 5 items"""
        response = requests.get(self.api_url)
        assert response.status_code == 200
        dimensoes = response.json()['dimensoes_criticas']
        
        assert len(dimensoes) == 5, f"Expected 5 critical dimensions, got {len(dimensoes)}"
        
        # Verify structure
        for item in dimensoes:
            assert 'dimensao' in item, "Missing 'dimensao' field"
            assert 'ocorrencias' in item, "Missing 'ocorrencias' field"
            assert 'percentual' in item, "Missing 'percentual' field"
        
        print("✓ Critical dimensions has 5 items")
        for item in dimensoes:
            print(f"  - {item['dimensao']}: {item['ocorrencias']}/10 ({item['percentual']}%)")
    
    def test_atividades_has_7_items(self):
        """Test recent activities has 7 items"""
        response = requests.get(self.api_url)
        assert response.status_code == 200
        atividades = response.json()['atividades']
        
        assert len(atividades) == 7, f"Expected 7 activities, got {len(atividades)}"
        
        # Verify structure
        for item in atividades:
            assert 'tipo' in item, "Missing 'tipo' field"
            assert 'descricao' in item, "Missing 'descricao' field"
            assert 'data' in item, "Missing 'data' field"
        
        # Verify activity types
        tipos = [item['tipo'] for item in atividades]
        expected_tipos = ['campanha', 'documento', 'treinamento', 'plano', 'alerta', 'portal', 'sugestao']
        for tipo in expected_tipos:
            assert tipo in tipos, f"Missing activity type: {tipo}"
        
        print("✓ Recent activities has 7 items with all expected types")
    
    def test_departamentos_has_10_items(self):
        """Test departamentos array has 10 items with names and responsavel"""
        response = requests.get(self.api_url)
        assert response.status_code == 200
        departamentos = response.json()['departamentos']
        
        assert len(departamentos) == 10, f"Expected 10 departments, got {len(departamentos)}"
        
        # Verify structure
        for dept in departamentos:
            assert 'id' in dept, "Missing 'id' field"
            assert 'nome' in dept, "Missing 'nome' field"
            assert 'responsavel' in dept, "Missing 'responsavel' field"
        
        print("✓ Departamentos has 10 items with names and responsavel")
        for dept in departamentos[:3]:  # Show first 3
            print(f"  - {dept['nome']}: {dept['responsavel'] or 'N/A'}")


class TestDashboardExecutivoAuth:
    """Test authentication for dashboard executivo"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test fixtures"""
        self.login_url = f"{BASE_URL}/api/auth/login"
        self.empresa_id = "lar-cooperativa-demo"
        self.api_url = f"{BASE_URL}/api/dashboard-executivo/{self.empresa_id}"
    
    def test_dashboard_accessible_without_auth(self):
        """Test that dashboard is accessible without authentication (public endpoint)"""
        response = requests.get(self.api_url)
        # The endpoint should work without auth based on current implementation
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ Dashboard accessible without authentication")
    
    def test_dashboard_accessible_with_empresa_token(self):
        """Test that dashboard is accessible with empresa token"""
        # Login as empresa user
        login_response = requests.post(self.login_url, json={
            "email": "admin@lar.ind.br",
            "password": "Lar@2026"
        })
        
        if login_response.status_code != 200:
            pytest.skip("Could not login with empresa credentials")
        
        token = login_response.json().get('access_token')
        
        # Access dashboard with token
        response = requests.get(
            self.api_url,
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ Dashboard accessible with empresa token")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
