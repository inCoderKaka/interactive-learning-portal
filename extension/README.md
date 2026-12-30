# Ascent Apply Helper (Chrome extension, req5 C22/C23)

Fills job application forms with your Ascent details and attaches the resume you choose. It **stops before Submit** and
**never ticks consent or declaration boxes**: you check and submit yourself.

## Install

Ascent offers it as a download, with these steps: Career → Discover or Applications → **Get the extension**.
`scripts/pack-extension.mjs` packs this folder into that zip before every build.

1. Download the zip and unpack it. Keep the folder: Chrome reads the extension from it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. **Load unpacked** → pick the `ascent-apply-helper` folder (or this `extension` folder, when working on it).
4. Go back to Ascent and reload. It says **connected**; press **Send my details and resumes**.

Once it is set up the offer is gone, and everything about it is in Career settings → Apply Helper.

## Use

- On a job form, click the extension → pick the resume → **Fill this page**. Filled fields get a green outline; required
  fields it couldn't fill get a yellow dashed outline.
- Open questions are filled from your saved answers when one matches closely. Answers you type yourself (20+ characters)
  are remembered on this device; Ascent offers to save them next time you open Career → Applications.
- After **Fill this page**, the page watches for ten minutes for a "thank you for applying" screen and then asks, in
  the page, **Log this application in Ascent?** Nothing is logged without your yes. **Mark as applied** does the same by
  hand. Ascent offers to log these (company and role editable) next time you open Career → Applications.
- **Clip this job** saves the page's job description (or your selection); Ascent offers to add it as a job in Career → Applications.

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
