"""
Test suite for Treinamento de Gestores module
Tests all endpoints for the manager training system:
- GET /api/treinamento-gestores/info - Training info with agenda
- GET /api/treinamento-gestores/videos - 8 training videos
- GET /api/treinamento-gestores/questoes - 20 questions (no answers)
- GET /api/treinamento-gestores/gestores - List of managers with progress
- GET /api/treinamento-gestores/evolucao - Real-time evolution stats
- POST /api/treinamento-gestores/video/action - Start/Pause/Finish video
- POST /api/treinamento-gestores/exam/start - Start 1h exam timer
- POST /api/treinamento-gestores/quiz/submit - Submit quiz and get results
"""

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

@pytest.fixture(scope="module")
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture(scope="module")
def test_gestor_id(api_client):
    """Get a gestor ID for testing"""
    response = api_client.get(f"{BASE_URL}/api/treinamento-gestores/gestores")
    if response.status_code == 200 and response.json():
        return response.json()[0]['id']
    pytest.skip("No gestores available for testing")


class TestTreinamentoInfo:
    """Tests for GET /api/treinamento-gestores/info"""
    
    def test_info_returns_200(self, api_client):
        response = api_client.get(f"{BASE_URL}/api/treinamento-gestores/info")
        assert response.status_code == 200
        print("✓ GET /api/treinamento-gestores/info returns 200")
    
    def test_info_has_required_fields(self, api_client):
        response = api_client.get(f"{BASE_URL}/api/treinamento-gestores/info")
        data = response.json()
        assert "titulo" in data
        assert "descricao" in data
        assert "agenda" in data
        assert "data" in data
        print("✓ Info has required fields: titulo, descricao, agenda, data")
    
    def test_agenda_has_12_items(self, api_client):
        """Agenda should have 8 videos + 2 pauses + 1 lunch + 1 exam = 12 items"""
        response = api_client.get(f"{BASE_URL}/api/treinamento-gestores/info")
        data = response.json()
        agenda = data.get("agenda", [])
        assert len(agenda) == 12, f"Expected 12 agenda items, got {len(agenda)}"
        print(f"✓ Agenda has 12 items (8 videos + 2 pauses + 1 lunch + 1 exam)")
    
    def test_agenda_types_correct(self, api_client):
        """Verify agenda has correct types"""
        response = api_client.get(f"{BASE_URL}/api/treinamento-gestores/info")
        data = response.json()
        agenda = data.get("agenda", [])
        
        videos = [a for a in agenda if a.get("tipo") == "video"]
        pausas = [a for a in agenda if a.get("tipo") == "pausa"]
        almocos = [a for a in agenda if a.get("tipo") == "almoco"]
        provas = [a for a in agenda if a.get("tipo") == "prova"]
        
        assert len(videos) == 8, f"Expected 8 videos, got {len(videos)}"
        assert len(pausas) == 2, f"Expected 2 pauses, got {len(pausas)}"
        assert len(almocos) == 1, f"Expected 1 lunch, got {len(almocos)}"
        assert len(provas) == 1, f"Expected 1 exam, got {len(provas)}"
        print("✓ Agenda types: 8 videos, 2 pauses, 1 lunch, 1 exam")


class TestVideos:
    """Tests for GET /api/treinamento-gestores/videos"""
    
    def test_videos_returns_200(self, api_client):
        response = api_client.get(f"{BASE_URL}/api/treinamento-gestores/videos")
        assert response.status_code == 200
        print("✓ GET /api/treinamento-gestores/videos returns 200")
    
    def test_videos_count_is_8(self, api_client):
        response = api_client.get(f"{BASE_URL}/api/treinamento-gestores/videos")
        data = response.json()
        assert len(data) == 8, f"Expected 8 videos, got {len(data)}"
        print("✓ Videos endpoint returns 8 videos")
    
    def test_video_has_required_fields(self, api_client):
        response = api_client.get(f"{BASE_URL}/api/treinamento-gestores/videos")
        data = response.json()
        video = data[0]
        required_fields = ["id", "ordem", "titulo", "descricao", "duracao", "duracao_segundos"]
        for field in required_fields:
            assert field in video, f"Video missing field: {field}"
        print("✓ Videos have required fields: id, ordem, titulo, descricao, duracao, duracao_segundos")


class TestQuestoes:
    """Tests for GET /api/treinamento-gestores/questoes"""
    
    def test_questoes_returns_200(self, api_client):
        response = api_client.get(f"{BASE_URL}/api/treinamento-gestores/questoes")
        assert response.status_code == 200
        print("✓ GET /api/treinamento-gestores/questoes returns 200")
    
    def test_questoes_count_is_20(self, api_client):
        response = api_client.get(f"{BASE_URL}/api/treinamento-gestores/questoes")
        data = response.json()
        assert len(data) == 20, f"Expected 20 questions, got {len(data)}"
        print("✓ Questoes endpoint returns 20 questions")
    
    def test_questoes_mix_types(self, api_client):
        """Should have 10 multiple choice + 10 true/false"""
        response = api_client.get(f"{BASE_URL}/api/treinamento-gestores/questoes")
        data = response.json()
        
        multipla = [q for q in data if q.get("tipo") == "multipla_escolha"]
        vf = [q for q in data if q.get("tipo") == "verdadeiro_falso"]
        
        assert len(multipla) == 10, f"Expected 10 multipla_escolha, got {len(multipla)}"
        assert len(vf) == 10, f"Expected 10 verdadeiro_falso, got {len(vf)}"
        print("✓ Questions mix: 10 multipla_escolha + 10 verdadeiro_falso")
    
    def test_questoes_no_resposta_correta(self, api_client):
        """Questions should NOT include resposta_correta"""
        response = api_client.get(f"{BASE_URL}/api/treinamento-gestores/questoes")
        data = response.json()
        
        for q in data:
            assert "resposta_correta" not in q, f"Question {q['id']} should not have resposta_correta"
        print("✓ Questions do NOT include resposta_correta (security)")


class TestGestores:
    """Tests for GET /api/treinamento-gestores/gestores"""
    
    def test_gestores_returns_200(self, api_client):
        response = api_client.get(f"{BASE_URL}/api/treinamento-gestores/gestores")
        assert response.status_code == 200
        print("✓ GET /api/treinamento-gestores/gestores returns 200")
    
    def test_gestores_has_list(self, api_client):
        response = api_client.get(f"{BASE_URL}/api/treinamento-gestores/gestores")
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0, "Expected at least one gestor"
        print(f"✓ Gestores endpoint returns {len(data)} gestores")
    
    def test_gestor_has_progresso(self, api_client):
        response = api_client.get(f"{BASE_URL}/api/treinamento-gestores/gestores")
        data = response.json()
        gestor = data[0]
        assert "progresso" in gestor, "Gestor should have progresso field"
        print("✓ Gestor has progresso field")


class TestEvolucao:
    """Tests for GET /api/treinamento-gestores/evolucao"""
    
    def test_evolucao_returns_200(self, api_client):
        response = api_client.get(f"{BASE_URL}/api/treinamento-gestores/evolucao")
        assert response.status_code == 200
        print("✓ GET /api/treinamento-gestores/evolucao returns 200")
    
    def test_evolucao_has_summary_fields(self, api_client):
        response = api_client.get(f"{BASE_URL}/api/treinamento-gestores/evolucao")
        data = response.json()
        
        required_fields = ["total_gestores", "videos_concluidos", "provas_realizadas", 
                          "aprovados", "reprovados", "em_andamento", "gestores"]
        for field in required_fields:
            assert field in data, f"Evolucao missing field: {field}"
        print("✓ Evolucao has all summary fields")


class TestVideoAction:
    """Tests for POST /api/treinamento-gestores/video/action"""
    
    def test_video_action_start(self, api_client, test_gestor_id):
        response = api_client.post(f"{BASE_URL}/api/treinamento-gestores/video/action", json={
            "gestor_id": test_gestor_id,
            "video_id": "video_3",
            "action": "start"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        assert data["action"] == "start"
        print("✓ POST video/action with action=start works")
    
    def test_video_action_pause(self, api_client, test_gestor_id):
        response = api_client.post(f"{BASE_URL}/api/treinamento-gestores/video/action", json={
            "gestor_id": test_gestor_id,
            "video_id": "video_3",
            "action": "pause"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        assert data["action"] == "pause"
        print("✓ POST video/action with action=pause works")
    
    def test_video_action_finish(self, api_client, test_gestor_id):
        response = api_client.post(f"{BASE_URL}/api/treinamento-gestores/video/action", json={
            "gestor_id": test_gestor_id,
            "video_id": "video_3",
            "action": "finish"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        assert data["action"] == "finish"
        print("✓ POST video/action with action=finish works")
    
    def test_video_action_invalid(self, api_client, test_gestor_id):
        response = api_client.post(f"{BASE_URL}/api/treinamento-gestores/video/action", json={
            "gestor_id": test_gestor_id,
            "video_id": "video_3",
            "action": "invalid_action"
        })
        assert response.status_code == 400
        print("✓ POST video/action with invalid action returns 400")


class TestExamStart:
    """Tests for POST /api/treinamento-gestores/exam/start"""
    
    def test_exam_start_requires_all_videos(self, api_client):
        """Exam should fail if not all 8 videos watched"""
        # Use a new gestor ID that hasn't watched videos
        gestores = api_client.get(f"{BASE_URL}/api/treinamento-gestores/gestores").json()
        # Find a gestor with less than 8 videos watched
        for g in gestores:
            watched = len(g.get("progresso", {}).get("videos_watched", []))
            if watched < 8:
                response = api_client.post(f"{BASE_URL}/api/treinamento-gestores/exam/start", json={
                    "gestor_id": g["id"]
                })
                assert response.status_code == 400
                assert "8 vídeos" in response.json().get("detail", "")
                print("✓ POST exam/start requires all 8 videos watched")
                return
        pytest.skip("All gestores have watched 8 videos")


class TestQuizSubmit:
    """Tests for POST /api/treinamento-gestores/quiz/submit"""
    
    def test_quiz_submit_passing_score(self, api_client):
        """Test quiz submission with passing score (14+ correct)"""
        # Get a gestor and prepare them for quiz
        gestores = api_client.get(f"{BASE_URL}/api/treinamento-gestores/gestores").json()
        # Find a gestor that hasn't completed quiz yet
        test_gestor = None
        for g in gestores:
            if not g.get("progresso", {}).get("quiz_completed"):
                test_gestor = g
                break
        
        if not test_gestor:
            pytest.skip("All gestores have completed quiz")
        
        gestor_id = test_gestor["id"]
        
        # Mark all videos as finished
        for i in range(1, 9):
            api_client.post(f"{BASE_URL}/api/treinamento-gestores/video/action", json={
                "gestor_id": gestor_id,
                "video_id": f"video_{i}",
                "action": "finish"
            })
        
        # Start exam
        api_client.post(f"{BASE_URL}/api/treinamento-gestores/exam/start", json={
            "gestor_id": gestor_id
        })
        
        # Submit quiz with all correct answers
        correct_answers = [
            {"question_id": "q1", "answer": "B"},
            {"question_id": "q2", "answer": "Falso"},
            {"question_id": "q3", "answer": "C"},
            {"question_id": "q4", "answer": "Verdadeiro"},
            {"question_id": "q5", "answer": "C"},
            {"question_id": "q6", "answer": "Verdadeiro"},
            {"question_id": "q7", "answer": "C"},
            {"question_id": "q8", "answer": "Verdadeiro"},
            {"question_id": "q9", "answer": "C"},
            {"question_id": "q10", "answer": "Verdadeiro"},
            {"question_id": "q11", "answer": "B"},
            {"question_id": "q12", "answer": "Falso"},
            {"question_id": "q13", "answer": "B"},
            {"question_id": "q14", "answer": "Falso"},
            {"question_id": "q15", "answer": "B"},
            {"question_id": "q16", "answer": "Verdadeiro"},
            {"question_id": "q17", "answer": "B"},
            {"question_id": "q18", "answer": "Verdadeiro"},
            {"question_id": "q19", "answer": "B"},
            {"question_id": "q20", "answer": "Verdadeiro"}
        ]
        
        response = api_client.post(f"{BASE_URL}/api/treinamento-gestores/quiz/submit", json={
            "gestor_id": gestor_id,
            "answers": correct_answers
        })
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        assert data["passed"] == True
        assert data["correct_count"] == 20
        assert data["score"] == 10.0
        assert "certificate_id" in data
        print("✓ POST quiz/submit with passing score returns certificate")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
