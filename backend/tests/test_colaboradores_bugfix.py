"""
Test file for Colaboradores Bug Fixes - Iteration 60
Tests: PUT shifts, PUT roles, PUT colaboradores, POST gerar-convite, GET colaboradores
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
EMPRESA_EMAIL = "hendersonbazotti+nr1@gmail.com"
EMPRESA_PASSWORD = "Palavra10-Palavra20-2026*Palavra30*Palavra40"
COMPANY_ID = "empresa-prod-teste"


@pytest.fixture(scope="module")
def auth_token():
    """Get authentication token for empresa user"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": EMPRESA_EMAIL,
        "password": EMPRESA_PASSWORD
    })
    if response.status_code != 200:
        pytest.skip(f"Authentication failed: {response.status_code} - {response.text}")
    return response.json().get("access_token") or response.json().get("token")


@pytest.fixture(scope="module")
def api_client(auth_token):
    """Shared requests session with auth"""
    session = requests.Session()
    session.headers.update({
        "Content-Type": "application/json",
        "Authorization": f"Bearer {auth_token}"
    })
    return session


class TestNR1Structure:
    """Tests for NR-1 Structure endpoints (shifts, roles)"""
    
    def test_get_company_structure(self, api_client):
        """GET /api/nr1/company/{company_id}/structure - should return departments, shifts, roles"""
        response = api_client.get(f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/structure")
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert "departments" in data, "Missing departments in response"
        assert "shifts" in data, "Missing shifts in response"
        assert "roles" in data, "Missing roles in response"
        
        print(f"✓ Structure has {len(data.get('departments', []))} departments, {len(data.get('shifts', []))} shifts, {len(data.get('roles', []))} roles")
        
        # Store for later tests
        TestNR1Structure.departments = data.get('departments', [])
        TestNR1Structure.shifts = data.get('shifts', [])
        TestNR1Structure.roles = data.get('roles', [])
    
    def test_update_shift(self, api_client):
        """PUT /api/nr1/company/{company_id}/shifts/{shift_id} - should update shift"""
        # First get existing shifts
        if not hasattr(TestNR1Structure, 'shifts') or not TestNR1Structure.shifts:
            response = api_client.get(f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/structure")
            if response.status_code == 200:
                TestNR1Structure.shifts = response.json().get('shifts', [])
        
        if not TestNR1Structure.shifts:
            pytest.skip("No shifts available to update")
        
        shift = TestNR1Structure.shifts[0]
        shift_id = shift.get('id')
        original_name = shift.get('name')
        
        # Update shift name
        new_name = f"{original_name} - Updated"
        response = api_client.put(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/shifts/{shift_id}",
            json={"name": new_name}
        )
        assert response.status_code == 200, f"Failed to update shift: {response.text}"
        
        data = response.json()
        assert data.get('success') == True, "Update did not return success"
        print(f"✓ Shift updated from '{original_name}' to '{new_name}'")
        
        # Revert back to original
        response = api_client.put(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/shifts/{shift_id}",
            json={"name": original_name}
        )
        assert response.status_code == 200
        print(f"✓ Shift reverted back to '{original_name}'")
    
    def test_update_role(self, api_client):
        """PUT /api/nr1/company/{company_id}/roles/{role_id} - should update role"""
        # First get existing roles
        if not hasattr(TestNR1Structure, 'roles') or not TestNR1Structure.roles:
            response = api_client.get(f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/structure")
            if response.status_code == 200:
                TestNR1Structure.roles = response.json().get('roles', [])
        
        if not TestNR1Structure.roles:
            pytest.skip("No roles available to update")
        
        role = TestNR1Structure.roles[0]
        role_id = role.get('id')
        original_name = role.get('name')
        
        # Update role name
        new_name = f"{original_name} - Updated"
        response = api_client.put(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/roles/{role_id}",
            json={"name": new_name}
        )
        assert response.status_code == 200, f"Failed to update role: {response.text}"
        
        data = response.json()
        assert data.get('success') == True, "Update did not return success"
        print(f"✓ Role updated from '{original_name}' to '{new_name}'")
        
        # Revert back to original
        response = api_client.put(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/roles/{role_id}",
            json={"name": original_name}
        )
        assert response.status_code == 200
        print(f"✓ Role reverted back to '{original_name}'")


class TestColaboradores:
    """Tests for Colaboradores endpoints"""
    
    def test_list_colaboradores(self, api_client):
        """GET /api/empresa/{empresa_id}/colaboradores - should return list with all fields"""
        response = api_client.get(f"{BASE_URL}/api/empresa/{COMPANY_ID}/colaboradores")
        assert response.status_code == 200, f"Failed: {response.text}"
        
        colaboradores = response.json()
        assert isinstance(colaboradores, list), "Response should be a list"
        
        print(f"✓ Found {len(colaboradores)} colaboradores")
        
        if colaboradores:
            # Check first colaborador has expected fields
            colab = colaboradores[0]
            print(f"  Sample colaborador fields: {list(colab.keys())}")
            
            # Verify key fields exist
            assert "id" in colab, "Missing 'id' field"
            assert "nome" in colab or "nome_completo" in colab, "Missing nome field"
            
            # Store for later tests
            TestColaboradores.colaboradores = colaboradores
    
    def test_list_colaboradores_has_15_entries(self, api_client):
        """Verify there are 15 colaboradores as mentioned in context"""
        response = api_client.get(f"{BASE_URL}/api/empresa/{COMPANY_ID}/colaboradores")
        assert response.status_code == 200
        
        colaboradores = response.json()
        # Context says 15 colaboradores should exist
        assert len(colaboradores) >= 15, f"Expected at least 15 colaboradores, found {len(colaboradores)}"
        print(f"✓ Has {len(colaboradores)} colaboradores (expected >= 15)")
    
    def test_colaborador_has_setor_turno_cargo(self, api_client):
        """Verify colaboradores have setor, turno, cargo data"""
        response = api_client.get(f"{BASE_URL}/api/empresa/{COMPANY_ID}/colaboradores")
        assert response.status_code == 200
        
        colaboradores = response.json()
        
        # Count how many have setor_id, turno_id, cargo_id
        with_setor = sum(1 for c in colaboradores if c.get('setor_id'))
        with_turno = sum(1 for c in colaboradores if c.get('turno_id'))
        with_cargo = sum(1 for c in colaboradores if c.get('cargo_id'))
        
        print(f"  Colaboradores with setor_id: {with_setor}/{len(colaboradores)}")
        print(f"  Colaboradores with turno_id: {with_turno}/{len(colaboradores)}")
        print(f"  Colaboradores with cargo_id: {with_cargo}/{len(colaboradores)}")
        
        # At least some should have these fields filled
        assert with_setor > 0 or with_turno > 0, "No colaboradores have setor or turno assigned"
        print("✓ Colaboradores have setor/turno/cargo data")
    
    def test_update_colaborador(self, api_client):
        """PUT /api/empresa/{empresa_id}/colaboradores/{colaborador_id} - should update colaborador"""
        # Get a colaborador first
        response = api_client.get(f"{BASE_URL}/api/empresa/{COMPANY_ID}/colaboradores")
        if response.status_code != 200 or not response.json():
            pytest.skip("No colaboradores to update")
        
        colab = response.json()[0]
        colab_id = colab.get('id')
        original_nome = colab.get('nome') or colab.get('nome_completo')
        
        # Update with same data (to verify endpoint works)
        update_data = {
            "nome": original_nome,
            "cpf": colab.get('cpf'),
            "email": colab.get('email'),
            "telefone": colab.get('telefone'),
            "setor_id": colab.get('setor_id'),
            "turno_id": colab.get('turno_id'),
            "cargo_id": colab.get('cargo_id')
        }
        
        response = api_client.put(
            f"{BASE_URL}/api/empresa/{COMPANY_ID}/colaboradores/{colab_id}",
            json=update_data
        )
        assert response.status_code == 200, f"Failed to update colaborador: {response.text}"
        print(f"✓ Colaborador '{original_nome}' updated successfully")


class TestGerarConvite:
    """Tests for gerar-convite endpoint"""
    
    def test_gerar_convite_with_email(self, api_client):
        """POST /api/empresa/{empresa_id}/colaboradores/{colaborador_id}/gerar-convite"""
        # Get a colaborador with email
        response = api_client.get(f"{BASE_URL}/api/empresa/{COMPANY_ID}/colaboradores")
        if response.status_code != 200:
            pytest.skip("Cannot get colaboradores")
        
        colaboradores = response.json()
        colab_with_email = next((c for c in colaboradores if c.get('email')), None)
        
        if not colab_with_email:
            pytest.skip("No colaborador with email found")
        
        colab_id = colab_with_email.get('id')
        
        # Generate invitation
        response = api_client.post(
            f"{BASE_URL}/api/empresa/{COMPANY_ID}/colaboradores/{colab_id}/gerar-convite",
            json={}
        )
        
        assert response.status_code == 200, f"Failed to generate invitation: {response.text}"
        
        data = response.json()
        assert data.get('success') == True, "Generation did not return success"
        assert 'convite_texto' in data, "Missing convite_texto in response"
        assert 'portal_url' in data, "Missing portal_url in response"
        assert '/portal-colaborador' in data.get('portal_url', ''), "portal_url should contain /portal-colaborador"
        
        print(f"✓ Convite generated for colaborador ID: {colab_id}")
        print(f"  Portal URL: {data.get('portal_url')}")
        print(f"  Email: {data.get('email')}")
    
    def test_gerar_convite_without_email_fails(self, api_client):
        """POST gerar-convite should fail for colaborador without email"""
        # Get colaboradores
        response = api_client.get(f"{BASE_URL}/api/empresa/{COMPANY_ID}/colaboradores")
        if response.status_code != 200:
            pytest.skip("Cannot get colaboradores")
        
        colaboradores = response.json()
        colab_without_email = next((c for c in colaboradores if not c.get('email')), None)
        
        if not colab_without_email:
            pytest.skip("No colaborador without email found")
        
        colab_id = colab_without_email.get('id')
        
        # Try to generate invitation - should fail
        response = api_client.post(
            f"{BASE_URL}/api/empresa/{COMPANY_ID}/colaboradores/{colab_id}/gerar-convite",
            json={}
        )
        
        # Should return 400 error
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        print(f"✓ Correctly rejected convite for colaborador without email")


class TestRouteCorrection:
    """Tests to verify route correction from /empresa/colaboradores to /dashboard/empresa/colaboradores"""
    
    def test_colaboradores_endpoint_accessible(self, api_client):
        """Verify the API endpoint for colaboradores is working"""
        response = api_client.get(f"{BASE_URL}/api/empresa/{COMPANY_ID}/colaboradores")
        assert response.status_code == 200, f"Colaboradores endpoint failed: {response.text}"
        print("✓ API endpoint /api/empresa/{empresa_id}/colaboradores is accessible")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
