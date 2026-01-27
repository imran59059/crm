# CRM System

A modern, multi-tenant Customer Relationship Management (CRM) system built with Next.js and Node.js.

## 🚀 Features

- **Multi-tenant Architecture**: Support for multiple organizations with isolated data
- **User Management**: Complete user lifecycle management with role-based access control
- **Contact Management**: Comprehensive contact and customer data management
- **Role-Based Permissions**: Granular permission system for different user roles
- **Authentication & Authorization**: Secure JWT-based authentication with refresh tokens
- **Modern UI**: Built with Next.js, React 19, and Tailwind CSS
- **RESTful API**: Well-structured backend API with Express.js
- **PostgreSQL Database**: Robust data persistence with PostgreSQL

## 📁 Project Structure

```
crm/
├── apis-crm/          # Backend API (Node.js + Express)
│   ├── src/
│   │   ├── controllers/   # Request handlers
│   │   ├── routes/        # API routes
│   │   ├── middleware/    # Custom middleware
│   │   ├── config/        # Configuration files
│   │   ├── utils/         # Utility functions
│   │   └── validators/    # Input validation
│   ├── server.js          # Entry point
│   └── package.json
│
└── app-crm/           # Frontend Application (Next.js)
    ├── app/               # Next.js app directory
    ├── components/        # React components
    ├── hooks/             # Custom React hooks
    ├── lib/               # Utility libraries
    ├── styles/            # Global styles
    └── package.json
```

## 🛠️ Tech Stack

### Backend (apis-crm)
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Joi
- **Password Hashing**: bcryptjs
- **CORS**: Enabled for cross-origin requests

### Frontend (app-crm)
- **Framework**: Next.js 16
- **UI Library**: React 19
- **Styling**: Tailwind CSS 4
- **UI Components**: Radix UI
- **Form Handling**: React Hook Form + Zod
- **State Management**: Zustand
- **Charts**: Recharts
- **Icons**: Lucide React
- **Date Handling**: date-fns

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **PostgreSQL** (v12 or higher)
- **Git**

## 🔧 Installation

### 1. Clone the repository

```bash
git clone https://github.com/imran59059/crm.git
cd crm
```

### 2. Backend Setup (apis-crm)

```bash
cd apis-crm

# Install dependencies
npm install

# Configure environment variables
# Copy .env.example to .env and update with your settings
cp .env.example .env
```

#### Environment Variables (apis-crm/.env)

```env
PORT=5000
NODE_ENV=development

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=your_database_name
DB_USER=your_database_user
DB_PASSWORD=your_database_password

# JWT
JWT_SECRET=your_super_secret_key_change_in_production
JWT_EXPIRES_IN=7d
```

#### Database Setup

```bash
# Create PostgreSQL database
createdb your_database_name

# Run database migrations/setup scripts
# (Add your specific migration commands here)
```

### 3. Frontend Setup (app-crm)

```bash
cd ../app-crm

# Install dependencies
npm install

# Configure environment variables
# Create .env.local file
```

#### Environment Variables (app-crm/.env.local)

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

## 🚀 Running the Application

### Development Mode

#### Start Backend Server

```bash
cd apis-crm
npm run dev
```

The API server will start on `http://localhost:5000`

#### Start Frontend Application

```bash
cd app-crm
npm run dev
```

The Next.js app will start on `http://localhost:3000`

### Production Mode

#### Backend

```bash
cd apis-crm
npm start
```

#### Frontend

```bash
cd app-crm
npm run build
npm start
```

## 📚 API Documentation

The backend API provides the following main endpoints:

- **Authentication**
  - `POST /api/auth/login` - User login
  - `POST /api/auth/register` - User registration
  - `POST /api/auth/refresh` - Refresh access token

- **Users**
  - `GET /api/users` - Get all users
  - `GET /api/users/:id` - Get user by ID
  - `PUT /api/users/:id` - Update user
  - `DELETE /api/users/:id` - Delete user

- **Contacts**
  - `GET /api/contacts` - Get all contacts
  - `POST /api/contacts` - Create contact
  - `GET /api/contacts/:id` - Get contact by ID
  - `PUT /api/contacts/:id` - Update contact
  - `DELETE /api/contacts/:id` - Delete contact

- **Roles & Permissions**
  - `GET /api/roles` - Get all roles
  - `POST /api/roles` - Create role
  - `PUT /api/roles/:id` - Update role
  - `GET /api/permissions` - Get all permissions

## 🔐 Authentication

The system uses JWT-based authentication:

1. User logs in with credentials
2. Server returns access token and refresh token
3. Access token is used for API requests
4. Refresh token is used to obtain new access tokens

## 👥 User Roles

The system supports multiple user roles with different permission levels:

- **Admin**: Full system access
- **Sales Manager**: Sales and customer management
- **Sales Representative**: Limited sales access
- **Support**: Customer support access

## 🧪 Testing

```bash
# Backend tests
cd apis-crm
npm test

# Frontend tests
cd app-crm
npm test
```

## 📝 Development Notes

### Pending Features
- Routing setup based on page permissions
- Refresh token implementation
- Additional role-based access controls

### Database Scripts

The project includes several utility scripts for database management:
- `setup-roles.sql` - Initialize roles
- `setup-role-permissions.sql` - Set up role permissions
- `insert-permissions.js` - Insert permission data
- `assign-admin-permissions.js` - Assign admin permissions

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 👤 Author

**Imran**
- GitHub: [@imran59059](https://github.com/imran59059)

## 🙏 Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- UI components from [Radix UI](https://www.radix-ui.com/)
- Styled with [Tailwind CSS](https://tailwindcss.com/)

## 📞 Support

For support, please open an issue in the GitHub repository.

---

**Note**: Make sure to change all default passwords and secrets before deploying to production!
