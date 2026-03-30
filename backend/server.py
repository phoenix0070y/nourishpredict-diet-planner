from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, date
import base64
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
import httpx
import json


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="NourishPredict - Advanced Diet Planner API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Nutritionix API Configuration
NUTRITIONIX_APP_ID = os.getenv("NUTRITIONIX_APP_ID", "")
NUTRITIONIX_APP_KEY = os.getenv("NUTRITIONIX_APP_KEY", "")
NUTRITIONIX_BASE_URL = "https://trackapi.nutritionix.com/v2"

# OpenAI Configuration
EMERGENT_LLM_KEY = os.getenv("EMERGENT_LLM_KEY", "")


# ============ Database Models ============

class UserProfile(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    age: int
    gender: str  # male/female
    height_cm: float
    weight_kg: float
    target_weight_kg: Optional[float] = None
    goal: str  # weight_loss, weight_gain, maintain, muscle_gain
    activity_level: str  # sedentary, light, moderate, active, very_active
    dietary_preferences: List[str] = []  # vegetarian, vegan, gluten_free, etc.
    allergies: List[str] = []
    daily_calorie_goal: Optional[int] = None
    daily_protein_goal: Optional[int] = None
    daily_carbs_goal: Optional[int] = None
    daily_fat_goal: Optional[int] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class NutritionInfo(BaseModel):
    calories: float
    protein: float
    carbs: float
    fat: float
    fiber: Optional[float] = 0
    sugar: Optional[float] = 0
    sodium: Optional[float] = 0


class FoodItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    serving_size: str
    nutrition: NutritionInfo
    image_base64: Optional[str] = None
    source: str = "manual"  # manual, api, ai_recognized
    created_at: datetime = Field(default_factory=datetime.utcnow)


class MealEntry(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    date: date
    meal_type: str  # breakfast, lunch, dinner, snack
    food_items: List[FoodItem]
    total_nutrition: NutritionInfo
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)


class DailyLog(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    date: date
    meals: List[MealEntry] = []
    water_intake_ml: int = 0
    weight_kg: Optional[float] = None
    total_nutrition: NutritionInfo
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)


class DietPlan(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    plan_name: str
    description: str
    start_date: date
    end_date: date
    daily_meals: Dict[str, Any]  # AI-generated meal plans
    created_by: str = "ai"  # ai or user
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Recipe(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    ingredients: List[str]
    instructions: List[str]
    prep_time_minutes: int
    cook_time_minutes: int
    servings: int
    nutrition_per_serving: NutritionInfo
    tags: List[str] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)


# ============ Request/Response Models ============

class UserProfileCreate(BaseModel):
    name: str
    email: str
    age: int
    gender: str
    height_cm: float
    weight_kg: float
    target_weight_kg: Optional[float] = None
    goal: str
    activity_level: str
    dietary_preferences: List[str] = []
    allergies: List[str] = []


class FoodRecognitionRequest(BaseModel):
    image_base64: str
    user_id: str


class MealRecommendationRequest(BaseModel):
    user_id: str
    meal_type: str
    preferences: Optional[str] = None


class DietPlanGenerationRequest(BaseModel):
    user_id: str
    duration_days: int = 7
    preferences: Optional[str] = None


class WaterIntakeUpdate(BaseModel):
    user_id: str
    date: date
    amount_ml: int


class WeightUpdate(BaseModel):
    user_id: str
    date: date
    weight_kg: float


# ============ Helper Functions ============

def calculate_daily_calorie_goal(profile: UserProfile) -> int:
    """Calculate daily calorie goal using Mifflin-St Jeor Equation"""
    # BMR calculation
    if profile.gender.lower() == "male":
        bmr = 10 * profile.weight_kg + 6.25 * profile.height_cm - 5 * profile.age + 5
    else:
        bmr = 10 * profile.weight_kg + 6.25 * profile.height_cm - 5 * profile.age - 161
    
    # Activity level multipliers
    activity_multipliers = {
        "sedentary": 1.2,
        "light": 1.375,
        "moderate": 1.55,
        "active": 1.725,
        "very_active": 1.9
    }
    
    tdee = bmr * activity_multipliers.get(profile.activity_level, 1.2)
    
    # Adjust based on goal
    if profile.goal == "weight_loss":
        return int(tdee - 500)  # 500 calorie deficit
    elif profile.goal == "weight_gain":
        return int(tdee + 500)  # 500 calorie surplus
    else:
        return int(tdee)


def calculate_macro_goals(calorie_goal: int, goal: str) -> Dict[str, int]:
    """Calculate protein, carbs, and fat goals based on calorie goal"""
    if goal == "muscle_gain":
        # High protein: 30% protein, 40% carbs, 30% fat
        protein = int((calorie_goal * 0.30) / 4)
        carbs = int((calorie_goal * 0.40) / 4)
        fat = int((calorie_goal * 0.30) / 9)
    elif goal == "weight_loss":
        # Moderate protein: 30% protein, 35% carbs, 35% fat
        protein = int((calorie_goal * 0.30) / 4)
        carbs = int((calorie_goal * 0.35) / 4)
        fat = int((calorie_goal * 0.35) / 9)
    else:
        # Balanced: 25% protein, 45% carbs, 30% fat
        protein = int((calorie_goal * 0.25) / 4)
        carbs = int((calorie_goal * 0.45) / 4)
        fat = int((calorie_goal * 0.30) / 9)
    
    return {"protein": protein, "carbs": carbs, "fat": fat}


async def recognize_food_from_image(image_base64: str) -> Dict[str, Any]:
    """Use OpenAI Vision to recognize food from image"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"food_recognition_{uuid.uuid4()}",
            system_message="You are a nutrition expert that can identify foods from images. Analyze the image and provide detailed information about the food items visible, including estimated portions and nutritional content."
        ).with_model("openai", "gpt-5.1")
        
        image_content = ImageContent(image_base64=image_base64)
        
        user_message = UserMessage(
            text="""Analyze this food image and return a JSON response with the following structure:
{
  "foods": [
    {
      "name": "food name",
      "serving_size": "estimated serving size",
      "confidence": "high/medium/low",
      "nutrition": {
        "calories": estimated_calories,
        "protein": estimated_protein_grams,
        "carbs": estimated_carbs_grams,
        "fat": estimated_fat_grams,
        "fiber": estimated_fiber_grams,
        "sugar": estimated_sugar_grams
      }
    }
  ],
  "overall_description": "brief description of the meal"
}

Be as accurate as possible with nutritional estimates.""",
            file_contents=[image_content]
        )
        
        response = await chat.send_message(user_message)
        
        # Try to parse JSON from response
        try:
            # Extract JSON from response
            response_text = response.strip()
            if "```json" in response_text:
                response_text = response_text.split("```json")[1].split("```")[0].strip()
            elif "```" in response_text:
                response_text = response_text.split("```")[1].split("```")[0].strip()
            
            result = json.loads(response_text)
            return result
        except json.JSONDecodeError:
            # If JSON parsing fails, return raw response
            return {
                "foods": [],
                "overall_description": response,
                "raw_response": response
            }
    
    except Exception as e:
        logger.error(f"Food recognition error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Food recognition failed: {str(e)}")


async def generate_meal_recommendations(user_profile: UserProfile, meal_type: str, preferences: Optional[str] = None) -> Dict[str, Any]:
    """Generate AI-powered meal recommendations"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"meal_recommendation_{uuid.uuid4()}",
            system_message="You are a professional nutritionist and meal planner. Create personalized, healthy meal recommendations based on user goals and preferences."
        ).with_model("openai", "gpt-5.1")
        
        dietary_prefs = ", ".join(user_profile.dietary_preferences) if user_profile.dietary_preferences else "none"
        allergies = ", ".join(user_profile.allergies) if user_profile.allergies else "none"
        
        prompt = f"""Create 3 {meal_type} meal recommendations for a user with the following profile:

Goal: {user_profile.goal}
Daily Calorie Target: {user_profile.daily_calorie_goal} kcal
Protein Goal: {user_profile.daily_protein_goal}g
Dietary Preferences: {dietary_prefs}
Allergies: {allergies}
{f'Additional Preferences: {preferences}' if preferences else ''}

Return a JSON response with this structure:
{{
  "recommendations": [
    {{
      "meal_name": "meal name",
      "description": "brief description",
      "ingredients": ["ingredient 1", "ingredient 2"],
      "instructions": ["step 1", "step 2"],
      "prep_time_minutes": prep_time,
      "nutrition": {{
        "calories": calories,
        "protein": protein_grams,
        "carbs": carbs_grams,
        "fat": fat_grams,
        "fiber": fiber_grams
      }},
      "why_recommended": "explanation of why this fits their goals"
    }}
  ]
}}

Make the meals delicious, practical, and aligned with their goals."""
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        # Parse JSON response
        try:
            response_text = response.strip()
            if "```json" in response_text:
                response_text = response_text.split("```json")[1].split("```")[0].strip()
            elif "```" in response_text:
                response_text = response_text.split("```")[1].split("```")[0].strip()
            
            result = json.loads(response_text)
            return result
        except json.JSONDecodeError:
            return {
                "recommendations": [],
                "raw_response": response
            }
    
    except Exception as e:
        logger.error(f"Meal recommendation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Meal recommendation failed: {str(e)}")


async def generate_diet_plan(user_profile: UserProfile, duration_days: int, preferences: Optional[str] = None) -> Dict[str, Any]:
    """Generate AI-powered personalized diet plan"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"diet_plan_{uuid.uuid4()}",
            system_message="You are an expert nutritionist creating comprehensive, personalized diet plans. Focus on sustainability, variety, and achieving health goals."
        ).with_model("openai", "gpt-5.1")
        
        dietary_prefs = ", ".join(user_profile.dietary_preferences) if user_profile.dietary_preferences else "none"
        allergies = ", ".join(user_profile.allergies) if user_profile.allergies else "none"
        
        prompt = f"""Create a {duration_days}-day personalized diet plan for:

User Profile:
- Goal: {user_profile.goal}
- Current Weight: {user_profile.weight_kg}kg
- Target Weight: {user_profile.target_weight_kg}kg
- Daily Calorie Target: {user_profile.daily_calorie_goal} kcal
- Protein Goal: {user_profile.daily_protein_goal}g
- Activity Level: {user_profile.activity_level}
- Dietary Preferences: {dietary_prefs}
- Allergies: {allergies}
{f'Additional Preferences: {preferences}' if preferences else ''}

Return a JSON response with this structure:
{{
  "plan_name": "descriptive plan name",
  "description": "overview of the plan",
  "days": [
    {{
      "day": 1,
      "breakfast": {{
        "meal_name": "meal name",
        "ingredients": ["ingredient 1"],
        "instructions": ["step 1"],
        "nutrition": {{"calories": 0, "protein": 0, "carbs": 0, "fat": 0}}
      }},
      "lunch": {{...}},
      "dinner": {{...}},
      "snacks": [{{...}}],
      "daily_total": {{"calories": 0, "protein": 0, "carbs": 0, "fat": 0}}
    }}
  ],
  "shopping_list": ["item 1", "item 2"],
  "tips": ["tip 1", "tip 2"]
}}

Make it practical, delicious, and sustainable."""
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        # Parse JSON response
        try:
            response_text = response.strip()
            if "```json" in response_text:
                response_text = response_text.split("```json")[1].split("```")[0].strip()
            elif "```" in response_text:
                response_text = response_text.split("```")[1].split("```")[0].strip()
            
            result = json.loads(response_text)
            return result
        except json.JSONDecodeError:
            return {
                "plan_name": "Custom Diet Plan",
                "description": response,
                "raw_response": response
            }
    
    except Exception as e:
        logger.error(f"Diet plan generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Diet plan generation failed: {str(e)}")


async def search_nutritionix_food(query: str) -> Dict[str, Any]:
    """Search food in Nutritionix database"""
    if not NUTRITIONIX_APP_ID or not NUTRITIONIX_APP_KEY:
        return {"common": [], "branded": [], "error": "Nutritionix API not configured"}
    
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            headers = {
                "x-app-id": NUTRITIONIX_APP_ID,
                "x-app-key": NUTRITIONIX_APP_KEY,
                "Content-Type": "application/json"
            }
            
            response = await client.get(
                f"{NUTRITIONIX_BASE_URL}/search/instant",
                params={"query": query},
                headers=headers
            )
            
            if response.status_code == 200:
                return response.json()
            else:
                return {"common": [], "branded": [], "error": f"API error: {response.status_code}"}
    
    except Exception as e:
        logger.error(f"Nutritionix search error: {str(e)}")
        return {"common": [], "branded": [], "error": str(e)}


async def get_nutritionix_nutrients(food_query: str) -> Dict[str, Any]:
    """Get detailed nutrition for a food using natural language"""
    if not NUTRITIONIX_APP_ID or not NUTRITIONIX_APP_KEY:
        return {"foods": [], "error": "Nutritionix API not configured"}
    
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            headers = {
                "x-app-id": NUTRITIONIX_APP_ID,
                "x-app-key": NUTRITIONIX_APP_KEY,
                "Content-Type": "application/json"
            }
            
            payload = {
                "query": food_query,
                "timezone": "US/Eastern"
            }
            
            response = await client.post(
                f"{NUTRITIONIX_BASE_URL}/natural/nutrients",
                json=payload,
                headers=headers
            )
            
            if response.status_code == 200:
                return response.json()
            else:
                return {"foods": [], "error": f"API error: {response.status_code}"}
    
    except Exception as e:
        logger.error(f"Nutritionix nutrients error: {str(e)}")
        return {"foods": [], "error": str(e)}


# ============ API Routes ============

@api_router.get("/")
async def root():
    return {
        "message": "NourishPredict API",
        "version": "1.0",
        "features": [
            "Food Recognition (AI)",
            "Meal Recommendations (AI)",
            "Diet Plan Generation (AI)",
            "Nutrition Tracking",
            "Progress Tracking"
        ]
    }


# ============ User Profile Routes ============

@api_router.post("/users", response_model=UserProfile)
async def create_user_profile(profile_data: UserProfileCreate):
    """Create a new user profile with calculated goals"""
    profile = UserProfile(**profile_data.dict())
    
    # Calculate daily goals
    profile.daily_calorie_goal = calculate_daily_calorie_goal(profile)
    macros = calculate_macro_goals(profile.daily_calorie_goal, profile.goal)
    profile.daily_protein_goal = macros["protein"]
    profile.daily_carbs_goal = macros["carbs"]
    profile.daily_fat_goal = macros["fat"]
    
    await db.users.insert_one(profile.dict())
    return profile


@api_router.get("/users/{user_id}", response_model=UserProfile)
async def get_user_profile(user_id: str):
    """Get user profile by ID"""
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserProfile(**user)


@api_router.put("/users/{user_id}", response_model=UserProfile)
async def update_user_profile(user_id: str, profile_data: UserProfileCreate):
    """Update user profile and recalculate goals"""
    existing_user = await db.users.find_one({"id": user_id})
    if not existing_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    profile = UserProfile(**profile_data.dict())
    profile.id = user_id
    profile.created_at = existing_user["created_at"]
    profile.updated_at = datetime.utcnow()
    
    # Recalculate goals
    profile.daily_calorie_goal = calculate_daily_calorie_goal(profile)
    macros = calculate_macro_goals(profile.daily_calorie_goal, profile.goal)
    profile.daily_protein_goal = macros["protein"]
    profile.daily_carbs_goal = macros["carbs"]
    profile.daily_fat_goal = macros["fat"]
    
    await db.users.replace_one({"id": user_id}, profile.dict())
    return profile


@api_router.get("/users", response_model=List[UserProfile])
async def list_users():
    """List all user profiles"""
    users = await db.users.find().to_list(100)
    return [UserProfile(**user) for user in users]


# ============ AI Features Routes ============

@api_router.post("/ai/recognize-food")
async def recognize_food(request: FoodRecognitionRequest):
    """Recognize food from image using AI"""
    result = await recognize_food_from_image(request.image_base64)
    return result


@api_router.post("/ai/meal-recommendations")
async def get_meal_recommendations(request: MealRecommendationRequest):
    """Get AI-powered meal recommendations"""
    user = await db.users.find_one({"id": request.user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_profile = UserProfile(**user)
    recommendations = await generate_meal_recommendations(
        user_profile,
        request.meal_type,
        request.preferences
    )
    return recommendations


@api_router.post("/ai/generate-diet-plan")
async def create_diet_plan(request: DietPlanGenerationRequest):
    """Generate AI-powered personalized diet plan"""
    user = await db.users.find_one({"id": request.user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_profile = UserProfile(**user)
    plan_data = await generate_diet_plan(
        user_profile,
        request.duration_days,
        request.preferences
    )
    
    # Save diet plan to database
    diet_plan = DietPlan(
        user_id=request.user_id,
        plan_name=plan_data.get("plan_name", "Custom Diet Plan"),
        description=plan_data.get("description", ""),
        start_date=date.today(),
        end_date=date.today(),
        daily_meals=plan_data,
        created_by="ai"
    )
    
    # Convert dates to strings for MongoDB
    plan_dict = diet_plan.dict()
    plan_dict["start_date"] = diet_plan.start_date.isoformat()
    plan_dict["end_date"] = diet_plan.end_date.isoformat()
    
    await db.diet_plans.insert_one(plan_dict)
    return {**plan_data, "plan_id": diet_plan.id}


# ============ Nutrition API Routes ============

@api_router.get("/nutrition/search")
async def search_food(query: str):
    """Search for food in nutrition database"""
    result = await search_nutritionix_food(query)
    return result


@api_router.post("/nutrition/analyze")
async def analyze_food(food_query: str):
    """Get detailed nutrition information for food"""
    result = await get_nutritionix_nutrients(food_query)
    return result


# ============ Food Logging Routes ============

@api_router.post("/meals", response_model=MealEntry)
async def log_meal(meal: MealEntry):
    """Log a meal entry"""
    await db.meals.insert_one(meal.dict())
    return meal


@api_router.get("/meals/{user_id}/{date}")
async def get_meals_by_date(user_id: str, date: date):
    """Get all meals for a specific date"""
    meals = await db.meals.find({
        "user_id": user_id,
        "date": date.isoformat()
    }).to_list(100)
    return meals


@api_router.get("/meals/{user_id}")
async def get_user_meals(user_id: str, limit: int = 50):
    """Get recent meals for a user"""
    meals = await db.meals.find({"user_id": user_id}).sort("created_at", -1).to_list(limit)
    return meals


# ============ Daily Tracking Routes ============

@api_router.post("/daily-logs", response_model=DailyLog)
async def create_daily_log(log: DailyLog):
    """Create or update daily log"""
    existing = await db.daily_logs.find_one({
        "user_id": log.user_id,
        "date": log.date.isoformat()
    })
    
    log_dict = log.dict()
    log_dict["date"] = log.date.isoformat()  # Convert date to string
    
    if existing:
        await db.daily_logs.replace_one({"id": existing["id"]}, log_dict)
    else:
        await db.daily_logs.insert_one(log_dict)
    
    return log


@api_router.get("/daily-logs/{user_id}/{date}")
async def get_daily_log(user_id: str, date: date):
    """Get daily log for specific date"""
    log = await db.daily_logs.find_one({
        "user_id": user_id,
        "date": date.isoformat()
    })
    
    if not log:
        # Return empty log
        return DailyLog(
            user_id=user_id,
            date=date,
            total_nutrition=NutritionInfo(
                calories=0, protein=0, carbs=0, fat=0
            )
        )
    
    return DailyLog(**log)


@api_router.put("/water-intake")
async def update_water_intake(update: WaterIntakeUpdate):
    """Update water intake for a day"""
    log = await db.daily_logs.find_one({
        "user_id": update.user_id,
        "date": update.date.isoformat()
    })
    
    if log:
        await db.daily_logs.update_one(
            {"id": log["id"]},
            {"$set": {"water_intake_ml": update.amount_ml}}
        )
    else:
        new_log = DailyLog(
            user_id=update.user_id,
            date=update.date,
            water_intake_ml=update.amount_ml,
            total_nutrition=NutritionInfo(
                calories=0, protein=0, carbs=0, fat=0
            )
        )
        log_dict = new_log.dict()
        log_dict["date"] = update.date.isoformat()  # Convert date to string
        await db.daily_logs.insert_one(log_dict)
    
    return {"success": True, "water_intake_ml": update.amount_ml}


@api_router.put("/weight")
async def update_weight(update: WeightUpdate):
    """Update weight for a day"""
    log = await db.daily_logs.find_one({
        "user_id": update.user_id,
        "date": update.date.isoformat()
    })
    
    if log:
        await db.daily_logs.update_one(
            {"id": log["id"]},
            {"$set": {"weight_kg": update.weight_kg}}
        )
    else:
        new_log = DailyLog(
            user_id=update.user_id,
            date=update.date,
            weight_kg=update.weight_kg,
            total_nutrition=NutritionInfo(
                calories=0, protein=0, carbs=0, fat=0
            )
        )
        log_dict = new_log.dict()
        log_dict["date"] = update.date.isoformat()  # Convert date to string
        await db.daily_logs.insert_one(log_dict)
    
    return {"success": True, "weight_kg": update.weight_kg}


# ============ Progress Tracking Routes ============

@api_router.get("/progress/{user_id}")
async def get_progress(user_id: str, days: int = 30):
    """Get progress data for charts"""
    logs = await db.daily_logs.find(
        {"user_id": user_id}
    ).sort("date", -1).to_list(days)
    
    # Format data for charts
    weight_data = []
    calorie_data = []
    macro_data = []
    
    for log in reversed(logs):  # Reverse to get chronological order
        log_obj = DailyLog(**log)
        
        if log_obj.weight_kg:
            weight_data.append({
                "date": log_obj.date.isoformat(),
                "weight": log_obj.weight_kg
            })
        
        calorie_data.append({
            "date": log_obj.date.isoformat(),
            "calories": log_obj.total_nutrition.calories
        })
        
        macro_data.append({
            "date": log_obj.date.isoformat(),
            "protein": log_obj.total_nutrition.protein,
            "carbs": log_obj.total_nutrition.carbs,
            "fat": log_obj.total_nutrition.fat
        })
    
    return {
        "weight_progress": weight_data,
        "calorie_progress": calorie_data,
        "macro_progress": macro_data
    }


# ============ Diet Plans Routes ============

@api_router.get("/diet-plans/{user_id}")
async def get_user_diet_plans(user_id: str):
    """Get all diet plans for a user"""
    plans = await db.diet_plans.find(
        {"user_id": user_id}
    ).sort("created_at", -1).to_list(100)
    return plans


@api_router.get("/diet-plans/detail/{plan_id}")
async def get_diet_plan_detail(plan_id: str):
    """Get specific diet plan details"""
    plan = await db.diet_plans.find_one({"id": plan_id})
    if not plan:
        raise HTTPException(status_code=404, detail="Diet plan not found")
    return plan


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
