"""
Test Telepsicologia Module - Setores Alto Risco NR-1
Tests for: high-risk sectors, preventive plans, convocations, telepsicologia config
"""
import pytest
import requests
import os
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
RH_USER = {"email": "rh@empresa.com", "password": "rh123"}
ADMIN_USER = {"email": "admin@nr.social.br", "password": "admin123"}

# Known test data from context
TENANT_ID = "36079c4d-e490-4234-bcef-c4bd7d659543"
EXISTING_PLAN_ID = "d310fb06-7625-4fed-a5aa-7df42916d1c9"


class TestTelePsicoAuth:
    """Authentication tests for telepsico module"""
    
    def test_rh_login(self):
        """Test RH user login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=RH_USER)
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        assert "access_token" in data
        assert data["user"]["email"] == RH_USER["email"]
        print(f"✅ RH login successful - role: {data['user']['role']}")
        return data["access_token"]
    
    def test_admin_login(self):
        """Test Admin user login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=ADMIN_USER)
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        assert "access_token" in data
        print(f"✅ Admin login successful - role: {data['user']['role']}")
        return data["access_token"]


class TestTelePsicoConfig:
    """Tests for telepsicologia configuration"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token before each test"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=RH_USER)
        if response.status_code == 200:
            self.token = response.json()["access_token"]
            self.headers = {"Authorization": f"Bearer {self.token}"}
        else:
            pytest.skip("RH login failed")
    
    def test_get_telepsico_config(self):
        """GET /api/company/telepsico-config - Get telepsicologia config"""
        response = requests.get(f"{BASE_URL}/api/company/telepsico-config", headers=self.headers)
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        # Config should have these fields
        assert "enabled" in data
        assert "consultations_per_month" in data
        assert "default_message" in data
        print(f"✅ Telepsico config retrieved - enabled: {data.get('enabled')}")
    
    def test_enable_telepsico(self):
        """PUT /api/company/telepsico-config?enabled=true - Enable telepsicologia"""
        response = requests.put(
            f"{BASE_URL}/api/company/telepsico-config",
            params={"enabled": True},
            headers=self.headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data.get("success") == True or "enabled" in data
        print("✅ Telepsicologia enabled successfully")
    
    def test_update_telepsico_config_consultations(self):
        """PUT /api/company/telepsico-config - Update consultations per month"""
        # enabled is required, so we include it
        response = requests.put(
            f"{BASE_URL}/api/company/telepsico-config",
            params={"enabled": True, "consultations_per_month": 3},
            headers=self.headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        print("✅ Telepsico config updated - consultations_per_month: 3")


class TestHighRiskSectors:
    """Tests for high-risk sectors endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token before each test"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=RH_USER)
        if response.status_code == 200:
            self.token = response.json()["access_token"]
            self.headers = {"Authorization": f"Bearer {self.token}"}
        else:
            pytest.skip("RH login failed")
    
    def test_get_high_risk_sectors(self):
        """GET /api/nr1/high-risk-sectors - List high-risk sectors"""
        response = requests.get(f"{BASE_URL}/api/nr1/high-risk-sectors", headers=self.headers)
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        print(f"✅ High-risk sectors retrieved - count: {len(data)}")
        
        # If sectors exist, validate structure
        if len(data) > 0:
            sector = data[0]
            assert "sector_id" in sector
            assert "sector_name" in sector
            assert "round_id" in sector
            assert "risk_level" in sector
            assert "risk_score" in sector
            assert "employee_count" in sector
            assert "has_preventive_plan" in sector
            print(f"  - First sector: {sector['sector_name']} (risk: {sector['risk_level']}, score: {sector['risk_score']})")
    
    def test_high_risk_sectors_requires_auth(self):
        """GET /api/nr1/high-risk-sectors - Requires authentication"""
        response = requests.get(f"{BASE_URL}/api/nr1/high-risk-sectors")
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print("✅ High-risk sectors endpoint requires authentication")


class TestPreventivePlan:
    """Tests for preventive plan CRUD operations"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token before each test"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=RH_USER)
        if response.status_code == 200:
            self.token = response.json()["access_token"]
            self.headers = {"Authorization": f"Bearer {self.token}"}
        else:
            pytest.skip("RH login failed")
    
    def test_get_existing_preventive_plan(self):
        """GET /api/nr1/preventive-plan/{id} - Get existing plan details"""
        response = requests.get(
            f"{BASE_URL}/api/nr1/preventive-plan/{EXISTING_PLAN_ID}",
            headers=self.headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        
        # Validate plan structure
        assert "id" in data
        assert "sector_name" in data
        assert "round_name" in data
        assert "risk_level" in data
        assert "status" in data
        assert "checklist" in data
        assert "convocations" in data
        
        print(f"✅ Preventive plan retrieved - sector: {data['sector_name']}, status: {data['status']}")
        print(f"  - Convocations sent: {data.get('convocations_sent', 0)}")
        print(f"  - Convocations scheduled: {data.get('convocations_scheduled', 0)}")
        print(f"  - Convocations completed: {data.get('convocations_completed', 0)}")
    
    def test_get_plan_not_found(self):
        """GET /api/nr1/preventive-plan/{id} - Returns 404 for invalid plan"""
        response = requests.get(
            f"{BASE_URL}/api/nr1/preventive-plan/invalid-plan-id",
            headers=self.headers
        )
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("✅ Returns 404 for invalid plan ID")
    
    def test_get_plan_colaboradores(self):
        """GET /api/nr1/preventive-plan/{id}/colaboradores - Get sector colaboradores"""
        response = requests.get(
            f"{BASE_URL}/api/nr1/preventive-plan/{EXISTING_PLAN_ID}/colaboradores",
            headers=self.headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        
        print(f"✅ Colaboradores retrieved - count: {len(data)}")
        
        # Validate structure if colaboradores exist
        if len(data) > 0:
            colab = data[0]
            assert "colaborador_id" in colab
            assert "name" in colab
            assert "email" in colab
            assert "has_convocation" in colab
            print(f"  - First colaborador: {colab['name']} (has_convocation: {colab['has_convocation']})")
    
    def test_complete_checklist_item(self):
        """POST /api/nr1/preventive-plan/{id}/checklist/complete - Complete checklist item"""
        # First get the plan to find an incomplete checklist item
        plan_response = requests.get(
            f"{BASE_URL}/api/nr1/preventive-plan/{EXISTING_PLAN_ID}",
            headers=self.headers
        )
        
        if plan_response.status_code != 200:
            pytest.skip("Could not get plan")
        
        plan = plan_response.json()
        checklist = plan.get("checklist", [])
        
        # Find an incomplete item
        incomplete_item = None
        for item in checklist:
            if not item.get("completed"):
                incomplete_item = item
                break
        
        if not incomplete_item:
            print("✅ All checklist items already completed - skipping test")
            return
        
        # Complete the item
        response = requests.post(
            f"{BASE_URL}/api/nr1/preventive-plan/{EXISTING_PLAN_ID}/checklist/complete",
            params={"item_id": incomplete_item["id"]},
            headers=self.headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data.get("success") == True
        print(f"✅ Checklist item completed: {incomplete_item['title']}")


class TestConvocations:
    """Tests for convocation management"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token before each test"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=RH_USER)
        if response.status_code == 200:
            self.token = response.json()["access_token"]
            self.headers = {"Authorization": f"Bearer {self.token}"}
        else:
            pytest.skip("RH login failed")
    
    def test_send_convocations(self):
        """POST /api/nr1/preventive-plan/{id}/invite - Send convocations"""
        # First get colaboradores to find one without convocation
        colabs_response = requests.get(
            f"{BASE_URL}/api/nr1/preventive-plan/{EXISTING_PLAN_ID}/colaboradores",
            headers=self.headers
        )
        
        if colabs_response.status_code != 200:
            pytest.skip("Could not get colaboradores")
        
        colabs = colabs_response.json()
        
        # Find colaboradores without convocation
        without_convocation = [c for c in colabs if not c.get("has_convocation")]
        
        if len(without_convocation) == 0:
            print("✅ All colaboradores already have convocations - skipping test")
            return
        
        # Send convocation to first one - colaborador_ids is a List in body
        colab_id = without_convocation[0]["colaborador_id"]
        
        # The endpoint expects colaborador_ids as JSON body (List[str])
        response = requests.post(
            f"{BASE_URL}/api/nr1/preventive-plan/{EXISTING_PLAN_ID}/invite",
            json=[colab_id],
            headers=self.headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data.get("success") == True
        print(f"✅ Convocation sent to: {without_convocation[0]['name']}")
    
    def test_update_convocation_wants_scheduling(self):
        """PUT /api/nr1/convocation/{id} - Update convocation to wants_scheduling"""
        # Get plan to find a convocation with status 'sent'
        plan_response = requests.get(
            f"{BASE_URL}/api/nr1/preventive-plan/{EXISTING_PLAN_ID}",
            headers=self.headers
        )
        
        if plan_response.status_code != 200:
            pytest.skip("Could not get plan")
        
        plan = plan_response.json()
        convocations = plan.get("convocations", [])
        
        # Find a convocation with status 'sent'
        sent_conv = None
        for conv in convocations:
            if conv.get("status") == "sent":
                sent_conv = conv
                break
        
        if not sent_conv:
            print("✅ No convocations with status 'sent' - skipping test")
            return
        
        # Update to wants_scheduling
        response = requests.put(
            f"{BASE_URL}/api/nr1/convocation/{sent_conv['id']}",
            params={"wants_scheduling": True},
            headers=self.headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data.get("success") == True
        print(f"✅ Convocation updated to wants_scheduling: {sent_conv['colaborador_name']}")
    
    def test_update_convocation_schedule(self):
        """PUT /api/nr1/convocation/{id} - Schedule consultation"""
        # Get plan to find a convocation with status 'wants_scheduling'
        plan_response = requests.get(
            f"{BASE_URL}/api/nr1/preventive-plan/{EXISTING_PLAN_ID}",
            headers=self.headers
        )
        
        if plan_response.status_code != 200:
            pytest.skip("Could not get plan")
        
        plan = plan_response.json()
        convocations = plan.get("convocations", [])
        
        # Find a convocation with status 'wants_scheduling'
        wants_conv = None
        for conv in convocations:
            if conv.get("status") == "wants_scheduling":
                wants_conv = conv
                break
        
        if not wants_conv:
            print("✅ No convocations with status 'wants_scheduling' - skipping test")
            return
        
        # Schedule consultation
        response = requests.put(
            f"{BASE_URL}/api/nr1/convocation/{wants_conv['id']}",
            params={
                "consultation_date": "2026-02-15T14:00:00",
                "consultation_link": "https://meet.example.com/test-session"
            },
            headers=self.headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data.get("success") == True
        print(f"✅ Consultation scheduled for: {wants_conv['colaborador_name']}")
    
    def test_complete_consultation(self):
        """POST /api/nr1/convocation/{id}/complete - Mark consultation as completed"""
        # Get plan to find a convocation with status 'scheduled'
        plan_response = requests.get(
            f"{BASE_URL}/api/nr1/preventive-plan/{EXISTING_PLAN_ID}",
            headers=self.headers
        )
        
        if plan_response.status_code != 200:
            pytest.skip("Could not get plan")
        
        plan = plan_response.json()
        convocations = plan.get("convocations", [])
        
        # Find a convocation with status 'scheduled'
        scheduled_conv = None
        for conv in convocations:
            if conv.get("status") == "scheduled":
                scheduled_conv = conv
                break
        
        if not scheduled_conv:
            print("✅ No convocations with status 'scheduled' - skipping test")
            return
        
        # Complete consultation
        response = requests.post(
            f"{BASE_URL}/api/nr1/convocation/{scheduled_conv['id']}/complete",
            headers=self.headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data.get("success") == True
        print(f"✅ Consultation marked as completed: {scheduled_conv['colaborador_name']}")
    
    def test_update_convocation_declined(self):
        """PUT /api/nr1/convocation/{id} - Mark convocation as declined"""
        # Get plan to find a convocation with status 'sent'
        plan_response = requests.get(
            f"{BASE_URL}/api/nr1/preventive-plan/{EXISTING_PLAN_ID}",
            headers=self.headers
        )
        
        if plan_response.status_code != 200:
            pytest.skip("Could not get plan")
        
        plan = plan_response.json()
        convocations = plan.get("convocations", [])
        
        # Find a convocation with status 'sent'
        sent_conv = None
        for conv in convocations:
            if conv.get("status") == "sent":
                sent_conv = conv
                break
        
        if not sent_conv:
            print("✅ No convocations with status 'sent' - skipping test")
            return
        
        # Mark as declined
        response = requests.put(
            f"{BASE_URL}/api/nr1/convocation/{sent_conv['id']}",
            params={"status": "declined"},
            headers=self.headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data.get("success") == True
        print(f"✅ Convocation marked as declined: {sent_conv['colaborador_name']}")


class TestPreventivePlanCreate:
    """Tests for creating new preventive plans"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token before each test"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=RH_USER)
        if response.status_code == 200:
            self.token = response.json()["access_token"]
            self.headers = {"Authorization": f"Bearer {self.token}"}
        else:
            pytest.skip("RH login failed")
    
    def test_create_preventive_plan_from_high_risk_sector(self):
        """POST /api/nr1/preventive-plan/create - Create plan from high-risk sector"""
        # First get high-risk sectors
        sectors_response = requests.get(
            f"{BASE_URL}/api/nr1/high-risk-sectors",
            headers=self.headers
        )
        
        if sectors_response.status_code != 200:
            pytest.skip("Could not get high-risk sectors")
        
        sectors = sectors_response.json()
        
        # Find a sector without preventive plan
        sector_without_plan = None
        for sector in sectors:
            if not sector.get("has_preventive_plan"):
                sector_without_plan = sector
                break
        
        if not sector_without_plan:
            print("✅ All high-risk sectors already have plans - skipping test")
            return
        
        # Create preventive plan
        response = requests.post(
            f"{BASE_URL}/api/nr1/preventive-plan/create",
            params={
                "sector_id": sector_without_plan["sector_id"],
                "sector_name": sector_without_plan["sector_name"],
                "round_id": sector_without_plan["round_id"],
                "round_name": sector_without_plan["round_name"],
                "risk_level": sector_without_plan["risk_level"],
                "risk_score": sector_without_plan["risk_score"]
            },
            headers=self.headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data.get("success") == True
        assert "id" in data
        print(f"✅ Preventive plan created for sector: {sector_without_plan['sector_name']}")
        print(f"  - Plan ID: {data['id']}")


class TestAuthorizationRestrictions:
    """Tests for authorization restrictions"""
    
    def test_endpoints_require_auth(self):
        """All telepsico endpoints require authentication"""
        endpoints = [
            ("GET", "/api/company/telepsico-config"),
            ("GET", "/api/nr1/high-risk-sectors"),
            ("GET", f"/api/nr1/preventive-plan/{EXISTING_PLAN_ID}"),
            ("GET", f"/api/nr1/preventive-plan/{EXISTING_PLAN_ID}/colaboradores"),
        ]
        
        for method, endpoint in endpoints:
            if method == "GET":
                response = requests.get(f"{BASE_URL}{endpoint}")
            elif method == "POST":
                response = requests.post(f"{BASE_URL}{endpoint}")
            elif method == "PUT":
                response = requests.put(f"{BASE_URL}{endpoint}")
            
            assert response.status_code in [401, 403], f"{method} {endpoint} should require auth, got {response.status_code}"
            print(f"✅ {method} {endpoint} requires authentication")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
