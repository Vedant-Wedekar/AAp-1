# Prepfolio — MBA CET Effort Tracker

A light, pastel-gradient daily effort tracker built with React, Vite, Tailwind CSS, Recharts, Lucide React, and MongoDB Atlas. It is designed for deployment on Vercel.

## Features
- Daily log for English, Mathematics, Logical Reasoning, and Abstract Reasoning
- Track lecture count, lecture minutes, and questions solved separately
- Cumulative totals and section-wise effort breakdown
- Daily history and study-time analytics
- Edit a date by selecting it and saving again; one record is stored per date

## Run locally
1. Install Node.js 18 or newer.
2. In this folder, run `npm install`.
3. Create `.env.local` with:

   ```env
   MONGODB_URI=mongodb+srv://YOUR_USER:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/?retryWrites=true&w=majority
   MONGODB_DB=mba_effort_tracker
   ```

4. Run `npm run dev` for the Vite frontend. To test the `/api` function locally, use Vercel CLI: `npx vercel dev`.

## Deploy to Vercel
1. Push this folder to a GitHub repository and import it into Vercel.
2. Keep the framework preset as **Vite**. Build command: `npm run build`; output directory: `dist`.
3. In Vercel → Project → Settings → Environment Variables, add `MONGODB_URI` and optionally `MONGODB_DB`.
4. In MongoDB Atlas, allow network access for Vercel (for a quick setup you can use `0.0.0.0/0`, with a strong database user password; use tighter network controls where available).
5. Redeploy after adding environment variables.

The Vercel serverless endpoint is `api/records.js`. No separate backend hosting is required.

## Data model
One MongoDB document per date, with four section entries. Saving the same date updates that day's record.
