"""
Test EPIC 3: Admin Dashboard with Real Data by UF/City
Tests /api/admin/metrics and /api/admin/metrics/by-location endpoints
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')


class TestAdminMetricsEndpoint:
    """Tests for /api/admin/metrics endpoint"""
    
    def test_metrics_endpoint_returns_200(self):
        """Test that /api/admin/metrics returns 200"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
    
    def test_metrics_contains_overview_section(self):
        """Test that response contains overview with required fields"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics")
        assert response.status_code == 200
        data = response.json()
        
        assert "overview" in data, "Response missing 'overview' section"
        overview = data["overview"]
        
        # Check all required fields in overview
        required_fields = [
            "total_representantes",
            "total_contabilidades", 
            "total_empresas",
            "empresas_ativas",
            "empresas_pendentes",
            "empresas_inadimplentes",
            "empresas_bloqueadas"
        ]
        
        for field in required_fields:
            assert field in overview, f"Overview missing '{field}' field"
            assert isinstance(overview[field], int), f"Overview '{field}' should be integer"
    
    def test_metrics_contains_cadastros_section(self):
        """Test that response contains cadastros with required fields"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics")
        assert response.status_code == 200
        data = response.json()
        
        assert "cadastros" in data, "Response missing 'cadastros' section"
        cadastros = data["cadastros"]
        
        assert "hoje" in cadastros, "Cadastros missing 'hoje'"
        assert "mes_atual" in cadastros, "Cadastros missing 'mes_atual'"
        assert "historico_diario" in cadastros, "Cadastros missing 'historico_diario'"
        assert isinstance(cadastros["historico_diario"], list), "historico_diario should be a list"
    
    def test_metrics_contains_notificacoes_section(self):
        """Test that response contains notificacoes section"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics")
        assert response.status_code == 200
        data = response.json()
        
        assert "notificacoes" in data, "Response missing 'notificacoes' section"
        notificacoes = data["notificacoes"]
        
        assert "hoje" in notificacoes
        assert "mes" in notificacoes
        assert "total" in notificacoes
        assert "por_tipo" in notificacoes
    
    def test_metrics_contains_financeiro_section(self):
        """Test that response contains financeiro with receita_mes"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics")
        assert response.status_code == 200
        data = response.json()
        
        assert "financeiro" in data, "Response missing 'financeiro' section"
        assert "receita_mes" in data["financeiro"], "Financeiro missing 'receita_mes'"
    
    def test_metrics_contains_leads_section(self):
        """Test that response contains leads section with breakdown"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics")
        assert response.status_code == 200
        data = response.json()
        
        assert "leads" in data, "Response missing 'leads' section"
        leads = data["leads"]
        
        assert "empresas" in leads
        assert "contabilidades" in leads
        assert "representantes" in leads
        assert "total" in leads
    
    def test_metrics_contains_ranking_representantes(self):
        """Test that response contains ranking_representantes array"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics")
        assert response.status_code == 200
        data = response.json()
        
        assert "ranking_representantes" in data, "Response missing 'ranking_representantes'"
        ranking = data["ranking_representantes"]
        assert isinstance(ranking, list), "ranking_representantes should be a list"
        
        # If there are representantes, check structure
        if len(ranking) > 0:
            rep = ranking[0]
            assert "id" in rep
            assert "name" in rep
            assert "email" in rep
            assert "total_contabilidades" in rep
            assert "total_empresas_rede" in rep
            assert "empresas_ativas" in rep
            assert "receita_estimada" in rep
    
    def test_metrics_contains_ranking_contabilidades(self):
        """Test that response contains ranking_contabilidades array"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics")
        assert response.status_code == 200
        data = response.json()
        
        assert "ranking_contabilidades" in data, "Response missing 'ranking_contabilidades'"
        ranking = data["ranking_contabilidades"]
        assert isinstance(ranking, list), "ranking_contabilidades should be a list"
        
        # If there are contabilidades, check structure
        if len(ranking) > 0:
            cont = ranking[0]
            assert "id" in cont
            assert "name" in cont
            assert "email" in cont
            assert "city" in cont
            assert "state" in cont
            assert "total_empresas" in cont
            assert "empresas_ativas" in cont
            assert "receita_estimada" in cont
    
    def test_metrics_contains_ultimos_eventos(self):
        """Test that response contains ultimos_eventos array"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics")
        assert response.status_code == 200
        data = response.json()
        
        assert "ultimos_eventos" in data, "Response missing 'ultimos_eventos'"
        assert isinstance(data["ultimos_eventos"], list), "ultimos_eventos should be a list"


class TestAdminMetricsByLocation:
    """Tests for /api/admin/metrics/by-location endpoint"""
    
    def test_by_location_returns_200(self):
        """Test that /api/admin/metrics/by-location returns 200"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics/by-location")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
    
    def test_by_location_contains_empresas_por_uf(self):
        """Test that response contains empresas_por_uf array"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics/by-location")
        assert response.status_code == 200
        data = response.json()
        
        assert "empresas_por_uf" in data, "Response missing 'empresas_por_uf'"
        assert isinstance(data["empresas_por_uf"], list), "empresas_por_uf should be a list"
        
        # Verify structure if data exists
        if len(data["empresas_por_uf"]) > 0:
            item = data["empresas_por_uf"][0]
            assert "_id" in item, "empresas_por_uf item should have _id (UF)"
            assert "total" in item
            assert "ativas" in item
            assert "inadimplentes" in item
    
    def test_by_location_contains_parceiros_por_uf(self):
        """Test that response contains parceiros_por_uf array"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics/by-location")
        assert response.status_code == 200
        data = response.json()
        
        assert "parceiros_por_uf" in data, "Response missing 'parceiros_por_uf'"
        assert isinstance(data["parceiros_por_uf"], list), "parceiros_por_uf should be a list"
    
    def test_by_location_contains_contabilidades_por_uf(self):
        """Test that response contains contabilidades_por_uf array"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics/by-location")
        assert response.status_code == 200
        data = response.json()
        
        assert "contabilidades_por_uf" in data, "Response missing 'contabilidades_por_uf'"
        assert isinstance(data["contabilidades_por_uf"], list), "contabilidades_por_uf should be a list"
    
    def test_by_location_contains_top_cidades(self):
        """Test that response contains top_cidades array"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics/by-location")
        assert response.status_code == 200
        data = response.json()
        
        assert "top_cidades" in data, "Response missing 'top_cidades'"
        assert isinstance(data["top_cidades"], list), "top_cidades should be a list"
        
        # Verify structure if data exists
        if len(data["top_cidades"]) > 0:
            cidade = data["top_cidades"][0]
            assert "city" in cidade
            assert "state" in cidade
            assert "total" in cidade
            assert "ativas" in cidade


class TestExpectedDataValues:
    """Tests to verify expected data values per requirements"""
    
    def test_metrics_has_3_representantes(self):
        """Verify there are 3 representantes as expected"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics")
        data = response.json()
        
        assert data["overview"]["total_representantes"] == 3, \
            f"Expected 3 representantes, got {data['overview']['total_representantes']}"
        
        assert len(data["ranking_representantes"]) == 3, \
            f"Expected 3 in ranking_representantes, got {len(data['ranking_representantes'])}"
    
    def test_metrics_has_3_contabilidades(self):
        """Verify there are 3 contabilidades as expected"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics")
        data = response.json()
        
        assert data["overview"]["total_contabilidades"] == 3, \
            f"Expected 3 contabilidades, got {data['overview']['total_contabilidades']}"
        
        assert len(data["ranking_contabilidades"]) == 3, \
            f"Expected 3 in ranking_contabilidades, got {len(data['ranking_contabilidades'])}"
    
    def test_by_location_has_7_ufs(self):
        """Verify there are 7 UFs with empresas as expected"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics/by-location")
        data = response.json()
        
        assert len(data["empresas_por_uf"]) == 7, \
            f"Expected 7 UFs with empresas, got {len(data['empresas_por_uf'])}"
    
    def test_by_location_has_7_top_cidades(self):
        """Verify there are 7 top cidades as expected"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics/by-location")
        data = response.json()
        
        assert len(data["top_cidades"]) == 7, \
            f"Expected 7 top cidades, got {len(data['top_cidades'])}"
    
    def test_by_location_has_1_uf_with_contabilidades(self):
        """Verify there is 1 UF with contabilidades (SP)"""
        response = requests.get(f"{BASE_URL}/api/admin/metrics/by-location")
        data = response.json()
        
        assert len(data["contabilidades_por_uf"]) == 1, \
            f"Expected 1 UF with contabilidades, got {len(data['contabilidades_por_uf'])}"
        
        # Should be SP
        if len(data["contabilidades_por_uf"]) > 0:
            assert data["contabilidades_por_uf"][0]["_id"] == "SP", \
                "Expected contabilidades UF to be SP"


class TestSidebarBadges:
    """Test sidebar badges endpoint"""
    
    def test_sidebar_badges_returns_200(self):
        """Test that sidebar badges endpoint works"""
        response = requests.get(f"{BASE_URL}/api/admin/sidebar-badges")
        assert response.status_code == 200
        data = response.json()
        
        # Check required fields
        expected_fields = [
            "self_registrations",
            "inadimplencia",
            "resgates",
            "leads_novos",
            "notificacoes",
            "lawyer_connections",
            "parceiros_pendentes",
            "total"
        ]
        
        for field in expected_fields:
            assert field in data, f"Sidebar badges missing '{field}'"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
