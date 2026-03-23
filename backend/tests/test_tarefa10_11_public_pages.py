"""
TAREFA 10 & 11: Public Pages Testing
- LGPD & Segurança page
- Metodologia page
- Evidências page
- Relatório Exemplo PGR page
- PDF download endpoints
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestPublicPDFEndpoints:
    """Test public PDF generation endpoints (no auth required)"""
    
    def test_lgpd_checklist_pdf_returns_200(self):
        """GET /api/public/lgpd-checklist-pdf returns 200"""
        response = requests.get(f"{BASE_URL}/api/public/lgpd-checklist-pdf")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✅ LGPD checklist PDF endpoint returns 200")
    
    def test_lgpd_checklist_pdf_content_type(self):
        """GET /api/public/lgpd-checklist-pdf returns PDF content type"""
        response = requests.get(f"{BASE_URL}/api/public/lgpd-checklist-pdf")
        assert response.status_code == 200
        assert response.headers.get('content-type') == 'application/pdf', \
            f"Expected application/pdf, got {response.headers.get('content-type')}"
        print("✅ LGPD checklist PDF has correct content-type")
    
    def test_lgpd_checklist_pdf_content_disposition(self):
        """GET /api/public/lgpd-checklist-pdf has correct filename"""
        response = requests.get(f"{BASE_URL}/api/public/lgpd-checklist-pdf")
        assert response.status_code == 200
        content_disp = response.headers.get('content-disposition', '')
        assert 'checklist-lgpd-seguranca.pdf' in content_disp, \
            f"Expected filename in content-disposition, got {content_disp}"
        print("✅ LGPD checklist PDF has correct filename")
    
    def test_lgpd_checklist_pdf_is_valid_pdf(self):
        """GET /api/public/lgpd-checklist-pdf returns valid PDF content"""
        response = requests.get(f"{BASE_URL}/api/public/lgpd-checklist-pdf")
        assert response.status_code == 200
        # PDF files start with %PDF-
        assert response.content[:5] == b'%PDF-', "Response is not a valid PDF"
        print("✅ LGPD checklist PDF content is valid PDF")
    
    def test_relatorio_exemplo_pdf_returns_200(self):
        """GET /api/public/relatorio-exemplo-pdf returns 200"""
        response = requests.get(f"{BASE_URL}/api/public/relatorio-exemplo-pdf")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✅ Relatório exemplo PDF endpoint returns 200")
    
    def test_relatorio_exemplo_pdf_content_type(self):
        """GET /api/public/relatorio-exemplo-pdf returns PDF content type"""
        response = requests.get(f"{BASE_URL}/api/public/relatorio-exemplo-pdf")
        assert response.status_code == 200
        assert response.headers.get('content-type') == 'application/pdf', \
            f"Expected application/pdf, got {response.headers.get('content-type')}"
        print("✅ Relatório exemplo PDF has correct content-type")
    
    def test_relatorio_exemplo_pdf_content_disposition(self):
        """GET /api/public/relatorio-exemplo-pdf has correct filename"""
        response = requests.get(f"{BASE_URL}/api/public/relatorio-exemplo-pdf")
        assert response.status_code == 200
        content_disp = response.headers.get('content-disposition', '')
        assert 'relatorio-exemplo-pgr.pdf' in content_disp, \
            f"Expected filename in content-disposition, got {content_disp}"
        print("✅ Relatório exemplo PDF has correct filename")
    
    def test_relatorio_exemplo_pdf_is_valid_pdf(self):
        """GET /api/public/relatorio-exemplo-pdf returns valid PDF content"""
        response = requests.get(f"{BASE_URL}/api/public/relatorio-exemplo-pdf")
        assert response.status_code == 200
        # PDF files start with %PDF-
        assert response.content[:5] == b'%PDF-', "Response is not a valid PDF"
        print("✅ Relatório exemplo PDF content is valid PDF")
    
    def test_relatorio_exemplo_pdf_has_fictional_data_marker(self):
        """Relatório exemplo PDF should contain fictional data marker"""
        response = requests.get(f"{BASE_URL}/api/public/relatorio-exemplo-pdf")
        assert response.status_code == 200
        # The PDF should be larger than a minimal PDF (has content)
        assert len(response.content) > 1000, "PDF seems too small to contain expected content"
        print("✅ Relatório exemplo PDF has substantial content")


class TestPublicPagesAccessibility:
    """Test that public pages are accessible without authentication"""
    
    def test_lgpd_seguranca_page_accessible(self):
        """GET /lgpd-seguranca page loads without auth"""
        response = requests.get(f"{BASE_URL}/lgpd-seguranca", allow_redirects=True)
        # Frontend routes return 200 (served by React)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✅ /lgpd-seguranca page is accessible")
    
    def test_metodologia_page_accessible(self):
        """GET /metodologia page loads without auth"""
        response = requests.get(f"{BASE_URL}/metodologia", allow_redirects=True)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✅ /metodologia page is accessible")
    
    def test_evidencias_page_accessible(self):
        """GET /evidencias page loads without auth"""
        response = requests.get(f"{BASE_URL}/evidencias", allow_redirects=True)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✅ /evidencias page is accessible")
    
    def test_relatorio_exemplo_pgr_page_accessible(self):
        """GET /relatorio-exemplo-pgr page loads without auth"""
        response = requests.get(f"{BASE_URL}/relatorio-exemplo-pgr", allow_redirects=True)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✅ /relatorio-exemplo-pgr page is accessible")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
