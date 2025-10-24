🚀 Support Ticket System API:-
A robust backend API for a Support Ticket System, built with Node.js and Express. It provides a RESTful interface for managing users, tickets, and reporting, with role-based access control and comprehensive API documentation.

📋 Table of Contents:-
  -->Features
  -->Tech Stack
  -->Prerequisites
  -->Installation & Setup
  -->Running the Application
  -->API Documentation
  -->API Endpoints
  -->Authentication
  -->Tickets
  -->Users
  -->Reports
  -->Data Models

License:-
  ✨ Features
        🔐 User Authentication: Secure user registration and login using JSON Web Tokens (JWT).
        🛡️ Role-Based Access Control (RBAC): Differentiated permissions for Admin, Agent, and Customer roles.
        🎫 Full Ticket Management: Complete CRUD (Create, Read, Update, Delete) functionality for support tickets.
        💬 Commenting System: Users can add comments to tickets for seamless communication.
        👤 User Profile Management: Users can view and update their own profiles.
        📊 Admin Reporting: Admins can generate insightful reports on ticket activity.
        ✔️ Request Validation: Server-side input validation to ensure data integrity.
        📚 Interactive API Documentation: Powered by Swagger/OpenAPI for easy testing and exploration.
  🛠️ Tech Stack
        Backend: Node.js, Express.js
        Database: MongoDB (with Mongoose ODM)
        Authentication: JSON Web Tokens (jsonwebtoken)
        Validation: Joi
        API Documentation: swagger-jsdoc, swagger-ui-express

✅ Prerequisites:-
    Node.js (v14.x or later)
    npm 
    MongoDB (cloud service like MongoDB Atlas)

Running the Application :-
    npm start
    The API server will be available at http://localhost:5000.


📖 API Documentation:-
    This project uses Swagger for interactive API documentation. Once the server is running, you can access the documentation in your browser at: http://localhost:5000/api-docs

🔌 API Endpoints
      All protected routes require a JWT to be passed in the Authorization header.
      Format: Authorization: Bearer <YOUR_JWT_TOKEN>

  -->Authentication:-
  Base Path: /api/auth
  Method   Endpoint      Description                    Access
  POST	  /register	     Register a new user.	          Public
  POST	  /login	       Login and receive a JWT.	      Public

  -->Tickets:-
  Base Path: /api/tickets
  Method   Endpoint      Description                                        Access
  POST	      /	         Create a new support ticket.	                      Authenticated Users
  GET	        /	         List tickets (filtered by role/status).	          Authenticated Users
  GET	        /{id}	     Get details of a specific ticket.	                Authenticated Users
  PATCH	      /{id}	     Update a ticket (status, assignment).	            Admin , Agent
  DELETE	    /{id}	     Delete a ticket.	                                  Admin
  POST	  /{id}/comments Add a comment to a ticket.	                        Authenticated Users


  -->Users:-
  Base Path: /api/users
  Method   Endpoint      Description                          Access
  GET	     /profile	     Get the logged-in user's profile.	  Authenticated Users
  PATCH	   /profile	     Update the logged-in user's profile.	Authenticated Users

  -->Reports:-
  Base Path: /api/reports
  Method   Endpoint      Description                                Access
  GET      /	           Generate admin reports on ticket metrics.	Admin
  Query Parameters:
  period: daily, weekly, monthly, all (defaults to weekly)

📦 Data Models:-

User Schema
{
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['Admin', 'Agent', 'Customer'], default: 'Customer' }
}

Ticket Schema
{
  title: { type: String, required: true },
  description: { type: String, required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['Open', 'In Progress', 'Resolved', 'Closed'], default: 'Open' },
  comments: [ { type: mongoose.Schema.Types.ObjectId, ref: 'Comment' } ],
  createdAt: { type: Date, default: Date.now }
}

Comment Schema
{
  text: { type: String, required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  ticket: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket' },
  createdAt: { type: Date, default: Date.now }
}