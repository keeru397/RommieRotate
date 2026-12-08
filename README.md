# Roomie Rotate

A shared chore board for one household. Vue runs on your computer. Express can run locally during development or as a Netlify Function. Both use the same MongoDB Atlas collection, `roomie_rotate.chores`.

## 1. Set up Atlas

1. Create a MongoDB Atlas cluster. Under **Database Access**, create a database user with **readWrite** access to the `roomie_rotate` database. Save its password privately.
2. Under **Network Access**, add your current public IP so your computer can seed and test the database.
3. Choose **Connect → Drivers → Node.js** and copy the connection string. Replace the username and password placeholders. Percent-encode special characters in the username or password. The app selects the database using `MONGODB_DB`.
4. Install Node.js 22 LTS (22.12 or newer) with npm. Extract the ZIP before running commands. Open a PowerShell terminal in the folder containing this README.

## 2. Start the Express API and seed the data

Run these commands in PowerShell:

```powershell
cd SaiKeerthanaKotha_express
npm ci
Copy-Item .env.example .env
notepad .env
```

Paste your Atlas driver connection string as the value of `MONGODB_URI`. Keep `MONGODB_DB=roomie_rotate` and save the file. Leave the default CORS origins for a local Vue frontend.

```powershell
npm run seed
npm start
```

Open http://localhost:3000/api. A fresh database will show eight chore documents as JSON. The seed uses fixed document IDs and only inserts missing samples. Existing records and edits are preserved. Running the seed again restores any intentionally deleted sample chores.

## 3. Run Vue locally

Open a second PowerShell terminal in the folder containing this README.

```powershell
cd SaiKeerthanaKotha_vue
npm ci
Copy-Item .env.example .env.local
npm run serve
```

Open http://localhost:8080. Vite provides the required `npm run serve` command. Use `npm run build` to build the frontend. Only the Express project needs the Atlas URI.

## 4. Deploy Express to Netlify later

1. Create one GitHub repository. Commit both project folders, the root `netlify.toml`, README and `.gitignore`. Each project includes a dependency lockfile. Keep real env files and `node_modules` out of version control.
2. In Netlify, import this repository and choose its branch. The root `netlify.toml` sets the base directory to `SaiKeerthanaKotha_express`, the build command to `npm run build`, the publish directory to `public`, and the functions directory to `netlify/functions`. Paths are relative to the base directory. Keep the Vue folder local.
3. Under the Netlify project's environment variables, set `MONGODB_URI`, `MONGODB_DB=roomie_rotate` and `CORS_ORIGINS=http://localhost:8080,http://127.0.0.1:8080`. Include the **Functions** scope if the dashboard offers scope selection. Deploy or redeploy after changing these settings.
4. Give the deployed function network access to Atlas. If your Netlify plan has static outbound IPs, add those to the Atlas IP access list. On a standard plan outbound IPs can vary. For a class demo, if your course allows a temporary Atlas `0.0.0.0/0` access-list entry, that option permits connections from any IP and still requires database authentication. Use a dedicated, limited database user, a strong password and sample data. Remove the broad entry after grading. An entry for your laptop alone does not authorize Netlify.
5. Open the Netlify site, follow **View chores as JSON**, and copy the full working URL ending in `/api`. In the Vue folder, edit `src/config.json` and set `apiUrl` to that full URL. Leave `VITE_API_URL` blank unless you want a personal override. Stop Vue with Ctrl+C and run `npm run serve` again.
6. Stop the local Express server. Refresh Vue, add a temporary chore, edit it, mark it done, refresh, and delete it. Repeat from another computer by running the Vue project there with the same public API URL. The local frontend on each computer has the origin `http://localhost:8080`.
7. Commit the updated Vue `src/config.json` so the instructor's clean checkout runs against Netlify with just `npm ci` and `npm run serve`. Push the change and re-create the submission ZIP. Fill in the three link fields on the PDF's last page and save the filled copy.

The deployed API supports unauthenticated writes to the shared class demo board. Use fictional roommate names and chores. CORS configures browser access; it does not authenticate users.

## Chore behavior

- **Add** a chore with a title, room, optional notes, due date, repeat interval (1–365 days), 2–12 unique roommates in rotation order, and a current roommate.
- **Read** the board in due-date order. Search by title or room, or filter by the current roommate.
- **Edit** any of the scheduled fields, including the rotation and current assignee. **Delete** removes a chore after confirmation.
- **Mark done** records the current roommate, advances to the next name with wraparound, and increments the completion count. The next due date is the later of the previous due date and the completion day, plus the repeat interval. A weekly chore due on the 10th and finished on the 12th is next due on the 19th. The shared board uses UTC calendar dates.
- A revision number prevents two people viewing the same turn from advancing it twice. On conflict, Vue refreshes the board. Loading, empty, success and error states are shown.

## API

All write requests use JSON. For update, complete and delete, send the `revision` returned by the most recent read. The list endpoint returns an array. Successful create, edit and completion return the saved document.

| Method | Path | Input / result |
| --- | --- | --- |
| GET | /api | All chores ordered by due date |
| GET | /api/chores/:id | One chore |
| POST | /api/chores | Chore fields; returns 201 |
| PUT | /api/chores/:id | All editable chore fields and revision |
| PATCH | /api/chores/:id/complete | Revision only; advances one turn |
| DELETE | /api/chores/:id | Revision only; returns 204 |

Example POST body:

```json
{
  "title": "Empty the dishwasher",
  "room": "Kitchen",
  "notes": "Put the mugs on the top shelf.",
  "rotation": ["Maya", "Sam", "Riley"],
  "assignedTo": "Maya",
  "everyDays": 2,
  "dueDate": "2027-01-10"
}
```

The API uses 400 for invalid inputs, 404 for a missing chore, 409 for a stale revision, and 503 when the database is unavailable.

## Project structure and dependencies

- **Vue** uses Vue 3, Vite and the Vue Vite plugin. `App.vue` fetches the data and passes props to `BoardFilters.vue`, `ChoreCard.vue` and `ChoreForm.vue`. CSS Grid and Flexbox adapt the board and form for small screens.
- **Express** uses Express 5, the official `mongodb` driver, `cors` for cross-origin browser access, `dotenv` for local settings and `serverless-http` for Netlify. The local server and deployed function share `src/app.js`. Run `npm ci` in each project to install its listed dependencies.
- **Canvas** receives the updated source ZIP and the completed `SaiKeerthanaKotha.pdf`. Exclude `node_modules`, `dist`, `.netlify`, `.git`, and private environment files when zipping.

## Setup references

[Express on Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/express/) · [Netlify outbound IPs](https://docs.netlify.com/manage/security/private-connectivity/) · [Connect a driver to Atlas](https://www.mongodb.com/docs/atlas/driver-connection/) · [Atlas IP access lists](https://www.mongodb.com/docs/atlas/security/ip-access-list/)
