import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Clipboard,
} from 'react-native';
import React, { useEffect, useState } from 'react';
import { Audio } from 'expo-av';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';

const OPENAI_API_KEY = Constants.expoConfig?.extra?.apiKey;

const transcribeAudio = async (
  uri: string,
  setTranscription: (text: string) => void,
  setSummary: (text: string) => void,
  setIsLoading: (loading: boolean) => void,
  setSpeakers: (speakers: string[]) => void,
) => {
  setIsLoading(true);
  try {
    const formData = new FormData();
    formData.append('file', {
      uri: uri,
      type: 'audio/m4a',
      name: 'audio.m4a',
    } as any);
    formData.append('model', 'gpt-4o-transcribe');

    const response = await axios.post('https://api.openai.com/v1/audio/transcriptions', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
    });
    const transcriptionText = response.data.text;
    console.log('Transcription:', transcriptionText);
    setTranscription(transcriptionText);

    await summarizeTranscript(transcriptionText, setSummary, setSpeakers);

    setIsLoading(false);
    return transcriptionText;
  } catch (error) {
    console.error('Error transcribing audio:', error);
    setIsLoading(false);
    return null;
  }
};

const summarizeTranscript = async (
  transcript: string,
  setSummary: (text: string) => void,
  setSpeakers: (speakers: string[]) => void,
) => {
  try {
    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: 'gpt-5',
        messages: [
          {
            role: 'system',
            content: `You are a helpful assistant that summarizes transcripts concisely. 
                     You also identify the different speakers in the conversation.
                     Return the response in the format:
                     SPEAKERS: [list of speakers separated by commas]
                     SUMMARY: [your summary of the conversation]`,
          },
          {
            role: 'user',
            content: `Please analyze this transcript and identify the speakers and provide a summary: ${transcript}`,
          },
        ],
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${OPENAI_API_KEY}`,
        },
      },
    );
    const fullResponse = response.data.choices[0].message.content;

    // Parse the response
    const speakersMatch = fullResponse.match(/SPEAKERS:\s*(.+?)\n/);
    const summaryMatch = fullResponse.match(/SUMMARY:\s*(.+)/s);

    const speakersList = speakersMatch
      ? speakersMatch[1]
          .split(',')
          .map((s: string) => s.trim())
          .filter((s: string) => s)
      : [];
    const summary = summaryMatch ? summaryMatch[1].trim() : fullResponse;

    console.log('Speakers:', speakersList);
    console.log('Summary:', summary);

    setSpeakers(speakersList);
    setSummary(summary);
    return summary;
  } catch (error) {
    console.error('Error getting summary from ChatGPT:', error);
    return null;
  }
};

export default function App() {
  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [transcription, setTranscription] = useState<string>('');
  const [summary, setSummary] = useState<string>('');
  const [speakers, setSpeakers] = useState<string[]>([]);
  const [recordingCount, setRecordingCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [showCopiedMessage, setShowCopiedMessage] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
          staysActiveInBackground: true,
        });
        console.log('Audio mode set');
      } catch (e) {
        console.warn('Failed to set audio mode', e);
      }
    })();
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.messageContainer}>
        <View style={styles.textBox}>
          {isLoading ? (
            <Text style={styles.loadingText}>Summarizing...</Text>
          ) : isRecording ? (
            <Text style={styles.messageText}>Recording...</Text>
          ) : transcription || summary ? (
            <View style={styles.resultContainer}>
              {speakers.length > 1 && recordingCount >= 2 && (
                <View style={styles.speakersContainer}>
                  <Text style={styles.speakersLabel}>Speakers:</Text>
                  <Text style={styles.speakersList}>{speakers.join(', ')}</Text>
                </View>
              )}
              <View style={styles.transcriptionContainer}>
                <Text style={styles.transcriptionText}>
                  {recordingCount >= 2 ? summary : transcription}
                </Text>
                {recordingCount >= 2 && (
                  <TouchableOpacity
                    style={styles.copyButton}
                    onPress={() => {
                      Clipboard.setString(summary);
                      setShowCopiedMessage(true);
                      setTimeout(() => setShowCopiedMessage(false), 2000);
                    }}>
                    <Ionicons name="copy-outline" size={24} color="#0F5132" />
                  </TouchableOpacity>
                )}
              </View>
              {showCopiedMessage && <Text style={styles.copiedText}>Copied to clipboard!</Text>}
            </View>
          ) : (
            <Text style={styles.messageText}>
              Start the recording to take a note.{'\n'}
              The summary of the note will{'\n'}
              appear after you stop the recording.
            </Text>
          )}
        </View>
      </View>

      <View style={styles.buttonWrapper}>
        <TouchableOpacity
          style={styles.button}
          onPress={async () => {
            if (!isRecording) {
              try {
                await Audio.setAudioModeAsync({
                  allowsRecordingIOS: true,
                  playsInSilentModeIOS: true,
                  staysActiveInBackground: true,
                });

                const { granted } = await Audio.requestPermissionsAsync();
                if (!granted) {
                  console.error('Permission to record was denied');
                  return;
                }

                const newRecording = new Audio.Recording();
                await newRecording.prepareToRecordAsync();
                await newRecording.startAsync();
                setRecording(newRecording);
                setIsRecording(true);
                console.log('Recording started');
              } catch (e) {
                console.error('Failed to start recording', e);
              }
            } else {
              try {
                if (recording) {
                  await recording.stopAndUnloadAsync();
                  const uri = recording.getURI();
                  console.log('Recording file:', uri);

                  if (uri) {
                    setRecordingCount((prev) => prev + 1);
                    await transcribeAudio(
                      uri,
                      setTranscription,
                      setSummary,
                      setIsLoading,
                      setSpeakers,
                    );
                  }

                  setRecording(null);
                }
                setIsRecording(false);
                console.log('Recording stopped');
              } catch (e) {
                console.error('Failed to stop recording', e);
              }
            }
          }}>
          <View style={styles.buttonContent}>
            {isLoading ? (
              <ActivityIndicator color="#fff" style={styles.buttonLoader} />
            ) : (
              <Text style={styles.buttonText}>
                {isRecording ? 'Stop and summarize' : 'New recording'}
              </Text>
            )}
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
  },
  messageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  textBox: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 20,
    width: '100%',
  },
  resultContainer: {
    width: '100%',
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  transcriptionContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  speakersContainer: {
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  speakersLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  speakersList: {
    fontSize: 14,
    color: '#0F5132',
    fontWeight: '500',
  },
  copyButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E7F1EC',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 16,
    marginTop: 20,
  },
  messageText: {
    fontSize: 16,
    color: '#000',
    textAlign: 'center',
    marginBottom: 10,
    lineHeight: 24,
  },
  transcriptionText: {
    flex: 1,
    fontSize: 16,
    color: '#000',
    marginTop: 20,
    marginBottom: 20,
    lineHeight: 24,
    paddingRight: 8,
  },
  buttonWrapper: {
    width: '100%',
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#0F5132',
    borderRadius: 8,
    padding: 16,
  },
  buttonText: {
    color: '#fff',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLoader: {
    marginRight: 10,
  },
  loadingText: {
    fontSize: 16,
    color: '#000',
    marginTop: 20,
    lineHeight: 24,
  },
  copiedText: {
    fontSize: 14,
    color: '#0F5132',
    textAlign: 'center',
    marginTop: 8,
  },
});
