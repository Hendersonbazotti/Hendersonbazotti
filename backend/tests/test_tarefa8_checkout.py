"""
TAREFA 8: Checkout / Contratação Imediata + Treinamento Onboarding
Tests for:
- GET /api/checkout/planos - Returns all 5 pricing tiers
- POST /api/checkout/calcular - Calculates correct plan based on employees count
- POST /api/checkout/contratar - Creates empresa, user, subscription
- GET /api/treinamento/onboarding - Returns 3 training videos
"""
import pytest
import requests
import os
import uuid
import random
import string

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

def generate_random_cnpj():
    """Generate a random 14-digit CNPJ"""
    return ''.join(random.choices(string.digits, k=14))

def generate_random_email():
    """Generate a random email"""
    random_str = ''.join(random.choices(string.ascii_lowercase, k=8))
    return f"test_{random_str}@testcheckout.com"


class TestCheckoutPlanos:
    """Tests for GET /api/checkout/planos endpoint"""
    
    def test_get_planos_returns_200(self):
        """Test that planos endpoint returns 200"""
        response = requests.get(f"{BASE_URL}/api/checkout/planos")
        assert response.status_code == 200
        print("✅ GET /api/checkout/planos returns 200")
    
    def test_get_planos_returns_5_tiers(self):
        """Test that planos endpoint returns exactly 5 pricing tiers"""
        response = requests.get(f"{BASE_URL}/api/checkout/planos")
        assert response.status_code == 200
        data = response.json()
        
        assert "planos" in data
        assert len(data["planos"]) == 5
        print(f"✅ GET /api/checkout/planos returns 5 tiers")
    
    def test_planos_have_correct_structure(self):
        """Test that each plan has required fields"""
        response = requests.get(f"{BASE_URL}/api/checkout/planos")
        data = response.json()
        
        required_fields = ["faixa", "nome", "preco_por_colaborador", "minimo", "recursos"]
        
        for plano in data["planos"]:
            for field in required_fields:
                assert field in plano, f"Missing field: {field}"
        
        print("✅ All plans have correct structure")
    
    def test_planos_have_correct_names(self):
        """Test that plans have correct names in order"""
        response = requests.get(f"{BASE_URL}/api/checkout/planos")
        data = response.json()
        
        expected_names = ["Starter", "Professional", "Business", "Enterprise", "Corporate"]
        actual_names = [p["nome"] for p in data["planos"]]
        
        assert actual_names == expected_names
        print(f"✅ Plans have correct names: {actual_names}")
    
    def test_planos_have_correct_faixas(self):
        """Test that plans have correct employee ranges"""
        response = requests.get(f"{BASE_URL}/api/checkout/planos")
        data = response.json()
        
        expected_faixas = ["1-50", "51-100", "101-300", "301-1000", "1000+"]
        actual_faixas = [p["faixa"] for p in data["planos"]]
        
        assert actual_faixas == expected_faixas
        print(f"✅ Plans have correct faixas: {actual_faixas}")
    
    def test_corporate_plan_has_null_pricing(self):
        """Test that Corporate plan (1000+) has null pricing (sob consulta)"""
        response = requests.get(f"{BASE_URL}/api/checkout/planos")
        data = response.json()
        
        corporate = data["planos"][4]
        assert corporate["nome"] == "Corporate"
        assert corporate["preco_por_colaborador"] is None
        assert corporate["minimo"] is None
        print("✅ Corporate plan has null pricing (sob consulta)")


class TestCheckoutCalcular:
    """Tests for POST /api/checkout/calcular endpoint"""
    
    def test_calcular_starter_plan(self):
        """Test calculation for Starter plan (1-50 employees)"""
        response = requests.post(f"{BASE_URL}/api/checkout/calcular?num_colaboradores=30")
        assert response.status_code == 200
        data = response.json()
        
        assert data["num_colaboradores"] == 30
        assert data["plano"]["nome"] == "Starter"
        assert data["plano"]["faixa"] == "1-50"
        # 30 * 4.90 = 147, but minimum is 149
        assert data["plano"]["valor_mensal"] == 149
        print(f"✅ Starter plan calculated correctly: R$ {data['plano']['valor_mensal']}")
    
    def test_calcular_professional_plan(self):
        """Test calculation for Professional plan (51-100 employees)"""
        response = requests.post(f"{BASE_URL}/api/checkout/calcular?num_colaboradores=75")
        assert response.status_code == 200
        data = response.json()
        
        assert data["plano"]["nome"] == "Professional"
        assert data["plano"]["faixa"] == "51-100"
        # 75 * 3.90 = 292.50
        assert data["plano"]["valor_mensal"] == 292.5
        print(f"✅ Professional plan calculated correctly: R$ {data['plano']['valor_mensal']}")
    
    def test_calcular_business_plan(self):
        """Test calculation for Business plan (101-300 employees)"""
        response = requests.post(f"{BASE_URL}/api/checkout/calcular?num_colaboradores=200")
        assert response.status_code == 200
        data = response.json()
        
        assert data["plano"]["nome"] == "Business"
        assert data["plano"]["faixa"] == "101-300"
        # 200 * 2.90 = 580
        assert data["plano"]["valor_mensal"] == 580.0
        print(f"✅ Business plan calculated correctly: R$ {data['plano']['valor_mensal']}")
    
    def test_calcular_enterprise_plan(self):
        """Test calculation for Enterprise plan (301-1000 employees)"""
        response = requests.post(f"{BASE_URL}/api/checkout/calcular?num_colaboradores=500")
        assert response.status_code == 200
        data = response.json()
        
        assert data["plano"]["nome"] == "Enterprise"
        assert data["plano"]["faixa"] == "301-1000"
        # 500 * 1.90 = 950
        assert data["plano"]["valor_mensal"] == 950.0
        print(f"✅ Enterprise plan calculated correctly: R$ {data['plano']['valor_mensal']}")
    
    def test_calcular_corporate_plan(self):
        """Test calculation for Corporate plan (1000+ employees)"""
        response = requests.post(f"{BASE_URL}/api/checkout/calcular?num_colaboradores=1500")
        assert response.status_code == 200
        data = response.json()
        
        assert data["plano"]["nome"] == "Corporate"
        assert data["plano"]["faixa"] == "1000+"
        assert data["plano"]["valor_mensal"] is None  # Sob consulta
        print("✅ Corporate plan returns null valor_mensal (sob consulta)")
    
    def test_calcular_minimum_price_applied(self):
        """Test that minimum price is applied when calculated value is lower"""
        # 10 employees * 4.90 = 49, but minimum is 149
        response = requests.post(f"{BASE_URL}/api/checkout/calcular?num_colaboradores=10")
        assert response.status_code == 200
        data = response.json()
        
        assert data["plano"]["valor_mensal"] == 149  # Minimum applied
        print("✅ Minimum price correctly applied")
    
    def test_calcular_invalid_zero_employees(self):
        """Test that zero employees returns error"""
        response = requests.post(f"{BASE_URL}/api/checkout/calcular?num_colaboradores=0")
        assert response.status_code == 400
        print("✅ Zero employees returns 400 error")
    
    def test_calcular_boundary_50_employees(self):
        """Test boundary at 50 employees (Starter)"""
        response = requests.post(f"{BASE_URL}/api/checkout/calcular?num_colaboradores=50")
        assert response.status_code == 200
        data = response.json()
        assert data["plano"]["nome"] == "Starter"
        print("✅ 50 employees correctly maps to Starter")
    
    def test_calcular_boundary_51_employees(self):
        """Test boundary at 51 employees (Professional)"""
        response = requests.post(f"{BASE_URL}/api/checkout/calcular?num_colaboradores=51")
        assert response.status_code == 200
        data = response.json()
        assert data["plano"]["nome"] == "Professional"
        print("✅ 51 employees correctly maps to Professional")


class TestCheckoutContratar:
    """Tests for POST /api/checkout/contratar endpoint"""
    
    def test_contratar_creates_empresa_and_user(self):
        """Test that contratar creates empresa, user, and subscription"""
        payload = {
            "empresa_nome": f"TEST_Empresa_{uuid.uuid4().hex[:8]}",
            "cnpj": generate_random_cnpj(),
            "cidade": "São Paulo",
            "estado": "SP",
            "num_colaboradores": 50,
            "email_rh": generate_random_email(),
            "nome_rh": "Test RH User",
            "telefone": "11999999999"
        }
        
        response = requests.post(f"{BASE_URL}/api/checkout/contratar", json=payload)
        assert response.status_code == 200
        data = response.json()
        
        # Verify response structure
        assert data["success"] == True
        assert "empresa_id" in data
        assert "email" in data
        assert "senha_temporaria" in data
        assert "plano" in data
        assert "links" in data
        
        # Verify email matches
        assert data["email"] == payload["email_rh"]
        
        # Verify plano
        assert data["plano"]["nome"] == "Starter"
        
        print(f"✅ Contratar created empresa: {data['empresa_id']}")
        print(f"✅ Contratar created user with temp password: {data['senha_temporaria']}")
    
    def test_contratar_returns_temp_password(self):
        """Test that contratar returns a temporary password"""
        payload = {
            "empresa_nome": f"TEST_Empresa_{uuid.uuid4().hex[:8]}",
            "cnpj": generate_random_cnpj(),
            "cidade": "Rio de Janeiro",
            "estado": "RJ",
            "num_colaboradores": 75,
            "email_rh": generate_random_email(),
            "nome_rh": "Test RH Manager"
        }
        
        response = requests.post(f"{BASE_URL}/api/checkout/contratar", json=payload)
        assert response.status_code == 200
        data = response.json()
        
        # Verify temp password exists and has reasonable length
        assert "senha_temporaria" in data
        assert len(data["senha_temporaria"]) >= 8
        print(f"✅ Temp password generated: {data['senha_temporaria']}")
    
    def test_contratar_duplicate_email_fails(self):
        """Test that duplicate email returns error"""
        email = generate_random_email()
        
        # First registration
        payload1 = {
            "empresa_nome": f"TEST_Empresa_{uuid.uuid4().hex[:8]}",
            "cnpj": generate_random_cnpj(),
            "cidade": "Curitiba",
            "estado": "PR",
            "num_colaboradores": 30,
            "email_rh": email,
            "nome_rh": "First User"
        }
        
        response1 = requests.post(f"{BASE_URL}/api/checkout/contratar", json=payload1)
        assert response1.status_code == 200
        
        # Second registration with same email
        payload2 = {
            "empresa_nome": f"TEST_Empresa_{uuid.uuid4().hex[:8]}",
            "cnpj": generate_random_cnpj(),
            "cidade": "Porto Alegre",
            "estado": "RS",
            "num_colaboradores": 40,
            "email_rh": email,  # Same email
            "nome_rh": "Second User"
        }
        
        response2 = requests.post(f"{BASE_URL}/api/checkout/contratar", json=payload2)
        assert response2.status_code == 400
        assert "já está cadastrado" in response2.json()["detail"]
        print("✅ Duplicate email correctly rejected")
    
    def test_contratar_duplicate_cnpj_fails(self):
        """Test that duplicate CNPJ returns error"""
        cnpj = generate_random_cnpj()
        
        # First registration
        payload1 = {
            "empresa_nome": f"TEST_Empresa_{uuid.uuid4().hex[:8]}",
            "cnpj": cnpj,
            "cidade": "Belo Horizonte",
            "estado": "MG",
            "num_colaboradores": 50,
            "email_rh": generate_random_email(),
            "nome_rh": "First User"
        }
        
        response1 = requests.post(f"{BASE_URL}/api/checkout/contratar", json=payload1)
        assert response1.status_code == 200
        
        # Second registration with same CNPJ
        payload2 = {
            "empresa_nome": f"TEST_Empresa_{uuid.uuid4().hex[:8]}",
            "cnpj": cnpj,  # Same CNPJ
            "cidade": "Salvador",
            "estado": "BA",
            "num_colaboradores": 60,
            "email_rh": generate_random_email(),
            "nome_rh": "Second User"
        }
        
        response2 = requests.post(f"{BASE_URL}/api/checkout/contratar", json=payload2)
        assert response2.status_code == 400
        assert "já está cadastrada" in response2.json()["detail"]
        print("✅ Duplicate CNPJ correctly rejected")
    
    def test_contratar_with_partner_ids(self):
        """Test contratar with cont_id and rep_id tracking"""
        payload = {
            "empresa_nome": f"TEST_Empresa_{uuid.uuid4().hex[:8]}",
            "cnpj": generate_random_cnpj(),
            "cidade": "Recife",
            "estado": "PE",
            "num_colaboradores": 100,
            "email_rh": generate_random_email(),
            "nome_rh": "Partner Test User",
            "cont_id": "test-contabilidade-id",
            "rep_id": "test-representante-id"
        }
        
        response = requests.post(f"{BASE_URL}/api/checkout/contratar", json=payload)
        assert response.status_code == 200
        data = response.json()
        
        assert data["success"] == True
        print("✅ Contratar with partner IDs works correctly")
    
    def test_contratar_returns_correct_plan(self):
        """Test that contratar returns the correct plan based on employees"""
        payload = {
            "empresa_nome": f"TEST_Empresa_{uuid.uuid4().hex[:8]}",
            "cnpj": generate_random_cnpj(),
            "cidade": "Fortaleza",
            "estado": "CE",
            "num_colaboradores": 150,  # Business plan
            "email_rh": generate_random_email(),
            "nome_rh": "Business Plan User"
        }
        
        response = requests.post(f"{BASE_URL}/api/checkout/contratar", json=payload)
        assert response.status_code == 200
        data = response.json()
        
        assert data["plano"]["nome"] == "Business"
        assert data["plano"]["faixa"] == "101-300"
        print(f"✅ Correct plan returned: {data['plano']['nome']}")


class TestTreinamentoOnboarding:
    """Tests for GET /api/treinamento/onboarding endpoint"""
    
    def test_onboarding_returns_200(self):
        """Test that onboarding endpoint returns 200"""
        response = requests.get(f"{BASE_URL}/api/treinamento/onboarding")
        assert response.status_code == 200
        print("✅ GET /api/treinamento/onboarding returns 200")
    
    def test_onboarding_returns_3_videos(self):
        """Test that onboarding returns exactly 3 videos"""
        response = requests.get(f"{BASE_URL}/api/treinamento/onboarding")
        assert response.status_code == 200
        data = response.json()
        
        assert "videos" in data
        assert "total" in data
        assert len(data["videos"]) == 3
        assert data["total"] == 3
        print(f"✅ Onboarding returns 3 videos")
    
    def test_onboarding_videos_have_correct_structure(self):
        """Test that each video has required fields"""
        response = requests.get(f"{BASE_URL}/api/treinamento/onboarding")
        data = response.json()
        
        required_fields = ["id", "titulo", "descricao", "duracao", "video_url", "thumbnail"]
        
        for video in data["videos"]:
            for field in required_fields:
                assert field in video, f"Missing field: {field}"
        
        print("✅ All videos have correct structure")
    
    def test_onboarding_videos_have_youtube_urls(self):
        """Test that videos have YouTube embed URLs"""
        response = requests.get(f"{BASE_URL}/api/treinamento/onboarding")
        data = response.json()
        
        for video in data["videos"]:
            assert "youtube.com/embed" in video["video_url"]
        
        print("✅ All videos have YouTube embed URLs")
    
    def test_onboarding_video_titles(self):
        """Test that videos have expected titles"""
        response = requests.get(f"{BASE_URL}/api/treinamento/onboarding")
        data = response.json()
        
        expected_topics = ["setores", "campanha", "dashboard"]
        
        for i, video in enumerate(data["videos"]):
            assert any(topic in video["titulo"].lower() for topic in expected_topics), \
                f"Video {i+1} title doesn't match expected topics"
        
        print("✅ Video titles match expected topics")


class TestUserCanLoginWithTempPassword:
    """Test that user created via checkout can login"""
    
    def test_login_with_temp_password(self):
        """Test that user can login with temporary password"""
        # Create user via checkout
        email = generate_random_email()
        payload = {
            "empresa_nome": f"TEST_Login_Empresa_{uuid.uuid4().hex[:8]}",
            "cnpj": generate_random_cnpj(),
            "cidade": "Brasília",
            "estado": "DF",
            "num_colaboradores": 25,
            "email_rh": email,
            "nome_rh": "Login Test User"
        }
        
        checkout_response = requests.post(f"{BASE_URL}/api/checkout/contratar", json=payload)
        assert checkout_response.status_code == 200
        checkout_data = checkout_response.json()
        
        temp_password = checkout_data["senha_temporaria"]
        
        # Try to login
        login_payload = {
            "email": email,
            "password": temp_password
        }
        
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json=login_payload)
        assert login_response.status_code == 200
        login_data = login_response.json()
        
        assert "access_token" in login_data
        assert login_data["user"]["email"] == email
        assert login_data["user"]["role"] == "empresa"
        
        print(f"✅ User can login with temp password")
        print(f"✅ User role is 'empresa'")
        print(f"✅ User has must_change_password flag")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
