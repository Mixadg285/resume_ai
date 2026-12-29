# Resuleaf

**A better resume, without the made-up parts.** Try it at https://ai-resume-checker-zd0c.onrender.com (the first visit can take about a minute to load).

![The Resuleaf home page, with an upload button and an example resume with yellow blanks](docs/home.png)

Resuleaf reviews your resume with AI, giving it a score, a summary, its strengths and areas for improvement. It can also write an improved version to download, leaving a `[write here]` blank where a fact is missing instead of inventing one. Visitors can sign in to save their resumes, match them to job ads, create tailored versions and track their applications.

Built with React, Vite and Tailwind CSS, with an Express backend, Postgres and [Better Auth](https://www.better-auth.com). Reviews run on your own computer with Ollama by default, or with Groq or Claude.

## Getting started

Requires Node.js 22.18 or later. Slightly older 22.x releases (tested on 22.14) work, but `npm install` prints engine warnings.

1. Install the dependencies:

   ```bash
   npm install
   ```

2. Install [Ollama](https://ollama.com), make sure it's running, and download the model (about 2.5 GB):

   ```bash
   ollama pull qwen3:4b-instruct
   ```

3. Start the backend:

   ```bash
   npm run server
   ```

4. In a second terminal, start the frontend, then open http://localhost:5173:

   ```bash
   npm run dev
   ```

## How it works

The frontend sends the file to `POST /api/review` as `multipart/form-data`, in the `resume` field. The backend accepts PDF and DOCX files up to 5 MB, asks the AI model for a review and responds with:

```json
{
  "success": true,
  "feedback": {
    "score": 82,
    "summary": "...",
    "strengths": ["..."],
    "improvements": ["..."]
  }
}
```

`POST /api/improve` takes the same file plus an `improvements` field (a JSON list of the improvements above) and responds with a rewritten resume. Visitors can preview it, fill in the blanks, and download it as Word or PDF.

- The AI is told to use only facts from the original and to leave a `[write here: ...]` blank for anything else. Any number that isn't in the original is also turned into a blank. Neither catches every mistake, so visitors are asked to check each line.
- Rewrites are limited to resumes of about 8,000 characters (three pages).

If something goes wrong, the backend responds with `{ "success": false, "error": "..." }`.

Uploaded files are never saved. For signed-in visitors, the resume's text, review and improved version are saved to the database, and `/api/review` also responds with the `id` of the saved resume:

| Request | Purpose |
| --- | --- |
| `GET /api/resumes` | List your saved resumes |
| `GET /api/resumes/:id` | Get one |
| `POST /api/resumes/:id/improve` | Create or replace its improved version |
| `PUT /api/resumes/:id/answers` | Save what you wrote in the blanks |
| `DELETE /api/resumes/:id` | Delete it |
| `GET /api/applications` | List your job applications |
| `POST /api/applications` | Track one, given a `company` and `role` |
| `POST /api/applications/match` | Compare a resume (`resumeId`) with a `jobAd`, and track it |
| `GET`, `PATCH` or `DELETE /api/applications/:id` | Get, change or delete one |
| `POST /api/applications/:id/tailor` | Create or replace its tailored resume |
| `PUT /api/applications/:id/answers` | Save what you wrote in the blanks |

Matching and tailoring follow the same rule as rewrites: nothing made up.

- A requirement only counts as met if the AI quotes words that really are in the resume and mention it.
- Requirements the resume doesn't show are passed on as things not to claim.
- Tools and other names that a tailored resume takes from the job ad, but the original doesn't mention, are pointed out to the user.

## Accounts

Accounts are optional. Without the settings below, the site works for guests only.

1. **Create a sign-in app** with GitHub, Google or both:

   | | GitHub | Google |
   | --- | --- | --- |
   | Where | [New OAuth app](https://github.com/settings/applications/new) | [Google Cloud credentials](https://console.cloud.google.com/apis/credentials), type "Web application" |
   | Homepage URL or JavaScript origin | `http://localhost:5173` | `http://localhost:5173` |
   | Callback or redirect URL | `http://localhost:5173/api/auth/callback/github` | `http://localhost:5173/api/auth/callback/google` |

2. **Add the settings** to `.env`: the client ID and secret (`GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, or the same with `GOOGLE_`), and a `BETTER_AUTH_SECRET`, which you can create with:

   ```bash
   node -e "console.log(crypto.randomBytes(32).toString('base64url'))"
   ```

3. **Restart the backend.** It creates the database tables itself. Without `DATABASE_URL`, it uses a local database in the `.data` folder, so there's nothing to install.

Signing up with an email address and password also works on your own computer once accounts are on. The links to confirm an address or reset a password appear in the backend's terminal instead of being emailed. To send real emails, which the live site needs, create a free [Brevo](https://www.brevo.com) account, verify a sender address, and set `BREVO_API_KEY` and `EMAIL_FROM` (that address).

For the live site, also create a Postgres database, such as a free one at [Neon](https://neon.com), and set `DATABASE_URL` to its connection string. Use a separate GitHub app for the live address. For Google, add the live address to the same app, and publish it so that anyone can sign in.

## Choosing the AI model

To change the settings below, copy `.env.example` to `.env` and edit it, then restart the backend. Never commit `.env`.

| | Ollama (default) | Groq | Claude |
| --- | --- | --- | --- |
| Setting | `REVIEWER=ollama` | `REVIEWER=groq` | `REVIEWER=claude` |
| Cost | Free | Free plan, 100 AI requests a day at most | Billed per use |
| Where resumes go | Nowhere, they stay on your computer | Groq | Anthropic |
| Scanned PDFs | Not supported | Not supported | Supported |
| Longest document | About 20,000 characters | About 12,000 characters | 5 MB PDF, or 100,000 characters in a DOCX |

AI models make mistakes, especially small local ones, so treat reviews as suggestions.

- **Groq:** create a key at https://console.groq.com/keys and set `GROQ_API_KEY`.
- **Claude:** sign in or set a key:

  ```bash
  ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
  ```

## Deploying to Render

[`render.yaml`](render.yaml) sets up one free web service that serves both the frontend and the API, using Groq.

1. Push this repository to GitHub.
2. In the [Render Dashboard](https://dashboard.render.com), choose **New > Blueprint** and select the repository.
3. Enter your Groq key when asked for `GROQ_API_KEY`. The account settings can stay empty until you want [accounts](#accounts).

Good to know:

- Link previews use the full address of the live site. If yours is different, change it in [`index.html`](index.html).
- The free service sleeps after 15 minutes without visitors, and takes about a minute to wake up.
- Each visitor can make 10 AI requests a day (`DAILY_LIMIT`). Each review, rewrite, match and tailored resume counts as one. Once accounts are on, guests get 4 (`GUEST_DAILY_LIMIT`). Counts reset when the service restarts or sleeps.
- Guests are told apart by IP address, which depends on `TRUST_PROXY` matching the number of proxies Render uses. To check it, use up the limit on one network and confirm that another network can still upload.
- If you switch to a paid AI model, also set a spending limit with the provider.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the frontend dev server |
| `npm run server` | Start the backend |
| `npm test` | Run the tests (no AI model needed) |
| `npm start` | Start the backend in production, serving the built frontend |
| `npm run build` | Build for production into `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |

## Screenshots

The person and job shown are made up.

| Review and improved resume | Job match and tailored resume |
| --- | --- |
| ![A resume score, strengths, improvements and an improved resume with blanks](docs/review.png) | ![Requirements a resume shows, partly shows and lacks, with a tailored resume](docs/match.png) |
