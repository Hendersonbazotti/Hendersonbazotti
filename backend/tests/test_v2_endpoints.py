"""
Test V2 Endpoints for Dr. Line NR-1 SOCIAL Platform
Tests: Checklists, Risk Sectors, SLA Report, Communications Log, Filters
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
TEST_EMAIL = "empresa@teste.com"
TEST_PASSWORD = "teste123"
TENANT_ID = "test-tenant-plataforma"


class TestAuthentication:
    """Test login and get token"""
    
    def test_login_empresa(self):
        """Test login with empresa@teste.com"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        print(f"Login response status: {response.status_code}")
        print(f"Login response: {response.json()}")
        
        assert response.status_code == 200
        data = response.json()
        # Note: API returns access_token, not token
        assert "access_token" in data or "token" in data
        return data.get("access_token") or data.get("token")


class TestV2ChecklistsTemplates:
    """Test V2 Checklists Templates endpoint"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        if response.status_code == 200:
            data = response.json()
            return data.get("access_token") or data.get("token")
        pytest.skip("Authentication failed")
    
    def test_get_checklist_templates(self, auth_token):
        """GET /api/v2/checklists/templates - should return 4 templates"""
        response = requests.get(
            f"{BASE_URL}/api/v2/checklists/templates",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        print(f"Templates response status: {response.status_code}")
        print(f"Templates response: {response.json()}")
        
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "success"
        assert "templates" in data
        templates = data["templates"]
        assert len(templates) == 4, f"Expected 4 templates, got {len(templates)}"
        
        # Verify template structure
        for template in templates:
            assert "id" in template
            assert "name" in template
            assert "description" in template
            assert "total_items" in template


class TestV2ChecklistsByTenant:
    """Test V2 Checklists by tenant endpoint"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        if response.status_code == 200:
            data = response.json()
            return data.get("access_token") or data.get("token")
        pytest.skip("Authentication failed")
    
    def test_get_checklists_by_tenant(self, auth_token):
        """GET /api/v2/checklists/{tenant_id}"""
        response = requests.get(
            f"{BASE_URL}/api/v2/checklists/{TENANT_ID}",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        print(f"Checklists by tenant response status: {response.status_code}")
        print(f"Checklists by tenant response: {response.json()}")
        
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "success"
        assert "checklists" in data


class TestV2RiskSectorsDashboard:
    """Test V2 Risk Sectors Dashboard endpoint"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        if response.status_code == 200:
            data = response.json()
            return data.get("access_token") or data.get("token")
        pytest.skip("Authentication failed")
    
    def test_get_risk_sectors_dashboard(self, auth_token):
        """GET /api/v2/risk/sectors/{tenant_id}"""
        response = requests.get(
            f"{BASE_URL}/api/v2/risk/sectors/{TENANT_ID}",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        print(f"Risk sectors response status: {response.status_code}")
        print(f"Risk sectors response: {response.json()}")
        
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "success"
        assert "sectors" in data
        assert "summary" in data


class TestV2ReportsFilters:
    """Test V2 Reports Filters endpoint"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        if response.status_code == 200:
            data = response.json()
            return data.get("access_token") or data.get("token")
        pytest.skip("Authentication failed")
    
    def test_get_available_filters(self, auth_token):
        """GET /api/v2/reports/filters/{tenant_id}"""
        response = requests.get(
            f"{BASE_URL}/api/v2/reports/filters/{TENANT_ID}",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        print(f"Filters response status: {response.status_code}")
        print(f"Filters response: {response.json()}")
        
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "success"
        assert "filters" in data
        
        filters = data["filters"]
        assert "sectors" in filters
        assert "shifts" in filters
        assert "units" in filters
        assert "roles" in filters


class TestV2SLAReport:
    """Test V2 SLA Report endpoint"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        if response.status_code == 200:
            data = response.json()
            return data.get("access_token") or data.get("token")
        pytest.skip("Authentication failed")
    
    def test_get_sla_report(self, auth_token):
        """GET /api/v2/complaints/sla-report/{tenant_id}"""
        response = requests.get(
            f"{BASE_URL}/api/v2/complaints/sla-report/{TENANT_ID}",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        print(f"SLA report response status: {response.status_code}")
        print(f"SLA report response: {response.json()}")
        
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "success"
        assert "report" in data
        assert "sla_config" in data
        
        report = data["report"]
        assert "total" in report
        assert "on_time" in report
        assert "breached" in report
        assert "by_urgency" in report


class TestV2CommunicationsLog:
    """Test V2 Communications Log endpoint"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        if response.status_code == 200:
            data = response.json()
            return data.get("access_token") or data.get("token")
        pytest.skip("Authentication failed")
    
    def test_get_communications_log(self, auth_token):
        """GET /api/v2/communications/{tenant_id}"""
        response = requests.get(
            f"{BASE_URL}/api/v2/communications/{TENANT_ID}",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        print(f"Communications log response status: {response.status_code}")
        print(f"Communications log response: {response.json()}")
        
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "success"
        assert "communications" in data


class TestV2EndpointsWithoutAuth:
    """Test V2 endpoints require authentication"""
    
    def test_templates_requires_auth(self):
        """Templates endpoint should require auth"""
        response = requests.get(f"{BASE_URL}/api/v2/checklists/templates")
        print(f"Templates without auth: {response.status_code}")
        assert response.status_code in [401, 403]
    
    def test_risk_sectors_requires_auth(self):
        """Risk sectors endpoint should require auth"""
        response = requests.get(f"{BASE_URL}/api/v2/risk/sectors/{TENANT_ID}")
        print(f"Risk sectors without auth: {response.status_code}")
        assert response.status_code in [401, 403]
    
    def test_sla_report_requires_auth(self):
        """SLA report endpoint should require auth"""
        response = requests.get(f"{BASE_URL}/api/v2/complaints/sla-report/{TENANT_ID}")
        print(f"SLA report without auth: {response.status_code}")
        assert response.status_code in [401, 403]


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
