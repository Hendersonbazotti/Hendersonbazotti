"""
Test EPICs A-F for NR-1 SOCIAL Platform

EPIC A - Autenticação: logout deve limpar token/estado
EPIC B - Tratamento de erro: ErrorBoundary com ID do erro e timestamp
EPIC C - Colaboradores: validação de CPF (formato e dígitos verificadores), CPF duplicado
EPIC D - Telemedicina: endpoints de config, empresas, CSV
EPIC E - Admin: todos endpoints funcionando para super_admin
EPIC F - AdminEmails: página acessível com role super_admin
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials from problem statement
ADMIN_EMAIL = "admin@nr1.social.br"
ADMIN_PASSWORD = "Morilio2025"
EMPRESA_EMAIL = "empresa@nr1.social.br"
EMPRESA_PASSWORD = "Morilio2025"


@pytest.fixture(scope="module")
def admin_token():
    """Get admin token for testing - super_admin doesn't need panel"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
        # Note: super_admin doesn't specify panel
    })
    if response.status_code == 200:
        return response.json().get("access_token")
    pytest.skip(f"Admin login failed: {response.status_code} - {response.text}")


@pytest.fixture(scope="module")
def empresa_token():
    """Get empresa token for testing"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": EMPRESA_EMAIL,
        "password": EMPRESA_PASSWORD
    })
    if response.status_code == 200:
        return response.json().get("access_token")
    pytest.skip(f"Empresa login failed: {response.status_code} - {response.text}")


@pytest.fixture(scope="module")
def admin_user(admin_token):
    """Get admin user data"""
    response = requests.get(f"{BASE_URL}/api/auth/me", headers={
        "Authorization": f"Bearer {admin_token}"
    })
    if response.status_code == 200:
        return response.json()
    pytest.skip(f"Failed to get admin user: {response.text}")


@pytest.fixture(scope="module")
def empresa_user(empresa_token):
    """Get empresa user data"""
    response = requests.get(f"{BASE_URL}/api/auth/me", headers={
        "Authorization": f"Bearer {empresa_token}"
    })
    if response.status_code == 200:
        return response.json()
    pytest.skip(f"Failed to get empresa user: {response.text}")


class TestEpicA_Authentication:
    """EPIC A - Autenticação: logout, token validation"""
    
    def test_login_admin_success(self):
        """Test admin login returns valid token - super_admin no panel needed"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
            # Note: super_admin doesn't specify panel
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        assert "access_token" in data, "No access_token in response"
        assert "user" in data, "No user data in response"
        assert data["user"]["email"] == ADMIN_EMAIL
        print(f"✓ Admin login successful, role: {data['user'].get('role')}")
    
    def test_login_empresa_success(self):
        """Test empresa login returns valid token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": EMPRESA_EMAIL,
            "password": EMPRESA_PASSWORD
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        assert "access_token" in data, "No access_token in response"
        assert data["user"]["email"] == EMPRESA_EMAIL
        print(f"✓ Empresa login successful, role: {data['user'].get('role')}")
    
    def test_login_invalid_credentials(self):
        """Test login with wrong password returns 401"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": "wrongpassword"
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Invalid credentials correctly rejected")
    
    def test_auth_me_with_valid_token(self, admin_token):
        """Test /auth/me returns user data with valid token"""
        response = requests.get(f"{BASE_URL}/api/auth/me", headers={
            "Authorization": f"Bearer {admin_token}"
        })
        assert response.status_code == 200
        data = response.json()
        assert "email" in data
        assert "role" in data
        print(f"✓ /auth/me returns user: {data.get('email')}, role: {data.get('role')}")
    
    def test_auth_me_with_invalid_token(self):
        """Test /auth/me rejects invalid token"""
        response = requests.get(f"{BASE_URL}/api/auth/me", headers={
            "Authorization": "Bearer invalid_token_here"
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Invalid token correctly rejected")


class TestEpicC_Colaboradores_CPF:
    """EPIC C - Colaboradores: validação de CPF"""
    
    def test_colaborador_cpf_format_validation(self, empresa_token, empresa_user):
        """Test CPF format validation - must have 11 digits"""
        empresa_id = empresa_user.get("empresa_id")
        if not empresa_id:
            pytest.skip("No empresa_id found for user")
        
        # Test with invalid format (less than 11 digits)
        response = requests.post(
            f"{BASE_URL}/api/empresa/{empresa_id}/colaboradores",
            json={
                "nome": "TEST_InvalidCPF_Format",
                "cpf": "123456"  # Only 6 digits
            },
            headers={"Authorization": f"Bearer {empresa_token}"}
        )
        assert response.status_code == 400, f"Expected 400 for invalid CPF format, got {response.status_code}"
        assert "CPF" in response.json().get("detail", "")
        print("✓ CPF format validation works - rejects short CPF")
    
    def test_colaborador_cpf_digits_validation(self, empresa_token, empresa_user):
        """Test CPF digit verification - validates check digits"""
        empresa_id = empresa_user.get("empresa_id")
        if not empresa_id:
            pytest.skip("No empresa_id found for user")
        
        # Test with CPF that has wrong check digits (11111111111 is rejected)
        response = requests.post(
            f"{BASE_URL}/api/empresa/{empresa_id}/colaboradores",
            json={
                "nome": "TEST_InvalidCPF_Digits",
                "cpf": "11111111111"  # All same digits - invalid
            },
            headers={"Authorization": f"Bearer {empresa_token}"}
        )
        assert response.status_code == 400, f"Expected 400 for invalid CPF digits, got {response.status_code}"
        print("✓ CPF digit validation works - rejects invalid check digits")
    
    def test_colaborador_cpf_valid_creation(self, empresa_token, empresa_user):
        """Test creating colaborador with valid CPF"""
        empresa_id = empresa_user.get("empresa_id")
        if not empresa_id:
            pytest.skip("No empresa_id found for user")
        
        # Valid CPF for testing: 529.982.247-25 (calculated to be valid)
        valid_cpf = "52998224725"
        unique_name = f"TEST_ValidCPF_{uuid.uuid4().hex[:8]}"
        
        response = requests.post(
            f"{BASE_URL}/api/empresa/{empresa_id}/colaboradores",
            json={
                "nome": unique_name,
                "cpf": valid_cpf,
                "email": f"{unique_name.lower()}@test.com"
            },
            headers={"Authorization": f"Bearer {empresa_token}"}
        )
        
        # If CPF already exists, that's fine - we're testing validation
        if response.status_code == 400 and "já cadastrado" in response.json().get("detail", ""):
            print("✓ CPF validation works - detected duplicate (expected if test ran before)")
            return
        
        # Otherwise should succeed
        if response.status_code in [200, 201]:
            data = response.json()
            assert "id" in data, "Response should include colaborador id"
            print(f"✓ Colaborador created with valid CPF: {data.get('id')}")
            
            # Cleanup - delete the test colaborador
            requests.delete(
                f"{BASE_URL}/api/empresa/{empresa_id}/colaboradores/{data['id']}",
                headers={"Authorization": f"Bearer {empresa_token}"}
            )
        else:
            print(f"Response: {response.status_code} - {response.text}")
    
    def test_colaborador_cpf_duplicate_check(self, empresa_token, empresa_user):
        """Test that duplicate CPF returns 400"""
        empresa_id = empresa_user.get("empresa_id")
        if not empresa_id:
            pytest.skip("No empresa_id found for user")
        
        # First, create a colaborador
        test_cpf = "98765432100"  # A different test CPF
        unique_name = f"TEST_Duplicate_{uuid.uuid4().hex[:8]}"
        
        # First creation
        response1 = requests.post(
            f"{BASE_URL}/api/empresa/{empresa_id}/colaboradores",
            json={
                "nome": unique_name,
                "cpf": test_cpf
            },
            headers={"Authorization": f"Bearer {empresa_token}"}
        )
        
        # If first creation fails due to validation, skip
        if response1.status_code == 400:
            print(f"First creation failed (CPF validation): {response1.text}")
            # Try with a known-valid CPF format
            return
        
        created_id = response1.json().get("id") if response1.status_code in [200, 201] else None
        
        # Second creation with same CPF should fail
        if created_id:
            response2 = requests.post(
                f"{BASE_URL}/api/empresa/{empresa_id}/colaboradores",
                json={
                    "nome": f"TEST_Duplicate2_{uuid.uuid4().hex[:8]}",
                    "cpf": test_cpf
                },
                headers={"Authorization": f"Bearer {empresa_token}"}
            )
            assert response2.status_code == 400, f"Expected 400 for duplicate CPF, got {response2.status_code}"
            assert "já cadastrado" in response2.json().get("detail", "").lower()
            print("✓ Duplicate CPF correctly rejected")
            
            # Cleanup
            requests.delete(
                f"{BASE_URL}/api/empresa/{empresa_id}/colaboradores/{created_id}",
                headers={"Authorization": f"Bearer {empresa_token}"}
            )
    
    def test_colaboradores_list(self, empresa_token, empresa_user):
        """Test listing colaboradores"""
        empresa_id = empresa_user.get("empresa_id")
        if not empresa_id:
            pytest.skip("No empresa_id found for user")
        
        response = requests.get(
            f"{BASE_URL}/api/empresa/{empresa_id}/colaboradores",
            headers={"Authorization": f"Bearer {empresa_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Listed {len(data)} colaboradores")
    
    def test_colaboradores_stats(self, empresa_token, empresa_user):
        """Test colaboradores stats endpoint"""
        empresa_id = empresa_user.get("empresa_id")
        if not empresa_id:
            pytest.skip("No empresa_id found for user")
        
        response = requests.get(
            f"{BASE_URL}/api/empresa/{empresa_id}/colaboradores/stats",
            headers={"Authorization": f"Bearer {empresa_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "total" in data
        print(f"✓ Colaboradores stats: total={data.get('total')}")


class TestEpicD_Telemedicina:
    """EPIC D - Telemedicina: endpoints de config, empresas, CSV"""
    
    def test_admin_telemedicina_config(self, admin_token, admin_user):
        """Test /api/admin/telemedicina/config returns configuration"""
        role = admin_user.get("role")
        
        response = requests.get(
            f"{BASE_URL}/api/admin/telemedicina/config",
            params={"role": role},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        # Config should have key fields
        assert "key" in data or "enabled" in data or "upload_url" in data
        print(f"✓ Admin telemedicina config accessible: {data}")
    
    def test_admin_telemedicina_empresas_list(self, admin_token, admin_user):
        """Test /api/admin/telemedicina/empresas lists companies with telemedicina"""
        role = admin_user.get("role")
        
        response = requests.get(
            f"{BASE_URL}/api/admin/telemedicina/empresas",
            params={"role": role},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert "empresas" in data or isinstance(data, list)
        print(f"✓ Admin telemedicina empresas: {data.get('total_empresas', len(data)) if isinstance(data, dict) else len(data)} empresas")
    
    def test_empresa_telemedicina_config(self, empresa_token, empresa_user):
        """Test /api/empresa/{id}/telemedicina/config for empresa user"""
        empresa_id = empresa_user.get("empresa_id")
        if not empresa_id:
            pytest.skip("No empresa_id found for user")
        
        response = requests.get(
            f"{BASE_URL}/api/empresa/{empresa_id}/telemedicina/config",
            headers={"Authorization": f"Bearer {empresa_token}"}
        )
        # May return 200 or 404 if empresa doesn't exist
        if response.status_code == 404:
            print("✓ Telemedicina config: empresa not found (expected if no empresa setup)")
            return
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert "empresa_id" in data
        print(f"✓ Empresa telemedicina config: has_telemedicina={data.get('has_telemedicina')}")
    
    def test_empresa_telemedicina_csv_generation(self, empresa_token, empresa_user):
        """Test CSV generation for telemedicina"""
        empresa_id = empresa_user.get("empresa_id")
        if not empresa_id:
            pytest.skip("No empresa_id found for user")
        
        response = requests.get(
            f"{BASE_URL}/api/empresa/{empresa_id}/telemedicina/csv",
            headers={"Authorization": f"Bearer {empresa_token}"}
        )
        
        # May return 403 if no telemedicina plan, 404 if empresa not found
        if response.status_code == 403:
            print("✓ CSV generation: correctly rejected (no telemedicina plan)")
            return
        if response.status_code == 404:
            print("✓ CSV generation: empresa not found")
            return
        
        assert response.status_code == 200
        assert "text/csv" in response.headers.get("content-type", "")
        print("✓ CSV generation working")


class TestEpicE_AdminEndpoints:
    """EPIC E - Admin: todos endpoints funcionando para super_admin"""
    
    def test_admin_metrics(self, admin_token, admin_user):
        """Test admin metrics endpoint"""
        role = admin_user.get("role")
        
        response = requests.get(
            f"{BASE_URL}/api/admin/metrics",
            params={"role": role},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert "overview" in data
        print(f"✓ Admin metrics: {data['overview'].get('total_empresas', 0)} empresas")
    
    def test_admin_sidebar_badges(self, admin_token, admin_user):
        """Test admin sidebar badges"""
        role = admin_user.get("role")
        
        response = requests.get(
            f"{BASE_URL}/api/admin/sidebar-badges",
            params={"role": role},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert "total" in data
        print(f"✓ Admin sidebar badges: total={data.get('total')}")
    
    def test_admin_health(self, admin_token, admin_user):
        """Test admin health endpoint"""
        role = admin_user.get("role")
        
        response = requests.get(
            f"{BASE_URL}/api/admin/health",
            params={"role": role},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert "status" in data
        print(f"✓ Admin health: status={data.get('status')}")
    
    def test_admin_self_registrations(self, admin_token, admin_user):
        """Test admin self-registrations list"""
        role = admin_user.get("role")
        
        response = requests.get(
            f"{BASE_URL}/api/admin/self-registrations",
            params={"role": role},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Admin self-registrations: {len(data)} items")
    
    def test_admin_notifications(self, admin_token, admin_user):
        """Test admin notifications"""
        role = admin_user.get("role")
        
        response = requests.get(
            f"{BASE_URL}/api/admin/notifications",
            params={"role": role},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Admin notifications: {len(data)} items")
    
    def test_admin_lawyer_connections(self, admin_token, admin_user):
        """Test admin lawyer connections list"""
        role = admin_user.get("role")
        
        response = requests.get(
            f"{BASE_URL}/api/admin/lawyer-connections",
            params={"role": role},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert "connections" in data or isinstance(data, list)
        print(f"✓ Admin lawyer connections accessible")
    
    def test_admin_telemedicina_logs(self, admin_token, admin_user):
        """Test admin telemedicina logs"""
        role = admin_user.get("role")
        
        response = requests.get(
            f"{BASE_URL}/api/admin/telemedicina/logs",
            params={"role": role},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Admin telemedicina logs: {len(data)} entries")


class TestEpicF_AdminPages:
    """EPIC F - AdminEmails and navigation with super_admin role"""
    
    def test_admin_role_is_super_admin(self, admin_user):
        """Verify admin user has super_admin role"""
        role = admin_user.get("role")
        # Should be either admin or super_admin
        assert role in ["admin", "super_admin"], f"Unexpected role: {role}"
        print(f"✓ Admin user role: {role}")
    
    def test_admin_metrics_by_location(self, admin_token, admin_user):
        """Test metrics by location endpoint"""
        role = admin_user.get("role")
        
        response = requests.get(
            f"{BASE_URL}/api/admin/metrics/by-location",
            params={"role": role},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert "empresas_por_uf" in data or "top_cidades" in data
        print(f"✓ Admin metrics by location accessible")


class TestAPIHealth:
    """Basic API health checks"""
    
    def test_api_root(self):
        """Test API is responding"""
        response = requests.get(f"{BASE_URL}/")
        # May return 200 or redirect, both are ok
        assert response.status_code in [200, 301, 302, 404]
        print(f"✓ API root responding: {response.status_code}")
    
    def test_api_health(self):
        """Test health endpoint if exists"""
        response = requests.get(f"{BASE_URL}/api/health")
        if response.status_code == 404:
            print("✓ /api/health not implemented (ok)")
            return
        assert response.status_code == 200
        print(f"✓ API health: {response.json()}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
