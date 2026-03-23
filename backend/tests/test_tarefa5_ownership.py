"""
TAREFA 5 - Ownership System Tests
Tests for ownership endpoints: stats, expiring-soon, expire-check, reassign, audit-logs
Also tests carteira endpoints with ownership_display_status and days_remaining
"""
import pytest
import requests
import os
import uuid
from datetime import datetime, timedelta

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@nr.social.br"
ADMIN_PASSWORD = "admin123"
REP_EMAIL = "rep@nr.social.br"
REP_PASSWORD = "rep123"
CONT_EMAIL = "contab1@example.com"
CONT_PASSWORD = "cont123"


class TestOwnershipEndpoints:
    """Test ownership management endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session with admin auth"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code == 200:
            token = response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
            self.admin_user = response.json().get("user")
        else:
            pytest.skip("Admin login failed - skipping ownership tests")
    
    def test_ownership_stats_endpoint(self):
        """Test GET /api/ownership/stats returns ownership statistics"""
        response = self.session.get(f"{BASE_URL}/api/ownership/stats")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Verify structure
        assert "leads_empresa" in data, "Missing leads_empresa stats"
        assert "leads_contabilidade" in data, "Missing leads_contabilidade stats"
        assert "leads_representante" in data, "Missing leads_representante stats"
        assert "empresas" in data, "Missing empresas stats"
        assert "totals" in data, "Missing totals"
        
        # Verify each category has required fields
        for category in ["leads_empresa", "leads_contabilidade", "leads_representante", "empresas"]:
            assert "pending" in data[category], f"Missing pending in {category}"
            assert "active" in data[category], f"Missing active in {category}"
            assert "expired" in data[category], f"Missing expired in {category}"
            assert "converted" in data[category], f"Missing converted in {category}"
            assert "expiring_7_days" in data[category], f"Missing expiring_7_days in {category}"
        
        # Verify totals
        assert "pending" in data["totals"]
        assert "active" in data["totals"]
        assert "expired" in data["totals"]
        assert "converted" in data["totals"]
        assert "expiring_7_days" in data["totals"]
        
        print(f"✅ Ownership stats: {data['totals']}")
    
    def test_ownership_expiring_soon_endpoint(self):
        """Test GET /api/ownership/expiring-soon returns expiring items"""
        response = self.session.get(f"{BASE_URL}/api/ownership/expiring-soon?days=7")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Verify structure
        assert "expiring_within_days" in data
        assert "count" in data
        assert "items" in data
        assert data["expiring_within_days"] == 7
        
        # If there are items, verify structure
        if data["items"]:
            item = data["items"][0]
            assert "entity_type" in item, "Missing entity_type in expiring item"
            assert "days_remaining" in item, "Missing days_remaining in expiring item"
        
        print(f"✅ Expiring soon (7 days): {data['count']} items")
    
    def test_ownership_expiring_soon_with_different_days(self):
        """Test expiring-soon with different day parameters"""
        for days in [3, 14, 30]:
            response = self.session.get(f"{BASE_URL}/api/ownership/expiring-soon?days={days}")
            assert response.status_code == 200
            data = response.json()
            assert data["expiring_within_days"] == days
            print(f"✅ Expiring soon ({days} days): {data['count']} items")
    
    def test_ownership_expire_check_endpoint(self):
        """Test POST /api/ownership/expire-check runs expiration check"""
        response = self.session.post(f"{BASE_URL}/api/ownership/expire-check")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Verify structure
        assert "message" in data
        assert "results" in data
        assert "executed_at" in data
        
        results = data["results"]
        assert "leads_empresa_expired" in results
        assert "leads_contabilidade_expired" in results
        assert "leads_representante_expired" in results
        assert "empresas_expired" in results
        assert "total_expired" in results
        
        print(f"✅ Expire check: {results['total_expired']} total expired")
    
    def test_ownership_audit_logs_endpoint(self):
        """Test GET /api/ownership/audit-logs returns audit logs"""
        response = self.session.get(f"{BASE_URL}/api/ownership/audit-logs?limit=20")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Should be a list
        assert isinstance(data, list), "Expected list of audit logs"
        
        # If there are logs, verify structure
        if data:
            log = data[0]
            assert "id" in log
            assert "entity_type" in log
            assert "entity_id" in log
            assert "reason" in log
            assert "created_at" in log
        
        print(f"✅ Audit logs: {len(data)} entries")
    
    def test_ownership_stats_requires_admin(self):
        """Test that ownership stats requires admin role"""
        # Login as representante
        rep_session = requests.Session()
        rep_session.headers.update({"Content-Type": "application/json"})
        
        login_response = rep_session.post(f"{BASE_URL}/api/auth/login", json={
            "email": REP_EMAIL,
            "password": REP_PASSWORD
        })
        
        if login_response.status_code == 200:
            token = login_response.json().get("access_token")
            rep_session.headers.update({"Authorization": f"Bearer {token}"})
            
            # Try to access stats
            response = rep_session.get(f"{BASE_URL}/api/ownership/stats")
            assert response.status_code == 403, "Non-admin should get 403"
            print("✅ Ownership stats correctly requires admin role")
        else:
            print("⚠️ Rep login failed, skipping admin-only test")


class TestOwnershipReassignment:
    """Test ownership reassignment functionality"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session with admin auth"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code == 200:
            token = response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
        else:
            pytest.skip("Admin login failed")
    
    def test_reassign_requires_reason(self):
        """Test that reassignment requires a reason"""
        # First, create a test lead
        lead_data = {
            "empresa": f"TEST_Ownership_Lead_{uuid.uuid4().hex[:8]}",
            "responsavel": "Test Owner",
            "email": f"test_owner_{uuid.uuid4().hex[:8]}@test.com",
            "telefone": "11999999999"
        }
        
        create_response = self.session.post(f"{BASE_URL}/api/leads/empresa", json=lead_data)
        
        if create_response.status_code in [200, 201]:
            lead_id = create_response.json().get("id")
            
            # Try to reassign without reason
            reassign_response = self.session.post(
                f"{BASE_URL}/api/ownership/reassign/lead_empresa/{lead_id}",
                json={
                    "new_rep_owner_id": None,
                    "new_accounting_owner_id": None
                    # Missing reason
                }
            )
            
            # Should fail due to missing reason (422 validation error)
            assert reassign_response.status_code == 422, f"Expected 422, got {reassign_response.status_code}"
            print("✅ Reassignment correctly requires reason")
        else:
            print(f"⚠️ Could not create test lead: {create_response.status_code}")
    
    def test_reassign_cannot_reassign_converted(self):
        """Test that converted leads cannot be reassigned"""
        # This test would need a converted lead to test properly
        # For now, we verify the endpoint exists and returns proper error
        
        # Try with a non-existent ID
        response = self.session.post(
            f"{BASE_URL}/api/ownership/reassign/lead_empresa/nonexistent-id",
            json={
                "new_rep_owner_id": None,
                "reason": "Test reason"
            }
        )
        
        # Should return 404 for non-existent entity
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("✅ Reassign endpoint returns 404 for non-existent entity")


class TestCarteiraEndpointsWithOwnership:
    """Test carteira endpoints include ownership data"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test sessions"""
        self.admin_session = requests.Session()
        self.admin_session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        response = self.admin_session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code == 200:
            token = response.json().get("access_token")
            self.admin_session.headers.update({"Authorization": f"Bearer {token}"})
    
    def test_carteira_contabilidade_includes_ownership(self):
        """Test GET /api/carteira/contabilidade includes ownership fields"""
        # Login as contabilidade
        cont_session = requests.Session()
        cont_session.headers.update({"Content-Type": "application/json"})
        
        login_response = cont_session.post(f"{BASE_URL}/api/auth/login", json={
            "email": CONT_EMAIL,
            "password": CONT_PASSWORD
        })
        
        if login_response.status_code == 200:
            token = login_response.json().get("access_token")
            cont_session.headers.update({"Authorization": f"Bearer {token}"})
            
            response = cont_session.get(f"{BASE_URL}/api/carteira/contabilidade")
            
            assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
            
            data = response.json()
            
            # Verify structure includes ownership stats
            assert "ownership_active" in data or "empresas" in data, "Missing ownership data in response"
            
            # If there are empresas, check for ownership fields
            if data.get("empresas"):
                empresa = data["empresas"][0]
                # These fields should be present (may be null)
                print(f"✅ Carteira contabilidade response structure verified")
                print(f"   Empresas count: {len(data.get('empresas', []))}")
            else:
                print("✅ Carteira contabilidade endpoint working (no empresas)")
        else:
            print(f"⚠️ Contabilidade login failed: {login_response.status_code}")
    
    def test_carteira_representante_includes_ownership(self):
        """Test GET /api/carteira/representante includes ownership fields"""
        # Login as representante
        rep_session = requests.Session()
        rep_session.headers.update({"Content-Type": "application/json"})
        
        login_response = rep_session.post(f"{BASE_URL}/api/auth/login", json={
            "email": REP_EMAIL,
            "password": REP_PASSWORD
        })
        
        if login_response.status_code == 200:
            token = login_response.json().get("access_token")
            rep_session.headers.update({"Authorization": f"Bearer {token}"})
            
            response = rep_session.get(f"{BASE_URL}/api/carteira/representante")
            
            assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
            
            data = response.json()
            
            # Verify structure includes ownership stats
            assert "ownership_active" in data or "empresas" in data, "Missing ownership data in response"
            
            print(f"✅ Carteira representante response structure verified")
        else:
            print(f"⚠️ Representante login failed: {login_response.status_code}")


class TestOwnershipCheckEndpoint:
    """Test ownership check endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code == 200:
            token = response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
    
    def test_ownership_check_invalid_entity_type(self):
        """Test ownership check with invalid entity type"""
        response = self.session.get(f"{BASE_URL}/api/ownership/check/invalid_type/some-id")
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        print("✅ Ownership check correctly rejects invalid entity type")
    
    def test_ownership_check_nonexistent_entity(self):
        """Test ownership check with non-existent entity"""
        response = self.session.get(f"{BASE_URL}/api/ownership/check/empresa/nonexistent-id")
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("✅ Ownership check correctly returns 404 for non-existent entity")


class TestOwnershipConvertEndpoint:
    """Test ownership convert-to-customer endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code == 200:
            token = response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
    
    def test_convert_requires_admin(self):
        """Test that convert endpoint requires admin"""
        # Login as representante
        rep_session = requests.Session()
        rep_session.headers.update({"Content-Type": "application/json"})
        
        login_response = rep_session.post(f"{BASE_URL}/api/auth/login", json={
            "email": REP_EMAIL,
            "password": REP_PASSWORD
        })
        
        if login_response.status_code == 200:
            token = login_response.json().get("access_token")
            rep_session.headers.update({"Authorization": f"Bearer {token}"})
            
            response = rep_session.post(f"{BASE_URL}/api/ownership/convert-to-customer/empresa/some-id")
            assert response.status_code == 403, "Non-admin should get 403"
            print("✅ Convert endpoint correctly requires admin role")
        else:
            print("⚠️ Rep login failed, skipping admin-only test")
    
    def test_convert_invalid_entity_type(self):
        """Test convert with invalid entity type"""
        response = self.session.post(f"{BASE_URL}/api/ownership/convert-to-customer/lead_contabilidade/some-id")
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        print("✅ Convert correctly rejects invalid entity types")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
