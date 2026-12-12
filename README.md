# ViralLens – AI-Powered Document Intelligence

ViralLens is a full-stack AI document assistant that allows users to upload PDF documents and ask questions about their contents.

It uses Retrieval-Augmented Generation (RAG) with Google Gemini to retrieve relevant information from uploaded documents and generate context-based answers with supporting source references.

## Features

- User registration and login.
- Secure password hashing using bcrypt.
- JWT-based authentication.
- PDF document upload and text extraction.
- Document chunking and vector embeddings.
- AI-powered question answering using RAG.
- Source references for generated answers.
- User-specific document access and isolation.
- Document deletion.
- File validation and upload size restrictions.
- Responsive Mystic Violet user interface.

## Technology Stack

### Frontend
- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4

### Backend
- Node.js
- Express 5
- TypeScript
- SQLite
- better-sqlite3
- Multer
- pdf-parse

### AI and Authentication
- Google Gemini API
- Gemini Embedding Model: gemini-embedding-001
- Gemini Chat Model: gemini-3.5-flash-lite
- bcryptjs
- JSON Web Tokens (JWT)

## Project Structure

```text
virallens/
│
├── client/
│   └── src/
│       └── app/
│           ├── dashboard/
│           │   └── page.tsx
│           ├── page.tsx
│           ├── layout.tsx
│           └── globals.css
│
├── server/
│   ├── src/
│   │   ├── middleware/
│   │   │   └── auth.ts
│   │   │
│   │   ├── routes/
│   │   │   ├── auth.ts
│   │   │   ├── documents.ts
│   │   │   └── chat.ts
│   │   │
│   │   ├── services/
│   │   │   └── gemini.ts
│   │   │
│   │   ├── prisma/
│   │   ├── database.ts
│   │   └── index.ts
│   │
│   ├── uploads/
│   └── .env
│
└── README.md
```

## Architecture

ViralLens follows a client-server architecture.

1. The Next.js frontend provides the user interface.
2. The Express backend exposes REST API endpoints.
3. JWT middleware authenticates protected requests.
4. SQLite stores user accounts, documents, and extracted text chunks.
5. Google Gemini generates embeddings and answers questions.

## How RAG Works

ViralLens uses Retrieval-Augmented Generation to answer questions using uploaded documents.

### 1. Document Upload

The user uploads a PDF through the dashboard.

The backend validates the file, extracts its text using pdf-parse, and stores the document information.

### 2. Text Chunking

Extracted text is divided into smaller chunks of approximately 1,000 characters, with an overlap of 150 characters.

This helps preserve context between neighbouring chunks.

### 3. Embedding Generation

Each text chunk is converted into a numerical vector using Google's `gemini-embedding-001` model.

The embeddings are stored in SQLite alongside their corresponding text chunks.

### 4. Question Processing

When a user asks a question:

- The question is converted into an embedding.
- The backend compares it with stored document embeddings using cosine similarity.
- Relevant chunks are selected using a similarity threshold of 0.65.
- The top five relevant chunks are used as context.

### 5. AI Answer Generation

The selected chunks are passed to `gemini-3.5-flash-lite`.

The model is instructed to answer using the supplied document context and avoid inventing unsupported information.

### 6. Source References

The API returns the generated answer along with relevant source chunks.

If the information cannot be found, the application returns a fallback response without displaying misleading sources.

## Database Design

ViralLens uses SQLite with three main tables.

### Users
Stores user account information:
- id
- email
- password
- created_at

Passwords are stored as bcrypt hashes.

### Documents
Stores uploaded document information:
- id
- user_id
- filename
- file_path
- status
- created_at

Each document belongs to a user.

### Chunks
Stores extracted document text and embeddings:
- id
- document_id
- content
- page_number
- embedding

Foreign key constraints with cascading deletion are enabled.

## Security

The application includes the following security measures:

- Passwords are hashed using bcryptjs.
- JWT tokens protect authenticated API endpoints.
- Document retrieval is restricted to the authenticated user.
- Document deletion checks ownership before deleting records.
- PDF uploads are restricted to PDF files.
- PDF file signatures are validated.
- Upload size is limited to 10 MB.
- Failed document processing triggers cleanup of associated database records and uploaded files.


### Automatic Startup Using VS Code

ViralLens includes VS Code task automation to start the backend and frontend automatically when the project folder is opened.

**First-time setup:**

1. Install [Node.js](https://nodejs.org/).
2. Clone the ViralLens repository.
3. Install backend dependencies:

   ```bash
   cd server
   npm install
   ```

4. Install frontend dependencies:

   ```bash
   cd client
   npm install
   ```

5. Create the `server/.env` file using `server/.env.example` as a reference.
6. Add your Gemini API key and JWT secret to the environment file.
7. Open the project root folder in Visual Studio Code.
8. Allow automatic tasks when VS Code requests permission.

**Starting the application:**

Once configured, VS Code automatically starts:

- Backend: `http://localhost:5000`
- Frontend: `http://localhost:3000`

The startup tasks are configured in `.vscode/tasks.json`.

**Manual startup:**

If automatic tasks are disabled, press `Ctrl + Shift + P`, select `Tasks: Run Task`, and run `ViralLens Backend` and `ViralLens Frontend` separately.

**Note:** Each device needs its own dependencies and environment configuration. The `.env` file is not committed to GitHub because it contains secrets.

                               or
## Installation and Setup
### Prerequisites

- Node.js and npm.
- Google Gemini API key.
- Git.

### 1. Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd virallens
```

### 2. Backend setup

```bash
cd server
npm install
```

Create a `.env` file inside the server folder:

```env
JWT_SECRET="your_secure_random_secret"
GEMINI_API_KEY="your_gemini_api_key"
```

Replace the placeholder values with your own configuration.

The current SQLite implementation creates `dev.db` in the server working directory.

### 3. Start the backend

From the server directory:

```bash
npm run dev
```

The backend runs at:

```text
http://localhost:5000
```

Health check:

```text
http://localhost:5000/api/health
```

### 4. Frontend setup

Open another terminal:

```bash
cd client
npm install
```

Start the frontend:

```bash
npm run dev
```

The frontend runs at:

```text
http://localhost:3000
```

Open the application in your browser:

```text
http://localhost:3000
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Authenticate a user |
| GET | `/api/documents` | Retrieve authenticated user's documents |
| POST | `/api/documents/upload` | Upload a PDF document |
| DELETE | `/api/documents/:id` | Delete an owned document |
| POST | `/api/chat` | Ask questions about uploaded documents |
| GET | `/api/health` | Check backend health |

Protected endpoints require a valid JWT token in the Authorization header:

```text
Authorization: Bearer <your_token>
```

## AI Configuration

ViralLens uses Google's Gemini API.

Two models are used:

| Model | Purpose |
|---|---|
| gemini-embedding-001 | Generate document and question embeddings |
| gemini-3.5-flash-lite | Generate answers from retrieved context |

The embedding model uses 768 dimensions.

A valid Gemini API key must be configured in the backend environment variables.

## Technical Decisions and Trade-offs

- **SQLite:** Chosen for simple local setup and lightweight storage. A dedicated database may be more suitable for larger-scale applications.
- **Character-based chunking:** Uses 1,000-character chunks with 150-character overlap. This is simple to implement, but may split information across semantic boundaries.
- **Cosine similarity:** Implemented directly in application code to retrieve relevant document chunks without requiring an external vector database.
- **Top-5 retrieval:** Retrieves up to five relevant chunks using a similarity threshold of 0.65. This reduces irrelevant context but may occasionally exclude useful information.
- **Local file storage:** Uploaded PDFs are stored locally for simplicity. Production deployments would benefit from dedicated object storage.
- **Google Gemini:** Provides embedding generation and AI-powered responses, but requires an API key and an internet connection.

## AI API Usage and Data Privacy

ViralLens uses the Google Gemini API for text embeddings and AI-powered question answering.

During development, we used the free tier of the Gemini API. Google displayed a notice explaining that data submitted through the free tier may be used to improve its AI models and services.

**Privacy consideration:** Users should avoid uploading confidential, sensitive, or personally identifiable information when using this development version. The application uses an API key stored in the backend environment variables, which must never be committed to the repository.

## Example of a Mistake Caught and Fixed

During PDF upload testing, we discovered that checking only the file extension and MIME type was not sufficient to guarantee that an uploaded file was a genuine PDF. A user could potentially rename another file with a `.pdf` extension.

**Solution:** We added PDF signature validation by checking for the `%PDF-` file signature before processing the uploaded document.

**Result:** Files that were not genuine PDFs were rejected, improving the reliability and security of document uploads.

## Manual Testing

The backend API was manually tested using Postman.

The following scenarios were verified:

- User registration and login.
- JWT authentication with valid, invalid, and missing tokens.
- PDF upload and text extraction.
- Rejection of non-PDF files and fake PDF files.
- Rejection of files exceeding the 10 MB upload limit.
- Document access restricted to the authenticated user.
- Prevention of users deleting documents belonging to other users.
- AI-powered question answering using uploaded documents.
- Source references returned with relevant answers.
- Appropriate fallback responses when information is unavailable in the uploaded documents.

## Current Limitations

- PDF uploads are currently limited to 10 MB.
- Document text is chunked using character-based chunking.
- Similarity search is performed using cosine similarity in application code.
- Embeddings are stored directly in SQLite rather than a dedicated vector database.
- Source references identify relevant text chunks rather than precise PDF page locations.

## Future Improvements

- Add a dedicated vector database for larger document collections.
- Improve PDF page-level source citations.
- Add streaming AI responses.
- Support additional document formats.
- Add automated backend and frontend tests.
- Deploy the application to a production hosting environment.

## Author

Developed by:Magesh
Project: ViralLens – AI-Powered Document Intelligence
Technologies: Next.js, React, TypeScript, Node.js, Express, SQLite, and Google Gemini.