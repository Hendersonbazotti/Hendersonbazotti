"""
Test Demo Denuncia Feature - Canal de Denúncias Demo Module
Tests:
1. POST /api/demo/complaints/create - Create demo complaints
2. GET /api/ouvidoria/complaints - List complaints (ouvidoria user)
3. GET /api/ouvidoria/complaints/{id} - Get complaint details
4. PUT /api/ouvidoria/complaints/{id}/status - Update complaint status
5. POST /api/ouvidoria/complaints/{id}/message - Send message to complainant
"""

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://admin-panel-refactor-5.preview.emergentagent.com')

# Test credentials
OUVIDORIA_EMAIL = "ouvidoria@teste.com"
OUVIDORIA_PASSWORD = "teste123"
EMPRESA_EMAIL = "empresa@teste.com"
EMPRESA_PASSWORD = "teste123"


class TestDemoComplaintsAPI:
    """Test Demo Complaints API endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        self.created_complaint_id = None
        self.created_protocol = None
    
    def get_auth_token(self, email, password):
        """Get authentication token"""
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": email,
            "password": password
        })
        if response.status_code == 200:
            return response.json().get("access_token")
        return None
    
    # ==================== DEMO COMPLAINTS CREATE ====================
    
    def test_01_create_demo_complaint_anonymous(self):
        """Test creating anonymous demo complaint"""
        unique_id = str(uuid.uuid4())[:8]
        payload = {
            "complaint_type": "anonimo",
            "category": "assedio_moral",
            "sector": f"Departamento Teste {unique_id}",
            "description": "Esta é uma denúncia de teste anônima criada pelo sistema de testes automatizados. O texto precisa ter pelo menos 50 caracteres para ser válido.",
            "urgency": "alta",
            "involved_parties": "Supervisor do setor de testes"
        }
        
        response = self.session.post(f"{BASE_URL}/api/demo/complaints/create", json=payload)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        assert "protocol" in data
        assert "tracking_password" in data
        assert data.get("complaint_type") == "anonimo"
        assert data.get("is_demo") == True
        
        # Store for later tests
        self.created_protocol = data["protocol"]
        print(f"✅ Created anonymous demo complaint: {data['protocol']}")
        return data
    
    def test_02_create_demo_complaint_identified(self):
        """Test creating identified demo complaint"""
        unique_id = str(uuid.uuid4())[:8]
        payload = {
            "complaint_type": "identificado",
            "category": "discriminacao",
            "sector": f"RH Teste {unique_id}",
            "description": "Esta é uma denúncia de teste identificada criada pelo sistema de testes automatizados. O texto precisa ter pelo menos 50 caracteres para ser válido.",
            "urgency": "media",
            "involved_parties": "Gerente de RH",
            "name": "Teste Automatizado",
            "email": f"teste_{unique_id}@teste.com",
            "phone": "(11) 99999-9999",
            "contact_preference": "email"
        }
        
        response = self.session.post(f"{BASE_URL}/api/demo/complaints/create", json=payload)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("success") == True
        assert "protocol" in data
        assert "tracking_password" in data
        assert data.get("complaint_type") == "identificado"
        assert data.get("is_demo") == True
        
        print(f"✅ Created identified demo complaint: {data['protocol']}")
        return data
    
    def test_03_create_demo_complaint_validation_short_description(self):
        """Test validation - description too short"""
        payload = {
            "complaint_type": "anonimo",
            "category": "assedio_moral",
            "sector": "Teste",
            "description": "Texto curto",  # Less than 50 chars
            "urgency": "baixa"
        }
        
        response = self.session.post(f"{BASE_URL}/api/demo/complaints/create", json=payload)
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        print("✅ Validation works - short description rejected")
    
    def test_04_create_demo_complaint_validation_identified_missing_name(self):
        """Test validation - identified complaint without name"""
        payload = {
            "complaint_type": "identificado",
            "category": "discriminacao",
            "sector": "Teste",
            "description": "Esta é uma denúncia de teste identificada sem nome que deve falhar na validação do sistema.",
            "urgency": "media",
            "email": "teste@teste.com"
            # Missing name
        }
        
        response = self.session.post(f"{BASE_URL}/api/demo/complaints/create", json=payload)
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        print("✅ Validation works - identified complaint without name rejected")
    
    # ==================== OUVIDORIA DASHBOARD ====================
    
    def test_05_ouvidoria_login(self):
        """Test ouvidoria user login"""
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": OUVIDORIA_EMAIL,
            "password": OUVIDORIA_PASSWORD
        })
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "access_token" in data
        assert data["user"]["role"] == "ouvidoria"
        assert data["user"]["tenant_id"] == "test-tenant-plataforma"
        
        print(f"✅ Ouvidoria login successful: {data['user']['email']}")
        return data["access_token"]
    
    def test_06_ouvidoria_list_complaints(self):
        """Test listing complaints as ouvidoria user"""
        token = self.get_auth_token(OUVIDORIA_EMAIL, OUVIDORIA_PASSWORD)
        assert token is not None, "Failed to get auth token"
        
        headers = {"Authorization": f"Bearer {token}"}
        response = self.session.get(f"{BASE_URL}/api/ouvidoria/complaints", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list)
        
        # Check that we have at least one complaint (from previous tests or existing data)
        print(f"✅ Ouvidoria can list complaints: {len(data)} complaints found")
        
        if len(data) > 0:
            # Verify complaint structure
            complaint = data[0]
            assert "id" in complaint
            assert "protocol" in complaint
            assert "status" in complaint
            assert "category" in complaint
            assert "urgency" in complaint
            print(f"   First complaint: {complaint['protocol']} - Status: {complaint['status']}")
        
        return data
    
    def test_07_ouvidoria_get_complaint_detail(self):
        """Test getting complaint detail as ouvidoria user"""
        token = self.get_auth_token(OUVIDORIA_EMAIL, OUVIDORIA_PASSWORD)
        assert token is not None, "Failed to get auth token"
        
        headers = {"Authorization": f"Bearer {token}"}
        
        # First get list to find a complaint ID
        list_response = self.session.get(f"{BASE_URL}/api/ouvidoria/complaints", headers=headers)
        assert list_response.status_code == 200
        
        complaints = list_response.json()
        if len(complaints) == 0:
            pytest.skip("No complaints available to test detail view")
        
        complaint_id = complaints[0]["id"]
        
        # Get detail
        response = self.session.get(f"{BASE_URL}/api/ouvidoria/complaints/{complaint_id}", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "protocol" in data
        assert "description" in data
        assert "status" in data
        assert "messages" in data
        assert "audit_log" in data
        
        print(f"✅ Ouvidoria can view complaint detail: {data['protocol']}")
        return data
    
    def test_08_ouvidoria_update_complaint_status(self):
        """Test updating complaint status as ouvidoria user"""
        token = self.get_auth_token(OUVIDORIA_EMAIL, OUVIDORIA_PASSWORD)
        assert token is not None, "Failed to get auth token"
        
        headers = {"Authorization": f"Bearer {token}"}
        
        # First get list to find a complaint ID
        list_response = self.session.get(f"{BASE_URL}/api/ouvidoria/complaints", headers=headers)
        assert list_response.status_code == 200
        
        complaints = list_response.json()
        if len(complaints) == 0:
            pytest.skip("No complaints available to test status update")
        
        # Find a complaint that is not 'concluida' to update
        complaint_to_update = None
        for c in complaints:
            if c["status"] != "concluida":
                complaint_to_update = c
                break
        
        if not complaint_to_update:
            complaint_to_update = complaints[0]
        
        complaint_id = complaint_to_update["id"]
        current_status = complaint_to_update["status"]
        
        # Determine new status
        status_flow = ["recebida", "em_analise", "em_apuracao", "concluida"]
        current_idx = status_flow.index(current_status) if current_status in status_flow else 0
        new_status = status_flow[(current_idx + 1) % len(status_flow)]
        
        # Update status
        response = self.session.put(
            f"{BASE_URL}/api/ouvidoria/complaints/{complaint_id}/status",
            headers=headers,
            json={
                "status": new_status,
                "note": "Status atualizado pelo teste automatizado"
            }
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        print(f"✅ Ouvidoria can update complaint status: {current_status} -> {new_status}")
        return response.json()
    
    def test_09_ouvidoria_send_message(self):
        """Test sending message to complainant as ouvidoria user"""
        token = self.get_auth_token(OUVIDORIA_EMAIL, OUVIDORIA_PASSWORD)
        assert token is not None, "Failed to get auth token"
        
        headers = {"Authorization": f"Bearer {token}"}
        
        # First get list to find a complaint ID
        list_response = self.session.get(f"{BASE_URL}/api/ouvidoria/complaints", headers=headers)
        assert list_response.status_code == 200
        
        complaints = list_response.json()
        if len(complaints) == 0:
            pytest.skip("No complaints available to test message sending")
        
        complaint_id = complaints[0]["id"]
        
        # Send message
        response = self.session.post(
            f"{BASE_URL}/api/ouvidoria/complaints/{complaint_id}/message",
            headers=headers,
            json={
                "content": "Esta é uma mensagem de teste enviada pelo sistema de testes automatizados.",
                "is_internal": False
            }
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        print(f"✅ Ouvidoria can send message to complainant")
        return response.json()
    
    def test_10_ouvidoria_send_internal_note(self):
        """Test sending internal note as ouvidoria user"""
        token = self.get_auth_token(OUVIDORIA_EMAIL, OUVIDORIA_PASSWORD)
        assert token is not None, "Failed to get auth token"
        
        headers = {"Authorization": f"Bearer {token}"}
        
        # First get list to find a complaint ID
        list_response = self.session.get(f"{BASE_URL}/api/ouvidoria/complaints", headers=headers)
        assert list_response.status_code == 200
        
        complaints = list_response.json()
        if len(complaints) == 0:
            pytest.skip("No complaints available to test internal note")
        
        complaint_id = complaints[0]["id"]
        
        # Send internal note
        response = self.session.post(
            f"{BASE_URL}/api/ouvidoria/complaints/{complaint_id}/message",
            headers=headers,
            json={
                "content": "Esta é uma nota interna de teste - não visível ao denunciante.",
                "is_internal": True
            }
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        print(f"✅ Ouvidoria can add internal note")
        return response.json()
    
    def test_11_ouvidoria_stats(self):
        """Test getting ouvidoria stats"""
        token = self.get_auth_token(OUVIDORIA_EMAIL, OUVIDORIA_PASSWORD)
        assert token is not None, "Failed to get auth token"
        
        headers = {"Authorization": f"Bearer {token}"}
        response = self.session.get(f"{BASE_URL}/api/ouvidoria/stats", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "total" in data
        assert "by_status" in data
        
        print(f"✅ Ouvidoria stats: Total={data['total']}, By Status={data['by_status']}")
        return data
    
    # ==================== ACCESS CONTROL ====================
    
    def test_12_empresa_cannot_access_ouvidoria_endpoints(self):
        """Test that empresa user cannot access ouvidoria endpoints"""
        token = self.get_auth_token(EMPRESA_EMAIL, EMPRESA_PASSWORD)
        assert token is not None, "Failed to get auth token"
        
        headers = {"Authorization": f"Bearer {token}"}
        
        # Try to list complaints
        response = self.session.get(f"{BASE_URL}/api/ouvidoria/complaints", headers=headers)
        
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"
        print("✅ Access control works - empresa user cannot access ouvidoria endpoints")
    
    def test_13_demo_complaint_marked_as_demo(self):
        """Test that demo complaints are properly marked with is_demo=True"""
        # Create a new demo complaint
        unique_id = str(uuid.uuid4())[:8]
        payload = {
            "complaint_type": "anonimo",
            "category": "seguranca_ameacas",
            "sector": f"Segurança Teste {unique_id}",
            "description": "Esta é uma denúncia de teste para verificar se a flag is_demo está sendo definida corretamente no sistema.",
            "urgency": "alta"
        }
        
        create_response = self.session.post(f"{BASE_URL}/api/demo/complaints/create", json=payload)
        assert create_response.status_code == 200
        
        created_data = create_response.json()
        assert created_data.get("is_demo") == True
        
        # Now verify in ouvidoria dashboard
        token = self.get_auth_token(OUVIDORIA_EMAIL, OUVIDORIA_PASSWORD)
        headers = {"Authorization": f"Bearer {token}"}
        
        list_response = self.session.get(f"{BASE_URL}/api/ouvidoria/complaints", headers=headers)
        assert list_response.status_code == 200
        
        complaints = list_response.json()
        
        # Find our created complaint
        found = False
        for c in complaints:
            if c["protocol"] == created_data["protocol"]:
                found = True
                break
        
        assert found, f"Created complaint {created_data['protocol']} not found in ouvidoria list"
        print(f"✅ Demo complaint {created_data['protocol']} is visible in ouvidoria dashboard")


class TestDemoScenarios:
    """Test the 4 pre-made demo scenarios"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
    
    def test_scenario_assedio_moral(self):
        """Test Assédio Moral scenario"""
        payload = {
            "complaint_type": "anonimo",
            "category": "assedio_moral",
            "sector": "Departamento Comercial",
            "description": "Venho relatar situação recorrente de assédio moral praticada pelo gestor do setor comercial. Há aproximadamente 3 meses, o supervisor tem adotado comportamentos humilhantes em reuniões de equipe.",
            "urgency": "alta",
            "involved_parties": "Supervisor do setor comercial"
        }
        
        response = self.session.post(f"{BASE_URL}/api/demo/complaints/create", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        assert data["category"] == "assedio_moral"
        print(f"✅ Assédio Moral scenario: {data['protocol']}")
    
    def test_scenario_discriminacao(self):
        """Test Discriminação scenario"""
        payload = {
            "complaint_type": "identificado",
            "category": "discriminacao",
            "sector": "Recursos Humanos",
            "description": "Gostaria de reportar situação de discriminação que tenho observado no processo seletivo interno. Percebi que candidatos de determinados grupos demográficos são sistematicamente preteridos.",
            "urgency": "media",
            "involved_parties": "Gerente de RH e coordenador de recrutamento",
            "name": "Maria Silva",
            "email": "maria.silva.demo@teste.com",
            "phone": "(11) 99999-0001"
        }
        
        response = self.session.post(f"{BASE_URL}/api/demo/complaints/create", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        assert data["category"] == "discriminacao"
        assert data["complaint_type"] == "identificado"
        print(f"✅ Discriminação scenario: {data['protocol']}")
    
    def test_scenario_fraude(self):
        """Test Fraude/Conduta Antiética scenario"""
        payload = {
            "complaint_type": "anonimo",
            "category": "conduta_antietica",
            "sector": "Financeiro",
            "description": "Descobri irregularidades graves no departamento financeiro. Há indícios de que notas fiscais estão sendo superfaturadas em contratos com fornecedores específicos.",
            "urgency": "alta",
            "involved_parties": "Coordenador financeiro e analista de contas a pagar"
        }
        
        response = self.session.post(f"{BASE_URL}/api/demo/complaints/create", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        assert data["category"] == "conduta_antietica"
        print(f"✅ Fraude scenario: {data['protocol']}")
    
    def test_scenario_seguranca(self):
        """Test Segurança/Ameaças scenario"""
        payload = {
            "complaint_type": "identificado",
            "category": "seguranca_ameacas",
            "sector": "Produção - Linha 3",
            "description": "Preciso relatar uma situação urgente de segurança no trabalho. O equipamento de proteção da linha de produção 3 está com defeito há semanas e a manutenção não foi realizada.",
            "urgency": "alta",
            "involved_parties": "Supervisor de produção e gerente industrial",
            "name": "João Santos",
            "email": "joao.santos.demo@teste.com",
            "phone": "(11) 99999-0002"
        }
        
        response = self.session.post(f"{BASE_URL}/api/demo/complaints/create", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        assert data["category"] == "seguranca_ameacas"
        assert data["complaint_type"] == "identificado"
        print(f"✅ Segurança scenario: {data['protocol']}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
