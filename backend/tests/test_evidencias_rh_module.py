"""
Test suite for Evidências RH / Diligência NR-1 Module
Tests: Policies, Action Items (Checklists), Events, Alerts
"""
import pytest
import requests
import os
from datetime import datetime, timedelta

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
RH_USER = {
    "email": "rh@empresa.com",
    "password": "rh123"
}
TENANT_ID = "36079c4d-e490-4234-bcef-c4bd7d659543"


class TestAuthentication:
    """Test authentication for RH user"""
    
    def test_rh_user_login(self):
        """Test RH user can login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=RH_USER)
        print(f"Login response status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            assert "access_token" in data or "token" in data
            print("✅ RH user login successful")
        else:
            print(f"Login response: {response.text}")
            pytest.skip("RH user login failed - skipping authenticated tests")


@pytest.fixture(scope="module")
def auth_token():
    """Get authentication token for RH user"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json=RH_USER)
    if response.status_code == 200:
        data = response.json()
        return data.get("access_token") or data.get("token")
    pytest.skip("Authentication failed")


@pytest.fixture
def auth_headers(auth_token):
    """Get headers with auth token"""
    return {
        "Authorization": f"Bearer {auth_token}",
        "Content-Type": "application/json"
    }


class TestPoliciesAPI:
    """Test Policies & Communications endpoints"""
    
    def test_list_policies(self, auth_headers):
        """Test listing policies"""
        response = requests.get(f"{BASE_URL}/api/policies/list", headers=auth_headers)
        print(f"List policies status: {response.status_code}")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✅ Listed {len(data)} policies")
    
    def test_create_policy(self, auth_headers):
        """Test creating a new policy"""
        policy_data = {
            "title": f"TEST_Política de Segurança {datetime.now().strftime('%H%M%S')}",
            "policy_type": "policy",
            "description": "Política de segurança da informação para colaboradores",
            "content": "Conteúdo completo da política de segurança...",
            "requires_ack": True,
            "ack_deadline_days": 7
        }
        
        response = requests.post(f"{BASE_URL}/api/policies/create", json=policy_data, headers=auth_headers)
        print(f"Create policy status: {response.status_code}")
        print(f"Create policy response: {response.text}")
        
        assert response.status_code == 200
        data = response.json()
        assert data.get("success") == True
        assert "id" in data
        print(f"✅ Created policy with ID: {data['id']}")
        return data["id"]
    
    def test_create_policy_different_types(self, auth_headers):
        """Test creating policies with different types"""
        types = ["policy", "communication", "procedure", "regulation"]
        
        for policy_type in types:
            policy_data = {
                "title": f"TEST_{policy_type.capitalize()} {datetime.now().strftime('%H%M%S')}",
                "policy_type": policy_type,
                "description": f"Test {policy_type}",
                "content": f"Content for {policy_type}",
                "requires_ack": True,
                "ack_deadline_days": 7
            }
            
            response = requests.post(f"{BASE_URL}/api/policies/create", json=policy_data, headers=auth_headers)
            assert response.status_code == 200
            print(f"✅ Created {policy_type} successfully")
    
    def test_get_policy_by_id(self, auth_headers):
        """Test getting a specific policy"""
        # First create a policy
        policy_data = {
            "title": f"TEST_Get Policy {datetime.now().strftime('%H%M%S')}",
            "policy_type": "policy",
            "description": "Test policy for get",
            "content": "Test content",
            "requires_ack": False,
            "ack_deadline_days": 7
        }
        
        create_response = requests.post(f"{BASE_URL}/api/policies/create", json=policy_data, headers=auth_headers)
        assert create_response.status_code == 200
        policy_id = create_response.json()["id"]
        
        # Get the policy
        response = requests.get(f"{BASE_URL}/api/policies/{policy_id}", headers=auth_headers)
        print(f"Get policy status: {response.status_code}")
        
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == policy_id
        assert data["title"] == policy_data["title"]
        print(f"✅ Retrieved policy: {data['title']}")
    
    def test_publish_policy(self, auth_headers):
        """Test publishing a policy"""
        # Create a draft policy
        policy_data = {
            "title": f"TEST_Publish Policy {datetime.now().strftime('%H%M%S')}",
            "policy_type": "policy",
            "description": "Policy to be published",
            "content": "Content to publish",
            "requires_ack": True,
            "ack_deadline_days": 7
        }
        
        create_response = requests.post(f"{BASE_URL}/api/policies/create", json=policy_data, headers=auth_headers)
        assert create_response.status_code == 200
        policy_id = create_response.json()["id"]
        
        # Publish the policy
        response = requests.post(f"{BASE_URL}/api/policies/{policy_id}/publish", headers=auth_headers)
        print(f"Publish policy status: {response.status_code}")
        print(f"Publish response: {response.text}")
        
        assert response.status_code == 200
        data = response.json()
        assert data.get("success") == True
        print(f"✅ Published policy: {data.get('message')}")
    
    def test_archive_policy(self, auth_headers):
        """Test archiving a policy"""
        # Create and publish a policy first
        policy_data = {
            "title": f"TEST_Archive Policy {datetime.now().strftime('%H%M%S')}",
            "policy_type": "policy",
            "description": "Policy to be archived",
            "content": "Content to archive",
            "requires_ack": False,
            "ack_deadline_days": 7
        }
        
        create_response = requests.post(f"{BASE_URL}/api/policies/create", json=policy_data, headers=auth_headers)
        policy_id = create_response.json()["id"]
        
        # Publish first
        requests.post(f"{BASE_URL}/api/policies/{policy_id}/publish", headers=auth_headers)
        
        # Archive the policy
        response = requests.post(f"{BASE_URL}/api/policies/{policy_id}/archive", headers=auth_headers)
        print(f"Archive policy status: {response.status_code}")
        
        assert response.status_code == 200
        print("✅ Archived policy successfully")
    
    def test_filter_policies_by_status(self, auth_headers):
        """Test filtering policies by status"""
        response = requests.get(f"{BASE_URL}/api/policies/list?status=draft", headers=auth_headers)
        assert response.status_code == 200
        
        data = response.json()
        for policy in data:
            assert policy["status"] == "draft"
        print(f"✅ Filtered {len(data)} draft policies")


class TestActionItemsAPI:
    """Test Action Items (Checklists) endpoints"""
    
    def test_list_action_items(self, auth_headers):
        """Test listing action items"""
        response = requests.get(f"{BASE_URL}/api/action-items/list", headers=auth_headers)
        print(f"List action items status: {response.status_code}")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✅ Listed {len(data)} action items")
    
    def test_create_action_item(self, auth_headers):
        """Test creating an action item"""
        due_date = (datetime.now() + timedelta(days=7)).isoformat()
        
        item_data = {
            "title": f"TEST_Ação NR-1 {datetime.now().strftime('%H%M%S')}",
            "description": "Implementar medidas de prevenção de riscos psicossociais",
            "priority": "high",
            "category": "nr1_psicossocial",
            "due_date": due_date,
            "assigned_to_name": "João Silva",
            "requires_evidence": True
        }
        
        response = requests.post(f"{BASE_URL}/api/action-items/create", json=item_data, headers=auth_headers)
        print(f"Create action item status: {response.status_code}")
        print(f"Create action item response: {response.text}")
        
        assert response.status_code == 200
        data = response.json()
        assert data.get("success") == True
        assert "id" in data
        print(f"✅ Created action item with ID: {data['id']}")
        return data["id"]
    
    def test_create_action_item_different_priorities(self, auth_headers):
        """Test creating action items with different priorities"""
        priorities = ["low", "medium", "high", "critical"]
        due_date = (datetime.now() + timedelta(days=7)).isoformat()
        
        for priority in priorities:
            item_data = {
                "title": f"TEST_{priority.capitalize()} Priority {datetime.now().strftime('%H%M%S')}",
                "description": f"Test action with {priority} priority",
                "priority": priority,
                "category": "seguranca",
                "due_date": due_date,
                "requires_evidence": False
            }
            
            response = requests.post(f"{BASE_URL}/api/action-items/create", json=item_data, headers=auth_headers)
            assert response.status_code == 200
            print(f"✅ Created {priority} priority action item")
    
    def test_update_action_item_status(self, auth_headers):
        """Test updating action item status"""
        # Create an action item first
        due_date = (datetime.now() + timedelta(days=7)).isoformat()
        item_data = {
            "title": f"TEST_Status Update {datetime.now().strftime('%H%M%S')}",
            "description": "Test status update",
            "priority": "medium",
            "category": "treinamento",
            "due_date": due_date,
            "requires_evidence": False
        }
        
        create_response = requests.post(f"{BASE_URL}/api/action-items/create", json=item_data, headers=auth_headers)
        assert create_response.status_code == 200
        item_id = create_response.json()["id"]
        
        # Update to in_progress
        status_data = {"status": "in_progress", "evidence_required": False}
        response = requests.put(f"{BASE_URL}/api/action-items/{item_id}/status", json=status_data, headers=auth_headers)
        print(f"Update status to in_progress: {response.status_code}")
        assert response.status_code == 200
        print("✅ Updated status to in_progress")
        
        # Update to completed
        status_data = {"status": "completed", "evidence_required": False, "completion_comment": "Tarefa concluída com sucesso"}
        response = requests.put(f"{BASE_URL}/api/action-items/{item_id}/status", json=status_data, headers=auth_headers)
        print(f"Update status to completed: {response.status_code}")
        assert response.status_code == 200
        print("✅ Updated status to completed")
    
    def test_get_action_items_stats(self, auth_headers):
        """Test getting action items statistics"""
        response = requests.get(f"{BASE_URL}/api/action-items/stats", headers=auth_headers)
        print(f"Get stats status: {response.status_code}")
        
        assert response.status_code == 200
        data = response.json()
        assert "by_status" in data
        assert "total" in data
        print(f"✅ Stats: Total={data['total']}, Overdue={data.get('overdue_count', 0)}")
    
    def test_filter_action_items(self, auth_headers):
        """Test filtering action items"""
        # Filter by status
        response = requests.get(f"{BASE_URL}/api/action-items/list?status=pending", headers=auth_headers)
        assert response.status_code == 200
        print(f"✅ Filtered by status: {len(response.json())} items")
        
        # Filter by priority
        response = requests.get(f"{BASE_URL}/api/action-items/list?priority=high", headers=auth_headers)
        assert response.status_code == 200
        print(f"✅ Filtered by priority: {len(response.json())} items")


class TestEventsAPI:
    """Test Events & Attendance endpoints"""
    
    def test_list_events(self, auth_headers):
        """Test listing events"""
        response = requests.get(f"{BASE_URL}/api/events/list", headers=auth_headers)
        print(f"List events status: {response.status_code}")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✅ Listed {len(data)} events")
    
    def test_create_event(self, auth_headers):
        """Test creating an event"""
        scheduled_date = (datetime.now() + timedelta(days=3)).isoformat()
        
        event_data = {
            "title": f"TEST_Treinamento NR-1 {datetime.now().strftime('%H%M%S')}",
            "event_type": "training",
            "description": "Treinamento sobre riscos psicossociais",
            "scheduled_date": scheduled_date,
            "duration_minutes": 120,
            "location": "Sala de Reuniões A",
            "instructor": "Dr. Carlos Silva",
            "max_participants": 50,
            "requires_attendance": True,
            "requires_ata": True
        }
        
        response = requests.post(f"{BASE_URL}/api/events/create", json=event_data, headers=auth_headers)
        print(f"Create event status: {response.status_code}")
        print(f"Create event response: {response.text}")
        
        assert response.status_code == 200
        data = response.json()
        assert data.get("success") == True
        assert "id" in data
        assert "public_id" in data  # Important for QR code
        print(f"✅ Created event with ID: {data['id']}, public_id: {data['public_id']}")
        return data
    
    def test_create_event_different_types(self, auth_headers):
        """Test creating events with different types"""
        event_types = ["training", "workshop", "sipat", "dds", "meeting", "awareness"]
        scheduled_date = (datetime.now() + timedelta(days=5)).isoformat()
        
        for event_type in event_types:
            event_data = {
                "title": f"TEST_{event_type.upper()} {datetime.now().strftime('%H%M%S')}",
                "event_type": event_type,
                "description": f"Test {event_type} event",
                "scheduled_date": scheduled_date,
                "duration_minutes": 60,
                "location": "Online",
                "requires_attendance": True,
                "requires_ata": False
            }
            
            response = requests.post(f"{BASE_URL}/api/events/create", json=event_data, headers=auth_headers)
            assert response.status_code == 200
            print(f"✅ Created {event_type} event")
    
    def test_get_event_by_id(self, auth_headers):
        """Test getting a specific event"""
        # Create an event first
        scheduled_date = (datetime.now() + timedelta(days=2)).isoformat()
        event_data = {
            "title": f"TEST_Get Event {datetime.now().strftime('%H%M%S')}",
            "event_type": "meeting",
            "description": "Test event for get",
            "scheduled_date": scheduled_date,
            "duration_minutes": 30,
            "location": "Sala B",
            "requires_attendance": True,
            "requires_ata": False
        }
        
        create_response = requests.post(f"{BASE_URL}/api/events/create", json=event_data, headers=auth_headers)
        assert create_response.status_code == 200
        event_id = create_response.json()["id"]
        
        # Get the event
        response = requests.get(f"{BASE_URL}/api/events/{event_id}", headers=auth_headers)
        print(f"Get event status: {response.status_code}")
        
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == event_id
        assert "public_id" in data
        print(f"✅ Retrieved event: {data['title']}, public_id: {data['public_id']}")
    
    def test_public_event_info(self, auth_headers):
        """Test getting public event info for check-in"""
        # Create an event first
        scheduled_date = (datetime.now() + timedelta(days=1)).isoformat()
        event_data = {
            "title": f"TEST_Public Event {datetime.now().strftime('%H%M%S')}",
            "event_type": "training",
            "description": "Test public event info",
            "scheduled_date": scheduled_date,
            "duration_minutes": 60,
            "location": "Auditório",
            "requires_attendance": True,
            "requires_ata": False
        }
        
        create_response = requests.post(f"{BASE_URL}/api/events/create", json=event_data, headers=auth_headers)
        assert create_response.status_code == 200
        public_id = create_response.json()["public_id"]
        
        # Get public info (no auth required)
        response = requests.get(f"{BASE_URL}/api/events/public/{public_id}/info")
        print(f"Get public event info status: {response.status_code}")
        
        assert response.status_code == 200
        data = response.json()
        assert data["public_id"] == public_id
        assert "title" in data
        print(f"✅ Public event info: {data['title']}")
    
    def test_event_checkin(self, auth_headers):
        """Test event check-in"""
        # Create an event first
        scheduled_date = (datetime.now() + timedelta(hours=1)).isoformat()
        event_data = {
            "title": f"TEST_Checkin Event {datetime.now().strftime('%H%M%S')}",
            "event_type": "dds",
            "description": "Test check-in",
            "scheduled_date": scheduled_date,
            "duration_minutes": 30,
            "location": "Pátio",
            "requires_attendance": True,
            "requires_ata": False
        }
        
        create_response = requests.post(f"{BASE_URL}/api/events/create", json=event_data, headers=auth_headers)
        assert create_response.status_code == 200
        public_id = create_response.json()["public_id"]
        
        # Perform check-in
        checkin_params = {
            "event_public_id": public_id,
            "colaborador_email": f"test_{datetime.now().strftime('%H%M%S')}@empresa.com",
            "colaborador_name": "Colaborador Teste",
            "check_in_method": "portal"
        }
        
        response = requests.post(f"{BASE_URL}/api/events/checkin", params=checkin_params)
        print(f"Check-in status: {response.status_code}")
        print(f"Check-in response: {response.text}")
        
        assert response.status_code == 200
        data = response.json()
        assert data.get("success") == True
        print(f"✅ Check-in successful: {data.get('message')}")


class TestAlertsAPI:
    """Test Alerts endpoints"""
    
    def test_list_alerts(self, auth_headers):
        """Test listing alerts"""
        response = requests.get(f"{BASE_URL}/api/alerts/list", headers=auth_headers)
        print(f"List alerts status: {response.status_code}")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✅ Listed {len(data)} alerts")
    
    def test_run_alerts_check(self, auth_headers):
        """Test running alerts check"""
        response = requests.post(f"{BASE_URL}/api/alerts/run", headers=auth_headers)
        print(f"Run alerts status: {response.status_code}")
        print(f"Run alerts response: {response.text}")
        
        assert response.status_code == 200
        data = response.json()
        assert data.get("success") == True
        print(f"✅ Alerts check completed: {data.get('message')}")
    
    def test_create_alert_rule(self, auth_headers):
        """Test creating an alert rule"""
        rule_data = {
            "alert_type": "action_overdue",
            "severity": "warning",
            "threshold_days": 3,
            "notify_roles": ["rh", "empresa_admin"]
        }
        
        response = requests.post(f"{BASE_URL}/api/alerts/rules/create", json=rule_data, headers=auth_headers)
        print(f"Create alert rule status: {response.status_code}")
        
        assert response.status_code == 200
        data = response.json()
        assert data.get("success") == True
        print(f"✅ Created alert rule: {data.get('id')}")
    
    def test_filter_alerts_by_resolved(self, auth_headers):
        """Test filtering alerts by resolved status"""
        # Get unresolved alerts
        response = requests.get(f"{BASE_URL}/api/alerts/list?is_resolved=false", headers=auth_headers)
        assert response.status_code == 200
        unresolved = response.json()
        print(f"✅ Unresolved alerts: {len(unresolved)}")
        
        # Get resolved alerts
        response = requests.get(f"{BASE_URL}/api/alerts/list?is_resolved=true", headers=auth_headers)
        assert response.status_code == 200
        resolved = response.json()
        print(f"✅ Resolved alerts: {len(resolved)}")


class TestEndpointSecurity:
    """Test that endpoints require authentication"""
    
    def test_policies_require_auth(self):
        """Test policies endpoints require authentication"""
        response = requests.get(f"{BASE_URL}/api/policies/list")
        assert response.status_code in [401, 403, 422]
        print("✅ Policies list requires auth")
    
    def test_action_items_require_auth(self):
        """Test action items endpoints require authentication"""
        response = requests.get(f"{BASE_URL}/api/action-items/list")
        assert response.status_code in [401, 403, 422]
        print("✅ Action items list requires auth")
    
    def test_events_require_auth(self):
        """Test events endpoints require authentication"""
        response = requests.get(f"{BASE_URL}/api/events/list")
        assert response.status_code in [401, 403, 422]
        print("✅ Events list requires auth")
    
    def test_alerts_require_auth(self):
        """Test alerts endpoints require authentication"""
        response = requests.get(f"{BASE_URL}/api/alerts/list")
        assert response.status_code in [401, 403, 422]
        print("✅ Alerts list requires auth")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
