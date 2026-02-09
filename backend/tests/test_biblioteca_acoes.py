"""
Test suite for Biblioteca de Ações (Action Library) - NR-1 Module
Tests:
- GET /api/nr1/action-plans - System action plans
- GET /api/action-library/custom - List custom actions
- POST /api/action-library/custom - Create custom action
- PUT /api/action-library/custom/{id} - Update custom action
- DELETE /api/action-library/custom/{id} - Delete custom action
"""

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
TEST_EMAIL = "empresa@teste.com"
TEST_PASSWORD = "teste123"


@pytest.fixture(scope="module")
def auth_token():
    """Get authentication token for empresa user"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": TEST_EMAIL,
        "password": TEST_PASSWORD,
        "panel": "empresa"
    })
    assert response.status_code == 200, f"Login failed: {response.text}"
    data = response.json()
    # API returns access_token instead of token
    token = data.get("access_token") or data.get("token")
    assert token, "No token in response"
    return token


@pytest.fixture(scope="module")
def auth_headers(auth_token):
    """Get headers with auth token"""
    return {
        "Authorization": f"Bearer {auth_token}",
        "Content-Type": "application/json"
    }


class TestSystemActionPlans:
    """Tests for system action plans endpoint"""
    
    def test_get_action_plans_returns_200(self, auth_headers):
        """GET /api/nr1/action-plans should return 200"""
        response = requests.get(f"{BASE_URL}/api/nr1/action-plans", headers=auth_headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
    
    def test_action_plans_has_all_risk_levels(self, auth_headers):
        """Action plans should have low, medium, high risk levels"""
        response = requests.get(f"{BASE_URL}/api/nr1/action-plans", headers=auth_headers)
        data = response.json()
        
        assert "low" in data, "Missing 'low' risk level"
        assert "medium" in data, "Missing 'medium' risk level"
        assert "high" in data, "Missing 'high' risk level"
    
    def test_low_risk_plan_structure(self, auth_headers):
        """Low risk plan should have correct structure"""
        response = requests.get(f"{BASE_URL}/api/nr1/action-plans", headers=auth_headers)
        data = response.json()
        
        low = data["low"]
        assert "title" in low, "Missing title in low risk plan"
        assert "description" in low, "Missing description in low risk plan"
        assert "actions" in low, "Missing actions in low risk plan"
        assert "next_step" in low, "Missing next_step in low risk plan"
        assert isinstance(low["actions"], list), "Actions should be a list"
        assert len(low["actions"]) > 0, "Low risk should have at least one action"
    
    def test_medium_risk_plan_structure(self, auth_headers):
        """Medium risk plan should have correct structure"""
        response = requests.get(f"{BASE_URL}/api/nr1/action-plans", headers=auth_headers)
        data = response.json()
        
        medium = data["medium"]
        assert "title" in medium, "Missing title in medium risk plan"
        assert "actions" in medium, "Missing actions in medium risk plan"
        assert len(medium["actions"]) > 0, "Medium risk should have at least one action"
    
    def test_high_risk_plan_structure(self, auth_headers):
        """High risk plan should have correct structure"""
        response = requests.get(f"{BASE_URL}/api/nr1/action-plans", headers=auth_headers)
        data = response.json()
        
        high = data["high"]
        assert "title" in high, "Missing title in high risk plan"
        assert "actions" in high, "Missing actions in high risk plan"
        assert len(high["actions"]) > 0, "High risk should have at least one action"
    
    def test_action_item_structure(self, auth_headers):
        """Each action item should have action, responsible, deadline, evidence"""
        response = requests.get(f"{BASE_URL}/api/nr1/action-plans", headers=auth_headers)
        data = response.json()
        
        # Check first action in low risk
        action = data["low"]["actions"][0]
        assert "action" in action, "Missing 'action' field"
        assert "responsible" in action, "Missing 'responsible' field"
        assert "deadline" in action, "Missing 'deadline' field"
        assert "evidence" in action, "Missing 'evidence' field"


class TestCustomActionsCRUD:
    """Tests for custom actions CRUD operations"""
    
    def test_list_custom_actions_returns_200(self, auth_headers):
        """GET /api/action-library/custom should return 200"""
        response = requests.get(f"{BASE_URL}/api/action-library/custom", headers=auth_headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
    
    def test_list_custom_actions_returns_list(self, auth_headers):
        """GET /api/action-library/custom should return a list"""
        response = requests.get(f"{BASE_URL}/api/action-library/custom", headers=auth_headers)
        data = response.json()
        assert isinstance(data, list), f"Expected list, got {type(data)}"
    
    def test_create_custom_action(self, auth_headers):
        """POST /api/action-library/custom should create a new action"""
        unique_id = str(uuid.uuid4())[:8]
        action_data = {
            "action": f"TEST_Ação de teste {unique_id}",
            "description": "Descrição da ação de teste",
            "responsible": "RH / Gestores",
            "deadline": "30 dias",
            "evidence": "Atas de reunião, fotos",
            "category": "organizacional",
            "risk_level": "medium",
            "tips": "Dica de implementação"
        }
        
        response = requests.post(f"{BASE_URL}/api/action-library/custom", json=action_data, headers=auth_headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "action" in data, "Response should contain action"
        assert data["action"]["action"] == action_data["action"], "Action title mismatch"
        assert data["action"]["responsible"] == action_data["responsible"], "Responsible mismatch"
        assert "id" in data["action"], "Action should have an ID"
        
        # Store for cleanup
        return data["action"]["id"]
    
    def test_create_and_verify_custom_action(self, auth_headers):
        """Create action and verify it appears in list"""
        unique_id = str(uuid.uuid4())[:8]
        action_data = {
            "action": f"TEST_Verificar persistência {unique_id}",
            "description": "Teste de persistência",
            "responsible": "TI",
            "deadline": "15 dias",
            "evidence": "Logs do sistema",
            "category": "treinamento",
            "risk_level": "low",
            "tips": ""
        }
        
        # Create
        create_response = requests.post(f"{BASE_URL}/api/action-library/custom", json=action_data, headers=auth_headers)
        assert create_response.status_code == 200
        created_action = create_response.json()["action"]
        action_id = created_action["id"]
        
        # Verify in list
        list_response = requests.get(f"{BASE_URL}/api/action-library/custom", headers=auth_headers)
        assert list_response.status_code == 200
        actions = list_response.json()
        
        found = any(a["id"] == action_id for a in actions)
        assert found, f"Created action {action_id} not found in list"
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/action-library/custom/{action_id}", headers=auth_headers)
    
    def test_update_custom_action(self, auth_headers):
        """PUT /api/action-library/custom/{id} should update action"""
        # First create an action
        unique_id = str(uuid.uuid4())[:8]
        action_data = {
            "action": f"TEST_Ação para atualizar {unique_id}",
            "description": "Original",
            "responsible": "RH",
            "deadline": "30 dias",
            "evidence": "",
            "category": "organizacional",
            "risk_level": "medium",
            "tips": ""
        }
        
        create_response = requests.post(f"{BASE_URL}/api/action-library/custom", json=action_data, headers=auth_headers)
        assert create_response.status_code == 200
        action_id = create_response.json()["action"]["id"]
        
        # Update the action
        updated_data = {
            "action": f"TEST_Ação ATUALIZADA {unique_id}",
            "description": "Atualizado",
            "responsible": "Diretoria",
            "deadline": "60 dias",
            "evidence": "Relatórios",
            "category": "politica",
            "risk_level": "high",
            "tips": "Nova dica"
        }
        
        update_response = requests.put(f"{BASE_URL}/api/action-library/custom/{action_id}", json=updated_data, headers=auth_headers)
        assert update_response.status_code == 200, f"Expected 200, got {update_response.status_code}: {update_response.text}"
        
        # Verify update in list
        list_response = requests.get(f"{BASE_URL}/api/action-library/custom", headers=auth_headers)
        actions = list_response.json()
        updated_action = next((a for a in actions if a["id"] == action_id), None)
        
        assert updated_action is not None, "Updated action not found"
        assert updated_action["action"] == updated_data["action"], "Action title not updated"
        assert updated_action["responsible"] == updated_data["responsible"], "Responsible not updated"
        assert updated_action["risk_level"] == updated_data["risk_level"], "Risk level not updated"
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/action-library/custom/{action_id}", headers=auth_headers)
    
    def test_delete_custom_action(self, auth_headers):
        """DELETE /api/action-library/custom/{id} should soft delete action"""
        # First create an action
        unique_id = str(uuid.uuid4())[:8]
        action_data = {
            "action": f"TEST_Ação para deletar {unique_id}",
            "description": "",
            "responsible": "RH",
            "deadline": "7 dias",
            "evidence": "",
            "category": "organizacional",
            "risk_level": "low",
            "tips": ""
        }
        
        create_response = requests.post(f"{BASE_URL}/api/action-library/custom", json=action_data, headers=auth_headers)
        assert create_response.status_code == 200
        action_id = create_response.json()["action"]["id"]
        
        # Delete the action
        delete_response = requests.delete(f"{BASE_URL}/api/action-library/custom/{action_id}", headers=auth_headers)
        assert delete_response.status_code == 200, f"Expected 200, got {delete_response.status_code}: {delete_response.text}"
        
        # Verify not in list anymore
        list_response = requests.get(f"{BASE_URL}/api/action-library/custom", headers=auth_headers)
        actions = list_response.json()
        found = any(a["id"] == action_id for a in actions)
        assert not found, f"Deleted action {action_id} should not appear in list"
    
    def test_create_action_missing_required_fields(self, auth_headers):
        """POST with missing required fields should fail"""
        # Missing 'action' field
        action_data = {
            "responsible": "RH",
            "deadline": "30 dias"
        }
        
        response = requests.post(f"{BASE_URL}/api/action-library/custom", json=action_data, headers=auth_headers)
        assert response.status_code == 422, f"Expected 422 for missing fields, got {response.status_code}"
    
    def test_update_nonexistent_action(self, auth_headers):
        """PUT on nonexistent action should return 404"""
        fake_id = str(uuid.uuid4())
        action_data = {
            "action": "Test",
            "responsible": "RH",
            "deadline": "30 dias"
        }
        
        response = requests.put(f"{BASE_URL}/api/action-library/custom/{fake_id}", json=action_data, headers=auth_headers)
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
    
    def test_delete_nonexistent_action(self, auth_headers):
        """DELETE on nonexistent action should return 404"""
        fake_id = str(uuid.uuid4())
        
        response = requests.delete(f"{BASE_URL}/api/action-library/custom/{fake_id}", headers=auth_headers)
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"


class TestActionLibraryAuth:
    """Tests for authentication requirements"""
    
    def test_list_custom_actions_requires_auth(self):
        """GET /api/action-library/custom without auth should fail"""
        response = requests.get(f"{BASE_URL}/api/action-library/custom")
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
    
    def test_create_custom_action_requires_auth(self):
        """POST /api/action-library/custom without auth should fail"""
        action_data = {
            "action": "Test",
            "responsible": "RH",
            "deadline": "30 dias"
        }
        response = requests.post(f"{BASE_URL}/api/action-library/custom", json=action_data)
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"


# Cleanup fixture to remove test data after all tests
@pytest.fixture(scope="module", autouse=True)
def cleanup_test_actions(auth_headers):
    """Cleanup TEST_ prefixed actions after tests"""
    yield
    # After all tests, cleanup
    try:
        response = requests.get(f"{BASE_URL}/api/action-library/custom", headers=auth_headers)
        if response.status_code == 200:
            actions = response.json()
            for action in actions:
                if action.get("action", "").startswith("TEST_"):
                    requests.delete(f"{BASE_URL}/api/action-library/custom/{action['id']}", headers=auth_headers)
    except Exception as e:
        print(f"Cleanup error: {e}")
