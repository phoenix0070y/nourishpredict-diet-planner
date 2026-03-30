#!/usr/bin/env python3
"""
NourishPredict Backend API Test Suite
Tests all critical endpoints for the diet planner application
"""

import requests
import json
import base64
from datetime import date, datetime
import uuid
import time

# Configuration
BASE_URL = "http://localhost:8001/api"
TEST_USER_ID = "24b5b2f9-761b-4881-a3d3-ac1058f7a0b1"

# Test results tracking
test_results = {
    "passed": 0,
    "failed": 0,
    "errors": [],
    "details": []
}

def log_test(test_name, success, details="", error=""):
    """Log test results"""
    if success:
        test_results["passed"] += 1
        print(f"✅ {test_name}")
    else:
        test_results["failed"] += 1
        test_results["errors"].append(f"{test_name}: {error}")
        print(f"❌ {test_name}: {error}")
    
    test_results["details"].append({
        "test": test_name,
        "success": success,
        "details": details,
        "error": error
    })

def test_health_check():
    """Test API health check endpoint"""
    try:
        response = requests.get(f"{BASE_URL}/", timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            expected_features = [
                "Food Recognition (AI)",
                "Meal Recommendations (AI)", 
                "Diet Plan Generation (AI)",
                "Nutrition Tracking",
                "Progress Tracking"
            ]
            
            if "features" in data and all(feature in data["features"] for feature in expected_features):
                log_test("Health Check", True, f"API info: {data}")
            else:
                log_test("Health Check", False, "", f"Missing expected features. Got: {data}")
        else:
            log_test("Health Check", False, "", f"Status code: {response.status_code}")
            
    except Exception as e:
        log_test("Health Check", False, "", str(e))

def test_create_user():
    """Test creating a new user profile"""
    try:
        user_data = {
            "name": "Sarah Johnson",
            "email": "sarah@example.com",
            "age": 28,
            "gender": "female",
            "height_cm": 165,
            "weight_kg": 65,
            "target_weight_kg": 60,
            "goal": "weight_loss",
            "activity_level": "moderate",
            "dietary_preferences": ["Vegetarian"],
            "allergies": []
        }
        
        response = requests.post(f"{BASE_URL}/users", json=user_data, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            # Check if nutrition goals were calculated
            if (data.get("daily_calorie_goal") and 
                data.get("daily_protein_goal") and
                data.get("id")):
                log_test("Create User", True, f"User created with ID: {data['id']}")
                return data["id"]  # Return user ID for other tests
            else:
                log_test("Create User", False, "", "Missing calculated nutrition goals")
        else:
            log_test("Create User", False, "", f"Status code: {response.status_code}, Response: {response.text}")
            
    except Exception as e:
        log_test("Create User", False, "", str(e))
    
    return None

def test_get_user(user_id):
    """Test retrieving user profile"""
    try:
        response = requests.get(f"{BASE_URL}/users/{user_id}", timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if data.get("id") == user_id:
                log_test("Get User Profile", True, f"Retrieved user: {data['name']}")
            else:
                log_test("Get User Profile", False, "", "User ID mismatch")
        elif response.status_code == 404:
            log_test("Get User Profile", False, "", "User not found")
        else:
            log_test("Get User Profile", False, "", f"Status code: {response.status_code}")
            
    except Exception as e:
        log_test("Get User Profile", False, "", str(e))

def test_list_users():
    """Test listing all users"""
    try:
        response = requests.get(f"{BASE_URL}/users", timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if isinstance(data, list):
                log_test("List Users", True, f"Found {len(data)} users")
            else:
                log_test("List Users", False, "", "Response is not a list")
        else:
            log_test("List Users", False, "", f"Status code: {response.status_code}")
            
    except Exception as e:
        log_test("List Users", False, "", str(e))

def test_update_user(user_id):
    """Test updating user profile"""
    try:
        update_data = {
            "name": "Sarah Johnson Updated",
            "email": "sarah.updated@example.com",
            "age": 29,
            "gender": "female",
            "height_cm": 165,
            "weight_kg": 63,
            "target_weight_kg": 58,
            "goal": "weight_loss",
            "activity_level": "active",
            "dietary_preferences": ["Vegetarian", "Low Carb"],
            "allergies": []
        }
        
        response = requests.put(f"{BASE_URL}/users/{user_id}", json=update_data, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if data.get("name") == "Sarah Johnson Updated":
                log_test("Update User", True, "User profile updated successfully")
            else:
                log_test("Update User", False, "", "Update not reflected in response")
        else:
            log_test("Update User", False, "", f"Status code: {response.status_code}")
            
    except Exception as e:
        log_test("Update User", False, "", str(e))

def test_meal_recommendations(user_id):
    """Test AI meal recommendations for different meal types"""
    meal_types = ["breakfast", "lunch", "dinner", "snack"]
    
    for meal_type in meal_types:
        try:
            request_data = {
                "user_id": user_id,
                "meal_type": meal_type,
                "preferences": "Quick and healthy options"
            }
            
            response = requests.post(f"{BASE_URL}/ai/meal-recommendations", 
                                   json=request_data, timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                if "recommendations" in data and len(data["recommendations"]) > 0:
                    # Check if recommendations have proper structure
                    rec = data["recommendations"][0]
                    if ("meal_name" in rec and "nutrition" in rec and 
                        "calories" in rec["nutrition"]):
                        log_test(f"Meal Recommendations ({meal_type})", True, 
                               f"Got {len(data['recommendations'])} recommendations")
                    else:
                        log_test(f"Meal Recommendations ({meal_type})", False, "", 
                               "Invalid recommendation structure")
                else:
                    log_test(f"Meal Recommendations ({meal_type})", False, "", 
                           "No recommendations returned")
            else:
                log_test(f"Meal Recommendations ({meal_type})", False, "", 
                       f"Status code: {response.status_code}")
                
        except Exception as e:
            log_test(f"Meal Recommendations ({meal_type})", False, "", str(e))

def test_diet_plan_generation(user_id):
    """Test AI diet plan generation"""
    try:
        request_data = {
            "user_id": user_id,
            "duration_days": 7,
            "preferences": "Vegetarian meals with variety"
        }
        
        response = requests.post(f"{BASE_URL}/ai/generate-diet-plan", 
                               json=request_data, timeout=45)
        
        if response.status_code == 200:
            data = response.json()
            if ("plan_name" in data and "days" in data and 
                len(data["days"]) == 7):
                # Check if each day has proper meal structure
                day_one = data["days"][0]
                if ("breakfast" in day_one and "lunch" in day_one and 
                    "dinner" in day_one):
                    log_test("Diet Plan Generation", True, 
                           f"Generated 7-day plan: {data['plan_name']}")
                else:
                    log_test("Diet Plan Generation", False, "", 
                           "Invalid day structure in plan")
            else:
                log_test("Diet Plan Generation", False, "", 
                       "Invalid diet plan structure")
        else:
            log_test("Diet Plan Generation", False, "", 
                   f"Status code: {response.status_code}")
            
    except Exception as e:
        log_test("Diet Plan Generation", False, "", str(e))

def test_daily_log_operations(user_id):
    """Test daily log retrieval and updates"""
    today = date.today().isoformat()
    
    # Test get daily log
    try:
        response = requests.get(f"{BASE_URL}/daily-logs/{user_id}/{today}", timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if "user_id" in data and "date" in data:
                log_test("Get Daily Log", True, f"Retrieved log for {today}")
            else:
                log_test("Get Daily Log", False, "", "Invalid log structure")
        else:
            log_test("Get Daily Log", False, "", f"Status code: {response.status_code}")
            
    except Exception as e:
        log_test("Get Daily Log", False, "", str(e))

def test_water_intake_update(user_id):
    """Test water intake update"""
    try:
        update_data = {
            "user_id": user_id,
            "date": date.today().isoformat(),
            "amount_ml": 2000
        }
        
        response = requests.put(f"{BASE_URL}/water-intake", json=update_data, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success") and data.get("water_intake_ml") == 2000:
                log_test("Water Intake Update", True, "Water intake updated successfully")
            else:
                log_test("Water Intake Update", False, "", "Update not confirmed")
        else:
            log_test("Water Intake Update", False, "", f"Status code: {response.status_code}")
            
    except Exception as e:
        log_test("Water Intake Update", False, "", str(e))

def test_weight_update(user_id):
    """Test weight update"""
    try:
        update_data = {
            "user_id": user_id,
            "date": date.today().isoformat(),
            "weight_kg": 64.5
        }
        
        response = requests.put(f"{BASE_URL}/weight", json=update_data, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success") and data.get("weight_kg") == 64.5:
                log_test("Weight Update", True, "Weight updated successfully")
            else:
                log_test("Weight Update", False, "", "Update not confirmed")
        else:
            log_test("Weight Update", False, "", f"Status code: {response.status_code}")
            
    except Exception as e:
        log_test("Weight Update", False, "", str(e))

def test_progress_tracking(user_id):
    """Test progress tracking endpoint"""
    try:
        response = requests.get(f"{BASE_URL}/progress/{user_id}?days=30", timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if ("weight_progress" in data and "calorie_progress" in data and 
                "macro_progress" in data):
                log_test("Progress Tracking", True, "Progress data retrieved successfully")
            else:
                log_test("Progress Tracking", False, "", "Invalid progress data structure")
        else:
            log_test("Progress Tracking", False, "", f"Status code: {response.status_code}")
            
    except Exception as e:
        log_test("Progress Tracking", False, "", str(e))

def test_nutrition_search():
    """Test nutrition search functionality"""
    try:
        response = requests.get(f"{BASE_URL}/nutrition/search?query=apple", timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            # Nutritionix API might not be configured, so we check for graceful handling
            if "error" in data and "not configured" in data["error"]:
                log_test("Nutrition Search", True, "Gracefully handles missing API keys")
            elif "common" in data or "branded" in data:
                log_test("Nutrition Search", True, "Nutrition search working")
            else:
                log_test("Nutrition Search", False, "", f"Unexpected response: {data}")
        else:
            log_test("Nutrition Search", False, "", f"Status code: {response.status_code}")
            
    except Exception as e:
        log_test("Nutrition Search", False, "", str(e))

def test_error_handling():
    """Test error handling for invalid requests"""
    # Test invalid user ID
    try:
        response = requests.get(f"{BASE_URL}/users/invalid-id", timeout=10)
        if response.status_code == 404:
            log_test("Error Handling (Invalid User)", True, "Proper 404 for invalid user")
        else:
            log_test("Error Handling (Invalid User)", False, "", 
                   f"Expected 404, got {response.status_code}")
    except Exception as e:
        log_test("Error Handling (Invalid User)", False, "", str(e))

def test_existing_test_user():
    """Test if the mentioned test user exists"""
    test_get_user(TEST_USER_ID)

def run_all_tests():
    """Run comprehensive backend API tests"""
    print("🚀 Starting NourishPredict Backend API Tests")
    print(f"📍 Testing against: {BASE_URL}")
    print("=" * 60)
    
    # Test health check first
    test_health_check()
    
    # Test existing test user
    test_existing_test_user()
    
    # Create a new test user for comprehensive testing
    new_user_id = test_create_user()
    
    if new_user_id:
        # Test user operations
        test_get_user(new_user_id)
        test_update_user(new_user_id)
        
        # Test AI features (these are the core functionality)
        test_meal_recommendations(new_user_id)
        test_diet_plan_generation(new_user_id)
        
        # Test daily tracking
        test_daily_log_operations(new_user_id)
        test_water_intake_update(new_user_id)
        test_weight_update(new_user_id)
        test_progress_tracking(new_user_id)
    
    # Test other endpoints
    test_list_users()
    test_nutrition_search()
    test_error_handling()
    
    # Print summary
    print("\n" + "=" * 60)
    print("📊 TEST SUMMARY")
    print("=" * 60)
    print(f"✅ Passed: {test_results['passed']}")
    print(f"❌ Failed: {test_results['failed']}")
    print(f"📈 Success Rate: {test_results['passed']/(test_results['passed']+test_results['failed'])*100:.1f}%")
    
    if test_results['errors']:
        print("\n🔍 FAILED TESTS:")
        for error in test_results['errors']:
            print(f"  • {error}")
    
    return test_results

if __name__ == "__main__":
    results = run_all_tests()