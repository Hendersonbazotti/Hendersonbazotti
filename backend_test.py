#!/usr/bin/env python3
import requests
import sys
import json
from datetime import datetime

class ContabilidadeNR1APITester:
    def __init__(self, base_url="https://admin-panel-refactor-5.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.admin_token = None
        self.rep_token = None
        self.cont_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        self.passed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.passed_tests.append(name)
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                self.failed_tests.append({
                    "test": name,
                    "expected": expected_status,
                    "actual": response.status_code,
                    "response": response.text[:200] if response.text else "No response"
                })
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}")
                return False, {}

        except Exception as e:
            self.failed_tests.append({
                "test": name,
                "error": str(e)
            })
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_login(self, email, password, role_name):
        """Test login and get token"""
        success, response = self.run_test(
            f"Login {role_name}",
            "POST",
            "auth/login",
            200,
            data={"email": email, "password": password}
        )
        if success and 'access_token' in response:
            token = response['access_token']
            user = response.get('user', {})
            print(f"   User role: {user.get('role')}, Name: {user.get('name')}")
            return token
        return None

    def test_contact_form(self):
        """Test contact form submission"""
        contact_data = {
            "name": "Test User",
            "email": "test@example.com",
            "company": "Test Company",
            "message": "This is a test message from automated testing"
        }
        success, _ = self.run_test(
            "Contact Form Submission",
            "POST",
            "contact",
            200,
            data=contact_data
        )
        return success

    def test_admin_dashboard(self):
        """Test admin dashboard data"""
        if not self.admin_token:
            print("❌ Admin token not available, skipping admin dashboard test")
            return False
            
        success, response = self.run_test(
            "Admin Dashboard",
            "GET",
            "dashboard/admin",
            200,
            token=self.admin_token
        )
        
        if success:
            required_fields = ['total_representantes', 'total_contabilidades', 'total_empresas', 'active_empresas']
            for field in required_fields:
                if field not in response:
                    print(f"   Warning: Missing field {field} in dashboard response")
                else:
                    print(f"   {field}: {response[field]}")
        
        return success

    def test_representante_dashboard(self):
        """Test representante dashboard data"""
        if not self.rep_token:
            print("❌ Representante token not available, skipping representante dashboard test")
            return False
            
        success, response = self.run_test(
            "Representante Dashboard",
            "GET",
            "dashboard/representante",
            200,
            token=self.rep_token
        )
        
        if success:
            required_fields = ['contabilidades', 'total_empresas', 'active_empresas', 'commission_prevista', 'funil']
            for field in required_fields:
                if field not in response:
                    print(f"   Warning: Missing field {field} in dashboard response")
                else:
                    if field == 'funil':
                        print(f"   {field}: {len(response[field])} status items")
                    else:
                        print(f"   {field}: {response[field]}")
        
        return success

    def test_contabilidade_dashboard(self):
        """Test contabilidade dashboard data"""
        if not self.cont_token:
            print("❌ Contabilidade token not available, skipping contabilidade dashboard test")
            return False
            
        success, response = self.run_test(
            "Contabilidade Dashboard",
            "GET",
            "dashboard/contabilidade",
            200,
            token=self.cont_token
        )
        
        if success:
            required_fields = ['empresas', 'active_empresas', 'commission_prevista']
            for field in required_fields:
                if field not in response:
                    print(f"   Warning: Missing field {field} in dashboard response")
                else:
                    if field == 'empresas':
                        print(f"   {field}: {len(response[field])} companies")
                    else:
                        print(f"   {field}: {response[field]}")
        
        return success

    def test_empresa_creation(self):
        """Test creating a new empresa"""
        if not self.cont_token:
            print("❌ Contabilidade token not available, skipping empresa creation test")
            return False, None
            
        empresa_data = {
            "name": "Test Company Ltd",
            "cnpj": "12.345.678/0001-90",
            "city": "São Paulo",
            "state": "SP",
            "employees_count": "ate_30",
            "sectors": ["tecnologia", "servicos"],
            "shifts": ["diurno"]
        }
        
        success, response = self.run_test(
            "Create Empresa",
            "POST",
            "empresas",
            200,
            data=empresa_data,
            token=self.cont_token
        )
        
        if success and 'id' in response:
            print(f"   Created empresa with ID: {response['id']}")
            return True, response['id']
        return False, None

    def test_avaliacao_creation(self, empresa_id):
        """Test creating an avaliacao for an empresa"""
        if not self.cont_token or not empresa_id:
            print("❌ Missing token or empresa_id, skipping avaliacao creation test")
            return False, None
            
        avaliacao_data = {
            "empresa_id": empresa_id,
            "title": "Avaliação Psicossocial Q1 2025",
            "description": "Avaliação completa dos riscos psicossociais conforme NR-1",
            "status": "pendente"
        }
        
        success, response = self.run_test(
            "Create Avaliacao",
            "POST",
            "avaliacoes",
            200,
            data=avaliacao_data,
            token=self.cont_token
        )
        
        if success and 'id' in response:
            print(f"   Created avaliacao with ID: {response['id']}")
            return True, response['id']
        return False, None

    def test_pdf_generation(self, avaliacao_id):
        """Test PDF generation for an avaliacao"""
        if not self.cont_token or not avaliacao_id:
            print("❌ Missing token or avaliacao_id, skipping PDF generation test")
            return False
            
        # Test PDF endpoint (should return binary data)
        url = f"{self.base_url}/avaliacoes/{avaliacao_id}/pdf"
        headers = {'Authorization': f'Bearer {self.cont_token}'}
        
        self.tests_run += 1
        print(f"\n🔍 Testing PDF Generation...")
        
        try:
            response = requests.get(url, headers=headers, timeout=30)
            success = response.status_code == 200 and response.headers.get('content-type') == 'application/pdf'
            
            if success:
                self.tests_passed += 1
                self.passed_tests.append("PDF Generation")
                print(f"✅ Passed - PDF generated successfully, size: {len(response.content)} bytes")
                return True
            else:
                self.failed_tests.append({
                    "test": "PDF Generation",
                    "expected": "200 with PDF content",
                    "actual": f"{response.status_code} with {response.headers.get('content-type')}",
                    "response": response.text[:200] if response.text else "No response"
                })
                print(f"❌ Failed - Status: {response.status_code}, Content-Type: {response.headers.get('content-type')}")
                return False
                
        except Exception as e:
            self.failed_tests.append({
                "test": "PDF Generation",
                "error": str(e)
            })
            print(f"❌ Failed - Error: {str(e)}")
            return False

    def test_treinamentos(self):
        """Test treinamentos endpoints"""
        success, response = self.run_test(
            "List Treinamentos",
            "GET",
            "treinamentos",
            200
        )
        
        if success:
            treinamentos = response if isinstance(response, list) else []
            print(f"   Found {len(treinamentos)} treinamentos")
            gestores = [t for t in treinamentos if t.get('tipo') == 'gestores']
            colaboradores = [t for t in treinamentos if t.get('tipo') == 'colaboradores']
            print(f"   Gestores: {len(gestores)}, Colaboradores: {len(colaboradores)}")
        
        return success

    def test_auth_me(self, token, role_name):
        """Test /auth/me endpoint"""
        if not token:
            print(f"❌ {role_name} token not available, skipping auth/me test")
            return False
            
        success, response = self.run_test(
            f"Auth Me ({role_name})",
            "GET",
            "auth/me",
            200,
            token=token
        )
        
        if success:
            print(f"   User: {response.get('name')} ({response.get('role')})")
        
        return success

def main():
    print("🚀 Starting CONTABILIDADE OFICIAL NR-1 API Testing")
    print("=" * 60)
    
    tester = ContabilidadeNR1APITester()
    
    # Test credentials from the review request
    admin_email = "admin@nr1.com.br"
    admin_password = "admin123"
    
    rep_email = "rep@nr1.com.br"
    rep_password = "rep123"
    
    cont_email = "contab1@example.com"
    cont_password = "cont123"
    
    print("\n📋 PHASE 1: Authentication Tests")
    print("-" * 40)
    
    # Test logins
    tester.admin_token = tester.test_login(admin_email, admin_password, "Admin")
    tester.rep_token = tester.test_login(rep_email, rep_password, "Representante")
    tester.cont_token = tester.test_login(cont_email, cont_password, "Contabilidade")
    
    # Test auth/me endpoints
    tester.test_auth_me(tester.admin_token, "Admin")
    tester.test_auth_me(tester.rep_token, "Representante")
    tester.test_auth_me(tester.cont_token, "Contabilidade")
    
    print("\n📋 PHASE 2: Public Endpoints")
    print("-" * 40)
    
    # Test contact form
    tester.test_contact_form()
    
    print("\n📋 PHASE 3: Dashboard Tests")
    print("-" * 40)
    
    # Test dashboards
    tester.test_admin_dashboard()
    tester.test_representante_dashboard()
    tester.test_contabilidade_dashboard()
    
    print("\n📋 PHASE 4: Business Logic Tests")
    print("-" * 40)
    
    # Test treinamentos
    tester.test_treinamentos()
    
    # Test empresa creation and related features
    empresa_created, empresa_id = tester.test_empresa_creation()
    
    if empresa_created:
        avaliacao_created, avaliacao_id = tester.test_avaliacao_creation(empresa_id)
        if avaliacao_created:
            tester.test_pdf_generation(avaliacao_id)
    
    # Print final results
    print("\n" + "=" * 60)
    print("📊 FINAL TEST RESULTS")
    print("=" * 60)
    print(f"Total Tests: {tester.tests_run}")
    print(f"Passed: {tester.tests_passed}")
    print(f"Failed: {len(tester.failed_tests)}")
    print(f"Success Rate: {(tester.tests_passed/tester.tests_run*100):.1f}%")
    
    if tester.failed_tests:
        print("\n❌ FAILED TESTS:")
        for i, failure in enumerate(tester.failed_tests, 1):
            print(f"{i}. {failure.get('test', 'Unknown')}")
            if 'error' in failure:
                print(f"   Error: {failure['error']}")
            else:
                print(f"   Expected: {failure.get('expected')}, Got: {failure.get('actual')}")
    
    if tester.passed_tests:
        print(f"\n✅ PASSED TESTS ({len(tester.passed_tests)}):")
        for test in tester.passed_tests:
            print(f"   • {test}")
    
    return 0 if len(tester.failed_tests) == 0 else 1

if __name__ == "__main__":
    sys.exit(main())