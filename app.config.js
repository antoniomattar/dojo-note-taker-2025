import 'dotenv/config';

export default {
  expo: {
    name: 'AudioSummarizer',
    slug: 'audio-summarizer',
    version: '1.0.0',
    extra: {
      apiKey: process.env.API_KEY,
    },
  },
};
