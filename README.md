# Dojo Note Taker

A React Native mobile app that records audio, transcribes it using OpenAI's Whisper API, and provides intelligent summaries of conversations with speaker identification.

## Features

- 🎤 Audio recording with microphone access
- 📝 Real-time transcription using OpenAI Whisper
- 🤖 Intelligent conversation summarization
- 👥 Speaker identification in multi-speaker conversations
- 📋 One-tap copy to clipboard with confirmation feedback
- 📱 Cross-platform support (iOS, Android, Web)

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Expo CLI
- OpenAI API key

## Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd dojo-note-taker-2025
```

2. Install dependencies:

```bash
npm install
```

## Setup

1. Create a `.env` file in the root directory:

```env
API_KEY=your_openai_api_key_here
```

2. Get your OpenAI API key from [OpenAI Platform](https://platform.openai.com/api-keys)

## Running the App

### Development

```bash
npm start
```

### Platform Specific

```bash
# iOS
npm run ios

# Android
npm run android

# Web
npm run web
```

## Usage

1. Tap "New recording" to start recording audio
2. Speak clearly into your device's microphone
3. Tap "Stop and summarize" to end recording
4. Wait for transcription and summarization to complete
5. For multi-speaker conversations, speaker identification will be shown
6. Tap the copy icon to copy the summary to clipboard
7. A confirmation message will appear when copied successfully

## Permissions

The app requires microphone access to record audio. Grant permission when prompted.

## Technologies Used

- React Native
- Expo
- OpenAI API (Whisper for transcription, GPT for summarization)
- TypeScript
- Axios for API calls

## License

MIT License
