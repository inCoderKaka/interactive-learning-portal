# Ascent Apply Helper (Chrome extension, req5 C22/C23)

Fills job application forms with your Ascent details and attaches the resume you choose. It **stops before Submit** and
**never ticks consent or declaration boxes**: you check and submit yourself.

## Install (until the Chrome Web Store listing)

1. Open `chrome://extensions`, turn on **Developer mode**.
2. **Load unpacked** → pick this `extension` folder.
3. Open Ascent → Career → Apply. The "Chrome extension" card says **connected**. Press **Send my details and resumes**.

## Use

- On a job form, click the extension → pick the resume → **Fill this page**. Filled fields get a green outline; required
  fields it couldn't fill get a yellow dashed outline.
- Open questions are filled from your saved answers when one matches closely. Answers you type yourself (20+ characters)
  are remembered on this device; Ascent offers to save them next time you open Career → Apply.
- **Clip this job** saves the page's job description (or your selection); Ascent offers to add it as a job in Career → Apply.

## Privacy

- Your details, answers and resume PDFs are stored only in this browser (`chrome.storage.local`).
- The extension talks only to Ascent's own pages (`ascent-trail.vercel.app`, `localhost:3000`) through `bridge.js`.
- On job sites it runs only when you press a button (`activeTab`), never in the background, and sends nothing anywhere.

## Field matching

`fill.js` reads each field's label, name, id, placeholder, aria-label and autocomplete hint and matches them to your
details (name, email, phone, location, LinkedIn, GitHub, website, current company and role, years of experience,
notice period, current/expected CTC, work authorisation, relocation, school, degree). Dropdowns pick the closest
option. Sites change their forms often (Workday and LinkedIn most), so expect gaps; unmatched required fields are
outlined for you.
