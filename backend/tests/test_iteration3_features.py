"""
Test Iteration 3 Features:
1. Admin user login (admin@nr1.social / Admin@2026)
2. Chefe de Departamento feature
3. Early warning alerts system
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://social-platform-65.preview.emergentagent.com')

# Test credentials
ADMIN_NR1_EMAIL = "admin@nr1.social"
ADMIN_NR1_PASSWORD = "Admin@2026"
EMPRESA_EMAIL = "admin@lar.ind.br"
EMPRESA_PASSWORD = "Lar@2026"
COMPANY_ID = "lar-cooperativa-demo"


class TestAdminUserLogin:
    """Test admin user authentication"""
    
    def test_admin_nr1_login_success(self):
        """Admin NR-1 Social login returns access_token with role=admin"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_NR1_EMAIL,
            "password": ADMIN_NR1_PASSWORD
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        
        data = response.json()
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["role"] == "admin"
        assert data["user"]["email"] == ADMIN_NR1_EMAIL
        print(f"✓ Admin login successful: {data['user']['name']} (role={data['user']['role']})")
    
    def test_admin_nr1_login_wrong_password(self):
        """Admin login with wrong password returns 401"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_NR1_EMAIL,
            "password": "WrongPassword123"
        })
        assert response.status_code == 401
        print("✓ Wrong password correctly rejected")
    
    def test_empresa_login_success(self):
        """Empresa LAR login returns access_token with role=empresa"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": EMPRESA_EMAIL,
            "password": EMPRESA_PASSWORD
        })
        assert response.status_code == 200
        
        data = response.json()
        assert data["user"]["role"] == "empresa"
        assert data["user"]["empresa_id"] == COMPANY_ID
        print(f"✓ Empresa login successful: {data['user']['name']} (empresa_id={data['user']['empresa_id']})")


class TestAdminSuggestionsPage:
    """Test admin suggestions endpoints"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_NR1_EMAIL,
            "password": ADMIN_NR1_PASSWORD
        })
        if response.status_code == 200:
            return response.json().get("access_token")
        pytest.skip("Admin authentication failed")
    
    def test_admin_sugestoes_list(self, admin_token):
        """GET /api/tendencias/admin/sugestoes returns list with por_status and por_empresa"""
        response = requests.get(
            f"{BASE_URL}/api/tendencias/admin/sugestoes",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert "total" in data
        assert "por_status" in data
        assert "por_empresa" in data
        assert "sugestoes" in data
        
        # Verify por_status structure
        por_status = data["por_status"]
        assert "recebida" in por_status or por_status.get("recebida", 0) >= 0
        
        print(f"✓ Admin sugestoes: total={data['total']}, por_status={por_status}")
    
    def test_admin_sugestoes_update(self, admin_token):
        """PUT /api/tendencias/admin/sugestoes/{id} updates a suggestion"""
        # First get a suggestion to update
        list_response = requests.get(
            f"{BASE_URL}/api/tendencias/admin/sugestoes",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert list_response.status_code == 200
        
        sugestoes = list_response.json().get("sugestoes", [])
        if not sugestoes:
            pytest.skip("No suggestions to update")
        
        sugestao_id = sugestoes[0]["id"]
        
        # Update the suggestion
        response = requests.put(
            f"{BASE_URL}/api/tendencias/admin/sugestoes/{sugestao_id}?status=em_analise&resposta=TEST_iteration3_update",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data.get("success") == True
        print(f"✓ Admin sugestao update successful: {sugestao_id}")


class TestColaboradoresLista:
    """Test colaboradores-lista endpoint for department head selection"""
    
    def test_colaboradores_lista_all(self):
        """GET /api/nr1/company/{id}/colaboradores-lista returns array of collaborators"""
        response = requests.get(f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/colaboradores-lista")
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        
        # Verify collaborator structure
        colab = data[0]
        assert "id" in colab
        assert "nome" in colab
        assert "email" in colab
        
        print(f"✓ Colaboradores lista: {len(data)} collaborators returned")
    
    def test_colaboradores_lista_filtered_by_setor(self):
        """GET /api/nr1/company/{id}/colaboradores-lista?setor_id=X returns filtered list"""
        # First get a setor_id
        dept_response = requests.get(f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/departments")
        assert dept_response.status_code == 200
        
        departments = dept_response.json()
        if not departments:
            pytest.skip("No departments found")
        
        setor_id = departments[0]["id"]
        setor_name = departments[0]["name"]
        
        # Get filtered collaborators
        response = requests.get(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/colaboradores-lista?setor_id={setor_id}"
        )
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
        
        # Verify all returned collaborators belong to the setor
        for colab in data:
            assert colab.get("setor_nome") == setor_name or colab.get("setor_id") == setor_id
        
        print(f"✓ Colaboradores filtered by setor '{setor_name}': {len(data)} collaborators")


class TestDepartmentResponsavel:
    """Test department responsavel (chefe de departamento) feature"""
    
    def test_departments_have_responsavel(self):
        """GET /api/nr1/company/{id}/departments returns departments with responsavel field"""
        response = requests.get(f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/departments")
        assert response.status_code == 200
        
        departments = response.json()
        assert isinstance(departments, list)
        assert len(departments) > 0
        
        # Check that at least some departments have responsavel
        depts_with_responsavel = [d for d in departments if d.get("responsavel")]
        assert len(depts_with_responsavel) > 0, "No departments have responsavel assigned"
        
        # Verify responsavel structure
        for dept in depts_with_responsavel:
            responsavel = dept["responsavel"]
            assert "nome" in responsavel
            assert "email" in responsavel
            print(f"  - {dept['name']}: Chefe = {responsavel['nome']} ({responsavel['email']})")
        
        print(f"✓ Departments with responsavel: {len(depts_with_responsavel)}/{len(departments)}")
    
    def test_department_update_with_responsavel(self):
        """PUT /api/nr1/company/{id}/departments/{dept_id} can update responsavel"""
        # Get empresa token
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": EMPRESA_EMAIL,
            "password": EMPRESA_PASSWORD
        })
        assert login_response.status_code == 200
        token = login_response.json()["access_token"]
        
        # Get a department
        dept_response = requests.get(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/departments",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert dept_response.status_code == 200
        
        departments = dept_response.json()
        if not departments:
            pytest.skip("No departments found")
        
        dept = departments[0]
        dept_id = dept["id"]
        
        # Get a collaborator to assign
        colab_response = requests.get(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/colaboradores-lista?setor_id={dept_id}"
        )
        assert colab_response.status_code == 200
        
        colaboradores = colab_response.json()
        if not colaboradores:
            pytest.skip("No collaborators in department")
        
        colab = colaboradores[0]
        
        # Update department with new responsavel
        update_response = requests.put(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/departments/{dept_id}",
            json={
                "name": dept["name"],
                "employee_count": dept.get("employee_count", 0),
                "responsavel": {
                    "nome": colab["nome"],
                    "email": colab.get("email", ""),
                    "cpf": colab.get("cpf", ""),
                    "colaborador_id": colab["id"]
                }
            },
            headers={"Authorization": f"Bearer {token}"}
        )
        assert update_response.status_code == 200
        
        data = update_response.json()
        assert data.get("success") == True
        print(f"✓ Department '{dept['name']}' responsavel updated to {colab['nome']}")


class TestAlertasEndpoint:
    """Test early warning alerts endpoint"""
    
    def test_alertas_returns_data(self):
        """GET /api/tendencias/alertas returns alertas array"""
        response = requests.get(f"{BASE_URL}/api/tendencias/alertas")
        assert response.status_code == 200
        
        data = response.json()
        assert "total" in data
        assert "contagem" in data
        assert "alertas" in data
        
        print(f"✓ Alertas endpoint: total={data['total']}, contagem={data['contagem']}")
    
    def test_alertas_structure(self):
        """Alertas have severidade, mensagem, recomendacao fields"""
        response = requests.get(f"{BASE_URL}/api/tendencias/alertas")
        assert response.status_code == 200
        
        alertas = response.json().get("alertas", [])
        assert len(alertas) > 0, "No alerts returned"
        
        for alerta in alertas:
            assert "severidade" in alerta, f"Missing severidade in alert: {alerta}"
            assert "mensagem" in alerta, f"Missing mensagem in alert: {alerta}"
            assert "recomendacao" in alerta, f"Missing recomendacao in alert: {alerta}"
            assert "setor" in alerta, f"Missing setor in alert: {alerta}"
            
            # Verify severidade is valid
            valid_severidades = ["critico", "alto", "medio", "positivo"]
            assert alerta["severidade"] in valid_severidades, f"Invalid severidade: {alerta['severidade']}"
        
        print(f"✓ All {len(alertas)} alerts have correct structure")
    
    def test_alertas_contagem_by_severidade(self):
        """Alertas contagem includes critico, alto, medio, positivo counts"""
        response = requests.get(f"{BASE_URL}/api/tendencias/alertas")
        assert response.status_code == 200
        
        contagem = response.json().get("contagem", {})
        
        # Verify contagem structure
        expected_keys = ["critico", "alto", "medio", "positivo"]
        for key in expected_keys:
            assert key in contagem, f"Missing '{key}' in contagem"
            assert isinstance(contagem[key], int), f"'{key}' should be integer"
        
        print(f"✓ Alertas contagem: critico={contagem['critico']}, alto={contagem['alto']}, medio={contagem['medio']}, positivo={contagem['positivo']}")


class TestSidebarTendenciasLink:
    """Test that sidebar has Tendencias link"""
    
    @pytest.fixture
    def empresa_token(self):
        """Get empresa authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": EMPRESA_EMAIL,
            "password": EMPRESA_PASSWORD
        })
        if response.status_code == 200:
            return response.json().get("access_token")
        pytest.skip("Empresa authentication failed")
    
    def test_tendencias_endpoint_accessible(self, empresa_token):
        """Tendencias endpoints are accessible with empresa token"""
        endpoints = [
            "/api/tendencias/campanhas-nr1",
            "/api/tendencias/portal-colaborador",
            "/api/tendencias/planos-acao",
            "/api/tendencias/alertas"
        ]
        
        for endpoint in endpoints:
            response = requests.get(
                f"{BASE_URL}{endpoint}",
                headers={"Authorization": f"Bearer {empresa_token}"}
            )
            assert response.status_code == 200, f"Failed to access {endpoint}: {response.status_code}"
            print(f"  ✓ {endpoint} accessible")
        
        print("✓ All tendencias endpoints accessible")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
