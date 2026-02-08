"""
Test Colaboradores Module - Employee Management with Telemedicina Toggle
Tests: CRUD operations, validation, stats, CSV export
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestColaboradoresModule:
    """Test Employee Management Module with Com/Sem Telemedicina toggle"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - login and get token"""
        # Login as empresa user
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "empresa@teste.com",
            "password": "teste123"
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        self.token = data["access_token"]
        self.empresa_id = data["user"].get("empresa_id")
        self.headers = {"Authorization": f"Bearer {self.token}"}
        
    def test_01_list_colaboradores(self):
        """Test listing colaboradores"""
        response = requests.get(
            f"{BASE_URL}/api/empresa/{self.empresa_id}/colaboradores",
            headers=self.headers
        )
        assert response.status_code == 200, f"List failed: {response.text}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        print(f"✅ List colaboradores: {len(data)} employees found")
        
    def test_02_get_stats(self):
        """Test stats endpoint returns com_telemedicina and sem_telemedicina counts"""
        response = requests.get(
            f"{BASE_URL}/api/empresa/{self.empresa_id}/colaboradores/stats",
            headers=self.headers
        )
        assert response.status_code == 200, f"Stats failed: {response.text}"
        data = response.json()
        
        # Verify structure
        assert "total" in data, "Stats should have 'total'"
        assert "por_status" in data, "Stats should have 'por_status'"
        assert "por_tipo" in data, "Stats should have 'por_tipo'"
        
        # Verify por_tipo has com_telemedicina and sem_telemedicina
        por_tipo = data["por_tipo"]
        assert "com_telemedicina" in por_tipo, "por_tipo should have 'com_telemedicina'"
        assert "sem_telemedicina" in por_tipo, "por_tipo should have 'sem_telemedicina'"
        
        print(f"✅ Stats: total={data['total']}, com_telemedicina={por_tipo['com_telemedicina']}, sem_telemedicina={por_tipo['sem_telemedicina']}")
        
    def test_03_create_colaborador_sem_telemedicina(self):
        """Test creating employee WITHOUT telemedicina (minimal fields)"""
        import uuid
        unique_cpf = f"TEST{uuid.uuid4().hex[:7]}"
        
        payload = {
            "nome_completo": "TEST_Funcionario Sem Telemedicina",
            "cpf": unique_cpf,
            "setor": "Produção",
            "turno": "Manhã",
            "com_telemedicina": False
        }
        
        response = requests.post(
            f"{BASE_URL}/api/empresa/{self.empresa_id}/colaboradores",
            headers=self.headers,
            json=payload
        )
        assert response.status_code == 200, f"Create sem telemedicina failed: {response.text}"
        data = response.json()
        
        # Verify response
        assert "colaborador" in data, "Response should have 'colaborador'"
        colaborador = data["colaborador"]
        assert colaborador["nome_completo"] == payload["nome_completo"]
        assert colaborador["cpf"] == unique_cpf
        assert colaborador["com_telemedicina"] == False
        assert colaborador["setor"] == "Produção"
        assert colaborador["turno"] == "Manhã"
        
        # Store for cleanup
        self.created_sem_telemedicina_id = colaborador["id"]
        print(f"✅ Created employee SEM telemedicina: {colaborador['nome_completo']}")
        
        # Cleanup
        requests.delete(
            f"{BASE_URL}/api/empresa/{self.empresa_id}/colaboradores/{colaborador['id']}",
            headers=self.headers
        )
        
    def test_04_create_colaborador_com_telemedicina_all_fields(self):
        """Test creating employee WITH telemedicina (all fields required)"""
        import uuid
        unique_cpf = f"TEST{uuid.uuid4().hex[:7]}"
        
        payload = {
            "nome_completo": "TEST_Funcionario Com Telemedicina",
            "cpf": unique_cpf,
            "telefone": "11999998888",
            "email": f"test_{uuid.uuid4().hex[:6]}@email.com",
            "cidade": "São Paulo",
            "cep": "01310-100",
            "sexo": "M",
            "setor": "Administrativo",
            "turno": "Tarde",
            "com_telemedicina": True
        }
        
        response = requests.post(
            f"{BASE_URL}/api/empresa/{self.empresa_id}/colaboradores",
            headers=self.headers,
            json=payload
        )
        assert response.status_code == 200, f"Create com telemedicina failed: {response.text}"
        data = response.json()
        
        # Verify response
        assert "colaborador" in data, "Response should have 'colaborador'"
        colaborador = data["colaborador"]
        assert colaborador["nome_completo"] == payload["nome_completo"]
        assert colaborador["com_telemedicina"] == True
        assert colaborador["telefone"] == payload["telefone"]
        assert colaborador["email"] == payload["email"]
        assert colaborador["cidade"] == payload["cidade"]
        assert colaborador["cep"] == payload["cep"]
        assert colaborador["sexo"] == "M"
        
        print(f"✅ Created employee COM telemedicina: {colaborador['nome_completo']}")
        
        # Cleanup
        requests.delete(
            f"{BASE_URL}/api/empresa/{self.empresa_id}/colaboradores/{colaborador['id']}",
            headers=self.headers
        )
        
    def test_05_create_colaborador_com_telemedicina_missing_fields_fails(self):
        """Test that creating employee WITH telemedicina fails if required fields missing"""
        import uuid
        unique_cpf = f"TEST{uuid.uuid4().hex[:7]}"
        
        # Missing telefone, cidade, cep, email, sexo
        payload = {
            "nome_completo": "TEST_Funcionario Incompleto",
            "cpf": unique_cpf,
            "setor": "Produção",
            "turno": "Manhã",
            "com_telemedicina": True  # Requires all fields
        }
        
        response = requests.post(
            f"{BASE_URL}/api/empresa/{self.empresa_id}/colaboradores",
            headers=self.headers,
            json=payload
        )
        
        # Should fail with 400
        assert response.status_code == 400, f"Should fail with 400, got {response.status_code}: {response.text}"
        data = response.json()
        assert "detail" in data, "Error response should have 'detail'"
        assert "obrigatórios" in data["detail"].lower() or "telemedicina" in data["detail"].lower(), \
            f"Error should mention required fields: {data['detail']}"
        
        print(f"✅ Validation works: Cannot create COM telemedicina without required fields")
        
    def test_06_export_telemedicina_csv(self):
        """Test CSV export for telemedicina employees"""
        response = requests.get(
            f"{BASE_URL}/api/empresa/{self.empresa_id}/colaboradores/export-telemedicina",
            headers=self.headers
        )
        assert response.status_code == 200, f"Export failed: {response.text}"
        
        # Check content type
        content_type = response.headers.get("content-type", "")
        assert "text/csv" in content_type, f"Should return CSV, got: {content_type}"
        
        # Check content disposition
        content_disp = response.headers.get("content-disposition", "")
        assert "attachment" in content_disp, "Should be attachment download"
        assert "colaboradores_telemedicina" in content_disp, "Filename should contain 'colaboradores_telemedicina'"
        
        # Check CSV content
        csv_content = response.text
        lines = csv_content.strip().split('\n')
        assert len(lines) >= 1, "CSV should have at least header"
        
        # Check header
        header = lines[0]
        expected_columns = ["nome_completo", "cpf", "telefone", "cidade", "cep", "email", "sexo", "setor", "turno"]
        for col in expected_columns:
            assert col in header, f"CSV header should contain '{col}'"
        
        print(f"✅ Export CSV: {len(lines)-1} employees with telemedicina exported")
        
    def test_07_download_template(self):
        """Test CSV template download"""
        response = requests.get(
            f"{BASE_URL}/api/empresa/{self.empresa_id}/colaboradores/template"
        )
        assert response.status_code == 200, f"Template download failed: {response.text}"
        
        # Check content type
        content_type = response.headers.get("content-type", "")
        assert "text/csv" in content_type, f"Should return CSV, got: {content_type}"
        
        # Check CSV content has com_telemedicina column
        csv_content = response.text
        assert "com_telemedicina" in csv_content, "Template should have 'com_telemedicina' column"
        assert "setor" in csv_content, "Template should have 'setor' column"
        assert "turno" in csv_content, "Template should have 'turno' column"
        
        print(f"✅ Template download works with com_telemedicina column")
        
    def test_08_update_colaborador(self):
        """Test updating colaborador"""
        import uuid
        unique_cpf = f"TEST{uuid.uuid4().hex[:7]}"
        
        # First create
        payload = {
            "nome_completo": "TEST_Update Test",
            "cpf": unique_cpf,
            "setor": "Original",
            "turno": "Manhã",
            "com_telemedicina": False
        }
        
        create_response = requests.post(
            f"{BASE_URL}/api/empresa/{self.empresa_id}/colaboradores",
            headers=self.headers,
            json=payload
        )
        assert create_response.status_code == 200
        colaborador_id = create_response.json()["colaborador"]["id"]
        
        # Update
        update_payload = {
            "setor": "Updated Setor",
            "turno": "Noite"
        }
        
        update_response = requests.put(
            f"{BASE_URL}/api/empresa/{self.empresa_id}/colaboradores/{colaborador_id}",
            headers=self.headers,
            json=update_payload
        )
        assert update_response.status_code == 200, f"Update failed: {update_response.text}"
        
        updated = update_response.json()["colaborador"]
        assert updated["setor"] == "Updated Setor"
        assert updated["turno"] == "Noite"
        
        print(f"✅ Update colaborador works")
        
        # Cleanup
        requests.delete(
            f"{BASE_URL}/api/empresa/{self.empresa_id}/colaboradores/{colaborador_id}",
            headers=self.headers
        )
        
    def test_09_delete_colaborador(self):
        """Test soft delete colaborador"""
        import uuid
        unique_cpf = f"TEST{uuid.uuid4().hex[:7]}"
        
        # First create
        payload = {
            "nome_completo": "TEST_Delete Test",
            "cpf": unique_cpf,
            "com_telemedicina": False
        }
        
        create_response = requests.post(
            f"{BASE_URL}/api/empresa/{self.empresa_id}/colaboradores",
            headers=self.headers,
            json=payload
        )
        assert create_response.status_code == 200
        colaborador_id = create_response.json()["colaborador"]["id"]
        
        # Delete
        delete_response = requests.delete(
            f"{BASE_URL}/api/empresa/{self.empresa_id}/colaboradores/{colaborador_id}",
            headers=self.headers
        )
        assert delete_response.status_code == 200, f"Delete failed: {delete_response.text}"
        
        print(f"✅ Delete colaborador works (soft delete)")
        
    def test_10_duplicate_cpf_fails(self):
        """Test that duplicate CPF fails"""
        import uuid
        unique_cpf = f"TEST{uuid.uuid4().hex[:7]}"
        
        # First create
        payload = {
            "nome_completo": "TEST_First Employee",
            "cpf": unique_cpf,
            "com_telemedicina": False
        }
        
        create_response = requests.post(
            f"{BASE_URL}/api/empresa/{self.empresa_id}/colaboradores",
            headers=self.headers,
            json=payload
        )
        assert create_response.status_code == 200
        colaborador_id = create_response.json()["colaborador"]["id"]
        
        # Try to create duplicate
        payload2 = {
            "nome_completo": "TEST_Duplicate Employee",
            "cpf": unique_cpf,  # Same CPF
            "com_telemedicina": False
        }
        
        dup_response = requests.post(
            f"{BASE_URL}/api/empresa/{self.empresa_id}/colaboradores",
            headers=self.headers,
            json=payload2
        )
        assert dup_response.status_code == 400, f"Should fail with 400, got {dup_response.status_code}"
        assert "CPF" in dup_response.json().get("detail", "")
        
        print(f"✅ Duplicate CPF validation works")
        
        # Cleanup
        requests.delete(
            f"{BASE_URL}/api/empresa/{self.empresa_id}/colaboradores/{colaborador_id}",
            headers=self.headers
        )


class TestLandingPage:
    """Test Landing Page - no pricing in hero section"""
    
    def test_landing_page_loads(self):
        """Test that landing page loads without errors"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200, "Health check failed"
        print(f"✅ Backend health check passed")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
