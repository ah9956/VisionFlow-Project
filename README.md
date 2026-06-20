# 🚀 VisionFlow

VisionFlow is an intelligent student productivity application that seamlessly blends solo academic assignments with collaborative team projects. Built with a bare React Native frontend and powered by local AI inference, it gamifies task management while providing deep, AI-driven insights into your workload.

## ✨ Core Features

### 🧠 AI-Powered Insights
* **Workload Estimation:** Analyzes assignment text and returns an estimated completion duration.
* **Smart Summarizer:** Extracts key requirements and deliverables from assignment PDFs into actionable bullet points.
* **Resource Recommender:** Contextually fetches the top 3 YouTube tutorial videos based on specific assignment requirements.

### 🎮 Gamification & Teamwork
* **XP & Streak System:** Gamified progression system that rewards on-time completions with Experience Points (XP). Missed deadlines automatically reset the user's streak.
* **Accountability Agent:** Automated email dispatch system that sends persistent reminders to teammates until their specific group tasks are marked as complete.
* **Schedule Critic (Roast Mode):** Delivers humorous, "tough-love" AI feedback analyzing the user's upcoming schedule to motivate better time management.

---

## 🏗 System Architecture

VisionFlow utilizes a strict **Layered Architecture** to guarantee separation of concerns and high performance:

1. **Presentation Layer:** Built with **Bare React Native** (no Expo) for maximum native control, smooth navigation, and optimized UI rendering.
2. **Logic Layer (Middleware):** **n8n workflows** act as the central nervous system, securely routing requests between the mobile client, external APIs, and local LLMs.
3. **Data Layer:**
   * **Local Storage:** Utilizes `AsyncStorage` as a lightning-fast NoSQL Key-Value cache for offline viewing and gamification state persistence. No centralized external database is required.
   * **AI Engine:** A locally hosted **Gemma 2 (2B)** model running via Ollama handles all complex natural language processing tasks.

### Tech Stack

* **Frontend:** Bare React Native, React Navigation, AsyncStorage
* **Middleware:** n8n Workflow Automation, Webhooks
* **AI / ML:** Ollama, Gemma 2 (2B Model), Custom Prompt Engineering
* **External APIs:** Google OAuth 2.0, Google Classroom API, YouTube Data API v3

---

## 📦 Project Structure and Transplant Guide

To run your custom `App.tsx` and `screens/` files, insert them into a fresh React Native project folder structured like this:

```text
VisionFlowApp/
├── android/
├── ios/
├── node_modules/
├── screens/                 <-- Place your screens folder here
│   ├── DashboardScreen.js
│   ├── TaskDetailScreen.js
│   └── CreateGroupTaskScreen.js
├── App.tsx                  <-- Place your App.tsx here
├── package.json
└── README.md
