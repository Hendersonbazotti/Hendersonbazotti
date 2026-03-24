#!/usr/bin/env python3
"""
Backend API Testing for NR-1 SOCIAL System
Testing P1 tasks: Digital Minutes, Employee Portal, Evidence Library
"""

import requests
import sys
import json
from datetime import datetime
import uuid

class NR1BackendTester:
    def __init__(self, base_url="https://social-platform-65.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, method, endpoint, expected_status, actual_status, success, response_data=None, error=None):
        """Log test result"""
        result = {
            "test_name": name,
            "method": method,
            "endpoint": endpoint,
            "expected_status": expected_status,
            "actual_status": actual_status,
            "success": success,
            "timestamp": datetime.now().isoformat(),
            "response_data": response_data,
            "error": str(error) if error else None
        }
        self.test_results.append(result)
        
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - Status: {actual_status}")
        else:
            print(f"❌ {name} - Expected {expected_status}, got {actual_status}")
            if error:
                print(f"   Error: {error}")

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if headers:
            test_headers.update(headers)
        
        if self.token and 'Authorization' not in test_headers:
            test_headers['Authorization'] = f'Bearer {self.token}'

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            
            try:
                response_data = response.json() if response.content else {}
            except:
                response_data = {"raw_response": response.text[:500]}

            self.log_test(name, method, endpoint, expected_status, response.status_code, success, response_data)
            
            return success, response_data, response.status_code

        except requests.exceptions.Timeout:
            error = "Request timeout (30s)"
            self.log_test(name, method, endpoint, expected_status, 0, False, error=error)
            return False, {}, 0
        except requests.exceptions.ConnectionError:
            error = "Connection error - server may be down"
            self.log_test(name, method, endpoint, expected_status, 0, False, error=error)
            return False, {}, 0
        except Exception as e:
            self.log_test(name, method, endpoint, expected_status, 0, False, error=e)
            return False, {}, 0

    def test_minutes_public_verify_invalid_token(self):
        """Test GET /api/minutes/public/verify/{token} with invalid token"""
        fake_token = str(uuid.uuid4())
        success, response, status = self.run_test(
            "Minutes Public Verify - Invalid Token",
            "GET",
            f"minutes/public/verify/{fake_token}",
            404  # Expected 404 for invalid token
        )
        return success

    def test_minutes_public_sign_invalid_token(self):
        """Test POST /api/minutes/public/sign/{token} with invalid token"""
        fake_token = str(uuid.uuid4())
        data = {
            "nome_confirmacao": "Test User",
            "aceite_termos": True,
            "assinatura_base64": None
        }
        success, response, status = self.run_test(
            "Minutes Public Sign - Invalid Token",
            "POST",
            f"minutes/public/sign/{fake_token}",
            400,  # Expected 400 for invalid token
            data=data
        )
        return success

    def test_portal_colaborador_historicos_invalid_id(self):
        """Test GET /api/portal/colaborador/{id}/historicos with invalid ID"""
        fake_id = str(uuid.uuid4())
        success, response, status = self.run_test(
            "Portal Colaborador Historicos - Invalid ID",
            "GET",
            f"portal/colaborador/{fake_id}/historicos",
            404  # Expected 404 for non-existent colaborador
        )
        return success

    def test_biblioteca_evidencias_campanha_invalid_id(self):
        """Test GET /api/biblioteca-evidencias/campanha/{id} with invalid ID"""
        fake_id = str(uuid.uuid4())
        # This endpoint requires authentication, expecting 403 for missing auth
        success, response, status = self.run_test(
            "Biblioteca Evidencias Campanha - Invalid ID (No Auth)",
            "GET",
            f"biblioteca-evidencias/campanha/{fake_id}",
            403  # Expected 403 for missing authentication (updated expectation)
        )
        return success

    def test_biblioteca_evidencias_gerar_dossie_invalid_id(self):
        """Test POST /api/biblioteca-evidencias/gerar-dossie/{id} with invalid ID"""
        fake_id = str(uuid.uuid4())
        # This endpoint requires authentication, expecting 403 for missing auth
        success, response, status = self.run_test(
            "Biblioteca Evidencias Gerar Dossie - Invalid ID (No Auth)",
            "POST",
            f"biblioteca-evidencias/gerar-dossie/{fake_id}",
            403  # Expected 403 for missing authentication (updated expectation)
        )
        return success

    def test_health_check(self):
        """Test basic server health"""
        try:
            response = requests.get(f"{self.base_url}/health", timeout=10)
            if response.status_code == 200:
                print("✅ Server Health Check - OK")
                return True
            else:
                print(f"⚠️ Server Health Check - Status: {response.status_code}")
                return False
        except:
            print("❌ Server Health Check - Failed")
            return False

    def test_api_docs(self):
        """Test API documentation endpoint"""
        success, response, status = self.run_test(
            "API Documentation",
            "GET",
            "docs",
            200  # FastAPI usually serves docs at /docs
        )
        return success

    def generate_report(self):
        """Generate test report"""
        report = {
            "test_summary": {
                "total_tests": self.tests_run,
                "passed_tests": self.tests_passed,
                "failed_tests": self.tests_run - self.tests_passed,
                "success_rate": round((self.tests_passed / self.tests_run * 100), 1) if self.tests_run > 0 else 0,
                "timestamp": datetime.now().isoformat()
            },
            "test_results": self.test_results,
            "endpoints_tested": [
                "GET /api/minutes/public/verify/{token}",
                "POST /api/minutes/public/sign/{token}",
                "GET /api/portal/colaborador/{id}/historicos",
                "GET /api/biblioteca-evidencias/campanha/{id}",
                "POST /api/biblioteca-evidencias/gerar-dossie/{id}"
            ]
        }
        return report

def main():
    print("🚀 Starting NR-1 SOCIAL Backend API Tests")
    print("=" * 50)
    
    tester = NR1BackendTester()
    
    # Test server availability first
    print("\n📡 Testing Server Connectivity...")
    server_ok = tester.test_health_check()
    
    if not server_ok:
        print("\n⚠️ Server connectivity issues detected, but continuing with API tests...")
    
    # Test API docs
    tester.test_api_docs()
    
    print("\n🔐 Testing Public Minutes Endpoints...")
    tester.test_minutes_public_verify_invalid_token()
    tester.test_minutes_public_sign_invalid_token()
    
    print("\n👥 Testing Portal Colaborador Endpoints...")
    tester.test_portal_colaborador_historicos_invalid_id()
    
    print("\n📚 Testing Biblioteca Evidencias Endpoints...")
    tester.test_biblioteca_evidencias_campanha_invalid_id()
    tester.test_biblioteca_evidencias_gerar_dossie_invalid_id()
    
    # Generate and save report
    report = tester.generate_report()
    
    print("\n" + "=" * 50)
    print("📊 TEST SUMMARY")
    print("=" * 50)
    print(f"Total Tests: {report['test_summary']['total_tests']}")
    print(f"Passed: {report['test_summary']['passed_tests']}")
    print(f"Failed: {report['test_summary']['failed_tests']}")
    print(f"Success Rate: {report['test_summary']['success_rate']}%")
    
    # Save detailed report
    try:
        with open('/app/test_reports/backend_api_test_results.json', 'w') as f:
            json.dump(report, f, indent=2)
        print(f"\n📄 Detailed report saved to: /app/test_reports/backend_api_test_results.json")
    except Exception as e:
        print(f"\n⚠️ Could not save report: {e}")
    
    print("\n🏁 Testing completed!")
    
    # Return appropriate exit code
    return 0 if report['test_summary']['failed_tests'] == 0 else 1

if __name__ == "__main__":
    sys.exit(main())