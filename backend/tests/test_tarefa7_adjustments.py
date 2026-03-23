"""
TAREFA 7 AJUSTES - Tests for P0 Adjustments
1. Employee count field for departments/shifts/roles
2. PUT endpoints to update employee_count
3. Realtime stats with target_count and completion_percent
4. Role (cargo) is now REQUIRED in survey submission
5. Evidencias list endpoint
"""

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
HR_EMAIL = "rh@empresa.com"
HR_PASSWORD = "rh123"
COMPANY_ID = "36079c4d-e490-4234-bcef-c4bd7d659543"


class TestAuth:
    """Authentication tests"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        """Get HR user auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": HR_EMAIL,
            "password": HR_PASSWORD
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        assert "access_token" in data
        return data["access_token"]
    
    def test_hr_login(self, auth_token):
        """Test HR user can login"""
        assert auth_token is not None
        assert len(auth_token) > 0


class TestEmployeeCountField:
    """Test employee_count field in departments/shifts/roles"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": HR_EMAIL,
            "password": HR_PASSWORD
        })
        return response.json()["access_token"]
    
    @pytest.fixture(scope="class")
    def headers(self, auth_token):
        return {"Authorization": f"Bearer {auth_token}"}
    
    def test_create_department_with_employee_count(self, headers):
        """Test creating department with employee_count"""
        dept_name = f"TEST_Dept_{uuid.uuid4().hex[:6]}"
        response = requests.post(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/departments",
            json={"name": dept_name, "employee_count": 25},
            headers=headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert "department" in data
        assert data["department"]["employee_count"] == 25
        assert data["department"]["name"] == dept_name
        # Store for cleanup
        self.__class__.test_dept_id = data["department"]["id"]
    
    def test_create_shift_with_employee_count(self, headers):
        """Test creating shift with employee_count"""
        shift_name = f"TEST_Shift_{uuid.uuid4().hex[:6]}"
        response = requests.post(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/shifts",
            json={"name": shift_name, "employee_count": 15},
            headers=headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert "shift" in data
        assert data["shift"]["employee_count"] == 15
        self.__class__.test_shift_id = data["shift"]["id"]
    
    def test_create_role_with_employee_count(self, headers):
        """Test creating role with employee_count"""
        role_name = f"TEST_Role_{uuid.uuid4().hex[:6]}"
        response = requests.post(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/roles",
            json={"name": role_name, "employee_count": 10},
            headers=headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert "role" in data
        assert data["role"]["employee_count"] == 10
        self.__class__.test_role_id = data["role"]["id"]


class TestPutEndpoints:
    """Test PUT endpoints for updating departments/shifts/roles"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": HR_EMAIL,
            "password": HR_PASSWORD
        })
        return response.json()["access_token"]
    
    @pytest.fixture(scope="class")
    def headers(self, auth_token):
        return {"Authorization": f"Bearer {auth_token}"}
    
    @pytest.fixture(scope="class")
    def test_items(self, headers):
        """Create test items for PUT tests"""
        # Create department
        dept_resp = requests.post(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/departments",
            json={"name": f"TEST_PUT_Dept_{uuid.uuid4().hex[:6]}", "employee_count": 5},
            headers=headers
        )
        dept_id = dept_resp.json()["department"]["id"]
        
        # Create shift
        shift_resp = requests.post(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/shifts",
            json={"name": f"TEST_PUT_Shift_{uuid.uuid4().hex[:6]}", "employee_count": 5},
            headers=headers
        )
        shift_id = shift_resp.json()["shift"]["id"]
        
        # Create role
        role_resp = requests.post(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/roles",
            json={"name": f"TEST_PUT_Role_{uuid.uuid4().hex[:6]}", "employee_count": 5},
            headers=headers
        )
        role_id = role_resp.json()["role"]["id"]
        
        return {"dept_id": dept_id, "shift_id": shift_id, "role_id": role_id}
    
    def test_put_department_employee_count(self, headers, test_items):
        """Test PUT /api/nr1/company/{id}/departments/{id} updates employee_count"""
        response = requests.put(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/departments/{test_items['dept_id']}",
            json={"employee_count": 50},
            headers=headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data["department"]["employee_count"] == 50
    
    def test_put_department_name_and_count(self, headers, test_items):
        """Test PUT department updates both name and employee_count"""
        response = requests.put(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/departments/{test_items['dept_id']}",
            json={"name": "TEST_Updated_Dept", "employee_count": 75},
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["department"]["name"] == "TEST_Updated_Dept"
        assert data["department"]["employee_count"] == 75
    
    def test_put_shift_employee_count(self, headers, test_items):
        """Test PUT /api/nr1/company/{id}/shifts/{id} updates employee_count"""
        response = requests.put(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/shifts/{test_items['shift_id']}",
            json={"employee_count": 30},
            headers=headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data["shift"]["employee_count"] == 30
    
    def test_put_role_employee_count(self, headers, test_items):
        """Test PUT /api/nr1/company/{id}/roles/{id} updates employee_count"""
        response = requests.put(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/roles/{test_items['role_id']}",
            json={"employee_count": 20},
            headers=headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert data["role"]["employee_count"] == 20


class TestRealtimeStatsWithTargets:
    """Test realtime stats endpoint returns target_count and completion_percent"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": HR_EMAIL,
            "password": HR_PASSWORD
        })
        return response.json()["access_token"]
    
    @pytest.fixture(scope="class")
    def headers(self, auth_token):
        return {"Authorization": f"Bearer {auth_token}"}
    
    @pytest.fixture(scope="class")
    def campaign_id(self, headers):
        """Get an existing campaign ID"""
        response = requests.get(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/campaigns",
            headers=headers
        )
        campaigns = response.json()
        # Find an open campaign or any campaign
        for c in campaigns:
            if c.get("status") == "open":
                return c["id"]
        if campaigns:
            return campaigns[0]["id"]
        return None
    
    def test_realtime_stats_has_target_count_for_departments(self, headers, campaign_id):
        """Test realtime stats returns target_count for departments"""
        if not campaign_id:
            pytest.skip("No campaign found")
        
        response = requests.get(
            f"{BASE_URL}/api/nr1/campaigns/{campaign_id}/realtime",
            headers=headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        
        # Check by_department has target_count and completion_percent
        assert "by_department" in data
        for dept in data["by_department"]:
            assert "target_count" in dept, f"Missing target_count in department: {dept}"
            assert "completion_percent" in dept, f"Missing completion_percent in department: {dept}"
            assert "response_count" in dept
    
    def test_realtime_stats_has_by_role_array(self, headers, campaign_id):
        """Test realtime stats returns by_role array with role statistics"""
        if not campaign_id:
            pytest.skip("No campaign found")
        
        response = requests.get(
            f"{BASE_URL}/api/nr1/campaigns/{campaign_id}/realtime",
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        
        # Check by_role exists
        assert "by_role" in data, "Missing by_role in realtime stats"
        assert isinstance(data["by_role"], list), "by_role should be a list"
        
        # If there are role stats, check structure
        for role in data["by_role"]:
            assert "role_id" in role
            assert "role_name" in role
            assert "response_count" in role
            assert "target_count" in role
            assert "completion_percent" in role
    
    def test_realtime_stats_has_total_employees(self, headers, campaign_id):
        """Test realtime stats returns total_employees count"""
        if not campaign_id:
            pytest.skip("No campaign found")
        
        response = requests.get(
            f"{BASE_URL}/api/nr1/campaigns/{campaign_id}/realtime",
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        
        assert "total_employees" in data
        assert "completion_percent" in data
        assert "total_responses" in data


class TestSurveyRoleRequired:
    """Test that role_id is required in survey submission"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": HR_EMAIL,
            "password": HR_PASSWORD
        })
        return response.json()["access_token"]
    
    @pytest.fixture(scope="class")
    def headers(self, auth_token):
        return {"Authorization": f"Bearer {auth_token}"}
    
    @pytest.fixture(scope="class")
    def open_campaign_token(self, headers):
        """Get token of an open campaign"""
        response = requests.get(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/campaigns",
            headers=headers
        )
        campaigns = response.json()
        for c in campaigns:
            if c.get("status") == "open" and c.get("token"):
                return c["token"]
        return None
    
    @pytest.fixture(scope="class")
    def survey_data(self, open_campaign_token):
        """Get survey data including departments, shifts, roles"""
        if not open_campaign_token:
            return None
        response = requests.get(f"{BASE_URL}/api/nr1/survey/{open_campaign_token}")
        if response.status_code == 200:
            return response.json()
        return None
    
    def test_survey_page_shows_roles(self, survey_data):
        """Test that survey page returns roles for selection"""
        if not survey_data:
            pytest.skip("No open campaign found")
        
        assert "roles" in survey_data, "Survey should return roles"
        # Roles should be available for selection
        assert isinstance(survey_data["roles"], list)
    
    def test_survey_submission_with_role_succeeds(self, open_campaign_token, survey_data):
        """Test survey submission with role_id succeeds"""
        if not open_campaign_token or not survey_data:
            pytest.skip("No open campaign found")
        
        departments = survey_data.get("departments", [])
        shifts = survey_data.get("shifts", [])
        roles = survey_data.get("roles", [])
        
        if not departments or not shifts or not roles:
            pytest.skip("Missing required structure data")
        
        # Create answers for all 15 questions
        answers = {f"q{i}": 2 for i in range(1, 16)}
        
        response = requests.post(
            f"{BASE_URL}/api/nr1/survey/{open_campaign_token}/submit",
            json={
                "department_id": departments[0]["id"],
                "shift_id": shifts[0]["id"],
                "role_id": roles[0]["id"],  # Required now
                "unit_id": None,
                "answers": answers
            }
        )
        assert response.status_code == 200, f"Submission failed: {response.text}"
        data = response.json()
        assert "message" in data
        assert "id" in data


class TestEvidenciasEndpoint:
    """Test evidencias list endpoint"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": HR_EMAIL,
            "password": HR_PASSWORD
        })
        return response.json()["access_token"]
    
    @pytest.fixture(scope="class")
    def headers(self, auth_token):
        return {"Authorization": f"Bearer {auth_token}"}
    
    def test_evidencias_list_endpoint_exists(self, headers):
        """Test GET /api/nr1/company/{id}/evidencias returns list"""
        response = requests.get(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/evidencias",
            headers=headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert isinstance(data, list), "Evidencias should return a list"
    
    def test_evidencias_structure(self, headers):
        """Test evidencias have correct structure"""
        response = requests.get(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/evidencias",
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        
        # If there are evidencias, check structure
        for ev in data:
            assert "id" in ev
            assert "company_id" in ev
            assert "type" in ev
            assert "generated_at" in ev


class TestCompanyStructureWithEmployeeCount:
    """Test company structure endpoint returns employee_count"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": HR_EMAIL,
            "password": HR_PASSWORD
        })
        return response.json()["access_token"]
    
    @pytest.fixture(scope="class")
    def headers(self, auth_token):
        return {"Authorization": f"Bearer {auth_token}"}
    
    def test_structure_departments_have_employee_count(self, headers):
        """Test structure endpoint returns employee_count for departments"""
        response = requests.get(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/structure",
            headers=headers
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        
        assert "departments" in data
        for dept in data["departments"]:
            assert "employee_count" in dept, f"Missing employee_count in department: {dept}"
    
    def test_structure_shifts_have_employee_count(self, headers):
        """Test structure endpoint returns employee_count for shifts"""
        response = requests.get(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/structure",
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        
        assert "shifts" in data
        for shift in data["shifts"]:
            assert "employee_count" in shift, f"Missing employee_count in shift: {shift}"
    
    def test_structure_roles_have_employee_count(self, headers):
        """Test structure endpoint returns employee_count for roles"""
        response = requests.get(
            f"{BASE_URL}/api/nr1/company/{COMPANY_ID}/structure",
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        
        assert "roles" in data
        for role in data["roles"]:
            assert "employee_count" in role, f"Missing employee_count in role: {role}"


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
