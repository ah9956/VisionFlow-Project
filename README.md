# 🚀 VisionFlow

VisionFlow is an intelligent student productivity application that seamlessly blends solo academic assignments with collaborative team projects. Built with a bare React Native frontend and powered by local AI inference, it gamifies task management while providing deep, AI-driven insights into your workload.

## ✨ Core Features

### 🧠 AI-Powered Insights
* **Workload Estimation:** Analyzes assignment text and returns an estimated completion duration based on historical data.
* **Smart Summarizer:** Extracts key requirements, deadlines, and deliverables from assignment prompts into actionable bullet points.
* **Resource Recommender:** Contextually fetches the top 3 highly-rated YouTube tutorial videos based on specific assignment requirements.

### 🎮 Gamification & Teamwork
* **XP & Streak System:** A gamified progression system that rewards on-time completions with Experience Points (XP). Missed deadlines automatically reset the user's streak.
* **Accountability Agent:** An automated email dispatch system that sends persistent, targeted reminders to teammates until their specific group tasks are marked as complete.
* **Schedule Critic (Roast Mode):** Delivers humorous, "tough-love" AI feedback analyzing your upcoming schedule to motivate better time management.

## 📸 App Gallery

| Dashboard | Task Analysis |
| :---: | :---: |
| <img src="assets/dashboard.jpeg" width="300"> | <img src="assets/task_analysis.jpeg" width="300"> |

| Gamification & Progress | AI Video Recommendations |
| :---: | :---: |
| <img src="assets/progress.jpeg" width="300"> | <img src="assets/youtube_video_recom.jpeg" width="300"> |

*(Note: Ensure the YouTube image filename matches exactly in your local folder)*

## 🏗 System Architecture

VisionFlow utilizes a strict Layered Architecture to guarantee separation of concerns, high performance, and data privacy:

* **Presentation Layer:** Built with Bare React Native (no Expo) for maximum native control, smooth navigation, and optimized UI rendering.
* **Logic Layer (Middleware):** Custom **n8n workflows** act as the central nervous system, securely routing API requests between the mobile client, external webhooks, and local LLMs without exposing keys on the client-side.
* **Data & AI Layer:**
  * **Local Storage:** Utilizes `AsyncStorage` as a lightning-fast NoSQL Key-Value cache for offline viewing and gamification state persistence. 
  * **AI Engine:** A locally hosted **Gemma 2 (2B)** model running via **Ollama** handles all complex natural language processing tasks, ensuring user assignment data never leaves the local network.

## 🛠 Tech Stack

* **Frontend:** Bare React Native, React Navigation, AsyncStorage
* **Middleware:** n8n Workflow Automation, Webhooks
* **AI / ML:** Ollama, Gemma 2 (2B Model), Custom Prompt Engineering
* **External APIs:** Google OAuth 2.0, Google Classroom API, YouTube Data API v3

## 📦 Installation & Setup

### Prerequisites
* Node.js & npm
* React Native CLI environment setup (Android Studio / Xcode)
* [Ollama](https://ollama.com/) installed locally with the Gemma 2 model (`ollama run gemma2:2b`)
* An active n8n instance for workflow routing

### Running the App
1. **Clone the repository:**
   ```bash
   git clone [https://github.com/ah9956/VisionFlow-Project.git](https://github.com/ah9956/VisionFlow-Project.git)
   cd VisionFlow-Project
Install dependencies:

Bash
npm install
Start the Metro Bundler:

Bash
npm start
Run on your device/emulator:

Bash
npm run android
# or
npm run ios