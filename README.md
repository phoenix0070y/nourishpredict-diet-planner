# NourishPredict - AI-Powered Diet Planner

An advanced mobile diet planning application with machine learning capabilities built using Expo and FastAPI.

## Features

- 🤖 **AI Food Recognition**: Scan meals with your camera and get instant nutrition analysis
- 🍽️ **Smart Meal Recommendations**: Personalized meal suggestions based on your goals
- 📊 **Progress Tracking**: Visual charts for weight, calories, and macros
- 💧 **Daily Tracking**: Water intake and weight logging
- 🎯 **Goal-Based Plans**: Auto-calculated nutrition targets for your fitness goals
- 📱 **Beautiful Mobile UI**: Dark theme with smooth animations

## Tech Stack

### Frontend
- Expo (React Native)
- TypeScript
- Zustand (State Management)
- React Native Gifted Charts
- Expo Router (File-based routing)

### Backend
- FastAPI
- MongoDB (Motor - Async)
- OpenAI GPT-5.1 + Vision API
- Python 3.11+

## Getting Started

### Prerequisites
- Node.js 18+
- Python 3.11+
- MongoDB
- Expo CLI

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd nourishpredict
```

2. Install backend dependencies:
```bash
cd backend
pip install -r requirements.txt
```

3. Install frontend dependencies:
```bash
cd frontend
yarn install
```

4. Set up environment variables:
- Backend: Copy `backend/.env` and add your API keys
- Frontend: Copy `frontend/.env` and configure URLs

5. Start the services:

Backend:
```bash
cd backend
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

Frontend:
```bash
cd frontend
expo start
```

## API Documentation

Backend API documentation available at: `http://localhost:8001/docs`

## Key Endpoints

- `POST /api/users` - Create user profile
- `POST /api/ai/meal-recommendations` - Get AI meal suggestions
- `POST /api/ai/recognize-food` - Analyze food from image
- `GET /api/progress/{user_id}` - Get progress data
- `PUT /api/water-intake` - Log water intake
- `PUT /api/weight` - Log weight

## Features

### User Profile Management
- Multi-step onboarding flow
- Auto-calculated nutrition goals using Mifflin-St Jeor equation
- Support for different fitness goals (weight loss, gain, maintain, muscle gain)
- Dietary preferences and allergy tracking

### AI-Powered Features
- Food recognition from photos using OpenAI Vision
- Personalized meal recommendations
- 7-day diet plan generation
- Nutrition estimation from food images

### Tracking & Analytics
- Daily calorie and macro tracking
- Water intake monitoring (8-glass system)
- Weight logging with history
- Progress visualization with charts

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License
