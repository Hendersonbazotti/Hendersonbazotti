"""
TAREFA 14 - Mini Diagnóstico Rápido NR-1
Tests for diagnostic quiz endpoints and scoring logic
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')


class TestDiagnosticoQuestions:
    """Tests for GET /api/diagnostico/questions endpoint"""
    
    def test_get_questions_returns_10_questions(self):
        """Verify endpoint returns exactly 10 questions"""
        response = requests.get(f"{BASE_URL}/api/diagnostico/questions")
        assert response.status_code == 200
        
        data = response.json()
        assert data["total"] == 10
        assert len(data["questions"]) == 10
        assert data["max_score"] == 30
    
    def test_questions_have_required_fields(self):
        """Verify each question has id, category, question, and options"""
        response = requests.get(f"{BASE_URL}/api/diagnostico/questions")
        data = response.json()
        
        for q in data["questions"]:
            assert "id" in q
            assert "category" in q
            assert "question" in q
            assert "options" in q
            assert len(q["options"]) == 4  # Each question has 4 options
    
    def test_options_have_value_and_label(self):
        """Verify each option has value (0-3) and label"""
        response = requests.get(f"{BASE_URL}/api/diagnostico/questions")
        data = response.json()
        
        for q in data["questions"]:
            values = [opt["value"] for opt in q["options"]]
            assert sorted(values) == [0, 1, 2, 3]
            for opt in q["options"]:
                assert "label" in opt
                assert isinstance(opt["label"], str)


class TestDiagnosticoScoring:
    """Tests for score calculation and color thresholds"""
    
    def test_score_vermelho_zero_points(self):
        """Score 0 (0%) should return vermelho"""
        answers = [{"question_id": i, "answer": 0} for i in range(1, 11)]
        response = requests.post(
            f"{BASE_URL}/api/diagnostico/submit",
            json={"answers": answers, "nome": "TEST_vermelho_0"}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        assert data["result"]["score"] == 0
        assert data["result"]["percentage"] == 0
        assert data["result"]["color"] == "vermelho"
        assert "risco significativo" in data["result"]["title"].lower()
    
    def test_score_vermelho_11_points(self):
        """Score 11 (36.7%) should return vermelho (boundary)"""
        # 11 points: 3+3+3+2+0+0+0+0+0+0 = 11
        answers = [
            {"question_id": 1, "answer": 3},
            {"question_id": 2, "answer": 3},
            {"question_id": 3, "answer": 3},
            {"question_id": 4, "answer": 2},
            {"question_id": 5, "answer": 0},
            {"question_id": 6, "answer": 0},
            {"question_id": 7, "answer": 0},
            {"question_id": 8, "answer": 0},
            {"question_id": 9, "answer": 0},
            {"question_id": 10, "answer": 0}
        ]
        response = requests.post(
            f"{BASE_URL}/api/diagnostico/submit",
            json={"answers": answers, "nome": "TEST_vermelho_11"}
        )
        data = response.json()
        assert data["result"]["score"] == 11
        assert data["result"]["color"] == "vermelho"
    
    def test_score_amarelo_12_points(self):
        """Score 12 (40%) should return amarelo (boundary)"""
        # 12 points: 3+3+3+3+0+0+0+0+0+0 = 12
        answers = [
            {"question_id": 1, "answer": 3},
            {"question_id": 2, "answer": 3},
            {"question_id": 3, "answer": 3},
            {"question_id": 4, "answer": 3},
            {"question_id": 5, "answer": 0},
            {"question_id": 6, "answer": 0},
            {"question_id": 7, "answer": 0},
            {"question_id": 8, "answer": 0},
            {"question_id": 9, "answer": 0},
            {"question_id": 10, "answer": 0}
        ]
        response = requests.post(
            f"{BASE_URL}/api/diagnostico/submit",
            json={"answers": answers, "nome": "TEST_amarelo_12"}
        )
        data = response.json()
        assert data["result"]["score"] == 12
        assert data["result"]["color"] == "amarelo"
        assert "precisa de atenção" in data["result"]["title"].lower()
    
    def test_score_amarelo_20_points(self):
        """Score 20 (66.7%) should return amarelo (boundary)"""
        # 20 points: 2+2+2+2+2+2+2+2+2+2 = 20
        answers = [{"question_id": i, "answer": 2} for i in range(1, 11)]
        response = requests.post(
            f"{BASE_URL}/api/diagnostico/submit",
            json={"answers": answers, "nome": "TEST_amarelo_20"}
        )
        data = response.json()
        assert data["result"]["score"] == 20
        assert data["result"]["color"] == "amarelo"
    
    def test_score_verde_21_points(self):
        """Score 21 (70%) should return verde (boundary)"""
        # 21 points: 3+3+3+3+3+3+3+0+0+0 = 21
        answers = [
            {"question_id": 1, "answer": 3},
            {"question_id": 2, "answer": 3},
            {"question_id": 3, "answer": 3},
            {"question_id": 4, "answer": 3},
            {"question_id": 5, "answer": 3},
            {"question_id": 6, "answer": 3},
            {"question_id": 7, "answer": 3},
            {"question_id": 8, "answer": 0},
            {"question_id": 9, "answer": 0},
            {"question_id": 10, "answer": 0}
        ]
        response = requests.post(
            f"{BASE_URL}/api/diagnostico/submit",
            json={"answers": answers, "nome": "TEST_verde_21"}
        )
        data = response.json()
        assert data["result"]["score"] == 21
        assert data["result"]["color"] == "verde"
        assert "bem encaminhada" in data["result"]["title"].lower()
    
    def test_score_verde_30_points(self):
        """Score 30 (100%) should return verde"""
        answers = [{"question_id": i, "answer": 3} for i in range(1, 11)]
        response = requests.post(
            f"{BASE_URL}/api/diagnostico/submit",
            json={"answers": answers, "nome": "TEST_verde_30"}
        )
        data = response.json()
        assert data["result"]["score"] == 30
        assert data["result"]["percentage"] == 100
        assert data["result"]["color"] == "verde"


class TestDiagnosticoSubmission:
    """Tests for POST /api/diagnostico/submit endpoint"""
    
    def test_submit_creates_lead_with_all_fields(self):
        """Verify lead is created with all provided fields"""
        answers = [{"question_id": i, "answer": 1} for i in range(1, 11)]
        response = requests.post(
            f"{BASE_URL}/api/diagnostico/submit",
            json={
                "answers": answers,
                "nome": "TEST_Full Lead",
                "email": "test_full_lead@example.com",
                "whatsapp": "(11) 99999-9999",
                "empresa": "Test Company",
                "perfil": "empresa"
            }
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["success"] is True
        assert "lead_id" in data
        assert len(data["lead_id"]) > 0
    
    def test_submit_returns_recommendations(self):
        """Verify result includes recommendations list"""
        answers = [{"question_id": i, "answer": 1} for i in range(1, 11)]
        response = requests.post(
            f"{BASE_URL}/api/diagnostico/submit",
            json={"answers": answers, "nome": "TEST_Recommendations"}
        )
        data = response.json()
        
        assert "recommendations" in data["result"]
        assert isinstance(data["result"]["recommendations"], list)
        assert len(data["result"]["recommendations"]) == 5
    
    def test_submit_returns_category_results(self):
        """Verify result includes category breakdown"""
        answers = [{"question_id": i, "answer": 2} for i in range(1, 11)]
        response = requests.post(
            f"{BASE_URL}/api/diagnostico/submit",
            json={"answers": answers, "nome": "TEST_Categories"}
        )
        data = response.json()
        
        assert "category_results" in data["result"]
        assert len(data["result"]["category_results"]) == 10
        
        for cat in data["result"]["category_results"]:
            assert "category" in cat
            assert "label" in cat
            assert "score" in cat
            assert "max" in cat
            assert "percentage" in cat
    
    def test_submit_with_email_sends_email(self):
        """Verify email_sent is true when email provided"""
        answers = [{"question_id": i, "answer": 1} for i in range(1, 11)]
        response = requests.post(
            f"{BASE_URL}/api/diagnostico/submit",
            json={
                "answers": answers,
                "nome": "TEST_Email Sent",
                "email": "test_email_sent@example.com"
            }
        )
        data = response.json()
        assert data["email_sent"] is True
    
    def test_submit_without_email_no_email_sent(self):
        """Verify email_sent is false when no email provided"""
        answers = [{"question_id": i, "answer": 1} for i in range(1, 11)]
        response = requests.post(
            f"{BASE_URL}/api/diagnostico/submit",
            json={"answers": answers, "nome": "TEST_No Email"}
        )
        data = response.json()
        assert data["email_sent"] is False
    
    def test_submit_without_nome_no_email_sent(self):
        """Verify email_sent is false when no nome provided (even with email)"""
        answers = [{"question_id": i, "answer": 1} for i in range(1, 11)]
        response = requests.post(
            f"{BASE_URL}/api/diagnostico/submit",
            json={"answers": answers, "email": "test_no_nome@example.com"}
        )
        data = response.json()
        assert data["email_sent"] is False


class TestDiagnosticoLeads:
    """Tests for GET /api/diagnostico/leads endpoint"""
    
    def test_leads_endpoint_returns_list(self):
        """Verify leads endpoint returns list with stats"""
        response = requests.get(f"{BASE_URL}/api/diagnostico/leads")
        assert response.status_code == 200
        
        data = response.json()
        assert "leads" in data
        assert "total" in data
        assert "by_color" in data
        assert isinstance(data["leads"], list)
    
    def test_leads_by_color_stats(self):
        """Verify by_color contains verde, amarelo, vermelho counts"""
        response = requests.get(f"{BASE_URL}/api/diagnostico/leads")
        data = response.json()
        
        assert "verde" in data["by_color"]
        assert "amarelo" in data["by_color"]
        assert "vermelho" in data["by_color"]
        
        # Total should match sum of colors
        total_by_color = sum(data["by_color"].values())
        assert total_by_color == data["total"]


class TestDiagnosticoValidation:
    """Tests for input validation"""
    
    def test_submit_with_invalid_email_format(self):
        """Verify 422 error for invalid email format"""
        answers = [{"question_id": i, "answer": 1} for i in range(1, 11)]
        response = requests.post(
            f"{BASE_URL}/api/diagnostico/submit",
            json={
                "answers": answers,
                "nome": "TEST_Invalid Email",
                "email": "not-an-email"
            }
        )
        assert response.status_code == 422
    
    def test_submit_with_empty_answers(self):
        """Verify handling of empty answers array"""
        response = requests.post(
            f"{BASE_URL}/api/diagnostico/submit",
            json={"answers": [], "nome": "TEST_Empty Answers"}
        )
        # Should still work, just with 0 score
        assert response.status_code == 200
        data = response.json()
        assert data["result"]["score"] == 0
