"""
TAREFA 6 - Kits e Contratos Digitais
Tests for materials library, kits, and digital contracts
"""
import pytest
import requests
import os
import io

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_CREDS = {"email": "admin@nr.social.br", "password": "admin123"}
REP_CREDS = {"email": "rep@nr.social.br", "password": "rep123"}
CONT_CREDS = {"email": "contab1@example.com", "password": "cont123"}


@pytest.fixture(scope="module")
def admin_token():
    """Get admin authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json=ADMIN_CREDS)
    if response.status_code == 200:
        return response.json()["access_token"]
    pytest.skip("Admin login failed")


@pytest.fixture(scope="module")
def rep_token():
    """Get representante authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json=REP_CREDS)
    if response.status_code == 200:
        return response.json()["access_token"]
    pytest.skip("Representante login failed")


@pytest.fixture(scope="module")
def cont_token():
    """Get contabilidade authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json=CONT_CREDS)
    if response.status_code == 200:
        return response.json()["access_token"]
    pytest.skip("Contabilidade login failed")


def auth_headers(token):
    return {"Authorization": f"Bearer {token}"}


class TestMaterialsUpload:
    """Test material upload functionality (Admin only)"""
    
    def test_upload_material_as_admin(self, admin_token):
        """Admin can upload a material"""
        # Create a test file
        test_content = b"Test PDF content for TAREFA 6"
        files = {
            'file': ('TEST_material.pdf', io.BytesIO(test_content), 'application/pdf')
        }
        data = {
            'title': 'TEST_Material_Tarefa6',
            'description': 'Test material for TAREFA 6',
            'category': 'kit_contabilidade',
            'tags': 'test, tarefa6'
        }
        
        response = requests.post(
            f"{BASE_URL}/api/materials/upload",
            files=files,
            data=data,
            headers=auth_headers(admin_token)
        )
        
        assert response.status_code == 200, f"Upload failed: {response.text}"
        result = response.json()
        assert "material" in result
        # Title should be either the provided title or the filename
        assert result["material"]["title"] in ["TEST_Material_Tarefa6", "TEST_material.pdf"]
        assert result["material"]["category"] == "kit_contabilidade"
        
        # Store material ID for cleanup
        TestMaterialsUpload.test_material_id = result["material"]["id"]
        print(f"✅ Material uploaded successfully: {result['material']['id']}")
    
    def test_upload_material_forbidden_for_non_admin(self, rep_token):
        """Non-admin users cannot upload materials"""
        test_content = b"Test content"
        files = {
            'file': ('test.pdf', io.BytesIO(test_content), 'application/pdf')
        }
        data = {'title': 'Test', 'category': 'geral'}
        
        response = requests.post(
            f"{BASE_URL}/api/materials/upload",
            files=files,
            data=data,
            headers=auth_headers(rep_token)
        )
        
        assert response.status_code == 403
        print("✅ Non-admin upload correctly forbidden")
    
    def test_upload_invalid_file_type(self, admin_token):
        """Invalid file types are rejected"""
        test_content = b"Test content"
        files = {
            'file': ('test.exe', io.BytesIO(test_content), 'application/octet-stream')
        }
        data = {'title': 'Test', 'category': 'geral'}
        
        response = requests.post(
            f"{BASE_URL}/api/materials/upload",
            files=files,
            data=data,
            headers=auth_headers(admin_token)
        )
        
        assert response.status_code == 400
        print("✅ Invalid file type correctly rejected")


class TestMaterialsAdmin:
    """Test admin materials listing"""
    
    def test_list_all_materials_admin(self, admin_token):
        """Admin can list all materials with stats"""
        response = requests.get(
            f"{BASE_URL}/api/materials/admin",
            headers=auth_headers(admin_token)
        )
        
        assert response.status_code == 200
        result = response.json()
        assert "materials" in result
        assert "stats" in result
        assert "total" in result["stats"]
        assert "by_category" in result["stats"]
        print(f"✅ Admin materials list: {result['stats']['total']} materials")
    
    def test_list_materials_forbidden_for_non_admin(self, rep_token):
        """Non-admin cannot access admin materials list"""
        response = requests.get(
            f"{BASE_URL}/api/materials/admin",
            headers=auth_headers(rep_token)
        )
        
        assert response.status_code == 403
        print("✅ Admin materials list correctly forbidden for non-admin")


class TestMaterialsFiltered:
    """Test filtered materials listing by role"""
    
    def test_list_materials_as_contabilidade(self, cont_token):
        """Contabilidade sees kit_contabilidade and geral materials"""
        response = requests.get(
            f"{BASE_URL}/api/materials",
            headers=auth_headers(cont_token)
        )
        
        assert response.status_code == 200
        materials = response.json()
        assert isinstance(materials, list)
        
        # Verify categories are filtered
        for m in materials:
            assert m["category"] in ["kit_contabilidade", "geral"], f"Unexpected category: {m['category']}"
        print(f"✅ Contabilidade materials filtered correctly: {len(materials)} materials")
    
    def test_list_materials_as_representante(self, rep_token):
        """Representante sees kit_representante and geral materials"""
        response = requests.get(
            f"{BASE_URL}/api/materials",
            headers=auth_headers(rep_token)
        )
        
        assert response.status_code == 200
        materials = response.json()
        assert isinstance(materials, list)
        
        for m in materials:
            assert m["category"] in ["kit_representante", "geral"], f"Unexpected category: {m['category']}"
        print(f"✅ Representante materials filtered correctly: {len(materials)} materials")


class TestMaterialsUpdate:
    """Test material update functionality"""
    
    def test_update_material_as_admin(self, admin_token):
        """Admin can update material metadata"""
        # First get a material ID
        response = requests.get(
            f"{BASE_URL}/api/materials/admin",
            headers=auth_headers(admin_token)
        )
        materials = response.json().get("materials", [])
        
        if not materials:
            pytest.skip("No materials to update")
        
        material_id = materials[0]["id"]
        
        # Update the material
        response = requests.put(
            f"{BASE_URL}/api/materials/{material_id}",
            params={
                "title": "Updated Title",
                "description": "Updated description"
            },
            headers=auth_headers(admin_token)
        )
        
        assert response.status_code == 200
        result = response.json()
        assert "updated_fields" in result
        print(f"✅ Material updated: {result['updated_fields']}")


class TestMaterialsDownload:
    """Test material download functionality"""
    
    def test_download_material_as_admin(self, admin_token):
        """Admin can download any material"""
        # Get a material ID
        response = requests.get(
            f"{BASE_URL}/api/materials/admin",
            headers=auth_headers(admin_token)
        )
        materials = response.json().get("materials", [])
        
        if not materials:
            pytest.skip("No materials to download")
        
        material_id = materials[0]["id"]
        
        response = requests.get(
            f"{BASE_URL}/api/materials/download/{material_id}",
            headers=auth_headers(admin_token)
        )
        
        assert response.status_code == 200
        print(f"✅ Admin download successful for material {material_id}")


class TestKitContabilidade:
    """Test kit contabilidade endpoint"""
    
    def test_get_kit_contabilidade(self, cont_token):
        """Contabilidade can access their kit"""
        response = requests.get(
            f"{BASE_URL}/api/kit/contabilidade",
            headers=auth_headers(cont_token)
        )
        
        assert response.status_code == 200
        result = response.json()
        
        assert "materials" in result
        assert "indicator_link" in result
        assert "kit_info" in result
        assert result["kit_info"]["title"] == "Kit do Parceiro Contabilidade"
        
        print(f"✅ Kit contabilidade: {len(result['materials'])} materials, link: {result['indicator_link']}")
    
    def test_kit_contabilidade_forbidden_for_representante(self, rep_token):
        """Representante cannot access contabilidade kit"""
        response = requests.get(
            f"{BASE_URL}/api/kit/contabilidade",
            headers=auth_headers(rep_token)
        )
        
        assert response.status_code == 403
        print("✅ Kit contabilidade correctly forbidden for representante")


class TestKitRepresentante:
    """Test kit representante endpoint"""
    
    def test_get_kit_representante(self, rep_token):
        """Representante can access their kit"""
        response = requests.get(
            f"{BASE_URL}/api/kit/representante",
            headers=auth_headers(rep_token)
        )
        
        assert response.status_code == 200
        result = response.json()
        
        assert "materials" in result
        assert "indicator_link" in result
        assert "kit_info" in result
        assert result["kit_info"]["title"] == "Kit do Representante Comercial"
        
        print(f"✅ Kit representante: {len(result['materials'])} materials, link: {result['indicator_link']}")
    
    def test_kit_representante_forbidden_for_contabilidade(self, cont_token):
        """Contabilidade cannot access representante kit"""
        response = requests.get(
            f"{BASE_URL}/api/kit/representante",
            headers=auth_headers(cont_token)
        )
        
        assert response.status_code == 403
        print("✅ Kit representante correctly forbidden for contabilidade")


class TestContractsText:
    """Test contract text retrieval"""
    
    def test_get_contract_contabilidade(self):
        """Get contabilidade contract text (public endpoint)"""
        response = requests.get(f"{BASE_URL}/api/contracts/contrato_contabilidade")
        
        assert response.status_code == 200
        result = response.json()
        
        assert "title" in result
        assert "version" in result
        assert "content" in result
        assert "CONTRATO DE PARCERIA" in result["content"]
        
        print(f"✅ Contract contabilidade: {result['title']} v{result['version']}")
    
    def test_get_contract_representante(self):
        """Get representante contract text"""
        response = requests.get(f"{BASE_URL}/api/contracts/contrato_representante")
        
        assert response.status_code == 200
        result = response.json()
        
        assert "title" in result
        assert "REPRESENTAÇÃO COMERCIAL" in result["content"]
        
        print(f"✅ Contract representante: {result['title']}")
    
    def test_get_contract_empresa(self):
        """Get empresa contract text"""
        response = requests.get(f"{BASE_URL}/api/contracts/contrato_empresa")
        
        assert response.status_code == 200
        result = response.json()
        
        assert "title" in result
        assert "TERMOS DE USO" in result["content"]
        
        print(f"✅ Contract empresa: {result['title']}")
    
    def test_get_invalid_contract_type(self):
        """Invalid contract type returns 404"""
        response = requests.get(f"{BASE_URL}/api/contracts/invalid_type")
        
        assert response.status_code == 404
        print("✅ Invalid contract type correctly returns 404")


class TestContractStatus:
    """Test contract status endpoint"""
    
    def test_contract_status_contabilidade(self, cont_token):
        """Check contract status for contabilidade"""
        response = requests.get(
            f"{BASE_URL}/api/contracts/status/me",
            headers=auth_headers(cont_token)
        )
        
        assert response.status_code == 200
        result = response.json()
        
        assert "contract_required" in result
        assert "contract_signed" in result
        assert result["contract_type"] == "contrato_contabilidade"
        
        print(f"✅ Contract status contabilidade: signed={result['contract_signed']}")
    
    def test_contract_status_representante(self, rep_token):
        """Check contract status for representante"""
        response = requests.get(
            f"{BASE_URL}/api/contracts/status/me",
            headers=auth_headers(rep_token)
        )
        
        assert response.status_code == 200
        result = response.json()
        
        assert "contract_required" in result
        assert "contract_signed" in result
        assert result["contract_type"] == "contrato_representante"
        
        print(f"✅ Contract status representante: signed={result['contract_signed']}")


class TestContractSignature:
    """Test contract signing functionality"""
    
    def test_sign_contract_validation_errors(self, rep_token):
        """Contract signing validates required fields"""
        # Test missing name
        response = requests.post(
            f"{BASE_URL}/api/contracts/sign/contrato_representante",
            json={
                "signer_name": "AB",  # Too short
                "signer_document": "12345678901",
                "terms_accepted": True,
                "privacy_accepted": True
            },
            headers=auth_headers(rep_token)
        )
        
        assert response.status_code == 400
        print("✅ Short name correctly rejected")
        
        # Test missing document
        response = requests.post(
            f"{BASE_URL}/api/contracts/sign/contrato_representante",
            json={
                "signer_name": "Test User",
                "signer_document": "123",  # Too short
                "terms_accepted": True,
                "privacy_accepted": True
            },
            headers=auth_headers(rep_token)
        )
        
        assert response.status_code == 400
        print("✅ Short document correctly rejected")
        
        # Test terms not accepted
        response = requests.post(
            f"{BASE_URL}/api/contracts/sign/contrato_representante",
            json={
                "signer_name": "Test User",
                "signer_document": "12345678901",
                "terms_accepted": False,
                "privacy_accepted": True
            },
            headers=auth_headers(rep_token)
        )
        
        assert response.status_code == 400
        print("✅ Terms not accepted correctly rejected")
    
    def test_sign_invalid_contract_type(self, rep_token):
        """Invalid contract type returns error"""
        response = requests.post(
            f"{BASE_URL}/api/contracts/sign/invalid_type",
            json={
                "signer_name": "Test User",
                "signer_document": "12345678901",
                "terms_accepted": True,
                "privacy_accepted": True
            },
            headers=auth_headers(rep_token)
        )
        
        assert response.status_code == 400
        print("✅ Invalid contract type correctly rejected")


class TestContractSignatures:
    """Test contract signatures listing (Admin)"""
    
    def test_list_signatures_admin(self, admin_token):
        """Admin can list all contract signatures"""
        response = requests.get(
            f"{BASE_URL}/api/contracts/signatures",
            headers=auth_headers(admin_token)
        )
        
        assert response.status_code == 200
        result = response.json()
        
        assert "signatures" in result
        assert "stats" in result
        assert "total" in result["stats"]
        assert "by_type" in result["stats"]
        
        print(f"✅ Contract signatures: {result['stats']['total']} total")
        print(f"   - Contabilidade: {result['stats']['by_type'].get('contrato_contabilidade', 0)}")
        print(f"   - Representante: {result['stats']['by_type'].get('contrato_representante', 0)}")
        print(f"   - Empresa: {result['stats']['by_type'].get('contrato_empresa', 0)}")
    
    def test_list_signatures_filtered(self, admin_token):
        """Admin can filter signatures by type"""
        response = requests.get(
            f"{BASE_URL}/api/contracts/signatures",
            params={"contract_type": "contrato_contabilidade"},
            headers=auth_headers(admin_token)
        )
        
        assert response.status_code == 200
        result = response.json()
        
        for sig in result["signatures"]:
            assert sig["contract_type"] == "contrato_contabilidade"
        
        print(f"✅ Filtered signatures: {len(result['signatures'])} contabilidade contracts")
    
    def test_list_signatures_forbidden_for_non_admin(self, rep_token):
        """Non-admin cannot list signatures"""
        response = requests.get(
            f"{BASE_URL}/api/contracts/signatures",
            headers=auth_headers(rep_token)
        )
        
        assert response.status_code == 403
        print("✅ Signatures list correctly forbidden for non-admin")


class TestMaterialsDelete:
    """Test material deletion (cleanup)"""
    
    def test_delete_test_materials(self, admin_token):
        """Clean up test materials"""
        # Get all materials
        response = requests.get(
            f"{BASE_URL}/api/materials/admin",
            headers=auth_headers(admin_token)
        )
        materials = response.json().get("materials", [])
        
        # Delete TEST_ prefixed materials
        deleted_count = 0
        for m in materials:
            if m["title"].startswith("TEST_"):
                del_response = requests.delete(
                    f"{BASE_URL}/api/materials/{m['id']}",
                    headers=auth_headers(admin_token)
                )
                if del_response.status_code == 200:
                    deleted_count += 1
        
        print(f"✅ Cleaned up {deleted_count} test materials")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
