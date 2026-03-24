"""
Test Telemedicina Fluxo APIs
Tests for the telemedicine onboarding flow endpoints:
- GET /api/telemedicina/status/{empresa_id} - Status overview
- GET /api/telemedicina/rh/cadastros/{empresa_id} - HR registration list
- POST /api/telemedicina/rh/definir-prazo/{empresa_id} - Set deadline
- POST /api/telemedicina/rh/enviar-cadastros/{empresa_id} - Send to NR-1
- GET /api/telemedicina/admin/pasta-empresa/{empresa_id} - Admin folder view
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
EMPRESA_ID = 'lar-cooperativa-demo'

# Test credentials
LAR_ADMIN_EMAIL = "admin@lar.ind.br"
LAR_ADMIN_PASSWORD = "Lar@2026"


@pytest.fixture(scope="module")
def auth_token():
    """Get authentication token for LAR admin"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": LAR_ADMIN_EMAIL,
        "password": LAR_ADMIN_PASSWORD
    })
    if response.status_code == 200:
        return response.json().get("token")
    pytest.skip(f"Authentication failed: {response.status_code} - {response.text}")


@pytest.fixture
def auth_headers(auth_token):
    """Headers with auth token"""
    return {"Authorization": f"Bearer {auth_token}"}


class TestTelemedicinStatus:
    """Tests for GET /api/telemedicina/status/{empresa_id}"""
    
    def test_status_returns_200(self, auth_headers):
        """Status endpoint returns 200"""
        response = requests.get(
            f"{BASE_URL}/api/telemedicina/status/{EMPRESA_ID}",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
    
    def test_status_has_total_colaboradores(self, auth_headers):
        """Status returns total_colaboradores = 210"""
        response = requests.get(
            f"{BASE_URL}/api/telemedicina/status/{EMPRESA_ID}",
            headers=auth_headers
        )
        data = response.json()
        assert "total_colaboradores" in data, "Missing total_colaboradores field"
        assert data["total_colaboradores"] == 210, f"Expected 210, got {data['total_colaboradores']}"
    
    def test_status_has_cadastros_completos(self, auth_headers):
        """Status returns cadastros_completos = 160"""
        response = requests.get(
            f"{BASE_URL}/api/telemedicina/status/{EMPRESA_ID}",
            headers=auth_headers
        )
        data = response.json()
        assert "cadastros_completos" in data, "Missing cadastros_completos field"
        assert data["cadastros_completos"] == 160, f"Expected 160, got {data['cadastros_completos']}"
    
    def test_status_has_pendentes(self, auth_headers):
        """Status returns cadastros_pendentes = 50"""
        response = requests.get(
            f"{BASE_URL}/api/telemedicina/status/{EMPRESA_ID}",
            headers=auth_headers
        )
        data = response.json()
        assert "cadastros_pendentes" in data, "Missing cadastros_pendentes field"
        assert data["cadastros_pendentes"] == 50, f"Expected 50, got {data['cadastros_pendentes']}"
    
    def test_status_has_percentual(self, auth_headers):
        """Status returns percentual_cadastrado around 76.2%"""
        response = requests.get(
            f"{BASE_URL}/api/telemedicina/status/{EMPRESA_ID}",
            headers=auth_headers
        )
        data = response.json()
        assert "percentual_cadastrado" in data, "Missing percentual_cadastrado field"
        # Allow some tolerance for rounding
        assert 75 <= data["percentual_cadastrado"] <= 77, f"Expected ~76.2%, got {data['percentual_cadastrado']}%"


class TestTelemedicinRHCadastros:
    """Tests for GET /api/telemedicina/rh/cadastros/{empresa_id}"""
    
    def test_cadastros_returns_200(self, auth_headers):
        """Cadastros endpoint returns 200"""
        response = requests.get(
            f"{BASE_URL}/api/telemedicina/rh/cadastros/{EMPRESA_ID}",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
    
    def test_cadastros_has_colaboradores_list(self, auth_headers):
        """Cadastros returns list of 210 colaboradores"""
        response = requests.get(
            f"{BASE_URL}/api/telemedicina/rh/cadastros/{EMPRESA_ID}",
            headers=auth_headers
        )
        data = response.json()
        assert "colaboradores" in data, "Missing colaboradores field"
        assert isinstance(data["colaboradores"], list), "colaboradores should be a list"
        assert len(data["colaboradores"]) == 210, f"Expected 210 colaboradores, got {len(data['colaboradores'])}"
    
    def test_cadastros_has_160_cadastrados(self, auth_headers):
        """Cadastros returns 160 cadastrados"""
        response = requests.get(
            f"{BASE_URL}/api/telemedicina/rh/cadastros/{EMPRESA_ID}",
            headers=auth_headers
        )
        data = response.json()
        assert "cadastrados" in data, "Missing cadastrados field"
        assert data["cadastrados"] == 160, f"Expected 160 cadastrados, got {data['cadastrados']}"
    
    def test_cadastros_has_por_setor(self, auth_headers):
        """Cadastros returns por_setor with 10 sectors"""
        response = requests.get(
            f"{BASE_URL}/api/telemedicina/rh/cadastros/{EMPRESA_ID}",
            headers=auth_headers
        )
        data = response.json()
        assert "por_setor" in data, "Missing por_setor field"
        assert isinstance(data["por_setor"], dict), "por_setor should be a dict"
        assert len(data["por_setor"]) == 10, f"Expected 10 sectors, got {len(data['por_setor'])}"
    
    def test_cadastros_colaborador_has_required_fields(self, auth_headers):
        """Each colaborador has required fields"""
        response = requests.get(
            f"{BASE_URL}/api/telemedicina/rh/cadastros/{EMPRESA_ID}",
            headers=auth_headers
        )
        data = response.json()
        if data["colaboradores"]:
            colab = data["colaboradores"][0]
            required_fields = ["id", "nome", "cadastro_status"]
            for field in required_fields:
                assert field in colab, f"Missing field: {field}"


class TestTelemedicinDefinirPrazo:
    """Tests for POST /api/telemedicina/rh/definir-prazo/{empresa_id}"""
    
    def test_definir_prazo_returns_200(self, auth_headers):
        """Definir prazo endpoint returns 200"""
        response = requests.post(
            f"{BASE_URL}/api/telemedicina/rh/definir-prazo/{EMPRESA_ID}",
            headers=auth_headers,
            json={"data_limite": "2026-05-15", "mensagem": "Test deadline message"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
    
    def test_definir_prazo_returns_success(self, auth_headers):
        """Definir prazo returns success message"""
        response = requests.post(
            f"{BASE_URL}/api/telemedicina/rh/definir-prazo/{EMPRESA_ID}",
            headers=auth_headers,
            json={"data_limite": "2026-05-15"}
        )
        data = response.json()
        assert data.get("success") == True, f"Expected success=True, got {data}"


class TestTelemedicinEnviarCadastros:
    """Tests for POST /api/telemedicina/rh/enviar-cadastros/{empresa_id}"""
    
    def test_enviar_cadastros_returns_200(self, auth_headers):
        """Enviar cadastros endpoint returns 200"""
        response = requests.post(
            f"{BASE_URL}/api/telemedicina/rh/enviar-cadastros/{EMPRESA_ID}",
            headers=auth_headers,
            json={}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
    
    def test_enviar_cadastros_returns_success(self, auth_headers):
        """Enviar cadastros returns success message"""
        response = requests.post(
            f"{BASE_URL}/api/telemedicina/rh/enviar-cadastros/{EMPRESA_ID}",
            headers=auth_headers,
            json={}
        )
        data = response.json()
        assert data.get("success") == True, f"Expected success=True, got {data}"
        assert "message" in data, "Missing message field"


class TestTelemedicinAdminPasta:
    """Tests for GET /api/telemedicina/admin/pasta-empresa/{empresa_id}"""
    
    def test_admin_pasta_returns_200(self, auth_headers):
        """Admin pasta endpoint returns 200"""
        response = requests.get(
            f"{BASE_URL}/api/telemedicina/admin/pasta-empresa/{EMPRESA_ID}",
            headers=auth_headers
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
    
    def test_admin_pasta_has_empresa(self, auth_headers):
        """Admin pasta returns empresa info"""
        response = requests.get(
            f"{BASE_URL}/api/telemedicina/admin/pasta-empresa/{EMPRESA_ID}",
            headers=auth_headers
        )
        data = response.json()
        assert "empresa" in data, "Missing empresa field"
    
    def test_admin_pasta_has_total_colaboradores(self, auth_headers):
        """Admin pasta returns total_colaboradores"""
        response = requests.get(
            f"{BASE_URL}/api/telemedicina/admin/pasta-empresa/{EMPRESA_ID}",
            headers=auth_headers
        )
        data = response.json()
        assert "total_colaboradores" in data, "Missing total_colaboradores field"
        assert data["total_colaboradores"] == 210, f"Expected 210, got {data['total_colaboradores']}"
    
    def test_admin_pasta_has_cadastros_completos(self, auth_headers):
        """Admin pasta returns cadastros_completos"""
        response = requests.get(
            f"{BASE_URL}/api/telemedicina/admin/pasta-empresa/{EMPRESA_ID}",
            headers=auth_headers
        )
        data = response.json()
        assert "cadastros_completos" in data, "Missing cadastros_completos field"
        assert data["cadastros_completos"] == 160, f"Expected 160, got {data['cadastros_completos']}"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
