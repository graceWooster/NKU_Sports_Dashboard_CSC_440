# NKU Sports Dashboard

## First Launch
If this is your first time running the server, you will need to install the build first.
- make sure you are in the frontend folder(`NKU-Sports-Dashboard-CSC-440\frontend`), then run:
```bash
npm install
```

## Run the dashboard

From the repository root, start the Django API:

```bash
.venv/bin/python manage.py runserver 8001
```

Depending on where your virtual environment is, you may need to run:
```bash
python manage.py runserver 8001
```

In a second terminal, start the React frontend:

```bash
cd frontend
npm run dev
```

Open the URL printed by Vite, usually `http://localhost:5173`.

## Set up an administrator

Initialize Django's auth/session tables and create a staff account from the
repository root:

```bash
.venv/bin/python manage.py migrate
.venv/bin/python manage.py createsuperuser
```

For the local dashboard setup, the administrator username is
`dashboard-admin`. The temporary password was shared separately; don't store
it in this README or commit it to the repository. Change it after signing in:

```bash
.venv/bin/python manage.py changepassword dashboard-admin
```

Sign in to the dashboard with that username and password using **Admin login**,
then choose **Scrape all schools**. The scraper reads the configured men's
basketball statistics pages and updates each school's workbook in the
repository root. Each workbook is replaced only after its new data has been
successfully scraped and validated; failures leave that school's previous
workbook in place and are reported in the dashboard.

Use **Refresh schedules** to fetch and cache the current schedules and results
from all 12 schools' official athletics schedule pages. The **Schedule &
Results** tab shows the cached data for the selected school; refresh it again
when you want current results.

The same scraper can still be run from the command line for one school or all
schools:

```bash
.venv/bin/python -m Scraping.scrape_pages nku
.venv/bin/python -m Scraping.scrape_pages all
```
## Creating an Admin Account
To test the manual scraping functionality, each group member needs to create a separate Django staff account: 
1. open http://localhost:8001/admin/
2. sign in as dashboard-admin
3. add a user under Users and enable Staff status
4. use their own credentials with Admin login on the dashboard
