"""
Test suite for Canal de Denúncias (Whistleblower Channel)
Tests: complaint creation, tracking, ouvidoria dashboard, stats
"""
import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://admin-panel-refactor-5.preview.emergentagent.com').rstrip('/')

# Test credentials
OUVIDORIA_EMAIL = "ouvidoria@drline.com.br"
OUVIDORIA_PASSWORD = "ouvidoria123"
TENANT_ID = "3430687c-748a-42cc-8d5e-20c5876e5bbc"
EXISTING_PROTOCOL = "DL-2026-000004"
EXISTING_PASSWORD = "FNA7PUJ46J"


class TestComplaintsPublicEndpoints:
    """Test public endpoints for complaints (no auth required)"""
    
    def test_tenant_info_returns_company_data(self):
        """API /api/complaints/tenant-info/{tenant_id} returns tenant data"""
        response = requests.get(f"{BASE_URL}/api/complaints/tenant-info/{TENANT_ID}")
        assert response.status_code == 200
        
        data = response.json()
        assert "id" in data
        assert "name" in data
        assert "has_complaints_enabled" in data
        assert data["id"] == TENANT_ID
        assert isinstance(data["name"], str)
        assert len(data["name"]) > 0
        print(f"✅ Tenant info: {data['name']}")
    
    def test_tenant_info_invalid_tenant_returns_404(self):
        """Invalid tenant_id returns 404"""
        response = requests.get(f"{BASE_URL}/api/complaints/tenant-info/invalid-tenant-id")
        assert response.status_code == 404
        print("✅ Invalid tenant returns 404")
    
    def test_create_anonymous_complaint_success(self):
        """Create anonymous complaint generates protocol and password"""
        payload = {
            "complaint_type": "anonimo",
            "category": "outros",
            "sector": "Test Sector",
            "description": "Esta é uma denúncia de teste automatizado para verificar o funcionamento do sistema de canal de denúncias. O sistema deve gerar um protocolo e senha.",
            "urgency": "baixa",
            "declaration_accepted": True
        }
        
        response = requests.post(
            f"{BASE_URL}/api/complaints/create?tenant_id={TENANT_ID}",
            json=payload
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] == True
        assert "protocol" in data
        assert "tracking_password" in data
        assert data["protocol"].startswith("DL-2026-")
        assert len(data["tracking_password"]) == 10
        print(f"✅ Created complaint: {data['protocol']}")
        
        # Store for later tests
        self.__class__.created_protocol = data["protocol"]
        self.__class__.created_password = data["tracking_password"]
    
    def test_create_complaint_requires_tenant_id(self):
        """Create complaint without tenant_id returns 400"""
        payload = {
            "complaint_type": "anonimo",
            "category": "outros",
            "sector": "Test",
            "description": "Test description that is long enough to pass validation check for minimum characters",
            "urgency": "baixa",
            "declaration_accepted": True
        }
        
        response = requests.post(f"{BASE_URL}/api/complaints/create", json=payload)
        assert response.status_code == 400
        print("✅ Missing tenant_id returns 400")
    
    def test_create_complaint_requires_declaration(self):
        """Create complaint without declaration returns 400"""
        payload = {
            "complaint_type": "anonimo",
            "category": "outros",
            "sector": "Test",
            "description": "Test description that is long enough to pass validation check for minimum characters",
            "urgency": "baixa",
            "declaration_accepted": False
        }
        
        response = requests.post(
            f"{BASE_URL}/api/complaints/create?tenant_id={TENANT_ID}",
            json=payload
        )
        assert response.status_code == 400
        print("✅ Missing declaration returns 400")
    
    def test_create_complaint_requires_min_description(self):
        """Create complaint with short description returns 400"""
        payload = {
            "complaint_type": "anonimo",
            "category": "outros",
            "sector": "Test",
            "description": "Too short",
            "urgency": "baixa",
            "declaration_accepted": True
        }
        
        response = requests.post(
            f"{BASE_URL}/api/complaints/create?tenant_id={TENANT_ID}",
            json=payload
        )
        assert response.status_code == 400
        print("✅ Short description returns 400")
    
    def test_track_complaint_with_valid_credentials(self):
        """Track complaint with valid protocol and password"""
        response = requests.post(
            f"{BASE_URL}/api/complaints/track?protocol={EXISTING_PROTOCOL}&password={EXISTING_PASSWORD}"
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["protocol"] == EXISTING_PROTOCOL
        assert "status" in data
        assert "status_label" in data
        assert "category" in data
        assert "category_label" in data
        assert "urgency" in data
        assert "created_at" in data
        assert "messages" in data
        assert "can_add_supplement" in data
        print(f"✅ Tracked complaint: status={data['status_label']}")
    
    def test_track_complaint_invalid_protocol_returns_404(self):
        """Track with invalid protocol returns 404"""
        response = requests.post(
            f"{BASE_URL}/api/complaints/track?protocol=INVALID-PROTOCOL&password=ANYPASSWORD"
        )
        assert response.status_code == 404
        print("✅ Invalid protocol returns 404")
    
    def test_track_complaint_invalid_password_returns_401(self):
        """Track with invalid password returns 401"""
        response = requests.post(
            f"{BASE_URL}/api/complaints/track?protocol={EXISTING_PROTOCOL}&password=WRONGPASSWORD"
        )
        assert response.status_code == 401
        print("✅ Invalid password returns 401")


class TestOuvidoriaEndpoints:
    """Test ouvidoria (ombudsman) endpoints - requires authentication"""
    
    @pytest.fixture(autouse=True)
    def setup_auth(self):
        """Get auth token for ouvidoria user"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": OUVIDORIA_EMAIL, "password": OUVIDORIA_PASSWORD}
        )
        if response.status_code != 200:
            pytest.skip("Ouvidoria login failed - skipping authenticated tests")
        
        data = response.json()
        self.token = data["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        self.user = data["user"]
        print(f"✅ Logged in as ouvidoria: {self.user['email']}")
    
    def test_ouvidoria_stats_returns_statistics(self):
        """API /api/ouvidoria/stats returns complaint statistics"""
        response = requests.get(f"{BASE_URL}/api/ouvidoria/stats", headers=self.headers)
        assert response.status_code == 200
        
        data = response.json()
        assert "total" in data
        assert "by_status" in data
        assert "by_category" in data
        assert "by_urgency" in data
        assert "recent_count" in data
        assert isinstance(data["total"], int)
        assert data["total"] >= 0
        print(f"✅ Stats: total={data['total']}, recent={data['recent_count']}")
    
    def test_ouvidoria_complaints_list(self):
        """API /api/ouvidoria/complaints lists complaints for tenant"""
        response = requests.get(f"{BASE_URL}/api/ouvidoria/complaints", headers=self.headers)
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
        
        if len(data) > 0:
            complaint = data[0]
            assert "id" in complaint
            assert "protocol" in complaint
            assert "complaint_type" in complaint
            assert "category" in complaint
            assert "category_label" in complaint
            assert "sector" in complaint
            assert "urgency" in complaint
            assert "status" in complaint
            assert "status_label" in complaint
            assert "created_at" in complaint
            print(f"✅ Listed {len(data)} complaints")
        else:
            print("✅ No complaints found (empty list)")
    
    def test_ouvidoria_complaints_filter_by_status(self):
        """Filter complaints by status"""
        response = requests.get(
            f"{BASE_URL}/api/ouvidoria/complaints?status=recebida",
            headers=self.headers
        )
        assert response.status_code == 200
        
        data = response.json()
        for complaint in data:
            assert complaint["status"] == "recebida"
        print(f"✅ Filtered by status: {len(data)} complaints")
    
    def test_ouvidoria_complaint_detail(self):
        """Get complaint detail by ID"""
        # First get list to get an ID
        list_response = requests.get(f"{BASE_URL}/api/ouvidoria/complaints", headers=self.headers)
        complaints = list_response.json()
        
        if len(complaints) == 0:
            pytest.skip("No complaints to test detail view")
        
        complaint_id = complaints[0]["id"]
        response = requests.get(
            f"{BASE_URL}/api/ouvidoria/complaints/{complaint_id}",
            headers=self.headers
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["id"] == complaint_id
        assert "protocol" in data
        assert "description" in data
        assert "sector" in data
        assert "messages" in data
        assert "audit_log" in data
        print(f"✅ Got detail for {data['protocol']}")
    
    def test_ouvidoria_update_status(self):
        """Update complaint status"""
        # Get a complaint
        list_response = requests.get(f"{BASE_URL}/api/ouvidoria/complaints", headers=self.headers)
        complaints = list_response.json()
        
        if len(complaints) == 0:
            pytest.skip("No complaints to test status update")
        
        complaint_id = complaints[0]["id"]
        
        # Update status
        response = requests.put(
            f"{BASE_URL}/api/ouvidoria/complaints/{complaint_id}/status",
            headers=self.headers,
            json={"status": "em_analise", "note": "Teste automatizado"}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] == True
        print(f"✅ Updated status to em_analise")
        
        # Verify update
        detail_response = requests.get(
            f"{BASE_URL}/api/ouvidoria/complaints/{complaint_id}",
            headers=self.headers
        )
        detail = detail_response.json()
        assert detail["status"] == "em_analise"
        print("✅ Status update verified")
    
    def test_ouvidoria_add_message(self):
        """Add message to complaint"""
        # Get a complaint
        list_response = requests.get(f"{BASE_URL}/api/ouvidoria/complaints", headers=self.headers)
        complaints = list_response.json()
        
        if len(complaints) == 0:
            pytest.skip("No complaints to test message")
        
        complaint_id = complaints[0]["id"]
        
        # Add message
        response = requests.post(
            f"{BASE_URL}/api/ouvidoria/complaints/{complaint_id}/message",
            headers=self.headers,
            json={"content": "Mensagem de teste automatizado", "is_internal": False}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] == True
        print("✅ Added message to complaint")
    
    def test_ouvidoria_add_internal_note(self):
        """Add internal note to complaint"""
        # Get a complaint
        list_response = requests.get(f"{BASE_URL}/api/ouvidoria/complaints", headers=self.headers)
        complaints = list_response.json()
        
        if len(complaints) == 0:
            pytest.skip("No complaints to test internal note")
        
        complaint_id = complaints[0]["id"]
        
        # Add internal note
        response = requests.post(
            f"{BASE_URL}/api/ouvidoria/complaints/{complaint_id}/message",
            headers=self.headers,
            json={"content": "Nota interna de teste", "is_internal": True}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] == True
        print("✅ Added internal note to complaint")
    
    def test_ouvidoria_requires_auth(self):
        """Ouvidoria endpoints require authentication"""
        response = requests.get(f"{BASE_URL}/api/ouvidoria/stats")
        assert response.status_code in [401, 403]
        print("✅ Ouvidoria endpoints require auth")


class TestComplaintSupplement:
    """Test adding supplements to complaints"""
    
    def test_add_supplement_to_complaint(self):
        """Add supplement to existing complaint"""
        response = requests.post(
            f"{BASE_URL}/api/complaints/supplement?protocol={EXISTING_PROTOCOL}&password={EXISTING_PASSWORD}",
            json={"content": "Informação adicional de teste automatizado"}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] == True
        print("✅ Added supplement to complaint")
    
    def test_supplement_invalid_credentials_returns_error(self):
        """Supplement with invalid credentials returns error"""
        response = requests.post(
            f"{BASE_URL}/api/complaints/supplement?protocol={EXISTING_PROTOCOL}&password=WRONGPASSWORD",
            json={"content": "Test"}
        )
        assert response.status_code == 401
        print("✅ Invalid credentials returns 401")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
