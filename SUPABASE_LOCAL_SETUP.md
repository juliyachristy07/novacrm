# NOVACRM — 100% Supabase Backend Guide (No Local Server Needed!)

Your Supabase project:
**https://supabase.com/dashboard/project/pqqirczgsrqolvdypgpa**

Your app now talks **DIRECTLY to Supabase** from the browser for:
- User accounts, login, signup, password reset, and Google OAuth (`supabase.auth`)
- Saving & loading your entire CRM workspace (`crm_workspace_snapshots`)
- Mirroring live records into real SQL tables (`workspaces`, `companies`, `leads`, `contacts`, `deals`, `tasks`, `proposals`, `invoices`, `workflows`)
- Optional Gemini AI Edge Function (`supabase/functions/ai-proxy/index.ts`)

**You do NOT need `http://localhost:3000` or a local Node/Express backend server!**

---

## Step 1: Run the SQL Script Once in Supabase
1. Open [Supabase SQL Editor](https://supabase.com/dashboard/project/pqqirczgsrqolvdypgpa/sql/new).
2. Open **`supabase/schema.sql`** in this project, select all (`Ctrl + A`), copy (`Ctrl + C`), and paste it into the editor.
3. Click the green **Run** button. You should see **"Success. No rows returned."**

## Step 2: Turn On Email Login
1. Go to **Authentication → Providers → Email**.
2. Make sure **Enable Email provider** is ON.
3. *(Easy testing tip)* Turn **OFF** **"Confirm email"** so new accounts sign in immediately.

## Step 3: Put Only 2 Keys in `.env` (or Vercel/Netlify Environment Variables)
1. Go to **Project Settings → API** in Supabase:
   https://supabase.com/dashboard/project/pqqirczgsrqolvdypgpa/settings/api
2. Copy the **anon / publishable key** and set:
```env
VITE_SUPABASE_URL="https://pqqirczgsrqolvdypgpa.supabase.co"
VITE_SUPABASE_ANON_KEY="paste-your-anon-public-key-here"
```
*(You do NOT need `SUPABASE_SERVICE_ROLE_KEY` in the frontend!)*

## Step 4 (Optional): Run Gemini AI 100% Inside Supabase
1. In Supabase Dashboard → **Edge Functions → Secrets**, add `GEMINI_API_KEY`.
2. Deploy the ready-made function:
   ```bash
   npx supabase functions deploy ai-proxy --project-ref pqqirczgsrqolvdypgpa
   ```
3. Set `VITE_USE_SUPABASE_AI="true"` in your environment variables.

## Where to Open Your App (Instead of Localhost!)
- Use your live **AI Studio App URL** directly in the browser — OR click **Publish** / deploy to **Vercel** or **Netlify** with just the 2 `VITE_SUPABASE_*` variables above.
