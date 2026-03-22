"""
TAREFA 9: Simuladores de Ganhos e Comissionamento
Tests for commission simulator and ledger endpoints
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
CONTABILIDADE_EMAIL = "contab1@example.com"
CONTABILIDADE_PASSWORD = "cont123"
REPRESENTANTE_EMAIL = "rep@nr.social.br"
REPRESENTANTE_PASSWORD = "rep123"


class TestCommissionConfig:
    """Tests for GET /api/comissoes/config"""
    
    def test_get_commission_config_returns_200(self):
        """Config endpoint should return 200"""
        response = requests.get(f"{BASE_URL}/api/comissoes/config")
        assert response.status_code == 200
        print("✅ GET /api/comissoes/config returns 200")
    
    def test_config_has_contabilidade_rates(self):
        """Config should have contabilidade commission rates"""
        response = requests.get(f"{BASE_URL}/api/comissoes/config")
        data = response.json()
        
        assert "contabilidade" in data
        assert "nivel_1" in data["contabilidade"]
        assert "nivel_2" in data["contabilidade"]
        assert "nivel_3" in data["contabilidade"]
        
        # Verify rates
        assert data["contabilidade"]["nivel_1"] == 0.30  # 30%
        assert data["contabilidade"]["nivel_2"] == 0.05  # 5%
        assert data["contabilidade"]["nivel_3"] == 0.02  # 2%
        print("✅ Config has correct contabilidade rates (30%, 5%, 2%)")
    
    def test_config_has_representante_rates(self):
        """Config should have representante commission rates"""
        response = requests.get(f"{BASE_URL}/api/comissoes/config")
        data = response.json()
        
        assert "representante" in data
        assert "nivel_1" in data["representante"]
        assert "nivel_2" in data["representante"]
        assert "nivel_3" in data["representante"]
        
        # Verify rates
        assert data["representante"]["nivel_1"] == 0.20  # 20%
        assert data["representante"]["nivel_2"] == 0.05  # 5%
        assert data["representante"]["nivel_3"] == 0.02  # 2%
        print("✅ Config has correct representante rates (20%, 5%, 2%)")
    
    def test_config_has_pricing_info(self):
        """Config should have pricing information"""
        response = requests.get(f"{BASE_URL}/api/comissoes/config")
        data = response.json()
        
        assert "preco_por_colaborador" in data
        assert "ticket_medio" in data
        assert data["preco_por_colaborador"] == 3.90
        assert data["ticket_medio"] == 299
        print("✅ Config has pricing info (R$3.90/colaborador, R$299 ticket médio)")


class TestSimuladorGanhos:
    """Tests for POST /api/comissoes/simular"""
    
    def test_simular_returns_200(self):
        """Simulator endpoint should return 200"""
        response = requests.post(f"{BASE_URL}/api/comissoes/simular", json={
            "num_empresas": 10,
            "colaboradores_medio": 50,
            "preco_por_colaborador": 3.90,
            "comissao_percentual": 30,
            "incluir_niveis": False
        })
        assert response.status_code == 200
        print("✅ POST /api/comissoes/simular returns 200")
    
    def test_simular_returns_three_scenarios(self):
        """Simulator should return conservador, realista, agressivo scenarios"""
        response = requests.post(f"{BASE_URL}/api/comissoes/simular", json={
            "num_empresas": 10,
            "colaboradores_medio": 50,
            "preco_por_colaborador": 3.90,
            "comissao_percentual": 30,
            "incluir_niveis": False
        })
        data = response.json()
        
        assert "cenarios" in data
        assert "conservador" in data["cenarios"]
        assert "realista" in data["cenarios"]
        assert "agressivo" in data["cenarios"]
        print("✅ Simulator returns 3 scenarios (conservador, realista, agressivo)")
    
    def test_simular_scenario_structure(self):
        """Each scenario should have empresas, mensal, anual"""
        response = requests.post(f"{BASE_URL}/api/comissoes/simular", json={
            "num_empresas": 10,
            "colaboradores_medio": 50,
            "preco_por_colaborador": 3.90,
            "comissao_percentual": 30,
            "incluir_niveis": False
        })
        data = response.json()
        
        for scenario_name in ["conservador", "realista", "agressivo"]:
            scenario = data["cenarios"][scenario_name]
            assert "empresas" in scenario
            assert "mensal" in scenario
            assert "anual" in scenario
            assert "multiplicador" in scenario
        print("✅ Each scenario has empresas, mensal, anual, multiplicador")
    
    def test_simular_calculation_accuracy(self):
        """Verify calculation accuracy for realista scenario"""
        response = requests.post(f"{BASE_URL}/api/comissoes/simular", json={
            "num_empresas": 10,
            "colaboradores_medio": 50,
            "preco_por_colaborador": 3.90,
            "comissao_percentual": 30,
            "incluir_niveis": False
        })
        data = response.json()
        
        # Expected: 10 empresas * 50 colab * R$3.90 * 30% = R$585/mês
        realista = data["cenarios"]["realista"]
        assert realista["empresas"] == 10
        assert realista["mensal"] == 585.0
        assert realista["anual"] == 7020.0  # 585 * 12
        print("✅ Calculation accuracy verified (10 emp * 50 colab * R$3.90 * 30% = R$585/mês)")
    
    def test_simular_conservador_multiplier(self):
        """Conservador should be 70% of realista"""
        response = requests.post(f"{BASE_URL}/api/comissoes/simular", json={
            "num_empresas": 10,
            "colaboradores_medio": 50,
            "preco_por_colaborador": 3.90,
            "comissao_percentual": 30,
            "incluir_niveis": False
        })
        data = response.json()
        
        conservador = data["cenarios"]["conservador"]
        assert conservador["multiplicador"] == 0.7
        assert conservador["empresas"] == 7  # 10 * 0.7
        assert conservador["mensal"] == 409.5  # 585 * 0.7
        print("✅ Conservador is 70% of realista (7 empresas, R$409.50/mês)")
    
    def test_simular_agressivo_multiplier(self):
        """Agressivo should be 150% of realista"""
        response = requests.post(f"{BASE_URL}/api/comissoes/simular", json={
            "num_empresas": 10,
            "colaboradores_medio": 50,
            "preco_por_colaborador": 3.90,
            "comissao_percentual": 30,
            "incluir_niveis": False
        })
        data = response.json()
        
        agressivo = data["cenarios"]["agressivo"]
        assert agressivo["multiplicador"] == 1.5
        assert agressivo["empresas"] == 15  # 10 * 1.5
        assert agressivo["mensal"] == 877.5  # 585 * 1.5
        print("✅ Agressivo is 150% of realista (15 empresas, R$877.50/mês)")
    
    def test_simular_with_niveis_enabled(self):
        """With incluir_niveis=true, should add nivel_2 and nivel_3 earnings"""
        response = requests.post(f"{BASE_URL}/api/comissoes/simular", json={
            "num_empresas": 10,
            "colaboradores_medio": 50,
            "preco_por_colaborador": 3.90,
            "comissao_percentual": 30,
            "incluir_niveis": True
        })
        data = response.json()
        
        realista = data["cenarios"]["realista"]
        assert "nivel_2_mensal" in realista
        assert "nivel_3_mensal" in realista
        assert "total_com_niveis_mensal" in realista
        assert "total_com_niveis_anual" in realista
        
        # Verify nivel_2 and nivel_3 are calculated
        assert realista["nivel_2_mensal"] > 0
        assert realista["nivel_3_mensal"] > 0
        assert realista["total_com_niveis_mensal"] > realista["mensal"]
        print("✅ incluir_niveis=true adds nivel_2 and nivel_3 earnings")
    
    def test_simular_niveis_calculation(self):
        """Verify nivel_2 and nivel_3 calculation"""
        response = requests.post(f"{BASE_URL}/api/comissoes/simular", json={
            "num_empresas": 10,
            "colaboradores_medio": 50,
            "preco_por_colaborador": 3.90,
            "comissao_percentual": 30,
            "incluir_niveis": True
        })
        data = response.json()
        
        realista = data["cenarios"]["realista"]
        # nivel_2: 10 * 2 = 20 empresas * 195 receita * 5% = R$195
        # nivel_3: 20 * 1.5 = 30 empresas * 195 receita * 2% = R$117
        assert realista["nivel_2_mensal"] == 195.0
        assert realista["nivel_3_mensal"] == 117.0
        assert realista["total_com_niveis_mensal"] == 897.0  # 585 + 195 + 117
        print("✅ Nivel 2 (R$195) and Nivel 3 (R$117) calculated correctly")
    
    def test_simular_returns_parametros(self):
        """Simulator should return input parameters"""
        response = requests.post(f"{BASE_URL}/api/comissoes/simular", json={
            "num_empresas": 10,
            "colaboradores_medio": 50,
            "preco_por_colaborador": 3.90,
            "comissao_percentual": 30,
            "incluir_niveis": False
        })
        data = response.json()
        
        assert "parametros" in data
        assert data["parametros"]["num_empresas"] == 10
        assert data["parametros"]["colaboradores_medio"] == 50
        assert data["parametros"]["preco_por_colaborador"] == 3.90
        assert data["parametros"]["comissao_percentual"] == 30.0
        assert data["parametros"]["receita_por_empresa"] == 195.0
        print("✅ Simulator returns input parameters")


class TestLedgerContabilidade:
    """Tests for GET /api/comissoes/meu-ledger (Contabilidade)"""
    
    @pytest.fixture
    def contabilidade_token(self):
        """Get auth token for contabilidade"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": CONTABILIDADE_EMAIL,
            "password": CONTABILIDADE_PASSWORD
        })
        if response.status_code != 200:
            pytest.skip("Could not login as contabilidade")
        return response.json()["access_token"]
    
    def test_ledger_requires_auth(self):
        """Ledger endpoint should require authentication"""
        response = requests.get(f"{BASE_URL}/api/comissoes/meu-ledger")
        assert response.status_code in [401, 403]
        print("✅ Ledger endpoint requires authentication")
    
    def test_ledger_returns_200_for_contabilidade(self, contabilidade_token):
        """Ledger should return 200 for authenticated contabilidade"""
        response = requests.get(
            f"{BASE_URL}/api/comissoes/meu-ledger",
            headers={"Authorization": f"Bearer {contabilidade_token}"}
        )
        assert response.status_code == 200
        print("✅ Ledger returns 200 for contabilidade")
    
    def test_ledger_has_resumo_section(self, contabilidade_token):
        """Ledger should have resumo with previsto/aprovado/pago"""
        response = requests.get(
            f"{BASE_URL}/api/comissoes/meu-ledger",
            headers={"Authorization": f"Bearer {contabilidade_token}"}
        )
        data = response.json()
        
        assert "resumo" in data
        assert "previsto_mensal" in data["resumo"]
        assert "previsto_anual" in data["resumo"]
        assert "aprovado" in data["resumo"]
        assert "pago_total" in data["resumo"]
        assert "saldo_disponivel" in data["resumo"]
        print("✅ Ledger has resumo with previsto/aprovado/pago/saldo_disponivel")
    
    def test_ledger_has_carteira_section(self, contabilidade_token):
        """Ledger should have carteira info"""
        response = requests.get(
            f"{BASE_URL}/api/comissoes/meu-ledger",
            headers={"Authorization": f"Bearer {contabilidade_token}"}
        )
        data = response.json()
        
        assert "carteira" in data
        assert "total_empresas" in data["carteira"]
        assert "comissao_percentual" in data["carteira"]
        # Contabilidade should have 30% commission
        assert data["carteira"]["comissao_percentual"] == 30.0
        print("✅ Ledger has carteira with 30% commission for contabilidade")
    
    def test_ledger_has_historico(self, contabilidade_token):
        """Ledger should have historico array"""
        response = requests.get(
            f"{BASE_URL}/api/comissoes/meu-ledger",
            headers={"Authorization": f"Bearer {contabilidade_token}"}
        )
        data = response.json()
        
        assert "historico" in data
        assert isinstance(data["historico"], list)
        print("✅ Ledger has historico array")
    
    def test_ledger_has_saques_recentes(self, contabilidade_token):
        """Ledger should have saques_recentes array"""
        response = requests.get(
            f"{BASE_URL}/api/comissoes/meu-ledger",
            headers={"Authorization": f"Bearer {contabilidade_token}"}
        )
        data = response.json()
        
        assert "saques_recentes" in data
        assert isinstance(data["saques_recentes"], list)
        print("✅ Ledger has saques_recentes array")


class TestLedgerRepresentante:
    """Tests for GET /api/comissoes/meu-ledger (Representante)"""
    
    @pytest.fixture
    def representante_token(self):
        """Get auth token for representante"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": REPRESENTANTE_EMAIL,
            "password": REPRESENTANTE_PASSWORD
        })
        if response.status_code != 200:
            pytest.skip("Could not login as representante")
        return response.json()["access_token"]
    
    def test_ledger_returns_200_for_representante(self, representante_token):
        """Ledger should return 200 for authenticated representante"""
        response = requests.get(
            f"{BASE_URL}/api/comissoes/meu-ledger",
            headers={"Authorization": f"Bearer {representante_token}"}
        )
        assert response.status_code == 200
        print("✅ Ledger returns 200 for representante")
    
    def test_ledger_has_20_percent_commission_for_representante(self, representante_token):
        """Representante should have 20% commission rate"""
        response = requests.get(
            f"{BASE_URL}/api/comissoes/meu-ledger",
            headers={"Authorization": f"Bearer {representante_token}"}
        )
        data = response.json()
        
        assert data["carteira"]["comissao_percentual"] == 20.0
        print("✅ Ledger shows 20% commission for representante")
    
    def test_ledger_structure_same_for_representante(self, representante_token):
        """Ledger structure should be same for representante"""
        response = requests.get(
            f"{BASE_URL}/api/comissoes/meu-ledger",
            headers={"Authorization": f"Bearer {representante_token}"}
        )
        data = response.json()
        
        # Same structure as contabilidade
        assert "resumo" in data
        assert "carteira" in data
        assert "historico" in data
        assert "saques_recentes" in data
        print("✅ Ledger has same structure for representante")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
