
# Scentora Backend

Backend API for the Scentora Online Perfume Store.

## Technologies
- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- JWT
- bcryptjs

## Installation

1. Clone the project repository.
2. Navigate to the backend folder:
   ```bash
   cd backend
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Create a `.env` file using `.env.example` as a template.
5. Add your MongoDB connection string and JWT secret.

## Environment Variables

- PORT: Backend server port (default: 3000)
- MONGO_URI: MongoDB connection string
- JWT_SECRET: Secret used for JWT authentication

## Running the Server

Development mode:
```bash
npm run dev
```

Normal mode:
```bash
npm start
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | / | Backend welcome message |
| GET | /api/products | Temporary test products |

## Team Modules

- Authentication & Users
- Products & Shop
- Cart & Admin
