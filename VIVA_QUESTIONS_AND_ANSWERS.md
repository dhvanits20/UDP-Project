# 🎓 Sem-5 Full Stack MERN Project Viva & Evaluation Questions
## Project: ENDGAME - Multi-Game Web Gaming & Distribution Platform

This document contains complete, detailed, and project-specific answers to all **58 evaluation questions** for the Sem-5 Full Stack Web Application Development using MERN Stack external/internal viva.

---

### Q1. Explain the objective and major features of your project.
- **Objective**: To build a full-featured, secure, and interactive browser gaming and community distribution platform ("ENDGAME") using the MERN stack. It bridges gamers, developers, and administrators in a single unified ecosystem.
- **Major Features**:
  1. **Universal In-Browser Game Runner**: Runs HTML5/Canvas/WebGL games, Java `.jar` via CheerpJ 4.2 WebAssembly, Python `.py` via Pyodide WebAssembly, and 3D `.obj`/`.mtl` models via Three.js with full asset protection (blocking raw zip downloads with 403 Forbidden).
  2. **Role-Based Access Control (RBAC)**: Distinct dashboards and permissions for **Player (User)**, **Game Developer**, and **Super Admin**.
  3. **Super Admin "Play & Review" Sandbox**: Allows administrators to run and play community-submitted games in an isolated sandbox iframe directly from the dashboard before approving or rejecting.
  4. **Real-time Developer Notifications**: Instant alerts when submissions are approved, rejected (with feedback), or deleted (with reason) backed by live polling.
  5. **Cross-Device Password Recovery**: Automated email dispatch with token expiry and dual links (Localhost + Dynamic LAN IPv4 for mobile testing).
  6. **Interactive AI Game Recommender (ENDGAME AI)**: Conversational assistant powered by Google Gemini (with smart offline heuristic fallback).
  7. **Gamification**: High score leaderboards, coin rewards, and tiered achievement unlocks.

---

### Q2. Which technologies are used in MERN Stack? Explain the role of each.
1. **M – MongoDB**: NoSQL document database used to store flexible JSON-like documents (Users, Games, Submissions, Reviews, Notifications, Scores).
2. **E – Express.js**: Fast, minimalist web framework for Node.js that handles routing, HTTP requests/responses, REST API endpoints, and middleware.
3. **R – React.js (v19 with Vite)**: Declarative, component-based frontend library used to build a dynamic single-page application (SPA) with responsive UI and client-side routing.
4. **N – Node.js**: V8 JavaScript runtime environment that executes server-side JavaScript code outside a web browser, powering the backend server.

---

### Q3. Explain the complete folder structure of your project.
```
UDP-Project/
├── Documentation.docx / .pdf
├── run_project.bat                       # One-click startup script
├── My_project/
│   └── Multi-Game-WebApp-MERN/
│       ├── backend/                      # Node.js + Express API
│       │   ├── config/db.js              # MongoDB connection & MemoryServer fallback
│       │   ├── controllers/              # Business logic (admin, auth, dev, game, user, chat)
│       │   ├── middleware/               # authMiddleware (JWT verify), rateLimiter
│       │   ├── models/                   # Mongoose schemas (User, Game, Submission, etc.)
│       │   ├── routes/                   # API routes (/api/auth, /api/games, /api/admin, etc.)
│       │   ├── utils/                    # gameExtractor.js, sendEmail.js, seeder.js
│       │   ├── uploads/                  # Uploaded thumbnails & unpacked game sandboxes
│       │   ├── server.js                 # Express server entry point
│       │   ├── package.json
│       │   └── .env                      # Server configuration & credentials
│       │
│       └── frontend/                     # React 19 + Vite SPA
│           ├── public/                   # Static public assets (videos, icons)
│           ├── src/
│           │   ├── components/           # Header, Footer, Layout, ChatBot, Newsletter
│           │   ├── pages/                # Home, Games, Reviews, Contact, News, Leaderboard
│           │   │   ├── auth/             # Login, Register, ForgotPassword, ResetPassword
│           │   │   ├── dashboards/       # AdminDashboard, DeveloperDashboard, UserDashboard
│           │   │   └── games/            # ChessGame, TicTacToe, PlayGame (Universal runner)
│           │   ├── utils/                # API base helpers (gameHelpers.js)
│           │   ├── App.jsx               # Route definitions & router setup
│           │   └── main.jsx              # React root DOM rendering
│           ├── vite.config.js            # Vite build & proxy configuration
│           └── package.json
```

---

### Q4. Explain how data travels from React to MongoDB and back.
1. **User Action**: The user interacts with React UI (e.g. clicks "Submit Game" or fills "Login").
2. **React State & Request**: Form state stored in `useState` is gathered; React dispatches an asynchronous HTTP request using `axios` or `fetch()` with JSON or `FormData` and includes the JWT Bearer token in headers.
3. **Express Middleware**: Express receives the request on port 5000, passes it through `cors()`, `express.json()`, `rateLimiter`, and `protect` (verifies JWT token and attaches `req.user`).
4. **Controller Logic**: The matched route executes its controller method (e.g., `authController.login` or `gameController.getGames`).
5. **Mongoose / MongoDB**: The controller calls Mongoose methods (e.g. `Game.find()` or `User.create()`), which converts JavaScript objects into BSON and queries MongoDB.
6. **Response Travel**: MongoDB returns documents to Mongoose -> Controller formats the response as JSON with status code (e.g., 200, 201) -> Express sends HTTP response back.
7. **React Render**: Axios promise resolves in React -> React updates state with `setGames(res.data)` -> Component re-renders with fresh data.

---

### Q5. Which part of the project did you develop yourself?
- Developed end-to-end features across both stack layers:
  - **Universal In-Browser Game Sandbox**: Wrote `gameExtractor.js` that unpacks uploaded `.zip` archives, detects entry points, and dynamically constructs in-browser runners for HTML5, Java (CheerpJ Wasm), Python (Pyodide Wasm), and 3D `.obj` files, while blocking raw archive downloads.
  - **Admin Play & Review Mode**: Developed the interactive preview modal in `AdminRequests.jsx` and backend preview generator endpoint.
  - **Developer Notification Engine**: Created `Notification` schema, backend dispatch triggers on admin actions, and real-time polling in `DeveloperDashboard.jsx`.
  - **Cross-Device Forgot Password Flow**: Implemented SMTP reset dispatch, dual-link generation with dynamic LAN IP detection, and `ForgotPassword.jsx`/`ResetPassword.jsx` views.
  - **Interactive AI Chatbot**: Built `ChatBot.jsx` and `chatController.js` integrating Gemini API with local fallback.

---

### Q6. How do you create a React project using Vite?
Run the following in the terminal:
```bash
npm create vite@latest frontend -- --template react
cd frontend
npm install
npm run dev
```
Vite uses native ES modules in the browser, providing instant server start and lightning-fast Hot Module Replacement (HMR).

---

### Q7. What are App.jsx and main.jsx?
- **`main.jsx`**: The application's entry point. It finds the root HTML container (`document.getElementById('root')`) and calls `ReactDOM.createRoot().render(<App />)` wrapped with `<React.StrictMode>`.
- **`App.jsx`**: The root React component. It defines high-level application layout, routing using React Router (`<BrowserRouter>`, `<Routes>`, `<Route>`), and global providers (auth state, notification modals, floating chatbot).

---

### Q8. What is the difference between .js and .jsx?
- **`.js`**: Standard JavaScript file containing pure JavaScript code (functions, objects, algorithms).
- **`.jsx` (JavaScript XML)**: An extension to JavaScript syntax allowing developers to write HTML-like markup directly inside JavaScript files. It is transpiled by tools like Babel or Rollup/esbuild into `React.createElement()` calls.

---

### Q9. What is package.json? What does npm init -y do?
- **`package.json`**: The heart of any Node.js project. It contains project metadata (name, version, scripts like `dev` or `start`) and lists required dependencies (`dependencies` and `devDependencies`).
- **`npm init -y`**: Generates a default `package.json` file instantly, accepting all default values without prompting questions interactively.

---

### Q10. Demonstrate how to install three frontend and three backend packages.
- **Frontend**:
  ```bash
  npm install react-router-dom axios lucide-react
  ```
- **Backend**:
  ```bash
  npm install express mongoose jsonwebtoken bcryptjs
  ```

---

### Q11. What is the difference between npm install and npm run dev?
- **`npm install`**: Reads `package.json`, downloads all listed packages from npm registry into `node_modules`, and creates/updates `package-lock.json`.
- **`npm run dev`**: Executes the custom script named `"dev"` defined inside `package.json` (in Vite: `vite`), which boots up the local development web server.

---

### Q12. What is the purpose of the node_modules folder?
- It is the local directory where npm stores all the downloaded source code of third-party libraries and their transitive dependencies.
- It is excluded from version control (`.gitignore`) because it is large and can be regenerated at any time using `npm install`.

---

### Q13. What is a React component? Write a functional component.
- A **React component** is a reusable, independent piece of UI that accepts inputs (props) and returns JSX describing what should appear on screen.
- Example:
```jsx
function GameCard({ title, category, rating }) {
  return (
    <div className="game-card">
      <h3>{title}</h3>
      <span className="badge">{category}</span>
      <p>Rating: ⭐ {rating}</p>
    </div>
  );
}
export default GameCard;
```

---

### Q14. What is export default and why is it used?
- `export default` allows a module to designate a single primary export.
- When another file imports it, it can be imported with any chosen name without curly braces:
  ```js
  // In Header.jsx: export default Header;
  // In App.jsx: import Header from './components/Header';
  ```

---

### Q15. What are props? Demonstrate passing data from parent to child.
- **Props (Properties)**: Read-only inputs passed from a parent component down to a child component to configure its behavior or display.
- Example:
```jsx
// Parent Component
function GameList() {
  return <GameCard title="Classic Chess" category="Strategy" />;
}

// Child Component
function GameCard(props) {
  return <h3>{props.title} - ({props.category})</h3>;
}
```

---

### Q16. What is useState()? Demonstrate it using a form field.
- **`useState`**: A built-in React Hook that enables functional components to declare and update local state variables.
- Example:
```jsx
import { useState } from 'react';

function SearchBar() {
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <input
      type="text"
      placeholder="Search games..."
      value={searchTerm}
      onChange={(e) => setSearchTerm(e.target.value)}
    />
  );
}
```

---

### Q17. What is useEffect()? Explain its dependency array.
- **`useEffect`**: A React Hook that performs side effects in functional components (such as fetching data from an API, subscribing to events, or manipulating the DOM).
- **Dependency Array**:
  - `[]` (Empty): Effect runs only once after the initial render (like `componentDidMount`).
  - `[gameId]`: Effect re-runs whenever `gameId` changes.
  - *Omitted*: Effect runs after every single render.

---

### Q18. What is event handling? Demonstrate onClick and onChange.
- Event handling in React allows components to listen and respond to user actions (clicks, typing, hover, submit) using camelCase synthetic event handlers.
- Example:
```jsx
function Counter() {
  const [count, setCount] = useState(0);
  const [name, setName] = useState('');

  return (
    <div>
      <input type="text" onChange={(e) => setName(e.target.value)} />
      <button onClick={() => setCount(count + 1)}>Clicked {count} times</button>
    </div>
  );
}
```

---

### Q19. What is conditional rendering? Give an example.
- Conditional rendering is rendering different JSX elements or components based on specific conditions or state.
- Example from our project:
```jsx
{user ? (
  <button onClick={handleLogout}>Logout ({user.name})</button>
) : (
  <Link to="/login">Login</Link>
)}
```

---

### Q20. What is the difference between controlled and uncontrolled inputs?
- **Controlled Input**: The input's value is bound directly to React state via `value={state}` and updated exclusively via `onChange={(e) => setState(e.target.value)}`. React controls the single source of truth.
- **Uncontrolled Input**: The form input maintains its own internal DOM state. Values are pulled using a React ref (`useRef()`) or native DOM access when needed.

---

### Q21. How do you display an array of MongoDB records using map()?
```jsx
function GamesCatalog({ games }) {
  return (
    <div className="grid">
      {games.map((game) => (
        <div key={game._id} className="card">
          <h4>{game.title}</h4>
          <p>{game.description}</p>
        </div>
      ))}
    </div>
  );
}
```

---

### Q22. What is the purpose of the key prop in a React list?
- The `key` prop gives elements inside an array a unique, stable identity.
- It helps React's virtual DOM reconciliation algorithm identify which items have changed, been added, or been removed, avoiding unnecessary re-renders of the entire DOM list.

---

### Q23. Explain BrowserRouter, Routes, Route, Link and NavLink.
All are part of `react-router-dom`:
- **`BrowserRouter`**: Context provider that enables HTML5 History API routing without full page reloads.
- **`Routes`**: Parent wrapper that looks through all its child `<Route>` elements and renders the first one that matches the current URL.
- **`Route`**: Declares a mapping between a URL `path` and an element component (e.g. `<Route path="/games" element={<Games />} />`).
- **`Link`**: Accessible navigational component that updates the URL in the browser without reloading the page.
- **`NavLink`**: A special version of `Link` that automatically adds an `active` class or style when its target route matches the current URL.

---

### Q24. What is the difference between Link and the HTML a tag?
- **`<a href="...">`**: Triggers a standard browser page reload, resetting all React state and requesting all assets from the server again.
- **`<Link to="...">`**: Intercepts the click, prevents default browser reload, and changes the URL using the browser's History API, allowing instant client-side transitions.

---

### Q25. What is useNavigate()? Demonstrate programmatic navigation.
- **`useNavigate`**: A React Router hook that returns a function to navigate between pages programmatically in response to logic (e.g. after successful login or submission).
```jsx
import { useNavigate } from 'react-router-dom';

function LoginForm() {
  const navigate = useNavigate();

  const handleLogin = async () => {
    // ...after successful authentication:
    navigate('/admin/dashboard');
  };
}
```

---

### Q26. What is useParams()? When would you use it?
- **`useParams`**: A React Router hook that extracts dynamic URL path parameters defined in the route.
- Used when a route has a variable identifier, such as `<Route path="/games/:id" element={<PlayGame />} />`:
```jsx
import { useParams } from 'react-router-dom';

function PlayGame() {
  const { id } = useParams(); // Retrieves the specific game ID from URL
}
```

---

### Q27. What are Node.js and Express.js? How do they differ?
- **Node.js**: The underlying JavaScript runtime environment built on Google Chrome's V8 engine that allows JavaScript to run on servers and access files, operating systems, and network sockets.
- **Express.js**: A lightweight web application framework that runs *on top of Node.js*, providing high-level utilities for routing, middleware pipelines, and HTTP request/response handling.

---

### Q28. What is a REST API? Explain with an endpoint from your project.
- **REST (Representational State Transfer)**: An architectural style for networked applications using standard HTTP methods and stateless client-server communication with JSON payloads.
- **Project Endpoint Example**:
  - `GET /api/games`: Retrieves the list of active games.
  - `GET /api/games/:id`: Retrieves a single game by ID.
  - `POST /api/developer/submit`: Creates a new game submission.
  - `DELETE /api/admin/games/:id`: Removes a game from the platform.

---

### Q29. Explain GET, POST, PUT, PATCH and DELETE.
- **`GET`**: Reads or retrieves data from the server without modifying server state.
- **`POST`**: Creates a new resource on the server (e.g. creating a user or submitting a game).
- **`PUT`**: Replaces an entire existing resource with updated content.
- **`PATCH`**: Partially updates specific fields of an existing resource (e.g. marking a notification as read).
- **`DELETE`**: Deletes a specified resource from the server.

---

### Q30. What do app.use(), app.get() and app.post() do?
- **`app.use()`**: Registers middleware (or mounted sub-routers) that runs for incoming requests matching the given path (or all paths if omitted).
- **`app.get(path, handler)`**: Registers a route handler specifically for HTTP `GET` requests to that path.
- **`app.post(path, handler)`**: Registers a route handler specifically for HTTP `POST` requests to that path.

---

### Q31. What is middleware in Express.js?
- Middleware is a function that has access to the request object (`req`), response object (`res`), and the `next` function in the application's request-response cycle.
- Tasks: Parsing request bodies, logging requests, verifying authentication tokens, rate limiting, and handling errors.
```javascript
const protect = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Not authorized' });
  // Verify token, attach req.user, then call:
  next();
};
```

---

### Q32. What is the purpose of express.json()?
- It is a built-in Express middleware that parses incoming HTTP requests with `Content-Type: application/json` headers and makes the parsed JSON available under `req.body`.

---

### Q33. What are req.body, req.params and req.query?
- **`req.body`**: Contains key-value pairs of data submitted in the HTTP request body (e.g. in `POST` or `PUT` JSON payloads).
- **`req.params`**: Contains route parameters declared in the path pattern (e.g. in `/api/games/:id`, `req.params.id` retrieves the ID).
- **`req.query`**: Contains query string parameters appended after `?` in the URL (e.g. in `/api/games?category=Action`, `req.query.category` is `"Action"`).

---

### Q34. What is CORS and why is it required?
- **CORS (Cross-Origin Resource Sharing)**: A browser security mechanism that restricts a web page from making AJAX/Fetch requests to a different domain, port, or protocol than the one that served the page.
- In development, React runs on `http://localhost:5173` and Express runs on `http://localhost:5000`. Without enabling CORS on the Express server (`app.use(cors())`), the browser blocks React from receiving API responses.

---

### Q35. What do HTTP status codes 200, 201, 400, 401, 404 and 500 mean?
- **200 OK**: The request succeeded (e.g., data fetched successfully).
- **201 Created**: The request succeeded and a new resource was created (e.g., new user registered).
- **400 Bad Request**: Client sent invalid or missing data in the request.
- **401 Unauthorized**: Authentication is required or the provided token is invalid/missing.
- **404 Not Found**: The requested route or resource does not exist.
- **500 Internal Server Error**: An unhandled exception occurred on the server.

---

### Q36. What is fetch()? Explain its URL and options parameters.
- **`fetch(url, options)`**: A native browser JavaScript API for making asynchronous HTTP network requests.
- **Parameters**:
  - `url`: The endpoint address string (e.g., `'/api/games'`).
  - `options`: An object specifying method (`'POST'`), headers (`{ 'Content-Type': 'application/json' }`), body (`JSON.stringify(data)`), credentials, etc.

---

### Q37. What is the difference between fetch() and Axios?
1. **Automatic JSON Parsing**: Axios automatically transforms JSON responses into `res.data`. With `fetch()`, you must explicitly call `await res.json()`.
2. **Error Handling**: Axios automatically rejects the promise on HTTP error codes (4xx, 5xx). `fetch()` only rejects on network failures, requiring manual checks on `res.ok`.
3. **Request Body**: Axios automatically serializes objects passed to `data`. `fetch()` requires `JSON.stringify(data)`.
4. **Interceptors**: Axios natively supports request and response interceptors (e.g., automatically attaching JWT headers).

---

### Q38. What is JSON? What does JSON.stringify() do?
- **JSON (JavaScript Object Notation)**: A lightweight, language-independent text format for serializing and exchanging structured data.
- **`JSON.stringify(object)`**: Converts a JavaScript object or array into a standard JSON string.

---

### Q39. What is the difference between JSON.stringify() and response.json()?
- **`JSON.stringify()`**: A client/server JavaScript method that turns a JavaScript variable/object into a JSON string.
- **`res.json()`**: An Express server method that automatically sets the `Content-Type: application/json` HTTP header, converts the passed object/data into a JSON string, and sends it as the HTTP response.

---

### Q40. How do you submit a form without an image and with an image?
- **Without an image**: Send as JSON with `Content-Type: application/json`:
  ```javascript
  axios.post('/api/auth/login', { email, password });
  ```
- **With an image/file**: Use `FormData` with `multipart/form-data`:
  ```javascript
  const formData = new FormData();
  formData.append('title', title);
  formData.append('thumbnail', imageFile);
  formData.append('gameZip', zipFile);
  axios.post('/api/developer/submit', formData);
  ```

---

### Q41. What is FormData and when should it be used?
- **`FormData`**: A browser API that compiles a set of key/value pairs representing form fields and their values.
- It must be used whenever uploading binary files (images, audio, zip archives) from the frontend to a server.

---

### Q42. What is Multer? How does it handle image uploads?
- **Multer**: A Node.js middleware for handling `multipart/form-data`, primarily used for file uploads.
- It intercepts incoming files, extracts them from the stream, checks file type/size limits, assigns unique filenames (e.g. using timestamps), and saves them to a destination directory on the server disk:
```javascript
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage });
```

---

### Q43. What is MongoDB? How does it differ from MySQL?
- **MongoDB**: A NoSQL document database that stores records as flexible, schema-less BSON (Binary JSON) documents.
- **Key Differences**:
  | Feature | MongoDB | MySQL |
  | :--- | :--- | :--- |
  | **Type** | NoSQL Document Store | Relational SQL Database |
  | **Data Structure** | Collections & Documents | Tables, Rows & Columns |
  | **Schema** | Dynamic / Flexible | Fixed / Strict pre-defined schema |
  | **Relationships** | References / Embedded Documents | Foreign Keys & JOIN operations |
  | **Scaling** | Horizontal (Sharding) | Vertical (Hardware upgrades) |

---

### Q44. What are databases, collections and documents?
- **Database**: A physical container for collections.
- **Collection**: A grouping of related documents inside a database (analogous to a MySQL table, e.g., `users`, `games`).
- **Document**: A single record inside a collection, represented as key-value pairs (analogous to a MySQL row).

---

### Q45. How do you connect Node.js to MongoDB?
Using **Mongoose**:
```javascript
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};
```

---

### Q46. What is the difference between the MongoDB native driver and Mongoose?
- **MongoDB Native Driver**: The low-level official driver providing direct commands to MongoDB without schema enforcement or data validation.
- **Mongoose**: An Object Data Modeling (ODM) library built on top of the native driver that adds strict schemas, model validation, middleware hooks (`pre('save')`), population of references, and business logic methods.

---

### Q47. Explain insertOne(), find(), updateOne() and deleteOne().
- **`insertOne(doc)` / `Model.create(doc)`**: Inserts a single document into the collection.
- **`find(query)`**: Retrieves all documents that match the query filter.
- **`updateOne(filter, update)`**: Modifies the first document that satisfies the filter criteria (e.g., using `$set`).
- **`deleteOne(filter)`**: Removes the first document matching the filter criteria.

---

### Q48. What is _id or ObjectId in MongoDB?
- **`_id`**: The default primary key automatically assigned to every document in a MongoDB collection.
- **`ObjectId`**: A 12-byte BSON data type composed of:
  - 4-byte timestamp value (creation time)
  - 5-byte random value unique to machine and process
  - 3-byte incrementing counter
- It guarantees global uniqueness across distributed machines.

---

### Q49. How do you find a student by ID and update the record?
```javascript
const updatedStudent = await Student.findByIdAndUpdate(
  req.params.id,
  { $set: req.body },
  { new: true, runValidators: true } // returns the updated doc & runs validation
);
```

---

### Q50. How do you establish relationships between two collections?
Using Mongoose **Object references** (`ObjectId`) and the **`ref`** keyword:
```javascript
// Game Schema referencing User
const gameSchema = new mongoose.Schema({
  title: String,
  developer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
});

// Querying with populate
const game = await Game.findById(id).populate('developer', 'name email');
```

---

### Q51. How is login authentication implemented in your project?
1. The user enters their email and password in `Login.jsx`.
2. The credentials are sent via `POST /api/auth/login`.
3. The backend finds the user by email: `User.findOne({ email })`.
4. Compares plain password with the stored hashed password using `bcrypt.compare(enteredPassword, user.password)`.
5. If matched, generates a signed JWT token containing the user's `_id` and `role`.
6. Sends the token and user details to React.
7. React stores the token in `localStorage` and redirects the user to their appropriate dashboard based on their role (`admin`, `developer`, or `user`).

---

### Q52. What is JWT? Explain the login and token verification flow.
- **JWT (JSON Web Token)**: An open standard (RFC 7519) compact URL-safe token used for transmitting secure claims between parties.
- **Structure**: Three parts separated by dots (`Header.Payload.Signature`):
  - **Header**: Algorithm & token type (`{"alg": "HS256", "typ": "JWT"}`).
  - **Payload**: User claims/data (`{ "id": "123", "role": "admin", "exp": 1700000000 }`).
  - **Signature**: Hash of header + payload created using a secret key (`JWT_SECRET`).
- **Flow**:
  1. Client sends credentials -> Server validates & returns JWT.
  2. Client attaches token to subsequent requests: `Authorization: Bearer <token>`.
  3. Server middleware intercepts the request, runs `jwt.verify(token, process.env.JWT_SECRET)`, extracts user info, attaches it to `req.user`, and allows access to protected endpoints.

---

### Q53. Why should passwords be hashed using bcrypt?
- Passwords must never be stored in plain text. If a database is breached, plain passwords compromise user accounts across the web.
- **`bcrypt`**:
  - Uses a **one-way hashing algorithm** (cannot be reversed).
  - Incorporates **Salt** (random string appended before hashing) to defeat rainbow table dictionary attacks.
  - Features an **adaptive work factor (cost)**: slows down hashing to prevent brute-force attacks.

---

### Q54. What is the difference between localStorage, sessionStorage and cookies?
| Feature | localStorage | sessionStorage | Cookies |
| :--- | :--- | :--- | :--- |
| **Lifetime** | Persistent until explicitly cleared | Cleared when browser tab/window closes | Configurable via `Expires`/`Max-Age` |
| **Capacity** | ~5MB - 10MB | ~5MB | ~4KB |
| **Server Transfer** | Never sent automatically to server | Never sent automatically to server | Sent automatically with every HTTP request |
| **Security** | Accessible via JS (vulnerable to XSS) | Accessible via JS (vulnerable to XSS) | Can be marked `HttpOnly` (immune to JS XSS) |

---

### Q55. What is a .env file and why should secrets be kept there?
- A `.env` file stores configuration parameters and sensitive environment variables (database connection URIs, JWT secrets, SMTP passwords, API keys) separate from application source code.
- Kept outside version control via `.gitignore` to prevent secret leakage on public/private repositories (e.g. GitHub).

---

### Q56. How do you prevent unauthorized database modifications?
1. **Authentication Guard**: Verifying valid JWT token with `protect` middleware on sensitive endpoints.
2. **Role Authorization Middleware**: Enforcing role checks (`authorize('admin')`, `authorize('developer')`).
3. **Ownership Checks**: Ensuring a developer can only modify/delete their own submissions (`submission.developer.toString() === req.user._id.toString()`).
4. **Input Sanitization & Schema Constraints**: Mongoose schema validations (`required`, `enum`, `min`, `max`) preventing malformed database injections.

---

### Q57. What does npm run build do in a React project?
- In Vite, `npm run build` runs `vite build`.
- It bundles, minifies, tree-shakes, and optimizes all JSX, CSS, and asset files into static HTML, CSS, and JavaScript files inside the `dist/` directory, ready to be served by any production web server.

---

### Q58. How do you run and demonstrate the complete application?
1. **One-Click Launch**: Double-click or run `.\run_project.bat` from project root (starts MongoDB, backend on port 5000, and frontend on port 5173).
2. **Demonstration Flow**:
   - **Homepage**: Browse game showcase, play promotional trailer, and view category filters.
   - **Player Experience**: Play Chess (AI opponent) or Tic-Tac-Toe; view leaderboards and coins.
   - **Developer Experience**: Login as `developer@endgame.com` (`password123`), upload a game archive, and observe the live notification feed.
   - **Admin Experience**: Login as `admin@endgame.com` (`password123`), view real-time platform telemetry, click **"🎮 Play & Review"** on pending submissions to test games in the interactive sandbox modal, approve/reject submissions, and export analytics as a PDF report.
   - **Password Recovery**: Demonstrate the Forgot Password flow generating dual reset links (localhost + dynamic LAN IP).
