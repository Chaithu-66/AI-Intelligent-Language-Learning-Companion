# AI Intelligent Language Learning Companion

## 1. Project Overview

The **AI Intelligent Language Learning Companion** is an interactive web application designed to help users improve their English language skills through AI-powered conversations, grammar correction, vocabulary learning, pronunciation practice, and educational games.

The application provides a friendly learning environment where users can practice English, identify grammatical mistakes, learn new words, and track their learning progress.

## 2. Objectives

- Improve English grammar and sentence formation.
- Provide interactive AI-based conversation practice.
- Help users learn and remember new vocabulary.
- Improve pronunciation through speech practice.
- Develop memory and concentration through educational games.
- Track individual learning activities and progress.

## 3. Technologies Used

| Technology | Purpose |
|---|---|
| Next.js | Frontend and application framework |
| React.js | User interface development |
| TypeScript | Application programming |
| Tailwind CSS | UI styling |
| Supabase | Database and user authentication |
| Ollama (Llama 3.2) | Local AI-powered chat responses |
| Browser Speech API | Speech recognition and text-to-speech |

## 4. Main Features

### User Authentication
- User registration and login.
- User logout.
- Individual user accounts.

### AI Chat
- Interactive AI-based English conversations.
- Grammar error identification.
- Corrected sentence suggestions.
- Simple grammar explanations.
- Natural conversational responses.

### Pronunciation Practice
- English and Hindi pronunciation practice.
- Listen to example sentences.
- Microphone-based speech recognition.
- Compare spoken words with the practice sentence.

### Vocabulary Learning
- Vocabulary challenges.
- Word meanings and example sentences.
- Vocabulary improvement activities.

### Educational Games
- Daily Challenge
- Memory Game
- Dragon Speed
- Mystery Word
- Mythical Adventure
- Word Scramble
- Riddle Quest
- Sentence Builder
- Vocabulary Challenge

### Learning Progress
- Dashboard with learning statistics.
- Points and completed sessions.
- Learning streak tracking.
- Learning history.
- Achievements and progress tracking.
- User profile and learning preferences.

## 5. Getting Started

### Prerequisites

Install the following:
- Node.js
- npm
- Supabase account
- Ollama

### Installation

Clone or download the project and open its folder in the terminal.

Install dependencies:

```bash
npm install
```

### Environment Variables

Create a `.env.local` file in the project root and configure:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Replace the placeholder values with your actual Supabase project credentials.

### Start Ollama

Install Ollama and ensure the `llama3.2` model is available.

```bash
ollama pull llama3.2
```

Start the Ollama service before using AI Chat.

### Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 6. Production Build

To create an optimized production build:

```bash
npm run build
```

To start the production server:

```bash
npm start
```

## 7. Expected Outcomes

- Improved English grammar and sentence construction.
- Better vocabulary and language understanding.
- Increased confidence in English communication.
- Improved memory and concentration through games.
- Consistent learning through progress tracking.
- Interactive and personalized language-learning experience.

## 8. Conclusion

The AI Intelligent Language Learning Companion combines artificial intelligence, interactive learning activities, and progress tracking to support effective language learning. It provides users with a convenient platform to practice English, improve their communication skills, and develop confidence through continuous learning.

---

**Project:** AI Intelligent Language Learning Companion  
**Framework:** Next.js  
**Database and Authentication:** Supabase  
**AI Model:** Llama 3.2 using Ollama
