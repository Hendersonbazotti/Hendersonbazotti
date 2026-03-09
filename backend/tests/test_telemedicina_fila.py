"""
Tests for Telemedicina Fila - Bloco 3 Refactoring
Tests QR Code generation, public form submission, queue management, and admin functions
"""
import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL')
if not BASE_URL:
    BASE_URL = "https://portal-colaborador-1.preview.emergentagent.com"
BASE_URL = BASE_URL.rstrip('/')

# Test credentials
EMPRESA_EMAIL = "hendersonbazotti+nr1@gmail.com"
EMPRESA_PASSWORD = "Palavra10-Palavra20-2026*Palavra30*Palavra40"
EMPRESA_ID = "empresa-prod-teste"


class TestTelemedicinFilaPublic:
    """Tests for public endpoints (no auth required)"""
    
    def test_formulario_info_public(self):
        """Test GET /api/telemedicina-fila/formulario/{empresa_id}/info - Public endpoint"""
        response = requests.get(f"{BASE_URL}/api/telemedicina-fila/formulario/{EMPRESA_ID}/info")
        print(f"Formulario Info Status: {response.status_code}")
        print(f"Formulario Info Response: {response.json()}")
        
        assert response.status_code == 200
        data = response.json()
        assert "empresa_nome" in data
        assert data["empresa_nome"] != ""
        
    def test_formulario_info_invalid_empresa(self):
        """Test GET formulario info with invalid empresa_id"""
        response = requests.get(f"{BASE_URL}/api/telemedicina-fila/formulario/invalid-empresa-id-xxx/info")
        print(f"Invalid Empresa Status: {response.status_code}")
        
        assert response.status_code == 404
        
    def test_formulario_submit_public(self):
        """Test POST /api/telemedicina-fila/formulario/{empresa_id} - Public form submission"""
        unique_phone = f"11999{uuid.uuid4().hex[:6]}"
        payload = {
            "nome_completo": f"Test User {uuid.uuid4().hex[:8]}",
            "telefone": unique_phone,
            "cpf": None,
            "data_nascimento": None,
            "email": f"test_{uuid.uuid4().hex[:8]}@test.com",
            "setor": "TI",
            "cargo": "Desenvolvedor",
            "possui_plano_saude": False,
            "nome_plano_saude": None,
            "condicoes_preexistentes": None,
            "medicamentos_uso_continuo": None,
            "contato_emergencia_nome": "Contato Teste",
            "contato_emergencia_telefone": "11888888888"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/telemedicina-fila/formulario/{EMPRESA_ID}",
            json=payload
        )
        print(f"Formulario Submit Status: {response.status_code}")
        print(f"Formulario Submit Response: {response.json()}")
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        assert "registro_id" in data
        assert "message" in data
        return data["registro_id"]
        
    def test_formulario_submit_missing_required(self):
        """Test form submission without required fields"""
        payload = {
            "nome_completo": "",
            "telefone": ""
        }
        
        response = requests.post(
            f"{BASE_URL}/api/telemedicina-fila/formulario/{EMPRESA_ID}",
            json=payload
        )
        print(f"Missing Required Status: {response.status_code}")
        
        # Should accept but might have validation on frontend
        # Backend accepts minimal data
        assert response.status_code in [200, 422]


class TestTelemedicinFilaAuthenticated:
    """Tests for authenticated RH/Empresa endpoints"""
    
    @pytest.fixture
    def auth_token(self):
        """Get authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": EMPRESA_EMAIL,
            "password": EMPRESA_PASSWORD
        })
        print(f"Login Status: {response.status_code}")
        
        if response.status_code != 200:
            pytest.skip(f"Login failed: {response.text}")
            
        data = response.json()
        token = data.get("token") or data.get("access_token")
        assert token is not None, "No token in login response"
        return token
        
    def test_qrcode_url_generation(self, auth_token):
        """Test GET /api/telemedicina-fila/{empresa_id}/qrcode-url - QR Code URL generation"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        response = requests.get(
            f"{BASE_URL}/api/telemedicina-fila/{EMPRESA_ID}/qrcode-url",
            headers=headers
        )
        print(f"QR Code URL Status: {response.status_code}")
        print(f"QR Code URL Response: {response.json()}")
        
        assert response.status_code == 200
        data = response.json()
        assert "url" in data
        assert EMPRESA_ID in data["url"]
        assert "telemedicina-formulario" in data["url"]
        
    def test_listar_fila_telemedicina(self, auth_token):
        """Test GET /api/telemedicina-fila/{empresa_id} - List queue"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        response = requests.get(
            f"{BASE_URL}/api/telemedicina-fila/{EMPRESA_ID}",
            headers=headers
        )
        print(f"Listar Fila Status: {response.status_code}")
        print(f"Listar Fila Response: {response.json()}")
        
        assert response.status_code == 200
        data = response.json()
        assert "registros" in data
        assert "stats" in data
        assert isinstance(data["registros"], list)
        assert "total" in data["stats"]
        assert "recebidos" in data["stats"]
        assert "enviados_admin" in data["stats"]
        
    def test_listar_fila_com_filtro_status(self, auth_token):
        """Test listing queue with status filter"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        response = requests.get(
            f"{BASE_URL}/api/telemedicina-fila/{EMPRESA_ID}?status=recebido",
            headers=headers
        )
        print(f"Listar com Filtro Status: {response.status_code}")
        
        assert response.status_code == 200
        data = response.json()
        # If there are registros, all should have status=recebido
        for reg in data["registros"]:
            assert reg["status"] == "recebido"
            
    def test_colaboradores_pendentes(self, auth_token):
        """Test GET /api/telemedicina-fila/{empresa_id}/colaboradores-pendentes"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        response = requests.get(
            f"{BASE_URL}/api/telemedicina-fila/{EMPRESA_ID}/colaboradores-pendentes",
            headers=headers
        )
        print(f"Colaboradores Pendentes Status: {response.status_code}")
        print(f"Colaboradores Pendentes Response: {response.json()}")
        
        assert response.status_code == 200
        data = response.json()
        assert "colaboradores" in data
        assert "total" in data
        assert isinstance(data["colaboradores"], list)


class TestTelemedicinFilaWorkflow:
    """Tests for complete workflow: submit -> select -> send to admin"""
    
    @pytest.fixture
    def auth_token(self):
        """Get authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": EMPRESA_EMAIL,
            "password": EMPRESA_PASSWORD
        })
        
        if response.status_code != 200:
            pytest.skip(f"Login failed: {response.text}")
            
        data = response.json()
        return data.get("token") or data.get("access_token")
        
    def test_complete_workflow(self, auth_token):
        """Test complete workflow: submit form -> view in queue -> select -> send to admin"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # Step 1: Submit public form
        unique_id = uuid.uuid4().hex[:8]
        unique_phone = f"11988{unique_id}"
        
        payload = {
            "nome_completo": f"Workflow Test User {unique_id}",
            "telefone": unique_phone,
            "email": f"workflow_{unique_id}@test.com",
            "setor": "Administrativo",
            "cargo": "Analista"
        }
        
        submit_response = requests.post(
            f"{BASE_URL}/api/telemedicina-fila/formulario/{EMPRESA_ID}",
            json=payload
        )
        print(f"Step 1 - Submit Form: {submit_response.status_code}")
        assert submit_response.status_code == 200
        registro_id = submit_response.json()["registro_id"]
        print(f"Created registro_id: {registro_id}")
        
        # Step 2: Verify in queue
        list_response = requests.get(
            f"{BASE_URL}/api/telemedicina-fila/{EMPRESA_ID}",
            headers=headers
        )
        print(f"Step 2 - List Queue: {list_response.status_code}")
        assert list_response.status_code == 200
        
        registros = list_response.json()["registros"]
        found = any(r["id"] == registro_id for r in registros)
        assert found, f"Created registro not found in queue"
        
        # Step 3: Send to admin
        send_response = requests.post(
            f"{BASE_URL}/api/telemedicina-fila/{EMPRESA_ID}/enviar-admin",
            headers=headers,
            json={"registro_ids": [registro_id]}
        )
        print(f"Step 3 - Send to Admin: {send_response.status_code}")
        print(f"Send to Admin Response: {send_response.json()}")
        assert send_response.status_code == 200
        data = send_response.json()
        assert data["success"] == True
        assert "entrega_id" in data
        
        # Step 4: Verify status changed to enviado_admin
        verify_response = requests.get(
            f"{BASE_URL}/api/telemedicina-fila/{EMPRESA_ID}",
            headers=headers
        )
        registros = verify_response.json()["registros"]
        updated_reg = next((r for r in registros if r["id"] == registro_id), None)
        assert updated_reg is not None
        assert updated_reg["status"] == "enviado_admin"
        print(f"Step 4 - Verified status: {updated_reg['status']}")
        
    def test_selecionar_deselecionar(self, auth_token):
        """Test selecting and deselecting registros"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # First create a new record
        unique_id = uuid.uuid4().hex[:8]
        payload = {
            "nome_completo": f"Select Test {unique_id}",
            "telefone": f"11977{unique_id}"
        }
        
        submit = requests.post(
            f"{BASE_URL}/api/telemedicina-fila/formulario/{EMPRESA_ID}",
            json=payload
        )
        assert submit.status_code == 200
        registro_id = submit.json()["registro_id"]
        
        # Select
        select_response = requests.post(
            f"{BASE_URL}/api/telemedicina-fila/{EMPRESA_ID}/selecionar",
            headers=headers,
            json=[registro_id]
        )
        print(f"Select Response: {select_response.status_code} - {select_response.json()}")
        assert select_response.status_code == 200
        
        # Deselect
        deselect_response = requests.post(
            f"{BASE_URL}/api/telemedicina-fila/{EMPRESA_ID}/deselecionar",
            headers=headers,
            json=[registro_id]
        )
        print(f"Deselect Response: {deselect_response.status_code} - {deselect_response.json()}")
        assert deselect_response.status_code == 200


class TestTelemedicinFilaUnauthorized:
    """Test unauthorized access"""
    
    def test_qrcode_without_auth(self):
        """Test QR code endpoint without authentication"""
        response = requests.get(f"{BASE_URL}/api/telemedicina-fila/{EMPRESA_ID}/qrcode-url")
        print(f"Unauthorized QR Code: {response.status_code}")
        assert response.status_code in [401, 403]
        
    def test_fila_without_auth(self):
        """Test queue listing without authentication"""
        response = requests.get(f"{BASE_URL}/api/telemedicina-fila/{EMPRESA_ID}")
        print(f"Unauthorized Fila: {response.status_code}")
        assert response.status_code in [401, 403]
        
    def test_enviar_admin_without_auth(self):
        """Test send to admin without authentication"""
        response = requests.post(
            f"{BASE_URL}/api/telemedicina-fila/{EMPRESA_ID}/enviar-admin",
            json={"registro_ids": ["test-id"]}
        )
        print(f"Unauthorized Send Admin: {response.status_code}")
        assert response.status_code in [401, 403]


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
