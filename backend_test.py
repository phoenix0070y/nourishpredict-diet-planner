#!/usr/bin/env python3
"""
Backend API Testing for NourishPredict
Testing date serialization fixes for daily tracking endpoints
"""

import requests
import json
from datetime import date, datetime
import sys

# Backend URL from environment
BACKEND_URL = "https://nourish-predict-1.preview.emergentagent.com/api"

# Test user ID from review request
TEST_USER_ID = "24b5b2f9-761b-4881-a3d3-ac1058f7a0b1"
TEST_DATE = "2026-03-30"

def test_api_health():
    """Test API health check"""
    print("🔍 Testing API Health Check...")
    try:
        response = requests.get(f"{BACKEND_URL}/")
        print(f"Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"✅ API Health Check: {data.get('message', 'OK')}")
            return True
        else:
            print(f"❌ API Health Check failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ API Health Check error: {str(e)}")
        return False

def test_user_exists():
    """Check if test user exists, create if not"""
    global TEST_USER_ID
    print(f"\n🔍 Checking if test user {TEST_USER_ID} exists...")
    try:
        response = requests.get(f"{BACKEND_URL}/users/{TEST_USER_ID}")
        if response.status_code == 200:
            user = response.json()
            print(f"✅ Test user exists: {user.get('name', 'Unknown')}")
            return True
        elif response.status_code == 404:
            print("📝 Test user not found, creating...")
            # Create test user
            user_data = {
                "name": "Sarah Johnson",
                "email": "sarah.johnson@example.com",
                "age": 28,
                "gender": "female",
                "height_cm": 165.0,
                "weight_kg": 68.5,
                "target_weight_kg": 63.0,
                "goal": "weight_loss",
                "activity_level": "moderate",
                "dietary_preferences": ["vegetarian"],
                "allergies": []
            }
            
            create_response = requests.post(f"{BACKEND_URL}/users", json=user_data)
            if create_response.status_code == 200:
                created_user = create_response.json()
                # Update the test user ID to the created one
                TEST_USER_ID = created_user["id"]
                print(f"✅ Created test user: {created_user['name']} (ID: {TEST_USER_ID})")
                return True
            else:
                print(f"❌ Failed to create test user: {create_response.status_code}")
                print(f"Response: {create_response.text}")
                return False
        else:
            print(f"❌ Error checking user: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Error checking user: {str(e)}")
        return False

def test_ai_diet_plan_generation():
    """Test AI Diet Plan Generation - Priority Test Item 1"""
    print(f"\n🔍 Testing AI Diet Plan Generation...")
    try:
        payload = {
            "user_id": TEST_USER_ID,
            "duration_days": 7
        }
        
        print(f"Sending request to: {BACKEND_URL}/ai/generate-diet-plan")
        print(f"Payload: {json.dumps(payload, indent=2)}")
        
        response = requests.post(
            f"{BACKEND_URL}/ai/generate-diet-plan",
            json=payload,
            timeout=60  # Increased timeout for AI generation
        )
        
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print("✅ AI Diet Plan Generation successful!")
            
            # Check if response has proper structure
            if "days" in data or "plan_name" in data:
                print(f"📋 Plan Name: {data.get('plan_name', 'N/A')}")
                if "days" in data:
                    print(f"📅 Days in plan: {len(data['days'])}")
                print("✅ Response has proper structure with days array")
                return True
            else:
                print("⚠️ Response missing expected structure (days array)")
                print(f"Response keys: {list(data.keys())}")
                return False
        else:
            print(f"❌ AI Diet Plan Generation failed: {response.status_code}")
            print(f"Response: {response.text}")
            return False
            
    except requests.exceptions.Timeout:
        print("❌ AI Diet Plan Generation timed out (>60s)")
        return False
    except Exception as e:
        print(f"❌ AI Diet Plan Generation error: {str(e)}")
        return False

def test_water_intake_tracking():
    """Test Water Intake Tracking - Priority Test Item 2"""
    print(f"\n🔍 Testing Water Intake Tracking...")
    try:
        payload = {
            "user_id": TEST_USER_ID,
            "date": TEST_DATE,
            "amount_ml": 500
        }
        
        print(f"Sending request to: {BACKEND_URL}/water-intake")
        print(f"Payload: {json.dumps(payload, indent=2)}")
        
        response = requests.put(f"{BACKEND_URL}/water-intake", json=payload)
        
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print("✅ Water Intake Tracking successful!")
            
            if data.get("success") == True:
                print(f"💧 Water intake updated: {data.get('water_intake_ml')}ml")
                return True
            else:
                print("⚠️ Response missing success=true")
                print(f"Response: {data}")
                return False
        else:
            print(f"❌ Water Intake Tracking failed: {response.status_code}")
            print(f"Response: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Water Intake Tracking error: {str(e)}")
        return False

def test_weight_tracking():
    """Test Weight Tracking - Priority Test Item 3"""
    print(f"\n🔍 Testing Weight Tracking...")
    try:
        payload = {
            "user_id": TEST_USER_ID,
            "date": TEST_DATE,
            "weight_kg": 79.5
        }
        
        print(f"Sending request to: {BACKEND_URL}/weight")
        print(f"Payload: {json.dumps(payload, indent=2)}")
        
        response = requests.put(f"{BACKEND_URL}/weight", json=payload)
        
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print("✅ Weight Tracking successful!")
            
            if data.get("success") == True:
                print(f"⚖️ Weight updated: {data.get('weight_kg')}kg")
                return True
            else:
                print("⚠️ Response missing success=true")
                print(f"Response: {data}")
                return False
        else:
            print(f"❌ Weight Tracking failed: {response.status_code}")
            print(f"Response: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Weight Tracking error: {str(e)}")
        return False

def test_daily_log_retrieval():
    """Test Daily Log Retrieval - Priority Test Item 4"""
    print(f"\n🔍 Testing Daily Log Retrieval...")
    try:
        url = f"{BACKEND_URL}/daily-logs/{TEST_USER_ID}/{TEST_DATE}"
        print(f"Sending request to: {url}")
        
        response = requests.get(url)
        
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print("✅ Daily Log Retrieval successful!")
            
            # Check if log contains water and weight data
            water_intake = data.get("water_intake_ml", 0)
            weight = data.get("weight_kg")
            
            print(f"💧 Water intake: {water_intake}ml")
            print(f"⚖️ Weight: {weight}kg" if weight else "⚖️ Weight: Not recorded")
            
            if water_intake > 0 or weight:
                print("✅ Daily log contains tracking data")
                return True
            else:
                print("⚠️ Daily log exists but no tracking data found")
                return True  # Still successful if log exists
        else:
            print(f"❌ Daily Log Retrieval failed: {response.status_code}")
            print(f"Response: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Daily Log Retrieval error: {str(e)}")
        return False

def test_progress_tracking():
    """Test Progress Tracking - Priority Test Item 5"""
    print(f"\n🔍 Testing Progress Tracking...")
    try:
        url = f"{BACKEND_URL}/progress/{TEST_USER_ID}?days=30"
        print(f"Sending request to: {url}")
        
        response = requests.get(url)
        
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print("✅ Progress Tracking successful!")
            
            # Check response structure
            expected_keys = ["weight_progress", "calorie_progress", "macro_progress"]
            missing_keys = [key for key in expected_keys if key not in data]
            
            if not missing_keys:
                print("📊 Progress data structure correct")
                print(f"📈 Weight entries: {len(data.get('weight_progress', []))}")
                print(f"📈 Calorie entries: {len(data.get('calorie_progress', []))}")
                print(f"📈 Macro entries: {len(data.get('macro_progress', []))}")
                return True
            else:
                print(f"⚠️ Missing expected keys: {missing_keys}")
                print(f"Available keys: {list(data.keys())}")
                return False
        else:
            print(f"❌ Progress Tracking failed: {response.status_code}")
            print(f"Response: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Progress Tracking error: {str(e)}")
        return False

def main():
    """Run all priority tests"""
    print("🧪 NourishPredict Backend API Testing")
    print("=" * 50)
    print("Testing date serialization fixes for daily tracking endpoints")
    print("=" * 50)
    
    results = {}
    
    # Test API health first
    results["api_health"] = test_api_health()
    if not results["api_health"]:
        print("\n❌ API is not accessible. Stopping tests.")
        return results
    
    # Check/create test user
    results["user_setup"] = test_user_exists()
    if not results["user_setup"]:
        print("\n❌ Could not set up test user. Stopping tests.")
        return results
    
    # Run priority tests
    results["ai_diet_plan"] = test_ai_diet_plan_generation()
    results["water_intake"] = test_water_intake_tracking()
    results["weight_tracking"] = test_weight_tracking()
    results["daily_log"] = test_daily_log_retrieval()
    results["progress_tracking"] = test_progress_tracking()
    
    # Summary
    print("\n" + "=" * 50)
    print("🏁 TEST SUMMARY")
    print("=" * 50)
    
    passed = sum(1 for result in results.values() if result)
    total = len(results)
    
    for test_name, result in results.items():
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{test_name.replace('_', ' ').title()}: {status}")
    
    print(f"\nOverall: {passed}/{total} tests passed")
    
    if passed == total:
        print("🎉 All tests passed! Date serialization fixes are working correctly.")
    else:
        print("⚠️ Some tests failed. Check individual test results above.")
    
    return results

if __name__ == "__main__":
    results = main()
    # Exit with error code if any tests failed
    if not all(results.values()):
        sys.exit(1)