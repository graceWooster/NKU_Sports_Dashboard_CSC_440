# Documentation
## Setup - Run the dashboard

From the repository root, start the Django API at port 8001 or a port of your choice(this example will use port 8001):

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

If this is your first time running the server, you will need to install the build first.
- make sure you are in the frontend folder(`NKU-Sports-Dashboard-CSC-440\frontend`), then run:
```bash
npm install
```

Open the URL printed by Vite, usually `http://localhost:5173`.

## Creating an Admin Account
To test the manual scraping functionality, each group member needs to create a separate Django staff account: 
1. open http://localhost:8001/admin/
2. sign in as dashboard-admin
3. add a user under Users and enable Staff status
4. use their own credentials with Admin login on the dashboard

## How it works
The frontend uses the [React](https://react.dev/reference/react) library to create a dynamically updating interface for the user.
The backend uses [django](https://docs.djangoproject.com/en/6.1/) to implement a Model-View-Controller architecture

## Scraping webpages
Logic flow - static pages:
- request a copy of the webpage
- turn the fetched data into html format
- extract necessary elements
- save the extracted elements into dataframe
- export the data as an Excel file(.xlsx)

Logic flow - dynamic pages:
- initialize Playwright API
- open headless Chromium browser
- navigate to the url and waits for page to load
- keeps a count of all the tables
- if there are no tables
  - click a button
  - read the loaded table and append to list
- output all tables to Excel sheet

### Requests Library
[WIP]

### [BeautifulSoup](https://www.crummy.com/software/BeautifulSoup/bs4/doc/) Library
- Create a BeautifulSoup object
- arguments:
  - markup: raw HTML or XML content
  - features: the parser you want BeautifulSoup to use

Example line:
```jsunicoderegexp
soup = BeautifulSoup(response.content, "html.parser")
```

### [Playwright](https://playwright.dev/docs/intro) Library
Runs the browser automation synchronously in headless mode without displaying a GUI window.
```jsunicoderegexp
sync_playwright()
p.chromium.launch(headless=True)
```

Opens an isolated page context and loads the target URL while waiting for domcontentloaded.
```jsunicoderegexp
browser.new_page()
page.goto(...)
```

Gives JavaScript-driven content and asynchronous requests time to settle before reading the DOM.
```jsunicoderegexp
page.wait_for_load_state("networkidle", ...)
page.wait_for_timeout(...)
```

Queries <table> and .s-tab button elements, iterates through tabs, reads tab names, and triggers tab switches that load hidden or lazy tables.
```jsunicoderegexp
page.locator(...)
.count()
.nth(i)
.inner_text()
.click()
```

Serializes the live, post-render HTML DOM so pandas.read_html() can parse dynamically inserted tables.
```jsunicoderegexp
page.content()
```