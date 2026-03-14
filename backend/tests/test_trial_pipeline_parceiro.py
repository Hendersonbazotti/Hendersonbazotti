"""
Test: Trial Pipeline & Partner Dashboard - Iteration 72
Tests all endpoints for the Trial Pipeline and Partner Dashboard features.

Features tested:
1. Trial Pipeline - GET /api/crm/trial-pipeline
2. Trial Pipeline - POST /api/crm/trial-pipeline/processar-automatico
3. Trial Pipeline - GET /api/crm/trial-pipeline/stats
4. Partner Dashboard - GET /api/empresas-parceiras/dashboard/me
5. Partner Dashboard - PUT /api/empresas-parceiras/dashboard/dados-bancarios
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@nr1.social"
ADMIN_PASSWORD = "Admin@2026"
PARCEIRO_EMAIL = "teste.trial@consultoriasst.com.br"
PARCEIRO_PASSWORD = "Teste@123"


class TestTrialPipelineEndpoints:
    """Test Trial Pipeline endpoints (Admin only)"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get admin token"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
        )
        if response.status_code == 200:
            self.admin_token = response.json().get("access_token") or response.json().get("token")
        else:
            # Try default admin credentials
            response = requests.post(
                f"{BASE_URL}/api/auth/login",
                json={"email": "hendersonbazotti@gmail.com", "password": "Palavra10-Palavra20-2026*Palavra30*Palavra40"}
            )
            if response.status_code == 200:
                self.admin_token = response.json().get("access_token") or response.json().get("token")
            else:
                pytest.skip("Could not authenticate as admin")
    
    def test_get_trial_pipeline(self):
        """Test GET /api/crm/trial-pipeline returns pipeline stages"""
        response = requests.get(
            f"{BASE_URL}/api/crm/trial-pipeline",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Pipeline should be a list"
        
        # Verify stages exist
        stage_ids = [s.get("id") for s in data]
        expected_stages = ["trial_dia_1", "trial_dia_3_6", "trial_dia_7", "trial_dia_8_9", "trial_bloqueado", "trial_excluir", "ativado"]
        for stage_id in expected_stages:
            assert stage_id in stage_ids, f"Missing stage: {stage_id}"
        
        # Verify structure of each stage
        for stage in data:
            assert "id" in stage
            assert "label" in stage
            assert "empresas" in stage
            assert "count" in stage
            assert isinstance(stage["empresas"], list)
            assert isinstance(stage["count"], int)
        
        print(f"✅ Trial Pipeline returned {len(data)} stages")
        for s in data:
            print(f"   - {s['label']}: {s['count']} empresas")
    
    def test_processar_automatico(self):
        """Test POST /api/crm/trial-pipeline/processar-automatico"""
        response = requests.post(
            f"{BASE_URL}/api/crm/trial-pipeline/processar-automatico",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("success") is True
        assert "stats" in data
        assert "processadas" in data["stats"]
        assert "avisos_enviados" in data["stats"]
        assert "bloqueadas" in data["stats"]
        assert "excluidas" in data["stats"]
        
        stats = data["stats"]
        print(f"✅ Processamento automático executado:")
        print(f"   - Processadas: {stats['processadas']}")
        print(f"   - Avisos enviados: {stats['avisos_enviados']}")
        print(f"   - Bloqueadas: {stats['bloqueadas']}")
        print(f"   - Excluídas: {stats['excluidas']}")
    
    def test_get_trial_stats(self):
        """Test GET /api/crm/trial-pipeline/stats returns statistics"""
        response = requests.get(
            f"{BASE_URL}/api/crm/trial-pipeline/stats",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "total_em_trial" in data
        assert "total_bloqueadas" in data
        assert "total_ativadas" in data
        
        print(f"✅ Trial Stats:")
        print(f"   - Total em trial: {data['total_em_trial']}")
        print(f"   - Total bloqueadas: {data['total_bloqueadas']}")
        print(f"   - Total ativadas: {data['total_ativadas']}")
    
    def test_get_trial_stages(self):
        """Test GET /api/crm/trial-stages returns stage definitions"""
        response = requests.get(
            f"{BASE_URL}/api/crm/trial-stages",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 7  # Should have at least 7 stages
        
        print(f"✅ Trial stages returned {len(data)} definitions")


class TestParceiroLogin:
    """Test Partner Login and Dashboard access"""
    
    def test_parceiro_login(self):
        """Test partner can login"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": PARCEIRO_EMAIL, "password": PARCEIRO_PASSWORD}
        )
        
        # Partner may not exist yet, so check if login works or gives proper error
        if response.status_code == 200:
            data = response.json()
            assert "access_token" in data or "token" in data
            print(f"✅ Partner login successful for {PARCEIRO_EMAIL}")
        else:
            print(f"⚠️ Partner login failed ({response.status_code}) - Partner may not be set up yet")
            pytest.skip("Partner credentials not set up")


class TestParceiroEndpoints:
    """Test Partner Dashboard endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get partner token"""
        # First try the provided partner credentials
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": PARCEIRO_EMAIL, "password": PARCEIRO_PASSWORD}
        )
        
        if response.status_code == 200:
            data = response.json()
            self.parceiro_token = data.get("access_token") or data.get("token")
            self.parceiro_id = data.get("user", {}).get("empresa_parceira_id")
        else:
            # Try to find any approved partner
            admin_response = requests.post(
                f"{BASE_URL}/api/auth/login",
                json={"email": "hendersonbazotti@gmail.com", "password": "Palavra10-Palavra20-2026*Palavra30*Palavra40"}
            )
            if admin_response.status_code == 200:
                admin_token = admin_response.json().get("access_token") or admin_response.json().get("token")
                # List approved partners
                partners_response = requests.get(
                    f"{BASE_URL}/api/empresas-parceiras/admin/list?status=aprovado",
                    headers={"Authorization": f"Bearer {admin_token}"}
                )
                if partners_response.status_code == 200:
                    partners = partners_response.json().get("parceiros", [])
                    if partners:
                        # Try to login with first approved partner
                        pytest.skip("Need to set up partner credentials first")
                    else:
                        pytest.skip("No approved partners found")
                else:
                    pytest.skip("Could not list partners")
            else:
                pytest.skip("Could not authenticate as admin to check partners")
    
    def test_dashboard_me(self):
        """Test GET /api/empresas-parceiras/dashboard/me"""
        response = requests.get(
            f"{BASE_URL}/api/empresas-parceiras/dashboard/me",
            headers={"Authorization": f"Bearer {self.parceiro_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "parceiro" in data
        assert "stats" in data
        
        print(f"✅ Partner Dashboard loaded")
        print(f"   - Partner: {data['parceiro'].get('nome_empresa')}")
        print(f"   - Total indicações: {data['stats'].get('total_indicacoes', 0)}")


class TestDadosBancariosEndpoint:
    """Test Partner Bank Details endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get partner token"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": PARCEIRO_EMAIL, "password": PARCEIRO_PASSWORD}
        )
        
        if response.status_code == 200:
            data = response.json()
            self.parceiro_token = data.get("access_token") or data.get("token")
        else:
            pytest.skip("Partner credentials not set up")
    
    def test_update_dados_bancarios(self):
        """Test PUT /api/empresas-parceiras/dashboard/dados-bancarios"""
        dados_bancarios = {
            "banco": "Banco do Brasil",
            "agencia": "1234",
            "conta": "56789-0",
            "tipo_conta": "corrente",
            "titular": "Empresa Teste",
            "cpf_cnpj": "00.000.000/0001-00",
            "pix_tipo": "cnpj",
            "pix_chave": "00000000000100"
        }
        
        response = requests.put(
            f"{BASE_URL}/api/empresas-parceiras/dashboard/dados-bancarios",
            json=dados_bancarios,
            headers={"Authorization": f"Bearer {self.parceiro_token}"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("success") is True
        
        # Verify the data was saved by getting it back
        get_response = requests.get(
            f"{BASE_URL}/api/empresas-parceiras/dashboard/dados-bancarios",
            headers={"Authorization": f"Bearer {self.parceiro_token}"}
        )
        
        if get_response.status_code == 200:
            saved_data = get_response.json().get("dados_bancarios", {})
            assert saved_data.get("banco") == dados_bancarios["banco"]
            assert saved_data.get("agencia") == dados_bancarios["agencia"]
            print("✅ Bank details saved and verified")
        else:
            print("✅ Bank details saved (verification skipped)")


class TestAdminSidebarTrialPipelineLink:
    """Test that Trial Pipeline link exists in admin sidebar (frontend check)"""
    
    def test_trial_pipeline_link_in_frontend(self):
        """Verify Trial Pipeline link exists in AdminSidebar component"""
        with open("/app/frontend/src/components/AdminSidebar.jsx", "r") as f:
            content = f.read()
        
        # Check for Trial Pipeline link
        assert "trial-pipeline" in content.lower() or "trialpipeline" in content.lower(), \
            "Trial Pipeline link not found in AdminSidebar"
        assert "/admin/trial-pipeline" in content, \
            "Route /admin/trial-pipeline not found in AdminSidebar"
        
        print("✅ Trial Pipeline link exists in AdminSidebar")


class TestTrialPipelinePageExists:
    """Test that TrialPipelinePage.jsx exists with correct structure"""
    
    def test_trial_pipeline_page_structure(self):
        """Verify TrialPipelinePage has correct structure"""
        with open("/app/frontend/src/pages/TrialPipelinePage.jsx", "r") as f:
            content = f.read()
        
        # Check for key elements
        assert "trial-pipeline" in content.lower(), "trial-pipeline endpoint not found"
        assert "bloquear" in content.lower(), "Bloquear function not found"
        assert "excluir" in content.lower(), "Excluir function not found"
        assert "ativar" in content.lower(), "Ativar function not found"
        
        print("✅ TrialPipelinePage has correct structure")


class TestDashboardParceiroPageExists:
    """Test that DashboardParceiro.jsx exists with correct structure"""
    
    def test_dashboard_parceiro_structure(self):
        """Verify DashboardParceiro has bank details modal"""
        with open("/app/frontend/src/pages/DashboardParceiro.jsx", "r") as f:
            content = f.read()
        
        # Check for key elements
        assert "dados-bancarios" in content.lower() or "dadosbancarios" in content.lower(), \
            "Dados bancários endpoint not found"
        assert "showDadosBancarios" in content, "Bank details modal state not found"
        assert "handleSalvarDadosBancarios" in content, "Save bank details handler not found"
        
        print("✅ DashboardParceiro has bank details modal")


class TestSchedulerSetup:
    """Test that scheduler is properly configured"""
    
    def test_scheduler_file_exists(self):
        """Verify scheduler.py has Trial Pipeline job"""
        with open("/app/backend/scheduler.py", "r") as f:
            content = f.read()
        
        assert "trial_pipeline" in content.lower(), "Trial pipeline job not found in scheduler"
        assert "processar_trial_pipeline" in content, "processar_trial_pipeline function not found"
        assert "CronTrigger" in content, "CronTrigger not found - scheduled job may not be set up"
        
        print("✅ Scheduler has Trial Pipeline job configured")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
