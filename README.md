# SalonMaster Onboarding
Node 18+ chahiye.

    npm install
    npm run dev      # http://localhost:5173
    npm run build    # dist/ folder deploy karein

- API base URL: src/lib/api.js
- Salon: GET/POST /salon (multipart, photo field "profile")
- Candidate: GET /candidate, POST /candidate/
- Skills: GET /skill?search=&page=&limit=20
- CORS error aaye to backend par aapka domain aur localhost:5173 allow karwayein.
