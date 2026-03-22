"""
NR-1 Plano de Ação Tests - Iteration 74
Tests the two-step signature flow for NR-1 action plans

Covers:
- Login as RH (Empresa)
- Campaign results with by_department_shift
- Plano de ação inteligente endpoint
- Criar documento endpoint
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
RH_EMAIL = "rh@cooperativa-exemplo.com.br"
RH_PASSWORD = "Rh@2026!"
EMPRESA_ID = "ce72ab50-8ba5-44e2-8a89-9ee1014c8413"
CAMPAIGN_ID = "fa0e0d38-75a4-4bd8-be32-35dbfcd05083"
DEPARTMENT_PRODUCAO_ID = "9268d70f-b54e-45e8-ab53-aa6439bfbeb0"
DEPARTMENT_LOGISTICA_ID = "5b3b13b0-7d73-4b49-81a8-9a7ee1447aa4"
DEPARTMENT_ADMINISTRATIVO_ID = "48ae0c33-a917-457a-964a-bcd2a5c0aa5b"


class TestRHLogin:
    """Test RH user login"""
    
    def test_login_success(self):
        """Test login with RH credentials"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": RH_EMAIL, "password": RH_PASSWORD}
        )
        assert response.status_code == 200, f"Login failed: {response.text}"
        
        data = response.json()
        assert "access_token" in data, "Missing access_token in response"
        assert "user" in data, "Missing user in response"
        assert data["user"]["email"] == RH_EMAIL
        assert data["user"]["role"] == "empresa"
        assert data["user"]["empresa_id"] == EMPRESA_ID
        print(f"✓ Login success for {RH_EMAIL}")
        
    def test_login_invalid_credentials(self):
        """Test login with wrong password"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": RH_EMAIL, "password": "wrongpassword"}
        )
        assert response.status_code == 401, "Should return 401 for wrong password"
        print("✓ Invalid credentials correctly rejected")


class TestCampaignResults:
    """Test campaign results endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token for tests"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": RH_EMAIL, "password": RH_PASSWORD}
        )
        assert response.status_code == 200, "Failed to login"
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_campaign_results_returns_by_department_shift(self):
        """Verify campaign results includes by_department_shift array"""
        response = requests.get(
            f"{BASE_URL}/api/nr1/campaigns/{CAMPAIGN_ID}/results",
            headers=self.headers
        )
        assert response.status_code == 200, f"Failed to get results: {response.text}"
        
        data = response.json()
        
        # Verify campaign data
        assert "campaign" in data, "Missing campaign in response"
        assert data["campaign"]["id"] == CAMPAIGN_ID
        
        # Verify statistics
        assert "statistics" in data, "Missing statistics"
        assert "total_responses" in data, "Missing total_responses"
        assert data["total_responses"] > 0, "Should have responses"
        
        # Verify by_department_shift
        assert "by_department_shift" in data, "Missing by_department_shift array"
        assert isinstance(data["by_department_shift"], list), "by_department_shift should be a list"
        assert len(data["by_department_shift"]) >= 3, f"Expected at least 3 departments, got {len(data['by_department_shift'])}"
        
        # Check structure of first department
        dept = data["by_department_shift"][0]
        required_fields = ["department_id", "department_name", "shift_id", "shift_name", 
                         "count", "sufficient", "average", "avg_percentage", "risk_level", 
                         "distribution", "distribution_percent"]
        for field in required_fields:
            assert field in dept, f"Missing field {field} in department data"
        
        print(f"✓ Campaign results returned {len(data['by_department_shift'])} departments with correct structure")
        
    def test_campaign_results_contains_all_departments(self):
        """Verify all 3 departments (Produção, Administrativo, Logística) are present"""
        response = requests.get(
            f"{BASE_URL}/api/nr1/campaigns/{CAMPAIGN_ID}/results",
            headers=self.headers
        )
        assert response.status_code == 200
        
        data = response.json()
        dept_ids = [d["department_id"] for d in data["by_department_shift"]]
        
        assert DEPARTMENT_PRODUCAO_ID in dept_ids, "Produção department not found"
        assert DEPARTMENT_LOGISTICA_ID in dept_ids, "Logística department not found"
        assert DEPARTMENT_ADMINISTRATIVO_ID in dept_ids, "Administrativo department not found"
        
        # Verify department names
        dept_names = [d["department_name"] for d in data["by_department_shift"]]
        assert "Produção" in dept_names, "Produção name not found"
        assert "Logística" in dept_names, "Logística name not found"
        assert "Administrativo" in dept_names, "Administrativo name not found"
        
        print("✓ All 3 departments present in results")
        
    def test_campaign_results_company_aggregate(self):
        """Verify company_aggregate data structure"""
        response = requests.get(
            f"{BASE_URL}/api/nr1/campaigns/{CAMPAIGN_ID}/results",
            headers=self.headers
        )
        assert response.status_code == 200
        
        data = response.json()
        assert "company_aggregate" in data, "Missing company_aggregate"
        
        aggregate = data["company_aggregate"]
        assert "sufficient" in aggregate, "Missing sufficient flag"
        assert "avg_percentage" in aggregate, "Missing avg_percentage"
        assert "risk_level" in aggregate, "Missing risk_level"
        assert "distribution_percent" in aggregate, "Missing distribution_percent"
        
        # Verify risk levels are valid
        assert aggregate["risk_level"] in ["low", "medium", "high"], f"Invalid risk_level: {aggregate['risk_level']}"
        
        print(f"✓ Company aggregate: risk_level={aggregate['risk_level']}, avg={aggregate['avg_percentage']}%")


class TestPlanoAcaoInteligente:
    """Test plano de ação inteligente endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token for tests"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": RH_EMAIL, "password": RH_PASSWORD}
        )
        assert response.status_code == 200, "Failed to login"
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        
    def test_gerar_plano_producao(self):
        """Test generating plano de ação for Produção department"""
        response = requests.get(
            f"{BASE_URL}/api/plano-acao-inteligente/gerar/{EMPRESA_ID}/{CAMPAIGN_ID}/{DEPARTMENT_PRODUCAO_ID}",
            headers=self.headers
        )
        assert response.status_code == 200, f"Failed to generate plano: {response.text}"
        
        data = response.json()
        
        # Verify structure
        assert "setor_id" in data, "Missing setor_id"
        assert "setor_nome" in data, "Missing setor_nome"
        assert data["setor_nome"] == "Produção"
        
        # Verify risco_geral
        assert "risco_geral" in data, "Missing risco_geral"
        risco = data["risco_geral"]
        assert "nivel" in risco, "Missing nivel in risco_geral"
        assert risco["nivel"] in ["baixo", "medio", "alto"], f"Invalid nivel: {risco['nivel']}"
        
        # Verify dimensoes_analisadas
        assert "dimensoes_analisadas" in data, "Missing dimensoes_analisadas"
        assert isinstance(data["dimensoes_analisadas"], dict), "dimensoes_analisadas should be a dict"
        
        # Verify dimensoes_criticas (should have some critical dimensions)
        assert "dimensoes_criticas" in data, "Missing dimensoes_criticas"
        assert isinstance(data["dimensoes_criticas"], list), "dimensoes_criticas should be a list"
        
        # Verify acoes_recomendadas
        assert "acoes_recomendadas" in data, "Missing acoes_recomendadas"
        assert isinstance(data["acoes_recomendadas"], list), "acoes_recomendadas should be a list"
        
        # Verify total_respostas
        assert "total_respostas" in data, "Missing total_respostas"
        assert data["total_respostas"] >= 5, f"Expected at least 5 responses, got {data['total_respostas']}"
        
        print(f"✓ Plano Produção: {len(data['dimensoes_criticas'])} dimensões críticas, {len(data['acoes_recomendadas'])} ações recomendadas")
        
    def test_gerar_plano_logistica(self):
        """Test generating plano de ação for Logística department"""
        response = requests.get(
            f"{BASE_URL}/api/plano-acao-inteligente/gerar/{EMPRESA_ID}/{CAMPAIGN_ID}/{DEPARTMENT_LOGISTICA_ID}",
            headers=self.headers
        )
        assert response.status_code == 200, f"Failed to generate plano: {response.text}"
        
        data = response.json()
        assert data["setor_nome"] == "Logística"
        assert data["total_respostas"] >= 5
        
        print(f"✓ Plano Logística: risco={data['risco_geral']['nivel']}, {data['total_respostas']} respostas")
        
    def test_gerar_plano_administrativo(self):
        """Test generating plano de ação for Administrativo department"""
        response = requests.get(
            f"{BASE_URL}/api/plano-acao-inteligente/gerar/{EMPRESA_ID}/{CAMPAIGN_ID}/{DEPARTMENT_ADMINISTRATIVO_ID}",
            headers=self.headers
        )
        assert response.status_code == 200, f"Failed to generate plano: {response.text}"
        
        data = response.json()
        assert data["setor_nome"] == "Administrativo"
        assert data["total_respostas"] >= 5
        
        print(f"✓ Plano Administrativo: risco={data['risco_geral']['nivel']}, {data['total_respostas']} respostas")
        
    def test_dimensoes_mapeamento(self):
        """Test dimensoes mapeamento endpoint returns correct mapping"""
        response = requests.get(
            f"{BASE_URL}/api/plano-acao-inteligente/dimensoes-mapeamento",
            headers=self.headers
        )
        assert response.status_code == 200
        
        data = response.json()
        assert "mapeamento" in data, "Missing mapeamento"
        assert "perguntas_invertidas" in data, "Missing perguntas_invertidas"
        
        # Check some expected dimensions exist
        mapeamento = data["mapeamento"]
        expected_dimensions = ["carga_trabalho", "equilibrio", "saude_mental", "autonomia", "relacionamento"]
        for dim in expected_dimensions:
            assert dim in mapeamento, f"Missing dimension: {dim}"
            
        print(f"✓ Dimensões mapeamento: {len(mapeamento)} dimensions mapped")
        
    def test_gerar_plano_invalid_setor(self):
        """Test generating plano for non-existent department"""
        response = requests.get(
            f"{BASE_URL}/api/plano-acao-inteligente/gerar/{EMPRESA_ID}/{CAMPAIGN_ID}/invalid-setor-id",
            headers=self.headers
        )
        # Should return 400 (not enough responses) or similar error
        assert response.status_code in [400, 404], f"Expected 400/404, got {response.status_code}"
        print("✓ Invalid setor correctly rejected")


class TestPlanoAcaoDocument:
    """Test document creation for signature flow"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token for tests"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": RH_EMAIL, "password": RH_PASSWORD}
        )
        assert response.status_code == 200, "Failed to login"
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        
    def test_criar_documento_requires_responsavel(self):
        """Test that creating document requires responsavel in sector"""
        # First get plano data
        plano_response = requests.get(
            f"{BASE_URL}/api/plano-acao-inteligente/gerar/{EMPRESA_ID}/{CAMPAIGN_ID}/{DEPARTMENT_PRODUCAO_ID}",
            headers=self.headers
        )
        assert plano_response.status_code == 200
        plano = plano_response.json()
        
        # Try to create document
        doc_data = {
            "empresa_id": EMPRESA_ID,
            "campaign_id": CAMPAIGN_ID,
            "setor_id": DEPARTMENT_PRODUCAO_ID,
            "setor_nome": plano["setor_nome"],
            "risco_geral": plano["risco_geral"],
            "dimensoes_criticas": plano["dimensoes_criticas"],
            "acoes_recomendadas": plano["acoes_recomendadas"],
            "total_respostas": plano["total_respostas"],
            "prazo_execucao_dias": 30
        }
        
        response = requests.post(
            f"{BASE_URL}/api/plano-acao-inteligente/criar-documento",
            headers=self.headers,
            json=doc_data
        )
        
        # Should fail if no responsavel, or succeed if responsavel exists
        if response.status_code == 400:
            assert "responsável" in response.text.lower() or "responsavel" in response.text.lower()
            print("✓ Document creation correctly requires responsavel")
        elif response.status_code == 200:
            data = response.json()
            assert "documento_id" in data or "success" in data
            print("✓ Document created successfully (responsavel exists)")
        else:
            pytest.fail(f"Unexpected status {response.status_code}: {response.text}")
            
    def test_listar_documentos(self):
        """Test listing documents for empresa"""
        response = requests.get(
            f"{BASE_URL}/api/plano-acao-inteligente/documentos/{EMPRESA_ID}",
            headers=self.headers
        )
        assert response.status_code == 200, f"Failed to list documents: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        print(f"✓ Documents list: {len(data)} documents found")


class TestNR1Departments:
    """Test departments endpoint to verify sectors setup"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token for tests"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": RH_EMAIL, "password": RH_PASSWORD}
        )
        assert response.status_code == 200, "Failed to login"
        self.token = response.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        
    def test_list_departments(self):
        """Test listing departments for company"""
        response = requests.get(
            f"{BASE_URL}/api/nr1/company/{EMPRESA_ID}/departments",
            headers=self.headers
        )
        assert response.status_code == 200, f"Failed to list departments: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        assert len(data) >= 3, f"Expected at least 3 departments, got {len(data)}"
        
        dept_names = [d["name"] for d in data]
        print(f"✓ Departments: {', '.join(dept_names)}")
        

if __name__ == "__main__":
    pytest.main([__file__, "-v"])
