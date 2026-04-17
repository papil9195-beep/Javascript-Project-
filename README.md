# Smart Decision Simulator

Decision Stimulator is a conversational decision-making web app
Instead of dropping the user into a spreadsheet first, it starts like an AI chat assistant. The user explains a real-life situation in natural language, the app extracts the options and decision factors, and then guides the user into a weighted scoring process before showing a ranked recommendation.

This project was built as a frontend-only class project, so everything happens in the browser:
- conversation handling
- Gemini-assisted analysis
- local fallback analysis
- scoring logic
- recommendation generation
- history saving
- theme switching

## What The App Does

The app helps a user move through this flow:
1. Explain a decision in natural language on the assistant page.
2. Let the app detect the options and the things that matter.
3. If the explanation is weak, the assistant asks follow-up questions.
4. If the explanation is strong enough, the assistant gives an initial best option.
5. The user opens the scoring page and scores each option.
6. The app calculates a weighted recommendation.
7. The result is saved into history for later review.

## How It Works

### 1. Conversational input
The user starts on `index.html`, which acts like a chat-based decision assistant.
The user types a situation such as:
- choosing between career paths
- deciding between habits
- comparing personal or relationship options

The app stores the conversation in a draft object inside `localStorage`, so the conversation is not lost when the user moves between pages.

### 2. AI-assisted understanding
When the user submits a message, the app tries two layers of analysis:

#### Gemini layer
If the Gemini configuration in `js/api.js` includes a valid key, the app sends the user text to the Gemini 2.5 Flash model.
Gemini is asked to return strict JSON containing:
- title
- options
- criteria
- weights
- whether more clarification is needed
- follow-up questions
- recommended option
- recommendation reason

#### Local logic fallback
If Gemini fails, the app falls back to local JavaScript analysis in `js/utils.js`.
That local logic uses:
- keyword matching
- phrase extraction
- option parsing from patterns like `between X, Y, and Z`
- criteria matching from phrases like `I care about...`
- internal decision-type detection to improve fallback suggestions

The app does not show decision categories in the UI anymore, but it still uses them internally to improve extraction quality.

### 3. Clarification logic
The assistant does not always jump to a conclusion.
It first checks whether the user gave enough signals:
- at least 2 options
- enough factors that matter
- some downside or risk
- some desired outcome
- enough total explanation

If those signals are missing, the assistant responds with follow-up questions instead of pretending it already knows the answer.

### 4. Structured scoring
Once the decision is clear enough, the assistant builds a scoring model automatically:
- options become the rows
- factors become the columns
- each factor gets a weight from 1 to 5
- each factor is marked as either `benefit` or `cost`

Examples:
- `Growth potential` is a benefit factor
- `Stress` is a cost factor
- `Cost` is a cost factor

The user then scores each option from 1 to 10 on the scoring page.

### 5. Weighted decision matrix
The core recommendation is produced with a weighted decision matrix.

For each factor:
- if the factor is a benefit, the app uses `score / maxScore`
- if the factor is a cost, the app uses `minScore / score`

Then the app multiplies the normalized score by the factor weight.
Finally, it adds all weighted values together for each option.

Formula used in the app:

```text
benefit: normalizedScore = optionScore / maxScore
cost:    normalizedScore = minScore / optionScore
weightedScore = normalizedScore * weight
totalScore = sum of all weighted scores
```

The option with the highest total score becomes the final recommendation.

### 6. Results and insights
After calculation, the app shows:
- winning option
- weighted score
- ranking of all options
- confidence level
- explanation of why the winner came first
- insight cards such as balance, pressure, growth, cost, and long-term fit

Confidence is based on the gap between the top two options.
A larger gap means a stronger recommendation.

### 7. Local history
Every calculated decision is saved in `localStorage`.
The history page lets the user:
- reopen a past decision into the current draft
- jump directly to its results view
- delete single entries
- clear all history

## What Makes It Work

The main things powering the app are:

### Natural language parsing
The app reads plain English and turns it into structured data using JavaScript rules and AI output normalization.

### Shared browser state
The app behaves like one product even though it uses multiple HTML pages, because every page reads the same draft and history from `localStorage`.

### Weighted scoring logic
The recommendation is not random. It is based on a transparent weighted matrix that can be explained and defended.

### Modular frontend architecture
Instead of putting everything in one file, the logic is separated by responsibility, which makes the project easier to maintain and easier to explain during defense.

## How It Is Built Inside

## File structure

```text
index.html
pages/
  scoring.html
  results.html
  history.html
assets/
  styles/
    base.css
    components.css
    theme.css
  icons/
js/
  main.js
  api.js
  storage.js
  ui.js
  utils.js
README.md
.gitignore
```

## Responsibility of each file

### `index.html`
The main AI assistant page. This is the conversational entry point.

### `pages/scoring.html`
The scoring matrix page where users compare options numerically.

### `pages/results.html`
The recommendation page that shows the winner, ranking, confidence, and insights.

### `pages/history.html`
The page for reopening and managing saved decisions.

### `assets/styles/theme.css`
Contains theme tokens such as colors, shadows, surface values, and dark/light mode variables.

### `assets/styles/base.css`
Contains global reset styles, typography, layout shells, and core page foundations.

### `assets/styles/components.css`
Contains the actual UI components such as:
- drawer
- topbar
- assistant chat area
- composer
- scoring table
- result cards
- history cards

### `js/main.js`
The main controller of the app.
It:
- initializes the app
- loads saved state
- binds event listeners
- handles navigation behavior
- coordinates assistant analysis
- updates scores
- calculates results
- restores history entries

### `js/api.js`
Handles Gemini integration.
It:
- stores the Gemini setup
- builds the Gemini prompt
- sends the request
- parses Gemini JSON
- normalizes the response into the app's internal shape

### `js/storage.js`
Handles browser persistence.
It:
- loads and saves the theme
- loads and saves the active draft
- loads and saves decision history
- creates history snapshots

### `js/ui.js`
Handles DOM rendering.
It:
- renders the assistant conversation
- renders the draft summary strip
- renders the scoring matrix
- renders the results screen
- renders the history list
- controls drawer state, theme labels, and toast notifications

### `js/utils.js`
Contains the main data logic.
It:
- stores prompt samples
- detects internal decision type
- extracts options and factors
- generates fallback recommendations
- builds the structured decision object
- validates scoring
- runs the weighted matrix calculation
- generates explanation text and insight cards

## Internal data flow

Here is the simplest way to explain the app pipeline:

```text
User message
-> assistant analysis
-> structured decision draft
-> scoring inputs
-> weighted calculation
-> result cards
-> local history snapshot
```

## Why This Structure Is Good For Defense

If you need to explain why the project is designed this way, these are strong points:

### 1. It is user-centered
Most decision tools start with a form or a matrix, which can feel intimidating.
This project starts with conversation first, which is easier for beginners.

### 2. It separates concerns clearly
Each JavaScript file has one main responsibility.
That makes the code easier to read, debug, and extend.

### 3. It has graceful fallback behavior
The app can use Gemini, but it is not completely dependent on Gemini.
If the API fails, the local JavaScript logic still keeps the product working.

### 4. It uses explainable logic
The recommendation is not a black box.
The matrix formula is transparent, and the user can see the ranking and the factors behind it.

### 5. It is fully frontend
There is no backend and no database, which makes the project simple to run and easy to demonstrate in class.
The tradeoff is that data and API access stay in the browser.

## Important Technical Note

Because this is a pure frontend app, any Gemini API key placed inside `js/api.js` is visible in the browser source.
That is acceptable for a local class demo, but it is not safe for production deployment.
A production version should move the API call to a backend.

## How To Run It

1. Open `index.html` in a browser.
2. Start on the assistant page.
3. Explain a decision naturally.
4. Answer follow-up questions if needed.
5. Move to scoring.
6. Calculate the result.
7. Review the recommendation and history.

## Suggested Demo Script For Class

If you want to defend the project confidently, you can explain it like this:

1. "The main idea was to make decision-making feel like a conversation, not a spreadsheet."
2. "The app first listens to the user in natural language and extracts structure from the explanation."
3. "It uses Gemini 2.5 Flash when available, but I also built a local fallback parser so the app still works without relying fully on the API."
4. "After the conversation step, the app converts the problem into a weighted decision matrix."
5. "The results page shows not just the winner, but also the ranking, confidence, and supporting insights so the user understands why the result happened."
6. "Everything is stored locally with localStorage, so the project stays frontend-only and easy to demo."

## Possible Future Improvements

If you are asked what you would improve next, good answers are:
- move Gemini requests behind a backend for security
- allow editing options and factors directly on the scoring page
- support exporting decisions as PDF or JSON
- add charts for score comparison
- add user accounts and cloud sync in a full-stack version
