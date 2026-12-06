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

## How it works
The frontend uses the [React](https://react.dev/reference/react) library to create a dynamically updating interface for the user.
The backend uses [django](https://docs.djangoproject.com/en/6.1/) to implement a Model-View-Controller architecture

## Scraping webpages
Logic flow - static pages:
- request a copy of the webpage
- turn the fetched data into html format
- extract necessary elements
- save the extracted elements into dataframe
- export the data as a excel file(.xlsx)

Logic flow - dynamic pages:
[WIP]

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

### Playwright Library
[WIP]
For each group member, create a separate Django staff account: open http://localhost:8001/admin/, sign in as dashboard-admin, then add a user under Users and enable Staff status. They can then use their own credentials with Admin login on the dashboard.
