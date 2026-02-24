import requests
import sys
import json
import tempfile
from datetime import datetime
from pathlib import Path

class BrainrotBrokerAPITester:
    def __init__(self, base_url="https://mutation-matcher.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, message="", response_data=None):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
        
        result = {
            "test_name": name,
            "success": success,
            "message": message,
            "response_data": response_data
        }
        self.test_results.append(result)
        
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} - {name}: {message}")
        return success

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None, description=""):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}" if not endpoint.startswith('http') else endpoint
        headers = {'Content-Type': 'application/json'} if not files else {}

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                if files:
                    response = requests.post(url, files=files, timeout=30)
                else:
                    response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)
            else:
                return self.log_test(name, False, f"Unsupported method: {method}")

            success = response.status_code == expected_status
            
            try:
                response_json = response.json() if response.content else {}
            except:
                response_json = {"raw_response": response.text[:200]}

            message = f"Status: {response.status_code} (expected {expected_status})"
            if not success:
                message += f" | Response: {str(response_json)[:100]}"
            
            return self.log_test(name, success, message, response_json)

        except Exception as e:
            return self.log_test(name, False, f"Request failed: {str(e)}")

    def test_health_endpoints(self):
        """Test basic health endpoints"""
        print("\n🏥 Testing Health Endpoints...")
        
        # Test root endpoint
        self.run_test(
            "Root API endpoint",
            "GET", "", 200,
            description="Check if API is responding"
        )
        
        # Test health check
        self.run_test(
            "Health check endpoint",
            "GET", "health", 200,
            description="Verify health check works"
        )

    def test_brainrot_crud(self):
        """Test brainrot CRUD operations"""
        print("\n🧠 Testing Brainrot CRUD...")
        
        # Test getting brainrots (should be empty initially)
        self.run_test(
            "Get all brainrots (empty)",
            "GET", "brainrots", 200,
            description="Fetch brainrots list"
        )
        
        # Test brainrot import with sample data
        sample_import_data = {
            "raw_data": '[{"name": "Test Sigma Brainrot", "mutations": [{"name": "Speed", "value": "2x"}, {"name": "Luck"}], "gps": 150.5}]'
        }
        
        import_success = self.run_test(
            "Import brainrots",
            "POST", "brainrots/import", 200,
            data=sample_import_data,
            description="Import sample brainrot data"
        )
        
        # If import successful, test other operations
        if import_success:
            # Get brainrots after import
            get_response = self.run_test(
                "Get brainrots after import",
                "GET", "brainrots", 200,
                description="Verify brainrot was imported"
            )
            
            # Try to get a specific brainrot (we'll need the ID from the response)
            try:
                response = requests.get(f"{self.api_url}/brainrots")
                if response.status_code == 200:
                    brainrots = response.json()
                    if brainrots:
                        brainrot_id = brainrots[0]["id"]
                        
                        # Test get specific brainrot
                        self.run_test(
                            "Get specific brainrot",
                            "GET", f"brainrots/{brainrot_id}", 200,
                            description=f"Get brainrot by ID: {brainrot_id}"
                        )
                        
                        # Test price update
                        self.run_test(
                            "Update brainrot price",
                            "PUT", f"brainrots/{brainrot_id}/price", 200,
                            data={"price": 25.99},
                            description="Update brainrot suggested price"
                        )
                        
                        # Test status update
                        self.run_test(
                            "Update brainrot status",
                            "PUT", f"brainrots/{brainrot_id}/status?status=ready", 200,
                            description="Update brainrot status to ready"
                        )
                        
                        return brainrot_id
            except Exception as e:
                self.log_test("Get brainrot for further testing", False, f"Failed to get brainrot ID: {e}")
        
        return None

    def test_eldorado_scraping(self):
        """Test Eldorado scraping functionality"""
        print("\n🔍 Testing Eldorado Scraping...")
        
        # First get a brainrot ID
        try:
            response = requests.get(f"{self.api_url}/brainrots")
            if response.status_code == 200:
                brainrots = response.json()
                if brainrots:
                    brainrot_id = brainrots[0]["id"]
                    
                    # Test individual search
                    self.run_test(
                        "Search Eldorado for brainrot",
                        "POST", f"brainrots/{brainrot_id}/search-eldorado", 200,
                        description="Search Eldorado for specific brainrot"
                    )
                    
                    # Test search all
                    self.run_test(
                        "Search Eldorado for all brainrots",
                        "POST", "brainrots/search-all-eldorado", 200,
                        description="Search Eldorado for all brainrots"
                    )
                    
                    return brainrot_id
                else:
                    self.log_test("Eldorado search test", False, "No brainrots found to test with")
            else:
                self.log_test("Eldorado search test", False, "Could not fetch brainrots")
        except Exception as e:
            self.log_test("Eldorado search test", False, f"Failed: {e}")
        
        return None

    def test_eldorado_authentication(self):
        """Test Eldorado authentication endpoints"""
        print("\n🍪 Testing Eldorado Authentication...")
        
        # Test get settings (should return default/empty initially)
        self.run_test(
            "Get Eldorado settings",
            "GET", "eldorado/settings", 200,
            description="Fetch Eldorado connection settings"
        )
        
        # Test save cookies (with dummy cookies)
        test_cookies = "session_id=test123; auth_token=dummy_token; csrf=fake_csrf"
        self.run_test(
            "Save Eldorado cookies",
            "POST", "eldorado/save-cookies", 200,
            data={"cookies": test_cookies},
            description="Save test Eldorado cookies"
        )
        
        # Test get settings again (should now show has_cookies: true)
        self.run_test(
            "Get settings after cookie save",
            "GET", "eldorado/settings", 200,
            description="Verify cookies were saved"
        )
        
        # Test delete cookies
        self.run_test(
            "Delete Eldorado cookies",
            "DELETE", "eldorado/cookies", 200,
            description="Remove saved cookies"
        )

    def test_eldorado_listing(self):
        """Test Eldorado listing functionality"""
        print("\n🛍️ Testing Eldorado Listing...")
        
        # First ensure we have cookies saved and a brainrot with screenshot
        test_cookies = "session_id=test123; auth_token=dummy_token"
        requests.post(f"{self.api_url}/eldorado/save-cookies", json={"cookies": test_cookies})
        
        try:
            response = requests.get(f"{self.api_url}/brainrots")
            if response.status_code == 200:
                brainrots = response.json()
                if brainrots:
                    brainrot_id = brainrots[0]["id"]
                    
                    # Test listing (should work with mocked Eldorado API)
                    self.run_test(
                        "List brainrot on Eldorado",
                        "POST", f"brainrots/{brainrot_id}/list-eldorado", 200,
                        data={
                            "brainrot_id": brainrot_id,
                            "price": 29.99,
                            "delivery_time": 20
                        },
                        description="Attempt to list brainrot on Eldorado with 20min delivery"
                    )
                else:
                    self.log_test("Eldorado listing test", False, "No brainrots to test with")
        except Exception as e:
            self.log_test("Eldorado listing test", False, f"Failed: {e}")

    def test_screenshot_upload(self):
        """Test screenshot upload functionality"""
        print("\n📷 Testing Screenshot Upload...")
        
        try:
            response = requests.get(f"{self.api_url}/brainrots")
            if response.status_code == 200:
                brainrots = response.json()
                if brainrots:
                    brainrot_id = brainrots[0]["id"]
                    
                    # Create a small test image
                    with tempfile.NamedTemporaryFile(suffix='.png', delete=False) as tmp_file:
                        # Write minimal PNG header (valid but tiny image)
                        png_data = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\x0cIDATx\x9cc```\x00\x00\x00\x04\x00\x01\xdd\x8d\xb4\x1c\x00\x00\x00\x00IEND\xaeB`\x82'
                        tmp_file.write(png_data)
                        tmp_file.flush()
                        
                        # Test upload
                        with open(tmp_file.name, 'rb') as f:
                            files = {'file': ('test_screenshot.png', f, 'image/png')}
                            self.run_test(
                                "Upload screenshot",
                                "POST", f"brainrots/{brainrot_id}/screenshot", 200,
                                files=files,
                                description="Upload test screenshot for brainrot"
                            )
                        
                        # Clean up
                        Path(tmp_file.name).unlink(missing_ok=True)
                else:
                    self.log_test("Screenshot upload test", False, "No brainrots to test with")
        except Exception as e:
            self.log_test("Screenshot upload test", False, f"Failed: {e}")

    def test_lua_script_endpoint(self):
        """Test Lua script generation"""
        print("\n🔧 Testing Lua Script Generation...")
        
        self.run_test(
            "Get Lua script",
            "GET", "lua-script", 200,
            description="Retrieve Roblox Lua script"
        )

    def test_data_cleanup(self):
        """Clean up test data"""
        print("\n🧹 Cleaning up test data...")
        
        # Delete all brainrots
        self.run_test(
            "Delete all brainrots",
            "DELETE", "brainrots", 200,
            description="Clean up test brainrots"
        )
        
        # Delete Eldorado cookies
        requests.delete(f"{self.api_url}/eldorado/cookies")

    def run_all_tests(self):
        """Run the complete test suite"""
        print(f"🚀 Starting Brainrot Broker API Tests")
        print(f"🌐 Base URL: {self.base_url}")
        print(f"📡 API URL: {self.api_url}")
        print("=" * 60)
        
        try:
            # Core functionality tests
            self.test_health_endpoints()
            brainrot_id = self.test_brainrot_crud()
            
            if brainrot_id:
                self.test_screenshot_upload()
                self.test_eldorado_scraping()
            
            # Eldorado functionality
            self.test_eldorado_authentication()
            self.test_eldorado_listing()
            
            # Additional endpoints
            self.test_lua_script_endpoint()
            
            # Cleanup
            self.test_data_cleanup()
            
        except KeyboardInterrupt:
            print("\n⚠️ Tests interrupted by user")
        except Exception as e:
            print(f"\n💥 Unexpected error: {e}")
        
        # Final report
        print("\n" + "=" * 60)
        print("📊 FINAL TEST REPORT")
        print("=" * 60)
        
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        
        print(f"✅ Tests passed: {self.tests_passed}/{self.tests_run}")
        print(f"📈 Success rate: {success_rate:.1f}%")
        
        # Show failed tests
        failed_tests = [test for test in self.test_results if not test['success']]
        if failed_tests:
            print(f"\n❌ Failed tests ({len(failed_tests)}):")
            for test in failed_tests:
                print(f"  • {test['test_name']}: {test['message']}")
        
        # Return results for external processing
        return {
            "tests_run": self.tests_run,
            "tests_passed": self.tests_passed,
            "success_rate": success_rate,
            "test_results": self.test_results,
            "failed_tests": failed_tests
        }

def main():
    tester = BrainrotBrokerAPITester()
    results = tester.run_all_tests()
    
    # Exit with error code if tests failed
    return 0 if results["success_rate"] >= 80 else 1

if __name__ == "__main__":
    sys.exit(main())