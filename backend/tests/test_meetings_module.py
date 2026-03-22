"""
Test Meetings Module - NR-1 SOCIAL
Tests for meetings, minutes, signatures, and pulse campaigns
"""
import pytest
import requests
import os
import uuid
from datetime import datetime, timedelta

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
TEST_EMAIL = "empresa@teste.com"
TEST_PASSWORD = "teste123"
TEST_PANEL = "empresa"
COMPANY_ID = "test-tenant-plataforma"


class TestMeetingsModule:
    """Test suite for Meetings module"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session with authentication"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD,
            "panel": TEST_PANEL
        })
        
        if login_response.status_code == 200:
            token = login_response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
            self.token = token
        else:
            pytest.skip("Authentication failed")
    
    # ============ MEETING TYPES API ============
    
    def test_get_meeting_types(self):
        """Test GET /api/meetings/types returns all meeting types"""
        response = requests.get(f"{BASE_URL}/api/meetings/types")
        assert response.status_code == 200
        
        types = response.json()
        assert isinstance(types, list)
        assert len(types) == 3
        
        # Verify all types present
        type_values = [t["value"] for t in types]
        assert "action_plan" in type_values
        assert "kpi_review" in type_values
        assert "incident_alert" in type_values
        
        # Verify structure
        for t in types:
            assert "value" in t
            assert "label" in t
            assert "description" in t
            assert "color" in t
    
    # ============ MEETINGS CRUD ============
    
    def test_list_company_meetings(self):
        """Test GET /api/meetings/company/{company_id} returns meetings list"""
        response = self.session.get(f"{BASE_URL}/api/meetings/company/{COMPANY_ID}")
        assert response.status_code == 200
        
        meetings = response.json()
        assert isinstance(meetings, list)
    
    def test_get_meetings_stats(self):
        """Test GET /api/meetings/company/{company_id}/stats returns statistics"""
        response = self.session.get(f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/stats")
        assert response.status_code == 200
        
        stats = response.json()
        assert "total" in stats
        assert "by_status" in stats
        assert "by_type" in stats
        assert "upcoming" in stats
    
    def test_create_meeting(self):
        """Test POST /api/meetings/company/{company_id} creates a meeting"""
        scheduled_start = (datetime.now() + timedelta(days=7)).isoformat()
        scheduled_end = (datetime.now() + timedelta(days=7, hours=2)).isoformat()
        
        meeting_data = {
            "meeting_type": "action_plan",
            "title": f"TEST_Reunião de Teste {uuid.uuid4().hex[:8]}",
            "objective": "Teste automatizado de criação de reunião",
            "scheduled_start": scheduled_start,
            "scheduled_end": scheduled_end,
            "agenda_items": [],
            "participants": []
        }
        
        response = self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}",
            json=meeting_data
        )
        assert response.status_code == 200
        
        data = response.json()
        assert "meeting" in data
        assert data["meeting"]["title"] == meeting_data["title"]
        assert data["meeting"]["meeting_type"] == "action_plan"
        assert data["meeting"]["status"] == "draft"
        
        # Store meeting ID for cleanup
        self.created_meeting_id = data["meeting"]["id"]
        
        # Verify persistence with GET
        get_response = self.session.get(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{self.created_meeting_id}"
        )
        assert get_response.status_code == 200
        assert get_response.json()["title"] == meeting_data["title"]
    
    def test_get_existing_meeting(self):
        """Test GET /api/meetings/company/{company_id}/{meeting_id} returns meeting details"""
        # Use the pre-existing meeting
        meeting_id = "be011781-e305-450c-b143-831d5239ea2e"
        
        response = self.session.get(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}"
        )
        assert response.status_code == 200
        
        meeting = response.json()
        assert meeting["id"] == meeting_id
        assert "title" in meeting
        assert "meeting_type" in meeting
        assert "status" in meeting
        assert "participants" in meeting
        assert "meeting_type_label" in meeting
        assert "meeting_type_color" in meeting
    
    def test_get_nonexistent_meeting_returns_404(self):
        """Test GET /api/meetings/company/{company_id}/{meeting_id} returns 404 for invalid ID"""
        response = self.session.get(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/nonexistent-id"
        )
        assert response.status_code == 404
    
    def test_update_meeting(self):
        """Test PUT /api/meetings/company/{company_id}/{meeting_id} updates meeting"""
        # First create a meeting
        scheduled_start = (datetime.now() + timedelta(days=10)).isoformat()
        
        create_response = self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}",
            json={
                "meeting_type": "kpi_review",
                "title": f"TEST_Update Meeting {uuid.uuid4().hex[:8]}",
                "objective": "Original objective",
                "scheduled_start": scheduled_start
            }
        )
        assert create_response.status_code == 200
        meeting_id = create_response.json()["meeting"]["id"]
        
        # Update the meeting
        update_response = self.session.put(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}",
            json={
                "title": "TEST_Updated Title",
                "objective": "Updated objective"
            }
        )
        assert update_response.status_code == 200
        
        # Verify update persisted
        get_response = self.session.get(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}"
        )
        assert get_response.status_code == 200
        assert get_response.json()["title"] == "TEST_Updated Title"
        assert get_response.json()["objective"] == "Updated objective"
    
    def test_delete_meeting(self):
        """Test DELETE /api/meetings/company/{company_id}/{meeting_id} cancels meeting"""
        # First create a meeting
        scheduled_start = (datetime.now() + timedelta(days=15)).isoformat()
        
        create_response = self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}",
            json={
                "meeting_type": "incident_alert",
                "title": f"TEST_Delete Meeting {uuid.uuid4().hex[:8]}",
                "scheduled_start": scheduled_start
            }
        )
        assert create_response.status_code == 200
        meeting_id = create_response.json()["meeting"]["id"]
        
        # Delete (cancel) the meeting
        delete_response = self.session.delete(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}"
        )
        assert delete_response.status_code == 200
        
        # Verify status changed to canceled
        get_response = self.session.get(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}"
        )
        assert get_response.status_code == 200
        assert get_response.json()["status"] == "canceled"
    
    # ============ PARTICIPANTS ============
    
    def test_add_participant(self):
        """Test POST /api/meetings/company/{company_id}/{meeting_id}/participants adds participant"""
        # First create a meeting
        scheduled_start = (datetime.now() + timedelta(days=20)).isoformat()
        
        create_response = self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}",
            json={
                "meeting_type": "action_plan",
                "title": f"TEST_Participant Meeting {uuid.uuid4().hex[:8]}",
                "scheduled_start": scheduled_start
            }
        )
        assert create_response.status_code == 200
        meeting_id = create_response.json()["meeting"]["id"]
        
        # Add participant
        participant_data = {
            "name": "TEST_Participante Teste",
            "email": "test_participant@teste.com",
            "role": "Analista",
            "signature_required": True
        }
        
        add_response = self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}/participants",
            json=participant_data
        )
        assert add_response.status_code == 200
        assert "participant" in add_response.json()
        
        # Verify participant added
        get_response = self.session.get(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}"
        )
        assert get_response.status_code == 200
        participants = get_response.json()["participants"]
        assert len(participants) >= 1
        
        added_participant = next(
            (p for p in participants if p["email"] == "test_participant@teste.com"),
            None
        )
        assert added_participant is not None
        assert added_participant["name"] == "TEST_Participante Teste"
        assert added_participant["signature_required"] == True
    
    def test_remove_participant(self):
        """Test DELETE /api/meetings/company/{company_id}/{meeting_id}/participants/{participant_id}"""
        # First create a meeting with a participant
        scheduled_start = (datetime.now() + timedelta(days=25)).isoformat()
        
        create_response = self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}",
            json={
                "meeting_type": "kpi_review",
                "title": f"TEST_Remove Participant {uuid.uuid4().hex[:8]}",
                "scheduled_start": scheduled_start
            }
        )
        assert create_response.status_code == 200
        meeting_id = create_response.json()["meeting"]["id"]
        
        # Add participant
        add_response = self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}/participants",
            json={
                "name": "TEST_To Remove",
                "email": "to_remove@teste.com",
                "role": "Teste"
            }
        )
        assert add_response.status_code == 200
        participant_id = add_response.json()["participant"]["id"]
        
        # Remove participant
        remove_response = self.session.delete(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}/participants/{participant_id}"
        )
        assert remove_response.status_code == 200
        
        # Verify participant removed
        get_response = self.session.get(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}"
        )
        assert get_response.status_code == 200
        participants = get_response.json()["participants"]
        removed = next(
            (p for p in participants if p["id"] == participant_id),
            None
        )
        assert removed is None
    
    # ============ MEETING WORKFLOW ============
    
    def test_send_invites(self):
        """Test POST /api/meetings/company/{company_id}/{meeting_id}/send-invites"""
        # First create a meeting with participants
        scheduled_start = (datetime.now() + timedelta(days=30)).isoformat()
        
        create_response = self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}",
            json={
                "meeting_type": "action_plan",
                "title": f"TEST_Send Invites {uuid.uuid4().hex[:8]}",
                "scheduled_start": scheduled_start
            }
        )
        assert create_response.status_code == 200
        meeting_id = create_response.json()["meeting"]["id"]
        
        # Add participant
        self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}/participants",
            json={
                "name": "TEST_Invite Participant",
                "email": "invite_test@teste.com",
                "role": "Teste"
            }
        )
        
        # Send invites
        invite_response = self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}/send-invites"
        )
        assert invite_response.status_code == 200
        assert "participants_notified" in invite_response.json()
        
        # Verify status changed to scheduled
        get_response = self.session.get(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}"
        )
        assert get_response.status_code == 200
        assert get_response.json()["status"] == "scheduled"
        assert get_response.json()["notification_sent"] == True
    
    def test_start_meeting(self):
        """Test POST /api/meetings/company/{company_id}/{meeting_id}/start"""
        # Create and schedule a meeting
        scheduled_start = (datetime.now() + timedelta(days=35)).isoformat()
        
        create_response = self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}",
            json={
                "meeting_type": "kpi_review",
                "title": f"TEST_Start Meeting {uuid.uuid4().hex[:8]}",
                "scheduled_start": scheduled_start
            }
        )
        assert create_response.status_code == 200
        meeting_id = create_response.json()["meeting"]["id"]
        
        # Start meeting
        start_response = self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}/start"
        )
        assert start_response.status_code == 200
        
        # Verify status changed to in_progress
        get_response = self.session.get(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}"
        )
        assert get_response.status_code == 200
        assert get_response.json()["status"] == "in_progress"
        assert get_response.json()["actual_start"] is not None
    
    def test_complete_meeting(self):
        """Test POST /api/meetings/company/{company_id}/{meeting_id}/complete"""
        # Create and start a meeting
        scheduled_start = (datetime.now() + timedelta(days=40)).isoformat()
        
        create_response = self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}",
            json={
                "meeting_type": "incident_alert",
                "title": f"TEST_Complete Meeting {uuid.uuid4().hex[:8]}",
                "scheduled_start": scheduled_start
            }
        )
        assert create_response.status_code == 200
        meeting_id = create_response.json()["meeting"]["id"]
        
        # Start meeting
        self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}/start"
        )
        
        # Complete meeting
        complete_response = self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}/complete"
        )
        assert complete_response.status_code == 200
        
        # Verify status changed to completed
        get_response = self.session.get(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}"
        )
        assert get_response.status_code == 200
        assert get_response.json()["status"] == "completed"
        assert get_response.json()["actual_end"] is not None


class TestMinutesModule:
    """Test suite for Digital Minutes module"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session with authentication"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD,
            "panel": TEST_PANEL
        })
        
        if login_response.status_code == 200:
            token = login_response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
        else:
            pytest.skip("Authentication failed")
    
    def test_generate_minute_for_completed_meeting(self):
        """Test POST /api/minutes/meeting/{meeting_id}/generate creates minute"""
        # Create and complete a meeting
        scheduled_start = (datetime.now() + timedelta(days=45)).isoformat()
        
        create_response = self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}",
            json={
                "meeting_type": "action_plan",
                "title": f"TEST_Minute Generation {uuid.uuid4().hex[:8]}",
                "scheduled_start": scheduled_start
            }
        )
        assert create_response.status_code == 200
        meeting_id = create_response.json()["meeting"]["id"]
        
        # Start and complete meeting
        self.session.post(f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}/start")
        self.session.post(f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}/complete")
        
        # Generate minute
        minute_response = self.session.post(
            f"{BASE_URL}/api/minutes/meeting/{meeting_id}/generate"
        )
        assert minute_response.status_code == 200
        
        data = minute_response.json()
        assert "minute" in data
        assert data["minute"]["meeting_id"] == meeting_id
        assert data["minute"]["status"] == "draft"
        assert "auto_prefilled" in data["minute"]
    
    def test_list_company_minutes(self):
        """Test GET /api/minutes/company/{company_id} returns minutes list"""
        response = self.session.get(f"{BASE_URL}/api/minutes/company/{COMPANY_ID}")
        assert response.status_code == 200
        
        minutes = response.json()
        assert isinstance(minutes, list)
    
    def test_update_minute(self):
        """Test PUT /api/minutes/company/{company_id}/{minute_id} updates minute"""
        # Create meeting and generate minute
        scheduled_start = (datetime.now() + timedelta(days=50)).isoformat()
        
        create_response = self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}",
            json={
                "meeting_type": "kpi_review",
                "title": f"TEST_Update Minute {uuid.uuid4().hex[:8]}",
                "scheduled_start": scheduled_start
            }
        )
        meeting_id = create_response.json()["meeting"]["id"]
        
        # Complete meeting and generate minute
        self.session.post(f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}/start")
        self.session.post(f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}/complete")
        
        minute_response = self.session.post(
            f"{BASE_URL}/api/minutes/meeting/{meeting_id}/generate"
        )
        minute_id = minute_response.json()["minute"]["id"]
        
        # Update minute
        update_response = self.session.put(
            f"{BASE_URL}/api/minutes/company/{COMPANY_ID}/{minute_id}",
            json={
                "decisions": "TEST_Decisões tomadas na reunião",
                "next_steps": "TEST_Próximos passos definidos",
                "observations": "TEST_Observações gerais"
            }
        )
        assert update_response.status_code == 200
        
        # Verify update
        get_response = self.session.get(
            f"{BASE_URL}/api/minutes/company/{COMPANY_ID}/{minute_id}"
        )
        assert get_response.status_code == 200
        assert get_response.json()["decisions"] == "TEST_Decisões tomadas na reunião"
        assert get_response.json()["next_steps"] == "TEST_Próximos passos definidos"
    
    def test_send_minute_for_signature(self):
        """Test POST /api/minutes/company/{company_id}/{minute_id}/send-for-signature"""
        # Create meeting with participant requiring signature
        scheduled_start = (datetime.now() + timedelta(days=55)).isoformat()
        
        create_response = self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}",
            json={
                "meeting_type": "action_plan",
                "title": f"TEST_Signature Minute {uuid.uuid4().hex[:8]}",
                "scheduled_start": scheduled_start
            }
        )
        meeting_id = create_response.json()["meeting"]["id"]
        
        # Add participant with signature required
        self.session.post(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}/participants",
            json={
                "name": "TEST_Signer",
                "email": "signer@teste.com",
                "role": "Gerente",
                "signature_required": True
            }
        )
        
        # Complete meeting and generate minute
        self.session.post(f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}/start")
        self.session.post(f"{BASE_URL}/api/meetings/company/{COMPANY_ID}/{meeting_id}/complete")
        
        minute_response = self.session.post(
            f"{BASE_URL}/api/minutes/meeting/{meeting_id}/generate"
        )
        minute_id = minute_response.json()["minute"]["id"]
        
        # Update minute with required fields
        self.session.put(
            f"{BASE_URL}/api/minutes/company/{COMPANY_ID}/{minute_id}",
            json={"decisions": "TEST_Decisões para assinatura"}
        )
        
        # Send for signature
        signature_response = self.session.post(
            f"{BASE_URL}/api/minutes/company/{COMPANY_ID}/{minute_id}/send-for-signature"
        )
        assert signature_response.status_code == 200
        assert "participants_notified" in signature_response.json()
        
        # Verify status changed
        get_response = self.session.get(
            f"{BASE_URL}/api/minutes/company/{COMPANY_ID}/{minute_id}"
        )
        assert get_response.status_code == 200
        assert get_response.json()["status"] == "in_signature"


class TestPulseModule:
    """Test suite for Pulse Campaigns module"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session with authentication"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD,
            "panel": TEST_PANEL
        })
        
        if login_response.status_code == 200:
            token = login_response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
        else:
            pytest.skip("Authentication failed")
    
    def test_get_company_settings(self):
        """Test GET /api/pulse/company/{company_id}/settings returns settings"""
        response = self.session.get(f"{BASE_URL}/api/pulse/company/{COMPANY_ID}/settings")
        assert response.status_code == 200
        
        settings = response.json()
        assert "company_id" in settings
        assert "enable_auto_meetings" in settings
        assert "high_risk_action_plan_meeting_due_days" in settings
        assert "pulse_after_action_plan_days" in settings
    
    def test_update_company_settings(self):
        """Test PUT /api/pulse/company/{company_id}/settings updates settings"""
        response = self.session.put(
            f"{BASE_URL}/api/pulse/company/{COMPANY_ID}/settings",
            json={
                "enable_auto_meetings": True,
                "high_risk_action_plan_meeting_due_days": 5,
                "pulse_after_action_plan_days": 10
            }
        )
        assert response.status_code == 200
        
        # Verify update
        get_response = self.session.get(f"{BASE_URL}/api/pulse/company/{COMPANY_ID}/settings")
        assert get_response.status_code == 200
        assert get_response.json()["high_risk_action_plan_meeting_due_days"] == 5
    
    def test_list_pulse_campaigns(self):
        """Test GET /api/pulse/company/{company_id}/campaigns returns campaigns list"""
        response = self.session.get(f"{BASE_URL}/api/pulse/company/{COMPANY_ID}/campaigns")
        assert response.status_code == 200
        
        campaigns = response.json()
        assert isinstance(campaigns, list)
    
    def test_get_pending_auto_actions(self):
        """Test GET /api/pulse/company/{company_id}/pending-actions returns pending actions"""
        response = self.session.get(f"{BASE_URL}/api/pulse/company/{COMPANY_ID}/pending-actions")
        assert response.status_code == 200
        
        data = response.json()
        assert "pending_actions" in data
        assert "count" in data


class TestSignaturesModule:
    """Test suite for Digital Signatures module"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session with authentication"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD,
            "panel": TEST_PANEL
        })
        
        if login_response.status_code == 200:
            token = login_response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
        else:
            pytest.skip("Authentication failed")
    
    def test_get_invalid_signature_token(self):
        """Test GET /api/signatures/token/{token} returns 404 for invalid token"""
        response = requests.get(f"{BASE_URL}/api/signatures/token/invalid-token-123")
        assert response.status_code == 404


class TestMeetingsFilters:
    """Test suite for Meetings filters"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test session with authentication"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD,
            "panel": TEST_PANEL
        })
        
        if login_response.status_code == 200:
            token = login_response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
        else:
            pytest.skip("Authentication failed")
    
    def test_filter_by_meeting_type(self):
        """Test filtering meetings by type"""
        response = self.session.get(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}",
            params={"meeting_type": "action_plan"}
        )
        assert response.status_code == 200
        
        meetings = response.json()
        for meeting in meetings:
            assert meeting["meeting_type"] == "action_plan"
    
    def test_filter_by_status(self):
        """Test filtering meetings by status"""
        response = self.session.get(
            f"{BASE_URL}/api/meetings/company/{COMPANY_ID}",
            params={"status": "draft"}
        )
        assert response.status_code == 200
        
        meetings = response.json()
        for meeting in meetings:
            assert meeting["status"] == "draft"


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
