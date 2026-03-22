"""
TAREFA 4 - CRM + ACEITE + FOLLOW-UP Tests
Tests for:
- CRM Pipeline stages
- Lead management (CRUD)
- Task management
- Follow-up email system
- LGPD acceptance flow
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


class TestCRMStages:
    """Test CRM pipeline stages endpoint"""
    
    def test_get_stages_returns_7_stages(self):
        """GET /api/crm/stages returns 7 pipeline stages"""
        response = requests.get(f"{BASE_URL}/api/crm/stages")
        assert response.status_code == 200
        
        stages = response.json()
        assert len(stages) == 7
        
        # Verify stage IDs
        stage_ids = [s["id"] for s in stages]
        expected_ids = ["novo", "qualificado", "reuniao", "proposta", "negociacao", "ganho", "perdido"]
        assert stage_ids == expected_ids
        
        # Verify each stage has required fields
        for stage in stages:
            assert "id" in stage
            assert "label" in stage
            assert "color" in stage
            assert "order" in stage


class TestCRMPipeline:
    """Test CRM pipeline endpoint"""
    
    @pytest.fixture
    def auth_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code != 200:
            pytest.skip("Admin login failed")
        return response.json()["access_token"]
    
    def test_get_pipeline_returns_leads_grouped_by_stage(self, auth_token):
        """GET /api/crm/pipeline returns leads grouped by stage for Kanban view"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/crm/pipeline", headers=headers)
        
        assert response.status_code == 200
        
        pipeline = response.json()
        assert isinstance(pipeline, list)
        assert len(pipeline) == 7  # 7 stages
        
        # Verify each stage has required fields
        for stage in pipeline:
            assert "id" in stage
            assert "label" in stage
            assert "leads" in stage
            assert "count" in stage
            assert isinstance(stage["leads"], list)
            assert stage["count"] == len(stage["leads"])


class TestCRMLeads:
    """Test CRM leads endpoints"""
    
    @pytest.fixture
    def auth_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code != 200:
            pytest.skip("Admin login failed")
        return response.json()["access_token"]
    
    def test_get_leads_list(self, auth_token):
        """GET /api/crm/leads returns list of all leads with filters"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/crm/leads", headers=headers)
        
        assert response.status_code == 200
        
        leads = response.json()
        assert isinstance(leads, list)
        
        # Verify lead structure if there are leads
        if len(leads) > 0:
            lead = leads[0]
            assert "id" in lead
            assert "tipo" in lead
            assert "stage" in lead
    
    def test_get_leads_with_type_filter(self, auth_token):
        """GET /api/crm/leads with lead_type filter"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # Test empresa filter
        response = requests.get(f"{BASE_URL}/api/crm/leads?lead_type=empresa", headers=headers)
        assert response.status_code == 200
        leads = response.json()
        for lead in leads:
            assert lead["tipo"] == "empresa"
    
    def test_get_lead_detail(self, auth_token):
        """GET /api/crm/leads/{lead_type}/{lead_id} returns lead details with tasks and email history"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # First get a lead
        response = requests.get(f"{BASE_URL}/api/crm/leads", headers=headers)
        leads = response.json()
        
        if len(leads) == 0:
            pytest.skip("No leads available for testing")
        
        lead = leads[0]
        lead_type = lead["tipo"]
        lead_id = lead["id"]
        
        # Get lead detail
        response = requests.get(f"{BASE_URL}/api/crm/leads/{lead_type}/{lead_id}", headers=headers)
        assert response.status_code == 200
        
        detail = response.json()
        assert detail["id"] == lead_id
        assert detail["tipo"] == lead_type
        assert "tasks" in detail
        assert "email_history" in detail
        assert isinstance(detail["tasks"], list)
        assert isinstance(detail["email_history"], list)
    
    def test_update_lead_stage(self, auth_token):
        """PUT /api/crm/leads/{lead_type}/{lead_id} updates lead stage"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # First get a lead
        response = requests.get(f"{BASE_URL}/api/crm/leads", headers=headers)
        leads = response.json()
        
        if len(leads) == 0:
            pytest.skip("No leads available for testing")
        
        lead = leads[0]
        lead_type = lead["tipo"]
        lead_id = lead["id"]
        original_stage = lead.get("stage", "novo")
        
        # Update to a different stage
        new_stage = "qualificado" if original_stage != "qualificado" else "reuniao"
        
        response = requests.put(
            f"{BASE_URL}/api/crm/leads/{lead_type}/{lead_id}",
            headers=headers,
            json={"stage": new_stage}
        )
        assert response.status_code == 200
        
        # Verify update
        response = requests.get(f"{BASE_URL}/api/crm/leads/{lead_type}/{lead_id}", headers=headers)
        updated_lead = response.json()
        assert updated_lead["stage"] == new_stage
        
        # Restore original stage
        requests.put(
            f"{BASE_URL}/api/crm/leads/{lead_type}/{lead_id}",
            headers=headers,
            json={"stage": original_stage}
        )


class TestCRMTasks:
    """Test CRM tasks endpoints"""
    
    @pytest.fixture
    def auth_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code != 200:
            pytest.skip("Admin login failed")
        return response.json()["access_token"]
    
    @pytest.fixture
    def test_lead(self, auth_token):
        """Get a lead for task testing"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/crm/leads", headers=headers)
        leads = response.json()
        if len(leads) == 0:
            pytest.skip("No leads available for testing")
        return leads[0]
    
    def test_create_task(self, auth_token, test_lead):
        """POST /api/crm/tasks creates a new task"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        task_data = {
            "lead_id": test_lead["id"],
            "lead_type": test_lead["tipo"],
            "title": f"TEST_Task_{uuid.uuid4().hex[:8]}",
            "description": "Test task description",
            "due_date": (datetime.now() + timedelta(days=1)).strftime("%Y-%m-%d"),
            "due_time": "10:00",
            "priority": "alta",
            "task_type": "follow_up"
        }
        
        response = requests.post(f"{BASE_URL}/api/crm/tasks", headers=headers, json=task_data)
        assert response.status_code == 200
        
        result = response.json()
        assert "id" in result
        assert result["message"] == "Tarefa criada com sucesso"
        
        # Cleanup - delete the task
        task_id = result["id"]
        requests.delete(f"{BASE_URL}/api/crm/tasks/{task_id}", headers=headers)
    
    def test_get_tasks_list(self, auth_token):
        """GET /api/crm/tasks returns tasks list"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        response = requests.get(f"{BASE_URL}/api/crm/tasks", headers=headers)
        assert response.status_code == 200
        
        tasks = response.json()
        assert isinstance(tasks, list)
        
        # Verify task structure if there are tasks
        if len(tasks) > 0:
            task = tasks[0]
            assert "id" in task
            assert "title" in task
            assert "status" in task
            assert "due_date" in task
    
    def test_update_task_complete(self, auth_token, test_lead):
        """PUT /api/crm/tasks/{task_id} updates task (complete)"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # Create a task first
        task_data = {
            "lead_id": test_lead["id"],
            "lead_type": test_lead["tipo"],
            "title": f"TEST_Complete_Task_{uuid.uuid4().hex[:8]}",
            "due_date": datetime.now().strftime("%Y-%m-%d"),
            "priority": "media",
            "task_type": "follow_up"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/crm/tasks", headers=headers, json=task_data)
        task_id = create_response.json()["id"]
        
        # Update task to completed
        response = requests.put(
            f"{BASE_URL}/api/crm/tasks/{task_id}",
            headers=headers,
            json={"status": "concluida"}
        )
        assert response.status_code == 200
        
        # Verify task is completed
        tasks_response = requests.get(f"{BASE_URL}/api/crm/tasks", headers=headers)
        tasks = tasks_response.json()
        task = next((t for t in tasks if t["id"] == task_id), None)
        if task:
            assert task["status"] == "concluida"
            assert "completed_at" in task
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/crm/tasks/{task_id}", headers=headers)
    
    def test_delete_task(self, auth_token, test_lead):
        """DELETE /api/crm/tasks/{task_id} removes task"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # Create a task first
        task_data = {
            "lead_id": test_lead["id"],
            "lead_type": test_lead["tipo"],
            "title": f"TEST_Delete_Task_{uuid.uuid4().hex[:8]}",
            "due_date": datetime.now().strftime("%Y-%m-%d"),
            "priority": "baixa",
            "task_type": "primeiro_contato"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/crm/tasks", headers=headers, json=task_data)
        task_id = create_response.json()["id"]
        
        # Delete task
        response = requests.delete(f"{BASE_URL}/api/crm/tasks/{task_id}", headers=headers)
        assert response.status_code == 200
        
        # Verify task is deleted
        tasks_response = requests.get(f"{BASE_URL}/api/crm/tasks", headers=headers)
        tasks = tasks_response.json()
        task = next((t for t in tasks if t["id"] == task_id), None)
        assert task is None


class TestCRMFollowUp:
    """Test CRM follow-up email endpoint"""
    
    @pytest.fixture
    def auth_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code != 200:
            pytest.skip("Admin login failed")
        return response.json()["access_token"]
    
    @pytest.fixture
    def test_lead(self, auth_token):
        """Get a lead for follow-up testing"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/crm/leads", headers=headers)
        leads = response.json()
        # Find a lead with email
        for lead in leads:
            if lead.get("email"):
                return lead
        if len(leads) > 0:
            return leads[0]
        pytest.skip("No leads available for testing")
    
    def test_send_follow_up_email(self, auth_token, test_lead):
        """POST /api/crm/follow-up sends follow-up email and creates task"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        follow_up_data = {
            "lead_id": test_lead["id"],
            "lead_type": test_lead["tipo"],
            "subject": "Test Follow-up Subject",
            "message": "Test follow-up message content",
            "schedule_task": True,
            "task_days": 3
        }
        
        response = requests.post(f"{BASE_URL}/api/crm/follow-up", headers=headers, json=follow_up_data)
        assert response.status_code == 200
        
        result = response.json()
        assert result["message"] == "Follow-up enviado com sucesso"
        assert "email_sent" in result
        assert "task_created" in result
        
        # If task was created, clean it up
        if result.get("task_id"):
            requests.delete(f"{BASE_URL}/api/crm/tasks/{result['task_id']}", headers=headers)


class TestLGPDAcceptance:
    """Test LGPD acceptance flow"""
    
    @pytest.fixture
    def auth_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code != 200:
            pytest.skip("Admin login failed")
        return response.json()["access_token"]
    
    def test_validate_invalid_token(self):
        """GET /api/acceptance/validate/{token_type}/{token} returns invalid for bad token"""
        response = requests.get(f"{BASE_URL}/api/acceptance/validate/lgpd_consent/invalid_token_12345")
        assert response.status_code == 200
        
        result = response.json()
        assert result["valid"] == False
    
    def test_accept_lgpd_invalid_token(self):
        """POST /api/crm/accept-lgpd/{token} returns 404 for invalid token"""
        response = requests.post(f"{BASE_URL}/api/crm/accept-lgpd/invalid_token_12345")
        assert response.status_code == 404


class TestCRMStats:
    """Test CRM stats endpoint"""
    
    @pytest.fixture
    def auth_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code != 200:
            pytest.skip("Admin login failed")
        return response.json()["access_token"]
    
    def test_get_crm_stats(self, auth_token):
        """GET /api/crm/stats returns CRM statistics"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        response = requests.get(f"{BASE_URL}/api/crm/stats", headers=headers)
        assert response.status_code == 200
        
        stats = response.json()
        assert "stages" in stats
        assert "tasks" in stats
        assert "lgpd_aceitos" in stats
        assert "total_leads" in stats
        
        # Verify tasks structure
        assert "pendentes" in stats["tasks"]
        assert "hoje" in stats["tasks"]
        assert "atrasadas" in stats["tasks"]


class TestCRMEmailHistory:
    """Test CRM email history endpoint"""
    
    @pytest.fixture
    def auth_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code != 200:
            pytest.skip("Admin login failed")
        return response.json()["access_token"]
    
    def test_get_email_history(self, auth_token):
        """GET /api/crm/email-history/{lead_type}/{lead_id} returns email history"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # Get a lead first
        response = requests.get(f"{BASE_URL}/api/crm/leads", headers=headers)
        leads = response.json()
        
        if len(leads) == 0:
            pytest.skip("No leads available for testing")
        
        lead = leads[0]
        
        response = requests.get(
            f"{BASE_URL}/api/crm/email-history/{lead['tipo']}/{lead['id']}",
            headers=headers
        )
        assert response.status_code == 200
        
        emails = response.json()
        assert isinstance(emails, list)


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
