# ViralScope AI — Phase 1 MVP

Tagline: Understand Viral Content. Discover Opportunities. Grow Smarter.

## Run
Open `index.html` in a browser, or serve the folder:
`python3 -m http.server 8000` then http://localhost:8000
Deploy free: GitHub Pages / Netlify (static, zero cost).

## Implemented (real, no fake analytics)
- Landing page + premium dark SaaS dashboard (sidebar, stats from real local projects)
- **Viral DNA Analyzer**: real video upload; metadata (duration/resolution/size), frame extraction via canvas, brightness/motion per sampled frame, scene-cut detection, hook-window analysis, weak/static section detection, audio decode (sample rate, channels, RMS, silence ratio) where browser supports it, transparent heuristic scores, visual timeline, scene-by-scene table, recommendations. Videos never leave the device.
- **Originality Risk Checker**: repeated-frame ratio + static/slideshow detection from actual frames; Low/Medium/High advisory risk. Not copyright clearance.
- **Growth Doctor**: real CSV analytics import (title,views,likes,comments,shares), ranking, engagement rate, diagnosis, 7-day plan.
- **Video Repurposing**: platform packages (title/caption/hook/CTA/hashtags, EN/HI/ES), downloadable .txt.
- **Trend Finder**: explainable opportunity score from user-observed inputs. No invented live trends.
- **Project history**: localStorage, delete-all control. Free-plan credit counter.

## Credentials needed for later phases (not faked)
| Feature | Service | Credential |
|---|---|---|
| Cloud AI scene/story analysis | OpenAI/Gemini multimodal | API key (server-side env) |
| Speech-to-text/subtitles | Whisper API | API key |
| Accounts/auth | Supabase/Auth0 | Project URL + anon/service keys |
| Database/storage | Supabase/Postgres + S3 | Connection string, bucket keys |
| Payments | Stripe/Razorpay | Secret + publishable keys, webhook secret |
| YouTube analytics | YouTube Data API | OAuth client ID/secret, API key |
| Meta analytics | Meta Graph API | App ID/secret, app review |
| TikTok analytics | TikTok API | Client key/secret, approval |
| Live trends | Licensed provider (e.g. Glimpse/Exploding Topics) | API key + licence |
| Background jobs | Render/Railway worker + Redis | Hosting account |

Never expose secret keys in frontend code; Phase 2+ needs a backend (FastAPI/Node) holding env vars.

## Known limitations
- Scores are heuristics from measured signals, not retention prediction or virality guarantee.
- Audio decode may fail for some codecs in some browsers (reported honestly in UI).
- No accounts/payments/live trend data until credentials above are provided.
- Prices ($9/$19/$49) are proposals, not validated.

## Roadmap
Phase 2: originality vs own library, growth API imports. Phase 3: FFmpeg crop/subtitles/export. Phase 4: licensed trend data. Phase 5: subscriptions, credits, admin panel.
