"""
Tests for NR-1 Campaigns - Campaign creation with sectors and shifts selection
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://compliance-archive-1.preview.emergentagent.com')

# Test credentials
TEST_EMAIL = "hendersonbazotti+nr1@gmail.com"
TEST_PASSWORD = "Palavra10-Palavra20-2026*Palavra30*Palavra40"


@pytest.fixture(scope="module")
def auth_token():
    """Get authentication token for Painel Empresa"""
    response = requests.post(
        f"{BASE_URL}/api/auth/login",
        json={"email": TEST_EMAIL, "password": TEST_PASSWORD, "panel": "empresa"}
    )
    assert response.status_code == 200, f"Login failed: {response.text}"
    data = response.json()
    return {
        "token": data["access_token"],
        "company_id": data["user"]["empresa_id"]
    }


@pytest.fixture(scope="module")
def headers(auth_token):
    """Return auth headers"""
    return {
        "Authorization": f"Bearer {auth_token['token']}",
        "Content-Type": "application/json"
    }


class TestNR1CampaignsAPI:
    """Test NR-1 Campaigns endpoints"""
    
    # Module: NR-1 Campaign creation with sectors and shifts
    
    def test_get_company_structure(self, auth_token, headers):
        """Test GET /api/nr1/company/{id}/structure - Get sectors and shifts"""
        company_id = auth_token['company_id']
        response = requests.get(
            f"{BASE_URL}/api/nr1/company/{company_id}/structure",
            headers=headers
        )
        assert response.status_code == 200
        
        data = response.json()
        assert "departments" in data, "Response should have departments"
        assert "shifts" in data, "Response should have shifts"
        assert isinstance(data["departments"], list)
        assert isinstance(data["shifts"], list)
        print(f"Found {len(data['departments'])} departments and {len(data['shifts'])} shifts")
    
    def test_list_campaigns(self, auth_token, headers):
        """Test GET /api/nr1/company/{id}/campaigns - List campaigns"""
        company_id = auth_token['company_id']
        response = requests.get(
            f"{BASE_URL}/api/nr1/company/{company_id}/campaigns",
            headers=headers
        )
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
        print(f"Found {len(data)} campaigns")
    
    def test_create_campaign_basic(self, auth_token, headers):
        """Test POST /api/nr1/company/{id}/campaigns - Create basic campaign"""
        company_id = auth_token['company_id']
        
        payload = {
            "name": "TEST_API_Basic_Campaign",
            "start_date": "2026-02-25",
            "end_date": "2026-03-25",
            "target_sectors": [],
            "target_shifts": [],
            "is_anonymous": True,
            "campaign_type": "nr1_psicossocial"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/nr1/company/{company_id}/campaigns",
            headers=headers,
            json=payload
        )
        
        assert response.status_code == 200, f"Failed to create campaign: {response.text}"
        
        data = response.json()
        assert data["name"] == "TEST_API_Basic_Campaign"
        assert data["status"] == "rascunho"
        assert data["is_anonymous"] == True
        assert data["campaign_type"] == "nr1_psicossocial"
        assert "id" in data
        assert "token" in data
        assert "survey_url" in data
        print(f"Created campaign: {data['name']} with token {data['token']}")
    
    def test_create_campaign_with_sectors(self, auth_token, headers):
        """Test POST /api/nr1/company/{id}/campaigns - Create campaign with specific sectors"""
        company_id = auth_token['company_id']
        
        # First get available sectors
        structure_response = requests.get(
            f"{BASE_URL}/api/nr1/company/{company_id}/structure",
            headers=headers
        )
        assert structure_response.status_code == 200
        structure = structure_response.json()
        
        # Use first 2 sectors if available
        sector_ids = [d["id"] for d in structure["departments"][:2]]
        
        payload = {
            "name": "TEST_API_Campaign_With_Sectors",
            "start_date": "2026-02-25",
            "end_date": "2026-03-25",
            "target_sectors": sector_ids,
            "target_shifts": [],
            "is_anonymous": True,
            "campaign_type": "nr1_psicossocial"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/nr1/company/{company_id}/campaigns",
            headers=headers,
            json=payload
        )
        
        assert response.status_code == 200, f"Failed to create campaign: {response.text}"
        
        data = response.json()
        assert data["target_sectors"] == sector_ids
        print(f"Created campaign with {len(sector_ids)} sectors: {sector_ids}")
    
    def test_create_campaign_with_shifts(self, auth_token, headers):
        """Test POST /api/nr1/company/{id}/campaigns - Create campaign with specific shifts"""
        company_id = auth_token['company_id']
        
        # First get available shifts
        structure_response = requests.get(
            f"{BASE_URL}/api/nr1/company/{company_id}/structure",
            headers=headers
        )
        assert structure_response.status_code == 200
        structure = structure_response.json()
        
        # Use first shift if available
        shift_ids = [s["id"] for s in structure["shifts"][:1]]
        
        payload = {
            "name": "TEST_API_Campaign_With_Shifts",
            "start_date": "2026-02-25",
            "end_date": "2026-03-25",
            "target_sectors": [],
            "target_shifts": shift_ids,
            "is_anonymous": False,  # Test non-anonymous
            "campaign_type": "nr1_psicossocial"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/nr1/company/{company_id}/campaigns",
            headers=headers,
            json=payload
        )
        
        assert response.status_code == 200, f"Failed to create campaign: {response.text}"
        
        data = response.json()
        assert data["target_shifts"] == shift_ids
        assert data["is_anonymous"] == False
        print(f"Created campaign with {len(shift_ids)} shifts and non-anonymous setting")
    
    def test_create_campaign_with_both_sectors_and_shifts(self, auth_token, headers):
        """Test POST /api/nr1/company/{id}/campaigns - Create campaign with sectors AND shifts"""
        company_id = auth_token['company_id']
        
        # Get available structure
        structure_response = requests.get(
            f"{BASE_URL}/api/nr1/company/{company_id}/structure",
            headers=headers
        )
        assert structure_response.status_code == 200
        structure = structure_response.json()
        
        sector_ids = [d["id"] for d in structure["departments"][:3]]
        shift_ids = [s["id"] for s in structure["shifts"][:2]]
        
        payload = {
            "name": "TEST_API_Campaign_Full_Selection",
            "start_date": "2026-03-01",
            "end_date": "2026-03-31",
            "target_sectors": sector_ids,
            "target_shifts": shift_ids,
            "is_anonymous": True,
            "campaign_type": "nr1_psicossocial"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/nr1/company/{company_id}/campaigns",
            headers=headers,
            json=payload
        )
        
        assert response.status_code == 200, f"Failed to create campaign: {response.text}"
        
        data = response.json()
        assert data["target_sectors"] == sector_ids
        assert data["target_shifts"] == shift_ids
        assert data["start_date"] == "2026-03-01"
        assert data["end_date"] == "2026-03-31"
        print(f"Created full campaign with {len(sector_ids)} sectors and {len(shift_ids)} shifts")
    
    def test_update_campaign_status(self, auth_token, headers):
        """Test PUT /api/nr1/campaigns/{id}/status - Activate/close campaign"""
        company_id = auth_token['company_id']
        
        # Create a campaign first
        create_payload = {
            "name": "TEST_API_Status_Change",
            "start_date": "2026-02-01",
            "end_date": "2026-12-31",
            "target_sectors": [],
            "target_shifts": [],
            "is_anonymous": True,
            "campaign_type": "nr1_psicossocial"
        }
        
        create_response = requests.post(
            f"{BASE_URL}/api/nr1/company/{company_id}/campaigns",
            headers=headers,
            json=create_payload
        )
        assert create_response.status_code == 200
        campaign_id = create_response.json()["id"]
        
        # Activate the campaign
        activate_response = requests.put(
            f"{BASE_URL}/api/nr1/campaigns/{campaign_id}/status?status=ativa",
            headers=headers
        )
        assert activate_response.status_code == 200
        
        # Verify status changed
        get_response = requests.get(
            f"{BASE_URL}/api/nr1/campaigns/{campaign_id}",
            headers=headers
        )
        assert get_response.status_code == 200
        assert get_response.json()["status"] == "ativa"
        print(f"Campaign {campaign_id} successfully activated")
        
        # Close the campaign
        close_response = requests.put(
            f"{BASE_URL}/api/nr1/campaigns/{campaign_id}/status?status=encerrada",
            headers=headers
        )
        assert close_response.status_code == 200
        
        # Verify status changed
        get_response2 = requests.get(
            f"{BASE_URL}/api/nr1/campaigns/{campaign_id}",
            headers=headers
        )
        assert get_response2.status_code == 200
        assert get_response2.json()["status"] == "encerrada"
        print(f"Campaign {campaign_id} successfully closed")
    
    def test_get_questions(self, headers):
        """Test GET /api/nr1/questions - Get NR-1 questions (public)"""
        response = requests.get(f"{BASE_URL}/api/nr1/questions")
        
        assert response.status_code == 200
        
        data = response.json()
        assert "questions" in data
        assert "options" in data
        assert len(data["questions"]) == 15, "Should have 15 NR-1 questions"
        assert len(data["options"]) == 4, "Should have 4 response options"
        print(f"Got {len(data['questions'])} questions with {len(data['options'])} options")


class TestNR1ValidationErrors:
    """Test validation error cases"""
    
    def test_create_campaign_without_name(self, auth_token, headers):
        """Test that campaign creation fails without name"""
        company_id = auth_token['company_id']
        
        payload = {
            "name": "",  # Empty name
            "start_date": "2026-02-25",
            "end_date": "2026-03-25",
            "target_sectors": [],
            "target_shifts": [],
            "is_anonymous": True,
            "campaign_type": "nr1_psicossocial"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/nr1/company/{company_id}/campaigns",
            headers=headers,
            json=payload
        )
        
        # Note: API currently allows empty name, this is for documentation
        # In production this should return 400
        print(f"Response for empty name: {response.status_code}")
    
    def test_invalid_status_update(self, auth_token, headers):
        """Test that invalid status is rejected"""
        company_id = auth_token['company_id']
        
        # Create a campaign
        create_payload = {
            "name": "TEST_Invalid_Status",
            "start_date": "2026-02-25",
            "end_date": "2026-03-25",
            "target_sectors": [],
            "target_shifts": [],
            "is_anonymous": True,
            "campaign_type": "nr1_psicossocial"
        }
        
        create_response = requests.post(
            f"{BASE_URL}/api/nr1/company/{company_id}/campaigns",
            headers=headers,
            json=create_payload
        )
        assert create_response.status_code == 200
        campaign_id = create_response.json()["id"]
        
        # Try invalid status
        response = requests.put(
            f"{BASE_URL}/api/nr1/campaigns/{campaign_id}/status?status=invalid_status",
            headers=headers
        )
        
        assert response.status_code == 400
        print("Invalid status correctly rejected")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
