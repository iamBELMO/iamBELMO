# BMOX Career Concierge

Authenticated Supabase Edge Function for natural-language job discovery and English/Arabic job
translation.

Deploy and configure:

```bash
supabase functions deploy career-concierge
supabase secrets set OPENAI_API_KEY=YOUR_SERVER_SIDE_KEY
supabase secrets set OPENAI_MODEL=gpt-5.6-luna
```

Never add `OPENAI_API_KEY` to Expo environment variables or commit it to Git.
