# AFTERGLOW 2.0

Fresh static frontend for the AFTERGLOW Pune × Solapur private multiplayer prototype.

## Deploy on Vercel
1. In Vercel, open the existing project settings.
2. Set **Root Directory** to `afterglow-2.0` and save.
3. Redeploy the latest commit.

No build command or output directory is needed; this is a static HTML app.

## Multiplayer backend
The frontend connects to the existing Render WebSocket service at `wss://afterglow-multiplayer.onrender.com`. Keep the Render service running. The backend currently stores rooms in memory, so rooms reset if the server restarts.

## Test
Open the Vercel site on two phones. On phone 1, create a private world and share the six-character code. On phone 2, enter the code and join. Both players should see each other after joining.

This is a 3D browser prototype, not a finished AAA game. It uses Three.js from a CDN and requires an internet connection.
